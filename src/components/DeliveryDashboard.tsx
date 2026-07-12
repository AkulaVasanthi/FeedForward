import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, MapPin, CheckCircle2, Award, Bell, User as UserIcon,
  Navigation, ShoppingBag, Truck, Camera, History, ShieldCheck, Heart, Sparkles, Star
} from 'lucide-react';

interface DeliveryDashboardProps {
  token: string | null;
  user: any;
  onLogout: () => void;
}

export default function DeliveryDashboard({ token, user, onLogout }: DeliveryDashboardProps) {
  const [activeTab, setActiveTab] = useState<'available' | 'active-runs' | 'history' | 'rewards' | 'notifications' | 'profile'>('available');
  
  // State variables
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch Delivery Partner Dashboard Data
  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/delivery/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setDashboardData(data);
      } else {
        setError(data.error || 'Failed to fetch courier dashboard');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure on courier API endpoints.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [activeTab]);

  // Handle Accepting a Pickup
  const handleAcceptPickup = async (donationId: string) => {
    try {
      const res = await fetch('/api/donation/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          donationId,
          status: 'accepted'
        })
      });

      const data = await res.json();
      if (res.ok) {
        alert('Rescue run claimed successfully! Now deliver to the respective member and click Donate.');
        setActiveTab('active-runs');
      } else {
        alert(data.error || 'Failed to claim run');
      }
    } catch (err) {
      console.error(err);
      alert('Network failure accepting pickup.');
    }
  };

  // Handle Donate (Complete delivery and claim rewards)
  const handleDonate = async (donationId: string) => {
    try {
      const res = await fetch('/api/donation/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          donationId,
          status: 'completed'
        })
      });

      if (res.ok) {
        alert('Donation complete! You have successfully donated and received your rewards!');
        fetchDashboard();
        setActiveTab('history');
      } else {
        alert('Failed to complete donation');
      }
    } catch (err) {
      console.error(err);
      alert('Network error completing donation');
    }
  };

  if (loading && !dashboardData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="ml-3 font-medium text-slate-500">Connecting Courier Node...</p>
      </div>
    );
  }

  const rewards = dashboardData?.rewards || { points: 0, badges: [], deliveriesCompleted: 0, level: 1 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 font-sans relative z-10">
      {/* Dashboard Upper Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-white/40 pb-5 mb-6 gap-4">
        <div>
          <span className="bg-indigo-50/50 backdrop-blur-md text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full border border-indigo-100">
            Delivery Partner Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2 font-display">
            Rescue Courier Dashboard
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Partner: <span className="font-bold text-slate-800">{user.name}</span> • Level {rewards.level} Courier
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="glass-card px-4.5 py-2 flex items-center gap-3 border border-white/60 shadow-sm rounded-2xl">
            <Award className="w-5 h-5 text-indigo-600 fill-indigo-200" />
            <div>
              <p className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400">Total Points</p>
              <p className="text-sm font-bold font-mono text-indigo-700">{rewards.points} XP</p>
            </div>
          </div>
          <button
            id="courier-logout-btn"
            onClick={onLogout}
            className="text-xs text-slate-500 hover:text-rose-600 border border-white/60 hover:border-rose-200 px-4 py-3 rounded-full bg-white/40 backdrop-blur-sm font-medium transition-all"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Grid Menu + Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Navigation Sidebar */}
        <div className="glass-panel p-4 rounded-[28px] shadow-sm space-y-1.5 lg:col-span-1">
          <button
            id="courier-nav-available"
            onClick={() => setActiveTab('available')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'available'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <Navigation className="w-4.5 h-4.5" />
            <span>Available Pickups</span>
            {dashboardData?.availablePickups?.length > 0 && (
              <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold animate-pulse">
                {dashboardData.availablePickups.length}
              </span>
            )}
          </button>

          <button
            id="courier-nav-active"
            onClick={() => setActiveTab('active-runs')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'active-runs'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <Truck className="w-4.5 h-4.5" />
            <span>Active Deliveries</span>
            {dashboardData?.activeDeliveries?.length > 0 && (
              <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono">
                {dashboardData.activeDeliveries.length}
              </span>
            )}
          </button>

          <button
            id="courier-nav-history"
            onClick={() => setActiveTab('history')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'history'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            <span>Delivery History</span>
          </button>

          <button
            id="courier-nav-rewards"
            onClick={() => setActiveTab('rewards')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'rewards'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <Award className="w-4.5 h-4.5" />
            <span>Achievements & Badges</span>
          </button>

          <button
            id="courier-nav-profile"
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

        {/* Action Panel */}
        <div className="lg:col-span-3 space-y-6">

          {/* TAB 1: AVAILABLE PICKUPS */}
          {activeTab === 'available' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
                <h3 className="font-bold text-lg text-slate-950 font-display">Nearby surplus ready for Pickup</h3>
                <p className="text-xs text-slate-500 mt-0.5">Claim local meal listings to begin transport and claim reward points.</p>
              </div>

              {dashboardData?.availablePickups?.length === 0 ? (
                <div className="text-center py-12 bg-white border border-slate-100 rounded-2xl">
                  <Truck className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
                  <p className="text-sm text-slate-500 font-semibold mt-3">All clear! No pending micro-pickups nearby.</p>
                  <p className="text-xs text-slate-400 mt-1">Larger quantities may be assigned directly to bulk transport agencies.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {dashboardData?.availablePickups?.map((donation: any) => (
                    <div key={donation.donationId} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/20 transition-all space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="font-bold text-sm text-slate-950 leading-tight">{donation.foodName}</h4>
                          <span className="bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono">
                            Priority {donation.priorityScore}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">📍 {donation.restaurantName} • {donation.location}</p>
                        
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 grid grid-cols-2 gap-2">
                          <p>Quantity: <span className="text-slate-950 font-bold">{donation.quantity} kg</span></p>
                          <p>Freshness: <span className="text-emerald-600 font-bold capitalize">{donation.freshness}</span></p>
                          <p className="col-span-2">Pickup: <span className="text-slate-950 font-bold">{donation.pickupTime}</span></p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          id={`accept-pickup-${donation.donationId}`}
                          onClick={() => handleAcceptPickup(donation.donationId)}
                          className="flex-1 bg-slate-950 hover:bg-slate-900 text-white font-medium text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Navigation className="w-3.5 h-3.5 text-blue-400" />
                          <span>Accept & Route</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ACTIVE RUNS */}
          {activeTab === 'active-runs' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
                <h3 className="font-bold text-lg text-slate-950 font-display">Active Deliveries</h3>
                <p className="text-xs text-slate-500 mt-0.5">Manage pickups, deliver food to respective members, and finalize donations.</p>
              </div>

              {dashboardData?.activeDeliveries?.length === 0 ? (
                <div className="text-center py-12 bg-white border border-slate-100 rounded-2xl">
                  <p className="text-sm text-slate-500 font-semibold">No active deliveries claimed.</p>
                  <p className="text-xs text-slate-400 mt-1">Accept local alerts in the "Available Pickups" tab to begin rescuing.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {dashboardData?.activeDeliveries?.map((donation: any) => (
                    <div key={donation.donationId} className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs space-y-4">
                      
                      {/* Top status header */}
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-slate-100 pb-3 gap-2">
                        <div>
                          <h4 className="font-bold text-base text-slate-900">{donation.foodName}</h4>
                          <p className="text-xs text-slate-500">📍 Kitchen: <span className="font-semibold text-slate-800">{donation.restaurantName} ({donation.location})</span></p>
                        </div>
                        <span className={`text-[10px] uppercase font-mono font-bold px-2.5 py-1 rounded-full w-fit ${
                          donation.status === 'accepted' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                          'bg-purple-50 text-purple-700 border border-purple-100'
                        }`}>
                          Current Status: {donation.status.toUpperCase()}
                        </span>
                      </div>

                      {/* Routing preview details */}

                      {/* Controls depending on state */}
                      <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between flex-col sm:flex-row gap-4 text-xs">
                          <p className="text-slate-600 font-medium">Deliver this food donation to the respective member and click to finalize the donation.</p>
                          <button
                            id={`donate-btn-${donation.donationId}`}
                            onClick={() => handleDonate(donation.donationId)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl transition-all cursor-pointer shadow-xs whitespace-nowrap"
                          >
                            Donate & Claim Rewards
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HISTORY */}
          {activeTab === 'history' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-5">
              <div>
                <h3 className="font-bold text-lg text-slate-950 font-display">Completed Deliveries History</h3>
                <p className="text-xs text-slate-500 mt-0.5">Overview of previous rescue runs completed under your account.</p>
              </div>

              {dashboardData?.deliveryHistory?.length === 0 ? (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-sm text-slate-500 font-semibold">No previous deliveries completed yet.</p>
                  <p className="text-xs text-slate-400 mt-1">Rescue listings and record clean handovers to build your stats.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dashboardData?.deliveryHistory?.map((donation: any) => (
                    <div key={donation.donationId} className="border border-slate-100 rounded-xl p-4 bg-white hover:border-slate-200 transition-all space-y-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-sm text-slate-950">{donation.foodName}</h4>
                        <span className="bg-emerald-50 text-emerald-800 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-100">
                          COMPLETED DROP
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-medium">📍 From {donation.restaurantName} • Recipient NGO: Hope Food Bank</p>
                      <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 border-t border-slate-50 pt-2">
                        <span>Volume: {donation.quantity} kg</span>
                        <span>Award: +50 XP</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: REWARDS */}
          {activeTab === 'rewards' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-bold text-lg text-slate-950 font-display">Achievements & Badges</h3>
                <p className="text-xs text-slate-500 mt-0.5">Earn achievements and rank up on the FeedForward community leaderboard!</p>
              </div>

              {/* Statistics Display */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Handovers</p>
                  <h4 className="text-2xl font-black font-mono text-slate-900 mt-1">{rewards.deliveriesCompleted}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Rescues logged in database</p>
                </div>

                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Badge Count</p>
                  <h4 className="text-2xl font-black font-mono text-slate-900 mt-1">{rewards.badges?.length || 0}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Achievements unlocked</p>
                </div>

                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Current Rank</p>
                  <h4 className="text-lg font-black text-blue-700 uppercase mt-1.5">Level {rewards.level} Elite</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Rescue level</p>
                </div>
              </div>

              {/* Badges Earned Container */}
              <div className="space-y-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Unlocked Badges</h4>
                {rewards.badges?.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No badges unlocked yet. Complete your first delivery run to unlock!</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {rewards.badges?.map((badge: string) => (
                      <div key={badge} className="bg-blue-50/50 border border-blue-100 p-3.5 rounded-xl flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 shrink-0 shadow-xs">
                          <Award className="w-5 h-5 fill-blue-200" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{badge}</p>
                          <p className="text-[9px] text-blue-600 font-semibold font-mono">Completed XP earned</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-bold text-lg text-slate-950 font-display">Courier settings</h3>
                <p className="text-xs text-slate-500 mt-0.5">Configure your personal courier parameters and active phone lines.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Name</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.name}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Email</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.email}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Courier Phone Line</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.phone}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start gap-3">
                <ShieldCheck className="w-5.5 h-5.5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Verified Logistics Node</h4>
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
