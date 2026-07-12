import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

import { db } from './server/db';
import { predictFreshnessAndPriority, getDemandForecasting, getChatbotResponse } from './server/gemini';
import { User, Donation, Delivery, Rating, Notification } from './src/types';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'feedforward-super-secret-key-2026';
const PORT = 3000;

async function startServer() {
  const app = express();

  // Support JSON and urlencoded with larger limit for base64 food images and proof images
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ limit: '15mb', extended: true }));

  // --- AUTH MIDDLEWARE ---
  interface AuthRequest extends Request {
    user?: User;
  }

  const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: 'Authorization token missing' });
      return;
    }

    jwt.verify(token, JWT_SECRET, (err, decoded: any) => {
      if (err) {
        res.status(403).json({ error: 'Invalid or expired token' });
        return;
      }
      const user = db.getUserById(decoded.id);
      if (!user) {
        res.status(404).json({ error: 'User no longer exists' });
        return;
      }
      req.user = user;
      next();
    });
  };

  // --- API ROUTES ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'FeedForward API Server' });
  });

  // SIGNUP
  app.post('/api/signup', (req, res) => {
    try {
      const { name, email, password, role, phone, businessName, address } = req.body;

      if (!name || !email || !password || !role || !phone) {
        res.status(400).json({ error: 'All fields are required' });
        return;
      }

      const existingUser = db.getUserByEmail(email);
      if (existingUser) {
        res.status(400).json({ error: 'Email already registered' });
        return;
      }

      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(password, salt);
      const userId = 'u_' + Math.random().toString(36).substr(2, 9);

      const newUser: User = {
        id: userId,
        name,
        email,
        password: hashedPassword,
        role,
        phone
      };

      db.createUser(newUser);

      // Create profile records depending on role
      const lat = 37.7749 + (Math.random() - 0.5) * 0.05; // Random coordinate in San Francisco
      const lng = -122.4194 + (Math.random() - 0.5) * 0.05;

      if (role === 'restaurant') {
        const restId = 'r_' + Math.random().toString(36).substr(2, 9);
        db.createRestaurant({
          restaurantId: restId,
          ownerId: userId,
          restaurantName: businessName || name,
          location: address || 'San Francisco, CA',
          lat,
          lng,
          rating: 5.0
        });
      } else if (role === 'ngo') {
        const ngoId = 'n_' + Math.random().toString(36).substr(2, 9);
        db.createNGO({
          ngoId: ngoId,
          name: businessName || name,
          location: address || 'San Francisco, CA',
          lat,
          lng
        });
      } else if (role === 'delivery') {
        // Initializes empty rewards for courier
        db.getRewardByPartnerId(userId);
      }

      // Generate token
      const token = jwt.sign({ id: userId, email, role }, JWT_SECRET, { expiresIn: '7d' });

      // Create welcome notification
      db.createNotification({
        notificationId: 'not_welcome_' + Math.random().toString(36).substr(2, 9),
        userId,
        message: `Welcome to FeedForward, ${name}! Your account as a ${role.toUpperCase()} has been successfully created.`,
        time: new Date().toISOString(),
        read: false,
        type: 'system'
      });

      res.status(201).json({
        message: 'Registration successful',
        token,
        user: { id: userId, name, email, role, phone }
      });
    } catch (err: any) {
      console.error('Signup error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // LOGIN
  app.post('/api/login', (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      const user = db.getUserByEmail(email);
      if (!user || !user.password) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const isPasswordValid = bcrypt.compareSync(password, user.password);
      if (!isPasswordValid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

      res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone }
      });
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // GET ME
  app.get('/api/me', authenticateToken, (req: AuthRequest, res) => {
    if (req.user) {
      const { password, ...userWithoutPassword } = req.user;
      res.json({ user: userWithoutPassword });
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  });

  // GET NOTIFICATIONS
  app.get('/api/notifications', authenticateToken, (req: AuthRequest, res) => {
    if (req.user) {
      const notifications = db.getNotificationsByUserId(req.user.id);
      res.json({ notifications });
    }
  });

  // MARK NOTIFICATIONS AS READ
  app.post('/api/notifications/read', authenticateToken, (req: AuthRequest, res) => {
    if (req.user) {
      db.markNotificationsAsRead(req.user.id);
      res.json({ success: true });
    }
  });

  // CREATE DONATION
  app.post('/api/donation/add', authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user || req.user.role !== 'restaurant') {
        res.status(403).json({ error: 'Only restaurants can create donations' });
        return;
      }

      const { foodName, category, quantity, freshness, expiryHours, pickupTime, photo, location, lat, lng } = req.body;

      if (!foodName || !category || !quantity || !freshness || !expiryHours || !pickupTime || !location) {
        res.status(400).json({ error: 'All fields are required' });
        return;
      }

      const restaurant = db.getRestaurantByOwnerId(req.user.id);
      if (!restaurant) {
        res.status(404).json({ error: 'Restaurant profile not found' });
        return;
      }

      // 1. Call AI Freshness Prediction & Priority Scoring
      const aiMetrics = await predictFreshnessAndPriority(
        foodName,
        category,
        Number(quantity),
        freshness,
        Number(expiryHours)
      );

      const donationId = 'd_' + Math.random().toString(36).substr(2, 9);
      const newDonation: Donation = {
        donationId,
        restaurantId: restaurant.restaurantId,
        restaurantName: restaurant.restaurantName,
        foodName,
        category,
        quantity: Number(quantity),
        freshness,
        expiryTime: new Date(Date.now() + Number(expiryHours) * 3600000).toISOString(),
        pickupTime,
        status: 'pending',
        photo: photo || '',
        priorityScore: aiMetrics.priorityScore,
        freshnessPrediction: aiMetrics.predictionText,
        createdAt: new Date().toISOString(),
        location,
        lat: lat ? Number(lat) : restaurant.lat,
        lng: lng ? Number(lng) : restaurant.lng
      };

      // 2. ROUTING RULES:
      // If restaurant adds new donation > 15 means NGO, else delivery partner.
      const quantityThreshold = 15;
      const goesToNgo = Number(quantity) > quantityThreshold;

      db.createDonation(newDonation);

      // Create a notification for the restaurant
      db.createNotification({
        notificationId: 'not_' + Math.random().toString(36).substr(2, 9),
        userId: req.user.id,
        message: `Donation "${foodName}" (${quantity}kg) listed successfully! AI Priority Score: ${aiMetrics.priorityScore}. AI Analysis: ${aiMetrics.predictionText}`,
        time: new Date().toISOString(),
        read: false,
        type: 'system'
      });

      if (!goesToNgo) {
        // 2A. AUTO-ASSIGN COURIER ROUTING
        // Find all delivery partners
        const couriers = db.getUsers().filter(u => u.role === 'delivery');
        
        // Setup pending delivery task
        const deliveryId = 'del_' + Math.random().toString(36).substr(2, 9);
        db.createDelivery({
          deliveryId,
          donationId,
          deliveryPartner: '', // Empty until a courier accepts it
          status: 'pending'
        });

        // Notify all Couriers
        couriers.forEach(courier => {
          db.createNotification({
            notificationId: 'not_' + Math.random().toString(36).substr(2, 9),
            userId: courier.id,
            message: `New Rescue Alert: Pick up ${quantity}kg of "${foodName}" from ${restaurant.restaurantName}. Click Accept to claim rewards!`,
            time: new Date().toISOString(),
            read: false,
            type: 'pickup'
          });
        });
      } else {
        // 2B. BULK NGO ROUTING (Direct notify NGOs)
        const ngos = db.getUsers().filter(u => u.role === 'ngo');
        ngos.forEach(ngo => {
          db.createNotification({
            notificationId: 'not_' + Math.random().toString(36).substr(2, 9),
            userId: ngo.id,
            message: `⚠️ BULK RESCUE ALERT: Large-scale donation (${quantity}kg) of "${foodName}" is available for pickup at ${restaurant.restaurantName}!`,
            time: new Date().toISOString(),
            read: false,
            type: 'system'
          });
        });
      }

      res.status(201).json({
        message: 'Donation created successfully',
        donation: newDonation,
        autoRoutedTo: goesToNgo ? 'ngos' : 'delivery_partners'
      });
    } catch (err: any) {
      console.error('Error adding donation:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // GET ALL DONATIONS
  app.get('/api/donation/all', authenticateToken, (req: AuthRequest, res) => {
    let list = db.getDonations();
    
    // Quick filtering options
    const { status, restaurantId, ngoId, assignedTo } = req.query;
    if (status) {
      list = list.filter(d => d.status === status);
    }
    if (restaurantId) {
      list = list.filter(d => d.restaurantId === restaurantId);
    }
    if (ngoId) {
      list = list.filter(d => d.ngoId === ngoId);
    }
    if (assignedTo) {
      list = list.filter(d => d.assignedTo === assignedTo);
    }

    res.json({ donations: list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) });
  });

  // ACCEPT DONATION (BY NGO OR DELIVERY PARTNER)
  app.put('/api/donation/update', authenticateToken, (req: AuthRequest, res) => {
    try {
      const { donationId, status, ngoId, assignedTo, gpsImage } = req.body;
      const donation = db.getDonationById(donationId);

      if (!donation) {
        res.status(404).json({ error: 'Donation not found' });
        return;
      }

      const updates: Partial<Donation> = {};
      const notifId = () => 'not_' + Math.random().toString(36).substr(2, 9);

      // Handle NGO Acceptance
      if (req.user?.role === 'ngo' && status === 'accepted') {
        updates.status = 'accepted';
        updates.ngoId = req.user.id; // NGO user ID

        // Find restaurant owner to notify
        const rest = db.getRestaurants().find(r => r.restaurantId === donation.restaurantId);
        if (rest) {
          db.createNotification({
            notificationId: notifId(),
            userId: rest.ownerId,
            message: `Great news! "${req.user.name}" accepted your donation of "${donation.foodName}".`,
            time: new Date().toISOString(),
            read: false,
            type: 'ngo_accept'
          });
        }
      }

      // Handle Delivery Partner Acceptance
      if (req.user?.role === 'delivery' && status === 'accepted') {
        updates.status = 'accepted';
        updates.assignedTo = req.user.id;

        // Update the delivery entry
        const delivery = db.getDeliveryByDonationId(donationId);
        if (delivery) {
          db.updateDelivery(delivery.deliveryId, {
            deliveryPartner: req.user.id,
            status: 'accepted'
          });
        }

        // Notify Restaurant Owner
        const rest = db.getRestaurants().find(r => r.restaurantId === donation.restaurantId);
        if (rest) {
          db.createNotification({
            notificationId: notifId(),
            userId: rest.ownerId,
            message: `Courier "${req.user.name}" has claimed your rescue run for "${donation.foodName}"!`,
            time: new Date().toISOString(),
            read: false,
            type: 'pickup'
          });
        }
      }

      // Handle Picked Up (Courier)
      if (status === 'picked_up') {
        updates.status = 'picked_up';
        
        const delivery = db.getDeliveryByDonationId(donationId);
        if (delivery) {
          db.updateDelivery(delivery.deliveryId, { status: 'picked_up' });
        }

        // Notify Restaurant and NGO if assigned
        const rest = db.getRestaurants().find(r => r.restaurantId === donation.restaurantId);
        if (rest) {
          db.createNotification({
            notificationId: notifId(),
            userId: rest.ownerId,
            message: `Courier has picked up your food donation "${donation.foodName}". En route to shelter.`,
            time: new Date().toISOString(),
            read: false,
            type: 'system'
          });
        }
        if (donation.ngoId) {
          db.createNotification({
            notificationId: notifId(),
            userId: donation.ngoId,
            message: `🚚 Rescue Courier is en route with your donation "${donation.foodName}"!`,
            time: new Date().toISOString(),
            read: false,
            type: 'system'
          });
        }
      }

      // Handle Delivered (Courier Upload proof-of-delivery)
      if (status === 'delivered') {
        updates.status = 'delivered';

        const delivery = db.getDeliveryByDonationId(donationId);
        if (delivery) {
          db.updateDelivery(delivery.deliveryId, {
            status: 'delivered',
            gpsImage: gpsImage || '',
            deliveryTime: new Date().toISOString()
          });
        }

        // Notify NGO they have to verify and finalize
        if (donation.ngoId) {
          db.createNotification({
            notificationId: notifId(),
            userId: donation.ngoId,
            message: `🎁 Courier has dropped off "${donation.foodName}". Please confirm receipt and share feedback!`,
            time: new Date().toISOString(),
            read: false,
            type: 'system'
          });
        }
      }

      // Handle Completed (by NGO or system)
      if (status === 'completed') {
        updates.status = 'completed';

        // Update delivery if exists
        const delivery = db.getDeliveryByDonationId(donationId);
        if (delivery) {
          db.updateDelivery(delivery.deliveryId, { status: 'completed' });
        }

        // Award Reward Points to Courier if exists
        if (donation.assignedTo) {
          // 50 Points for rescue completed, plus streak calculations!
          const earnedPoints = 50;
          db.addPoints(donation.assignedTo, earnedPoints, true);
          
          db.createNotification({
            notificationId: notifId(),
            userId: donation.assignedTo,
            message: `🎉 Rescue complete! You earned +${earnedPoints} Reward Points for delivering "${donation.foodName}"!`,
            time: new Date().toISOString(),
            read: false,
            type: 'delivery_complete'
          });
        }

        // Notify Restaurant Owner
        const rest = db.getRestaurants().find(r => r.restaurantId === donation.restaurantId);
        if (rest) {
          db.createNotification({
            notificationId: notifId(),
            userId: rest.ownerId,
            message: `Success! Your donation of "${donation.foodName}" has been successfully distributed. Thank you!`,
            time: new Date().toISOString(),
            read: false,
            type: 'delivery_complete'
          });
        }
      }

      const updated = db.updateDonation(donationId, updates);
      res.json({ message: 'Donation updated successfully', donation: updated });
    } catch (err: any) {
      console.error('Error updating donation:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // SUBMIT RATING & NGO FEEDBACK
  app.post('/api/rating', authenticateToken, (req: AuthRequest, res) => {
    try {
      if (!req.user || req.user.role !== 'ngo') {
        res.status(403).json({ error: 'Only NGOs can submit feedback and ratings' });
        return;
      }

      const { donationId, restaurantId, stars, feedback } = req.body;

      if (!donationId || !restaurantId || !stars || !feedback) {
        res.status(400).json({ error: 'Missing rating details' });
        return;
      }

      const ratingId = 'rat_' + Math.random().toString(36).substr(2, 9);
      const newRating: Rating = {
        ratingId,
        restaurantId,
        ngoId: req.user.id,
        ngoName: req.user.name,
        stars: Number(stars),
        feedback,
        createdAt: new Date().toISOString()
      };

      db.createRating(newRating);

      // Set donation to completed on rating receipt if not already
      db.updateDonation(donationId, { status: 'completed' });

      // Notify restaurant owner
      const restaurant = db.getRestaurants().find(r => r.restaurantId === restaurantId);
      if (restaurant) {
        db.createNotification({
          notificationId: 'not_' + Math.random().toString(36).substr(2, 9),
          userId: restaurant.ownerId,
          message: `⭐ New ${stars}-star review from "${req.user.name}": "${feedback.substring(0, 50)}..."`,
          time: new Date().toISOString(),
          read: false,
          type: 'rating'
        });
      }

      res.status(201).json({ message: 'Rating saved successfully', rating: newRating });
    } catch (err: any) {
      console.error('Rating error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // RESTAURANT DASHBOARD OVERVIEW STATS
  app.get('/api/restaurant/dashboard', authenticateToken, (req: AuthRequest, res) => {
    if (!req.user || req.user.role !== 'restaurant') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const restaurant = db.getRestaurantByOwnerId(req.user.id);
    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant profile not found' });
      return;
    }

    const allDonations = db.getDonations().filter(d => d.restaurantId === restaurant.restaurantId);
    const active = allDonations.filter(d => d.status !== 'completed');
    const completed = allDonations.filter(d => d.status === 'completed');
    
    const mealsSaved = completed.reduce((acc, curr) => acc + (curr.quantity * 2), 0); // approx 2 meals per kg
    const totalKg = allDonations.reduce((acc, curr) => acc + curr.quantity, 0);
    const completedKg = completed.reduce((acc, curr) => acc + curr.quantity, 0);
    const wasteReduced = completedKg; // 1:1 kg reduction from landfills

    const ratings = db.getRatings().filter(r => r.restaurantId === restaurant.restaurantId);

    // Simulated monthly donation stats for Chart.js
    const monthlyStats = [
      { month: 'Feb', quantity: 120 },
      { month: 'Mar', quantity: 150 },
      { month: 'Apr', quantity: 185 },
      { month: 'May', quantity: 210 },
      { month: 'Jun', quantity: 190 },
      { month: 'Jul', quantity: totalKg + 110 }
    ];

    res.json({
      restaurant,
      overview: {
        totalDonations: allDonations.length,
        activeDonations: active.length,
        completedDonations: completed.length,
        mealsSaved,
        wasteReducedKg: wasteReduced,
        averageRating: restaurant.rating,
        totalKgDonated: totalKg
      },
      activeDonationsList: active,
      completedDonationsList: completed,
      ratings,
      monthlyStats
    });
  });

  // COURIER/DELIVERY DASHBOARD STATS
  app.get('/api/delivery/dashboard', authenticateToken, (req: AuthRequest, res) => {
    if (!req.user || req.user.role !== 'delivery') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const rewards = db.getRewardByPartnerId(req.user.id);
    
    // Available Pickups: pending donations that require a courier (quantity <= 15) and don't have anyone assigned
    const available = db.getDonations().filter(d => 
      d.status === 'pending' && 
      d.quantity <= 15 && 
      !d.assignedTo
    );

    // Active Deliveries: assigned to this partner, not completed or delivered
    const active = db.getDonations().filter(d => 
      d.assignedTo === req.user?.id && 
      d.status !== 'completed'
    );

    // History: completed or delivered by this partner
    const history = db.getDonations().filter(d => 
      d.assignedTo === req.user?.id && 
      (d.status === 'completed' || d.status === 'delivered')
    );

    res.json({
      rewards,
      availablePickups: available,
      activeDeliveries: active,
      deliveryHistory: history
    });
  });

  // NGO DASHBOARD STATS
  app.get('/api/ngo/dashboard', authenticateToken, (req: AuthRequest, res) => {
    if (!req.user || req.user.role !== 'ngo') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const allDonations = db.getDonations();

    // Active Alerts: all bulk donations (quantity > 15) that are pending (no NGO accepted them yet)
    const alerts = allDonations.filter(d => 
      d.status === 'pending' && 
      d.quantity > 15 &&
      (!d.ngoId || d.ngoId === '')
    );

    // Accepted: assigned to this NGO, but not completed yet
    const accepted = allDonations.filter(d => 
      d.ngoId === req.user?.id && 
      d.status !== 'completed'
    );

    // Completed History
    const history = allDonations.filter(d => 
      d.ngoId === req.user?.id && 
      d.status === 'completed'
    );

    const totalMealsDistributed = history.reduce((acc, curr) => acc + (curr.quantity * 2), 0);
    const totalDonationsReceived = history.length;

    res.json({
      alerts,
      acceptedDonations: accepted,
      donationHistory: history,
      overview: {
        totalMealsDistributed,
        totalDonationsReceived,
        activeClaims: accepted.length
      }
    });
  });

  // CHATBOT ASSISTANT
  app.post('/api/chatbot', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { message, history } = req.body;
      if (!message) {
        res.status(400).json({ error: 'Message content is empty' });
        return;
      }

      const responseText = await getChatbotResponse(history || [], message);
      res.json({ response: responseText });
    } catch (err: any) {
      console.error('Chatbot error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // AI DEMAND FORECAST REPORT
  app.post('/api/analytics/demand', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { location } = req.body;
      if (!location) {
        res.status(400).json({ error: 'Location is required for analytics forecasting' });
        return;
      }

      const forecast = await getDemandForecasting(location);
      res.json({ forecast });
    } catch (err: any) {
      console.error('Demand forecast error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // --- VITE MIDDLEWARE SETUP ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FeedForward Full-Stack Express Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
