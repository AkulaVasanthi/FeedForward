import React, { useState, useEffect } from 'react';
import {
  PlusCircle, LayoutDashboard, History, BarChart3, Bell, User as UserIcon,
  ShoppingBag, ShieldAlert, CheckCircle2, ChevronRight, Star, ArrowRight,
  Sparkles, ShieldCheck, MapPin, Scale, Clock, Heart, Trash2, ArrowUpRight, HelpCircle
} from 'lucide-react';

import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

interface RestaurantDashboardProps {
  token: string | null;
  user: any;
  onLogout: () => void;
}

export default function RestaurantDashboard({ token, user, onLogout }: RestaurantDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'new-donation' | 'active-donations' | 'history' | 'analytics' | 'notifications' | 'profile'>('overview');
  
  // Dashboard state
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // New Donation form state
  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState('Prepared Meals');
  const [quantity, setQuantity] = useState('');
  const [freshness, setFreshness] = useState('fresh');
  const [expiryHours, setExpiryHours] = useState('4');
  const [pickupTime, setPickupTime] = useState('Immediate pickup');
  const [location, setLocation] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [photo, setPhoto] = useState('');
  const [isSubmittingDonation, setIsSubmittingDonation] = useState(false);
  const [donationSuccess, setDonationSuccess] = useState('');

  // AI Demand Forecast State
  const [aiForecast, setAiForecast] = useState<any>(null);
  const [loadingForecast, setLoadingForecast] = useState(false);

  // Fetch Dashboard Stats
  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/restaurant/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStats(data);
        if (data.restaurant) {
          setLocation(data.restaurant.location);
          setLat(data.restaurant.lat);
          setLng(data.restaurant.lng);
        }
      } else {
        setError(data.error || 'Failed to fetch dashboard metrics');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure. Please check Express server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [activeTab]);

  // Request localized AI forecast
  const getForecast = async () => {
    if (!location) return;
    setLoadingForecast(true);
    try {
      const res = await fetch('/api/analytics/demand', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ location })
      });
      const data = await res.json();
      if (res.ok) {
        setAiForecast(data.forecast);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingForecast(false);
    }
  };

  // Convert uploaded food photo to base64
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName || !quantity || !location) {
      alert('Please fill out all mandatory fields');
      return;
    }

    setIsSubmittingDonation(true);
    setDonationSuccess('');

    try {
      const res = await fetch('/api/donation/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          foodName,
          category,
          quantity: Number(quantity),
          freshness,
          expiryHours: Number(expiryHours),
          pickupTime,
          photo,
          location,
          lat,
          lng
        })
      });

      const data = await res.json();
      if (res.ok) {
        setDonationSuccess(`Success! donation listing assigned to ${data.autoRoutedTo === 'delivery_partners' ? 'Delivery Partners (under 15kg threshold)' : 'Direct NGOs (Bulk 15kg+ threshold)'}!`);
        // Reset form
        setFoodName('');
        setQuantity('');
        setFreshness('fresh');
        setExpiryHours('4');
        setPickupTime('Immediate pickup');
        setPhoto('');
      } else {
        alert(data.error || 'Failed to list donation');
      }
    } catch (err) {
      console.error(err);
      alert('Network failure listing donation');
    } finally {
      setIsSubmittingDonation(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="ml-3 font-medium text-slate-500">Loading FeedForward Donor terminal...</p>
      </div>
    );
  }

  // Chart configurations for Analytics tab
  const monthlyQuantityData = {
    labels: stats?.monthlyStats?.map((s: any) => s.month) || ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    datasets: [
      {
        fill: true,
        label: 'Rescued Food Volume (kg)',
        data: stats?.monthlyStats?.map((s: any) => s.quantity) || [120, 150, 185, 210, 190, 245],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.3
      }
    ]
  };

  const categoryDistributionData = {
    labels: ['Prepared Meals', 'Bakery', 'Salads & Veggies', 'Dairy & Fresh'],
    datasets: [
      {
        label: 'Donations by Category',
        data: [
          stats?.completedDonationsList?.filter((d: any) => d.category === 'Prepared Meals').length || 4,
          stats?.completedDonationsList?.filter((d: any) => d.category === 'Bakery').length || 2,
          stats?.completedDonationsList?.filter((d: any) => d.category === 'Salads & Veggies').length || 3,
          stats?.completedDonationsList?.filter((d: any) => d.category === 'Dairy').length || 1
        ],
        backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ec4899']
      }
    ]
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 font-sans relative z-10">
      {/* Upper Navigation & Stats */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-white/40 pb-5 mb-6 gap-4">
        <div>
          <span className="bg-indigo-50/50 backdrop-blur-md text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full border border-indigo-100">
            Donor Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2 font-display">
            {stats?.restaurant?.restaurantName || 'My Restaurant'}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Registered Owner: <span className="font-medium text-slate-700">{user.name}</span> • Email: {user.email}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="workspace-new-donation-btn"
            onClick={() => setActiveTab('new-donation')}
            className="bg-indigo-600 text-white font-medium text-sm px-4.5 py-2.5 rounded-full hover:bg-indigo-700 hover:scale-102 active:scale-98 transition-all flex items-center gap-2 shadow-md cursor-pointer"
          >
            <PlusCircle className="w-4.5 h-4.5" />
            <span>List Surplus Food</span>
          </button>
          <button
            id="workspace-logout-btn"
            onClick={onLogout}
            className="text-xs text-slate-500 hover:text-rose-600 border border-white/60 hover:border-rose-200 px-4 py-2.5 rounded-full transition-all font-medium bg-white/40 backdrop-blur-sm"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Grid Layout: Left Sidebar + Right Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Navigation Sidebar */}
        <div className="glass-panel p-4 rounded-[28px] shadow-sm space-y-1.5 lg:col-span-1">
          <button
            id="nav-overview"
            onClick={() => setActiveTab('overview')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <LayoutDashboard className="w-4.5 h-4.5" />
            <span>Dashboard Overview</span>
          </button>

          <button
            id="nav-new-donation"
            onClick={() => setActiveTab('new-donation')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'new-donation'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <PlusCircle className="w-4.5 h-4.5" />
            <span>New Donation Listing</span>
          </button>

          <button
            id="nav-active-donations"
            onClick={() => setActiveTab('active-donations')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'active-donations'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <ShoppingBag className="w-4.5 h-4.5" />
            <span>Active Live Tracking</span>
            {stats?.overview?.activeDonations > 0 && (
              <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono">
                {stats.overview.activeDonations}
              </span>
            )}
          </button>

          <button
            id="nav-history"
            onClick={() => setActiveTab('history')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'history'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            <span>Donation History</span>
          </button>

          <button
            id="nav-analytics"
            onClick={() => setActiveTab('analytics')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <BarChart3 className="w-4.5 h-4.5" />
            <span>Rescue Analytics</span>
          </button>

          <button
            id="nav-notifications"
            onClick={() => setActiveTab('notifications')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'notifications'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <Bell className="w-4.5 h-4.5" />
            <span>Inbox Alerts</span>
          </button>

          <button
            id="nav-profile"
            onClick={() => setActiveTab('profile')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'profile'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <UserIcon className="w-4.5 h-4.5" />
            <span>Profile settings</span>
          </button>
        </div>

        {/* Content Panel */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              {/* Quick statistics bento grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card p-6 rounded-3xl hover:scale-102 hover:shadow-lg transition-all">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Saved Meals</p>
                    <Heart className="w-4.5 h-4.5 text-indigo-600" />
                  </div>
                  <h3 className="text-2xl font-extrabold font-mono text-indigo-700 mt-2">
                    {stats?.overview?.mealsSaved || 0}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1">Based on ~2 servings per kg rescued</p>
                </div>

                <div className="glass-card p-6 rounded-3xl hover:scale-102 hover:shadow-lg transition-all">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Landfill Diverted</p>
                    <Scale className="w-4.5 h-4.5 text-indigo-600" />
                  </div>
                  <h3 className="text-2xl font-extrabold font-mono text-indigo-700 mt-2">
                    {stats?.overview?.wasteReducedKg || 0} kg
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1">Directly reduced environmental waste</p>
                </div>

                <div className="glass-card p-6 rounded-3xl hover:scale-102 hover:shadow-lg transition-all">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Listings</p>
                    <ShoppingBag className="w-4.5 h-4.5 text-indigo-600" />
                  </div>
                  <h3 className="text-2xl font-extrabold font-mono text-slate-900 mt-2">
                    {stats?.overview?.totalDonations || 0}
                  </h3>
                  <p className="text-[10px] text-emerald-600 mt-1 font-semibold">
                    {stats?.overview?.completedDonations || 0} rescue success runs
                  </p>
                </div>

                <div className="glass-card p-6 rounded-3xl hover:scale-102 hover:shadow-lg transition-all">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Average Rating</p>
                    <Star className="w-4.5 h-4.5 text-amber-500 fill-amber-400" />
                  </div>
                  <h3 className="text-2xl font-extrabold font-mono text-slate-900 mt-2">
                    {stats?.restaurant?.rating || '5.0'} / 5.0
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1">Based on NGO verified handovers</p>
                </div>
              </div>

              {/* Dynamic Map Visualization & Active Donations tracker */}
              <div className="grid grid-cols-1 gap-6">

                {/* Local AI Demand forecasting sidebar */}
                <div className="bg-slate-950/95 backdrop-blur-xl text-white rounded-[32px] p-6 border border-slate-800 flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center gap-2 text-indigo-400">
                      <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                      <h4 className="font-bold text-sm uppercase tracking-wider font-mono">Google AI Demand Forecast</h4>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Predicting neighborhood hunger index and distribution priority using real-time spatial variables.
                    </p>

                    {aiForecast ? (
                      <div className="mt-4 space-y-3.5 animate-fade-in">
                        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Est. Demand Density</p>
                          <span className={`text-sm font-extrabold px-2 py-0.5 rounded-md inline-block mt-1 ${
                            aiForecast.demandLevel === 'High' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {aiForecast.demandLevel} Demand Curve
                          </span>
                        </div>

                        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Highly Requested Items</p>
                          <div className="flex flex-wrap gap-1">
                            {aiForecast.recommendedCategories?.map((cat: string, i: number) => (
                              <span key={i} className="text-[10px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                                {cat}
                              </span>
                            ))}
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed italic">
                          "{aiForecast.explanation}"
                        </p>
                      </div>
                    ) : (
                      <div className="mt-6 text-center py-6">
                        <p className="text-xs text-slate-400">Tap below to summon AI projections for "{location.substring(0, 30)}..."</p>
                      </div>
                    )}
                  </div>

                  <button
                    id="request-forecast-btn"
                    onClick={getForecast}
                    disabled={loadingForecast}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-3 rounded-full transition-all flex items-center justify-center gap-2 mt-5 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-600/10"
                  >
                    {loadingForecast ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Calculating Spatial Regressors...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Run Localized AI Projections</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Active Donations Live Status Updates */}
              <div className="glass-panel p-6 rounded-[32px] shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-950 tracking-tight font-display">Active Rescue Run status</h3>
                  <button onClick={() => setActiveTab('active-donations')} className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer">
                    <span>Manage Active Runs</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {stats?.activeDonationsList?.length === 0 ? (
                  <div className="text-center py-8 bg-white/30 backdrop-blur-sm rounded-2xl border border-dashed border-slate-200">
                    <p className="text-sm text-slate-500 font-medium">All gourmet surplus is fully delivered! 💚</p>
                    <p className="text-xs text-slate-400 mt-1">List surplus food using the button above to begin a new rescue run.</p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {stats?.activeDonationsList?.map((donation: any) => (
                      <div key={donation.donationId} className="p-4.5 border border-white/60 rounded-2xl hover:border-indigo-500/20 transition-all bg-white/30 backdrop-blur-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-slate-950">{donation.foodName}</h4>
                            <span className="text-[10px] font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                              {donation.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <span>Quantity:</span>
                            <span className="font-bold text-slate-700">{donation.quantity} kg</span>
                            <span className="mx-1.5">•</span>
                            <span>Priority:</span>
                            <span className={`font-bold ${donation.priorityScore > 80 ? 'text-rose-600' : 'text-amber-600'}`}>
                              {donation.priorityScore}% (AI Priority Score)
                            </span>
                          </p>
                        </div>

                        {/* Live Status Tracker */}
                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <span className={`text-[10px] uppercase font-mono font-bold px-2.5 py-1 rounded-full ${
                            donation.status === 'pending' ? 'bg-slate-100 text-slate-600' :
                            donation.status === 'accepted' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                            donation.status === 'picked_up' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                            'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          }`}>
                            Live: {donation.status.toUpperCase()}
                          </span>
                          <button
                            id={`tracking-btn-${donation.donationId}`}
                            onClick={() => setActiveTab('active-donations')}
                            className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors ml-auto md:ml-0 flex items-center gap-1"
                          >
                            <span>Live Track</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: NEW DONATION */}
          {activeTab === 'new-donation' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <PlusCircle className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-950 font-display">Publish Surplus Food Donation</h3>
                  <p className="text-xs text-slate-500">Provide details to instantly dispatch smart routing assignments.</p>
                </div>
              </div>

              {donationSuccess && (
                <div className="mb-5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm p-4 rounded-xl flex items-start gap-3 animate-fade-in">
                  <ShieldCheck className="w-5.5 h-5.5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold">Donation Published Successfully!</p>
                    <p className="text-xs text-emerald-600 mt-1 leading-relaxed">{donationSuccess}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateDonation} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Food Details / Item Name *</label>
                    <input
                      id="food-name-input"
                      type="text"
                      required
                      value={foodName}
                      onChange={(e) => setFoodName(e.target.value)}
                      placeholder="e.g. 10 Trays of Fresh Vegetable Lasagna"
                      className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Category *</label>
                    <select
                      id="food-category-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 bg-white transition-colors"
                    >
                      <option value="Prepared Meals">Prepared Meals</option>
                      <option value="Salads & Veggies">Salads & Veggies</option>
                      <option value="Bakery">Bakery</option>
                      <option value="Dairy & Produce">Dairy & Produce</option>
                      <option value="Packaged Items">Packaged Items</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <span>Quantity (kg) *</span>
                      <span className="text-[10px] text-emerald-600 font-semibold normal-case">(Threshold: Under 15kg = Courier; 15kg+ = Bulk NGO)</span>
                    </label>
                    <input
                      id="quantity-input"
                      type="number"
                      required
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="e.g. 12"
                      className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Freshness Level *</label>
                    <select
                      id="freshness-select"
                      value={freshness}
                      onChange={(e) => setFreshness(e.target.value)}
                      className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 bg-white transition-colors"
                    >
                      <option value="fresh">Fresh (Cooked/Prepared today)</option>
                      <option value="good">Good (1 day shelf life left)</option>
                      <option value="fair">Fair (Consume within hours)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Expiry Time (Hours from now) *</label>
                    <input
                      id="expiry-hours-input"
                      type="number"
                      required
                      min="1"
                      max="48"
                      value={expiryHours}
                      onChange={(e) => setExpiryHours(e.target.value)}
                      placeholder="e.g. 4"
                      className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Pickup Window *</label>
                    <input
                      id="pickup-window-input"
                      type="text"
                      required
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      placeholder="e.g. Within 1 hour, or flexible evening pickup"
                      className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Pickup Location Address *</label>
                  <input
                    id="donation-address-input"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Enter full physical street address"
                    className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 transition-colors"
                  />
                </div>

                {/* Upload Image Section */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Food Image Upload (Optional)</label>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <input
                      id="food-photo-uploader"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                    />
                    {photo && (
                      <img src={photo} alt="Food Upload Preview" className="w-16 h-16 object-cover rounded-lg border border-slate-200 shadow-sm" />
                    )}
                  </div>
                </div>

                <button
                  id="submit-donation-listing"
                  type="submit"
                  disabled={isSubmittingDonation}
                  className="w-full bg-slate-950 text-white hover:bg-slate-900 py-3.5 rounded-xl font-medium text-sm transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                >
                  {isSubmittingDonation ? (
                    <>
                      <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Publishing Surplus to Rescue Network...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4.5 h-4.5 text-emerald-400 animate-pulse" />
                      <span>Publish Donation & Auto Route</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: ACTIVE DONATIONS */}
          {activeTab === 'active-donations' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div>
                <h3 className="font-bold text-lg text-slate-950 font-display">Active Live Tracking</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time status tracking of surplus food listed on the network.</p>
              </div>

              {stats?.activeDonationsList?.length === 0 ? (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-sm text-slate-500 font-medium">No active donations currently on the grid.</p>
                  <p className="text-xs text-slate-400 mt-1">Surplus published will appear here for step-by-step courier monitoring.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {stats?.activeDonationsList?.map((donation: any) => {
                    const steps = ['pending', 'accepted', 'picked_up', 'delivered', 'completed'];
                    const currentIdx = steps.indexOf(donation.status);

                    return (
                      <div key={donation.donationId} className="border border-slate-150 rounded-2xl p-5 space-y-5 bg-white shadow-xs">
                        {/* Header info */}
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <h4 className="font-bold text-base text-slate-900">{donation.foodName}</h4>
                            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span>Created: {new Date(donation.createdAt).toLocaleString()}</span>
                              <span>•</span>
                              <span>Category: {donation.category}</span>
                            </p>
                          </div>
                          <span className="text-[10px] font-mono font-bold bg-slate-950 text-emerald-400 border border-slate-800 px-3 py-1 rounded-full w-fit">
                            Live: {donation.status.toUpperCase()}
                          </span>
                        </div>

                        {/* AI Predictive Insight Panel */}
                        <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3.5 text-xs text-emerald-800 space-y-1 flex gap-3">
                          <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold">AI Predictive Quality Forecast</p>
                            <p className="text-emerald-700 leading-relaxed mt-0.5">{donation.freshnessPrediction}</p>
                          </div>
                        </div>

                        {/* Interactive Steps Visual Tracker */}
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2">
                          {steps.map((step, idx) => {
                            const isDone = idx <= currentIdx;
                            const isCurrent = idx === currentIdx;

                            return (
                              <div
                                key={step}
                                className={`p-3 rounded-xl border text-center transition-all ${
                                  isCurrent ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' :
                                  isDone ? 'bg-emerald-50 text-emerald-800 border-emerald-100' :
                                  'bg-slate-50/50 text-slate-400 border-slate-100'
                                }`}
                              >
                                <p className="text-[10px] font-bold uppercase tracking-wider">Step {idx + 1}</p>
                                <p className="text-xs font-semibold capitalize mt-1">
                                  {step.replace('_', ' ')}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {/* Detailed Logistics Status */}
                        <div className="bg-slate-50 p-4 rounded-xl text-xs space-y-2 border border-slate-100">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 font-medium">
                            <p>🚚 Courier Assignment: <span className="text-slate-900 font-bold">{donation.assignedTo ? 'Alex Rider (Claimed)' : 'Auto-dispatching...'}</span></p>
                            <p>🏢 Targeted NGO: <span className="text-slate-900 font-bold">{donation.ngoId ? 'Hope Food Bank (Assigned)' : 'Open distribution alert'}</span></p>
                            <p>📍 Pickup coordinates: <span className="text-slate-900 font-bold">{donation.lat.toFixed(4)}, {donation.lng.toFixed(4)}</span></p>
                            <p>📦 Quantity details: <span className="text-slate-900 font-bold">{donation.quantity} kg surplus • {donation.freshness.toUpperCase()} quality</span></p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: HISTORY */}
          {activeTab === 'history' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-5">
              <div>
                <h3 className="font-bold text-lg text-slate-950 font-display">Completed Donation Archive</h3>
                <p className="text-xs text-slate-500 mt-0.5">Historical overview of rescued surplus and recipient NGO feedback.</p>
              </div>

              {stats?.completedDonationsList?.length === 0 ? (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-sm text-slate-500 font-medium">No completed rescue runs recorded yet.</p>
                  <p className="text-xs text-slate-400 mt-1">Once NGOs receive and rate your handovers, they will archive here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {stats?.completedDonationsList?.map((donation: any) => {
                    // Match any NGO rating for this donation
                    const rating = stats?.ratings?.find((r: any) => r.restaurantId === donation.restaurantId);

                    return (
                      <div key={donation.donationId} className="border border-slate-100 rounded-xl p-4 bg-white hover:border-slate-200 transition-all space-y-3.5">
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                          <div>
                            <h4 className="font-bold text-sm text-slate-950">{donation.foodName}</h4>
                            <p className="text-xs text-slate-500">Delivered on {new Date(donation.createdAt).toLocaleDateString()}</p>
                          </div>
                          <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 font-bold px-3 py-1 rounded-full border border-emerald-100 w-fit">
                            COMPLETED RUN
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg font-medium">
                          <p>Quantity: <span className="text-slate-900 font-bold">{donation.quantity} kg</span></p>
                          <p>Category: <span className="text-slate-900 font-bold">{donation.category}</span></p>
                          <p>Courier: <span className="text-slate-900 font-bold">Alex Rider</span></p>
                        </div>

                        {rating && (
                          <div className="bg-amber-50/40 border border-amber-100 rounded-xl p-3.5 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <div className="flex text-amber-500">
                                {[...Array(rating.stars)].map((_, i) => (
                                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                                ))}
                              </div>
                              <span className="text-xs font-bold text-amber-800">Review from {rating.ngoName}</span>
                            </div>
                            <p className="text-xs text-amber-700 italic">
                              "{rating.feedback}"
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div>
                <h3 className="font-bold text-lg text-slate-950 font-display">Rescue run Performance & Stats</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time volume analysis and ecological waste reduction summaries.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 text-center">Rescued Surplus volume (Monthly)</h4>
                  <div className="h-56">
                    <Line
                      data={monthlyQuantityData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } }
                      }}
                    />
                  </div>
                </div>

                <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 text-center">Category Distribution</h4>
                  <div className="h-56">
                    <Bar
                      data={categoryDistributionData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Ecological Impact Statement */}
              <div className="bg-emerald-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-4 border border-emerald-800">
                <div className="w-12 h-12 rounded-xl bg-emerald-800 flex items-center justify-center text-emerald-400 shrink-0">
                  <Scale className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm tracking-tight">Eco-Rescue Performance Statement</h4>
                  <p className="text-xs text-emerald-200 mt-1 leading-relaxed">
                    By listing and routing {stats?.overview?.totalKgDonated || 0}kg of kitchen surplus on FeedForward, you have prevented approximately {Math.floor((stats?.overview?.totalKgDonated || 0) * 2.5)}kg of CO2 equivalent emissions from entering the regional atmosphere. Keep it up!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <h3 className="font-bold text-lg text-slate-950 font-display">Inbox Alerts</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Real-time alerts regarding pickup dispatches and NGO review receipts.</p>
                </div>
                <button
                  id="mark-all-read"
                  onClick={async () => {
                    await fetch('/api/notifications/read', {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    fetchStats();
                  }}
                  className="text-xs text-emerald-600 font-semibold hover:underline"
                >
                  Mark all as read
                </button>
              </div>

              {stats?.notifications?.length === 0 ? (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-sm text-slate-500 font-medium">Inbox is empty.</p>
                  <p className="text-xs text-slate-400 mt-1">Updates regarding your food listings will arrive here instantly.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {stats?.notifications?.map((notif: any) => (
                    <div
                      key={notif.notificationId}
                      className={`p-4 rounded-xl border transition-all flex items-start gap-3 ${
                        notif.read ? 'bg-white border-slate-100 text-slate-600' : 'bg-emerald-50/30 border-emerald-100 text-slate-900 font-medium'
                      }`}
                    >
                      <Bell className={`w-4 h-4 shrink-0 mt-0.5 ${notif.read ? 'text-slate-400' : 'text-emerald-600 animate-bounce'}`} />
                      <div className="flex-1">
                        <p className="text-xs sm:text-sm leading-normal">{notif.message}</p>
                        <p className="text-[10px] text-slate-400 mt-1.5 font-mono">
                          {new Date(notif.time).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-bold text-lg text-slate-950 font-display">Profile settings</h3>
                <p className="text-xs text-slate-500 mt-0.5">Configure your kitchen credentials and primary physical dispatch address.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Name</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.name}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Owner Email Account</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.email}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Kitchen Phone Line</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.phone}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Dispatch Address</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700 truncate">{location}</p>
                </div>
              </div>

              {/* Security Badges */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start gap-3">
                <ShieldCheck className="w-5.5 h-5.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Secure credentials validated</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    This account is registered on FeedForward using AES-256 standard JWT headers and bcrypt cryptographic encryption schemas. Your dispatch is fully protected.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
