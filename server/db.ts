import fs from 'fs';
import path from 'path';
import { User, Restaurant, NGO, Donation, Delivery, Rating, Notification, Reward } from '../src/types';

const DB_FILE = path.join(process.cwd(), 'data', 'db.json');

interface DatabaseSchema {
  users: User[];
  restaurants: Restaurant[];
  ngos: NGO[];
  donations: Donation[];
  deliveries: Delivery[];
  ratings: Rating[];
  notifications: Notification[];
  rewards: Reward[];
}

// Initial seed data to make the app look rich and complete right away
const SEED_DATA: DatabaseSchema = {
  users: [
    { id: 'u_rest1', name: 'Le Bistro Chef', email: 'bistro@feedforward.org', password: '', role: 'restaurant', phone: '+1 (555) 123-4567' },
    { id: 'u_rest2', name: 'Green Garden Salad', email: 'garden@feedforward.org', password: '', role: 'restaurant', phone: '+1 (555) 987-6543' },
    { id: 'u_del1', name: 'Alex Rider', email: 'alex@feedforward.org', password: '', role: 'delivery', phone: '+1 (555) 321-7654' },
    { id: 'u_ngo1', name: 'Hope Food Bank', email: 'hope@feedforward.org', password: '', role: 'ngo', phone: '+1 (555) 456-7890' },
    { id: 'u_ngo2', name: 'Mercy Shelter', email: 'mercy@feedforward.org', password: '', role: 'ngo', phone: '+1 (555) 789-0123' },
    { id: 'u_admin', name: 'Admin FeedForward', email: 'admin@feedforward.org', password: '', role: 'admin', phone: '+1 (555) 000-1111' }
  ],
  restaurants: [
    { restaurantId: 'r_rest1', ownerId: 'u_rest1', restaurantName: 'Le Bistro Chef', location: '742 Evergreen Terrace, Downtown', lat: 37.7749, lng: -122.4194, rating: 4.8 },
    { restaurantId: 'r_rest2', ownerId: 'u_rest2', restaurantName: 'Green Garden Salad', location: '101 Market Street, Financial District', lat: 37.7894, lng: -122.4014, rating: 4.5 }
  ],
  ngos: [
    { ngoId: 'n_ngo1', name: 'Hope Food Bank', location: '456 Mission Street, Mission District', lat: 37.7599, lng: -122.4348 },
    { ngoId: 'n_ngo2', name: 'Mercy Shelter', location: '88 Eighth Street, SoMa', lat: 37.7785, lng: -122.4114 }
  ],
  donations: [
    {
      donationId: 'd_1',
      restaurantId: 'r_rest1',
      restaurantName: 'Le Bistro Chef',
      foodName: 'Surplus Gourmet Pasta & Garlic Bread',
      category: 'Prepared Meals',
      quantity: 12,
      freshness: 'fresh',
      expiryTime: new Date(Date.now() + 4 * 3600000).toISOString(), // 4 hours from now
      pickupTime: 'Within 1 hour',
      status: 'completed',
      assignedTo: 'u_del1',
      ngoId: 'u_ngo1',
      photo: '',
      priorityScore: 85,
      freshnessPrediction: 'Excellent quality. High nutritional value. Safe for immediate consumption.',
      createdAt: new Date(Date.now() - 24 * 3600000).toISOString(), // 1 day ago
      location: '742 Evergreen Terrace, Downtown',
      lat: 37.7749,
      lng: -122.4194
    },
    {
      donationId: 'd_2',
      restaurantId: 'r_rest2',
      restaurantName: 'Green Garden Salad',
      foodName: 'Vegan Avocado Salads and Sandwiches',
      category: 'Salads & Veggies',
      quantity: 8,
      freshness: 'good',
      expiryTime: new Date(Date.now() + 2 * 3600000).toISOString(),
      pickupTime: 'Within 30 mins',
      status: 'accepted',
      assignedTo: 'u_del1',
      ngoId: 'u_ngo2',
      photo: '',
      priorityScore: 92,
      freshnessPrediction: 'Good condition. Needs refrigeration within 2 hours.',
      createdAt: new Date(Date.now() - 2 * 3600000).toISOString(), // 2 hours ago
      location: '101 Market Street, Financial District',
      lat: 37.7894,
      lng: -122.4014
    },
    {
      donationId: 'd_3',
      restaurantId: 'r_rest1',
      restaurantName: 'Le Bistro Chef',
      foodName: 'Artisanal Baked Goods and Croissants',
      category: 'Bakery',
      quantity: 25, // Large bulk donation (>= 15kg threshold) -> Visible directly to NGOs!
      freshness: 'fresh',
      expiryTime: new Date(Date.now() + 12 * 3600000).toISOString(),
      pickupTime: 'Flexible evening pickup',
      status: 'pending',
      photo: '',
      priorityScore: 78,
      freshnessPrediction: 'Baked fresh today. High shelf life (12+ hours). Perfect for evening shelter distribution.',
      createdAt: new Date(Date.now() - 30 * 60000).toISOString(), // 30 mins ago
      location: '742 Evergreen Terrace, Downtown',
      lat: 37.7749,
      lng: -122.4194
    },
    {
      donationId: 'd_4',
      restaurantId: 'r_rest2',
      restaurantName: 'Green Garden Salad',
      foodName: 'Organic Quinoa Warm Bowls',
      category: 'Prepared Meals',
      quantity: 5, // Below threshold -> assigned to delivery partner
      freshness: 'fresh',
      expiryTime: new Date(Date.now() + 3 * 3600000).toISOString(),
      pickupTime: 'Immediate pickup',
      status: 'pending',
      photo: '',
      priorityScore: 89,
      freshnessPrediction: 'Freshly packed. Highly perishable, dispatch courier immediately.',
      createdAt: new Date().toISOString(),
      location: '101 Market Street, Financial District',
      lat: 37.7894,
      lng: -122.4014
    }
  ],
  deliveries: [
    {
      deliveryId: 'del_1',
      donationId: 'd_1',
      deliveryPartner: 'u_del1',
      status: 'completed',
      gpsImage: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100%" height="100%" fill="%234ade80"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="white">Delivered</text></svg>',
      deliveryTime: new Date(Date.now() - 23 * 3600000).toISOString()
    },
    {
      deliveryId: 'del_2',
      donationId: 'd_2',
      deliveryPartner: 'u_del1',
      status: 'accepted',
      deliveryTime: undefined
    }
  ],
  ratings: [
    {
      ratingId: 'rat_1',
      restaurantId: 'r_rest1',
      ngoId: 'u_ngo1',
      ngoName: 'Hope Food Bank',
      stars: 5,
      feedback: 'Excellent quality food! Packaging was clean and perfectly portioned. Thank you, Le Bistro Chef!',
      createdAt: new Date(Date.now() - 22 * 3600000).toISOString()
    }
  ],
  notifications: [
    {
      notificationId: 'not_1',
      userId: 'u_rest1',
      message: 'Your donation of Gourmet Pasta has been successfully delivered to Hope Food Bank!',
      time: new Date(Date.now() - 23 * 3600000).toISOString(),
      read: true,
      type: 'delivery_complete'
    },
    {
      notificationId: 'not_2',
      userId: 'u_rest1',
      message: 'New 5-star rating received from Hope Food Bank!',
      time: new Date(Date.now() - 22 * 3600000).toISOString(),
      read: false,
      type: 'rating'
    },
    {
      notificationId: 'not_3',
      userId: 'u_del1',
      message: 'New delivery request: 8kg of Salad from Green Garden Salad is available for pickup!',
      time: new Date(Date.now() - 2 * 3600000).toISOString(),
      read: true,
      type: 'pickup'
    },
    {
      notificationId: 'not_4',
      userId: 'u_ngo2',
      message: 'Alert: Green Garden Salad has published a donation of 8kg Salad!',
      time: new Date(Date.now() - 2 * 3600000).toISOString(),
      read: false,
      type: 'system'
    }
  ],
  rewards: [
    {
      deliveryPartnerId: 'u_del1',
      points: 150,
      badges: ['First Rescue', 'Speed Demon', 'Community Hero'],
      deliveriesCompleted: 1,
      level: 1
    }
  ]
};

// Ensure db helper is initialized and bcrypt is cryptographically hashed for seed passwords
import bcrypt from 'bcryptjs';

export class JSONDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = SEED_DATA;
    this.init();
  }

  private init() {
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
      } else {
        // Hash seed passwords for login
        const salt = bcrypt.genSaltSync(10);
        this.data.users.forEach(user => {
          // Default password is 'password123' for easy testing of seed accounts
          user.password = bcrypt.hashSync('password123', salt);
        });
        this.save();
      }
    } catch (error) {
      console.error('Error initializing database file:', error);
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving database file:', error);
    }
  }

  // --- USERS ---
  getUsers() { return this.data.users; }
  getUserById(id: string) { return this.data.users.find(u => u.id === id); }
  getUserByEmail(email: string) { return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()); }
  createUser(user: User) {
    this.data.users.push(user);
    this.save();
    return user;
  }

  // --- RESTAURANTS ---
  getRestaurants() { return this.data.restaurants; }
  getRestaurantByOwnerId(ownerId: string) { return this.data.restaurants.find(r => r.ownerId === ownerId); }
  createRestaurant(restaurant: Restaurant) {
    this.data.restaurants.push(restaurant);
    this.save();
    return restaurant;
  }

  // --- NGOs ---
  getNGOs() { return this.data.ngos; }
  getNGOByOwnerId(ownerId: string) { return this.data.ngos.find(n => n.ngoId === ownerId); }
  createNGO(ngo: NGO) {
    this.data.ngos.push(ngo);
    this.save();
    return ngo;
  }

  // --- DONATIONS ---
  getDonations() { return this.data.donations; }
  getDonationById(id: string) { return this.data.donations.find(d => d.donationId === id); }
  createDonation(donation: Donation) {
    this.data.donations.push(donation);
    this.save();
    return donation;
  }
  updateDonation(id: string, updates: Partial<Donation>) {
    const idx = this.data.donations.findIndex(d => d.donationId === id);
    if (idx !== -1) {
      this.data.donations[idx] = { ...this.data.donations[idx], ...updates };
      this.save();
      return this.data.donations[idx];
    }
    return null;
  }

  // --- DELIVERIES ---
  getDeliveries() { return this.data.deliveries; }
  getDeliveryById(id: string) { return this.data.deliveries.find(d => d.deliveryId === id); }
  getDeliveryByDonationId(donationId: string) { return this.data.deliveries.find(d => d.donationId === donationId); }
  createDelivery(delivery: Delivery) {
    this.data.deliveries.push(delivery);
    this.save();
    return delivery;
  }
  updateDelivery(id: string, updates: Partial<Delivery>) {
    const idx = this.data.deliveries.findIndex(d => d.deliveryId === id);
    if (idx !== -1) {
      this.data.deliveries[idx] = { ...this.data.deliveries[idx], ...updates };
      this.save();
      return this.data.deliveries[idx];
    }
    return null;
  }

  // --- RATINGS ---
  getRatings() { return this.data.ratings; }
  createRating(rating: Rating) {
    this.data.ratings.push(rating);
    this.save();
    
    // Update restaurant rating
    const rDonations = this.data.ratings.filter(r => r.restaurantId === rating.restaurantId);
    const sum = rDonations.reduce((acc, r) => acc + r.stars, 0);
    const avg = sum / rDonations.length;
    
    const restIdx = this.data.restaurants.findIndex(r => r.restaurantId === rating.restaurantId);
    if (restIdx !== -1) {
      this.data.restaurants[restIdx].rating = Number(avg.toFixed(1));
    }
    
    this.save();
    return rating;
  }

  // --- NOTIFICATIONS ---
  getNotifications() { return this.data.notifications; }
  getNotificationsByUserId(userId: string) {
    return this.data.notifications.filter(n => n.userId === userId).sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  }
  createNotification(notif: Notification) {
    this.data.notifications.push(notif);
    this.save();
    return notif;
  }
  markNotificationsAsRead(userId: string) {
    this.data.notifications.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    this.save();
  }

  // --- REWARDS ---
  getRewards() { return this.data.rewards; }
  getRewardByPartnerId(partnerId: string) {
    let reward = this.data.rewards.find(r => r.deliveryPartnerId === partnerId);
    if (!reward) {
      reward = {
        deliveryPartnerId: partnerId,
        points: 0,
        badges: [],
        deliveriesCompleted: 0,
        level: 1
      };
      this.data.rewards.push(reward);
      this.save();
    }
    return reward;
  }
  addPoints(partnerId: string, pts: number, isDelivery: boolean = false) {
    const reward = this.getRewardByPartnerId(partnerId);
    reward.points += pts;
    if (isDelivery) {
      reward.deliveriesCompleted += 1;
      // Unlock badges
      if (reward.deliveriesCompleted === 1 && !reward.badges.includes('First Rescue')) {
        reward.badges.push('First Rescue');
      }
      if (reward.deliveriesCompleted === 5 && !reward.badges.includes('Eco Savior')) {
        reward.badges.push('Eco Savior');
      }
      if (reward.points >= 100 && !reward.badges.includes('Century Club')) {
        reward.badges.push('Century Club');
      }
    }
    // Calculate level: level 1 per 100 points
    reward.level = Math.max(1, Math.floor(reward.points / 100) + 1);
    
    const idx = this.data.rewards.findIndex(r => r.deliveryPartnerId === partnerId);
    if (idx !== -1) {
      this.data.rewards[idx] = reward;
    }
    this.save();
    return reward;
  }
}

export const db = new JSONDatabase();
