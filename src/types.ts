/**
 * Shared Types for FeedForward Platform
 */

export type UserRole = 'restaurant' | 'delivery' | 'ngo' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  phone: string;
}

export interface Restaurant {
  restaurantId: string;
  ownerId: string;
  restaurantName: string;
  location: string;
  lat: number;
  lng: number;
  rating: number;
}

export interface NGO {
  ngoId: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
}

export interface Donation {
  donationId: string;
  restaurantId: string;
  restaurantName: string;
  foodName: string;
  category: string;
  quantity: number; // in kg
  freshness: string; // 'fresh' | 'good' | 'fair'
  expiryTime: string; // ISO string or relative time
  pickupTime: string;
  status: 'pending' | 'accepted' | 'picked_up' | 'delivered' | 'completed';
  assignedTo?: string; // deliveryPartner userId
  ngoId?: string; // NGO userId
  photo?: string; // data URL or path
  priorityScore?: number; // AI priority score 1-100
  freshnessPrediction?: string; // AI prediction details
  createdAt: string;
  location: string;
  lat: number;
  lng: number;
}

export interface Delivery {
  deliveryId: string;
  donationId: string;
  deliveryPartner: string; // userId
  status: 'pending' | 'accepted' | 'picked_up' | 'delivered' | 'completed';
  gpsImage?: string; // Proof of delivery image (data URL or base64)
  deliveryTime?: string;
  restaurantName?: string;
  foodName?: string;
  quantity?: number;
}

export interface Rating {
  ratingId: string;
  restaurantId: string;
  ngoId: string;
  ngoName: string;
  stars: number;
  feedback: string;
  createdAt: string;
}

export interface Notification {
  notificationId: string;
  userId: string;
  message: string;
  time: string;
  read: boolean;
  type?: 'pickup' | 'ngo_accept' | 'freshness' | 'delivery_complete' | 'rating' | 'system';
}

export interface Reward {
  deliveryPartnerId: string;
  points: number;
  badges: string[];
  deliveriesCompleted: number;
  level: number;
}
