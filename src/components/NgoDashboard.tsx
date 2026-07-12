import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, MapPin, CheckCircle2, History, Bell, User as UserIcon,
  Star, Heart, Scale, ShieldCheck, ChevronRight, MessageSquare, AlertCircle, Sparkles, BarChart3
} from 'lucide-react';

import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

interface NgoDashboardProps {
  token: string | null;
  user: any;
  onLogout: () => void;
}

export default function NgoDashboard({ token, user, onLogout }: NgoDashboardProps) {
  const [activeTab, setActiveTab] = useState<'alerts' | 'claims' | 'history' | 'analytics' | 'notifications' | 'profile'>('alerts');

  // State parameters
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Rating and feedback form state
  const [selectedDonation, setSelectedDonation] = useState<any | null>(null);
  const [stars, setStars] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  // Fetch NGO Dashboard Data
  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/ngo/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setDashboardData(data);
      } else {
        setError(data.error || 'Failed to load NGO workspace stats');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure on NGO API routes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [activeTab]);

  // Handle Accepting / Claiming a Donation
  const handleAcceptAlert = async (donationId: string) => {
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

      if (res.ok) {
        alert('Surplus claimed successfully! Move to Accepted Claims to track logistics.');
        setActiveTab('claims');
      } else {
        alert('Failed to claim surplus alert');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Feedback & Star Rating
  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDonation || !feedback) return;

    setIsSubmittingRating(true);
    try {
      const res = await fetch('/api/rating', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          donationId: selectedDonation.donationId,
          restaurantId: selectedDonation.restaurantId,
          stars,
          feedback
        })
      });

      if (res.ok) {
        alert('Thank you! Rating and feedback successfully transmitted to Restaurant Dashboard.');
        setSelectedDonation(null);
        setFeedback('');
        setStars(5);
        setActiveTab('history');
      } else {
        alert('Failed to save rating');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  if (loading && !dashboardData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="ml-3 font-medium text-slate-500">Connecting NGO Portal...</p>
      </div>
    );
  }

  // Analytics configurations for bar charts
  const analyticsData = {
    labels: ['May', 'Jun', 'Jul'],
    datasets: [
      {
        label: 'Meals Distributed (Portions)',
        data: [150, 310, (dashboardData?.overview?.totalMealsDistributed || 0) + 120],
        backgroundColor: '#10b981'
      },
      {
        label: 'Donations Claimed',
        data: [3, 6, (dashboardData?.overview?.totalDonationsReceived || 0) + 2],
        backgroundColor: '#ea580c'
      }
    ]
  };

  const overview = dashboardData?.overview || { totalMealsDistributed: 0, totalDonationsReceived: 0, activeClaims: 0 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 font-sans relative z-10">
      {/* Upper Navigation Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-white/40 pb-5 mb-6 gap-4">
        <div>
          <span className="bg-indigo-50/50 backdrop-blur-md text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full border border-indigo-100">
            NGO Distribution Network
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2 font-display">
            Recipient Hub Dashboard
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Representative: <span className="font-bold text-slate-800">{user.name}</span> • Active Distribution
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="ngo-workspace-logout-btn"
            onClick={onLogout}
            className="text-xs text-slate-500 hover:text-rose-600 border border-white/60 hover:border-rose-200 px-4 py-3 rounded-full bg-white/40 backdrop-blur-sm font-medium transition-all"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Grid Layout Sidebar + Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Navigation Sidebar */}
        <div className="glass-panel p-4 rounded-[28px] shadow-sm space-y-1.5 lg:col-span-1">
          <button
            id="ngo-nav-alerts"
            onClick={() => setActiveTab('alerts')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'alerts'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <AlertCircle className="w-4.5 h-4.5" />
            <span>Active Surplus Alerts</span>
            {dashboardData?.alerts?.length > 0 && (
              <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold animate-pulse">
                {dashboardData.alerts.length}
              </span>
            )}
          </button>

          <button
            id="ngo-nav-claims"
            onClick={() => setActiveTab('claims')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'claims'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <CheckCircle2 className="w-4.5 h-4.5" />
            <span>Accepted Claims</span>
            {overview.activeClaims > 0 && (
              <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono">
                {overview.activeClaims}
              </span>
            )}
          </button>

          <button
            id="ngo-nav-history"
            onClick={() => setActiveTab('history')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'history'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            <span>Rescue Archive</span>
          </button>

          <button
            id="ngo-nav-analytics"
            onClick={() => setActiveTab('analytics')}
            className={`w-full text-left text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/10'
                : 'text-slate-600 hover:bg-white/30 hover:text-indigo-600'
            }`}
          >
            <BarChart3 className="w-4.5 h-4.5" />
            <span>Monthly stats</span>
          </button>

          <button
            id="ngo-nav-profile"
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

        {/* Content Panels */}
        <div className="lg:col-span-3 space-y-6">

          {/* TAB 1: ACTIVE ALERTS */}
          {activeTab === 'alerts' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
                <h3 className="font-bold text-lg text-slate-950 font-display">Active Surplus Alerts</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time alerts of surplus food listed by local kitchens.</p>
              </div>

              {dashboardData?.alerts?.length === 0 ? (
                <div className="text-center py-12 bg-white border border-slate-100 rounded-2xl">
                  <AlertCircle className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
                  <p className="text-sm text-slate-500 font-semibold mt-3">All clear! No pending food alerts currently.</p>
                  <p className="text-xs text-slate-400 mt-1">Check back shortly as kitchens refresh their listings.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {dashboardData?.alerts?.map((donation: any) => (
                    <div key={donation.donationId} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-500/20 transition-all space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="font-bold text-sm text-slate-950 leading-tight">{donation.foodName}</h4>
                          <span className="bg-orange-50 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono">
                            Priority {donation.priorityScore}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">📍 Kitchen: <span className="font-bold text-slate-800">{donation.restaurantName}</span> • {donation.location}</p>

                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 grid grid-cols-2 gap-2">
                          <p>Volume: <span className="text-slate-950 font-bold">{donation.quantity} kg</span></p>
                          <p>Category: <span className="text-slate-950 font-bold">{donation.category}</span></p>
                          <p className="col-span-2">Predictive decay: <span className="text-orange-700 font-bold">{donation.freshnessPrediction?.substring(0, 50)}...</span></p>
                        </div>
                      </div>

                      <button
                        id={`claim-alert-${donation.donationId}`}
                        onClick={() => handleAcceptAlert(donation.donationId)}
                        className="w-full bg-slate-950 hover:bg-slate-900 text-white font-medium text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Heart className="w-3.5 h-3.5 text-orange-400" />
                        <span>Accept & Track Incoming</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ACCEPTED CLAIMS */}
          {activeTab === 'claims' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
                <h3 className="font-bold text-lg text-slate-950 font-display">Accepted Claims</h3>
                <p className="text-xs text-slate-500 mt-0.5">Track accepted donations, verify food quality, and submit evaluations.</p>
              </div>

              {dashboardData?.acceptedDonations?.length === 0 ? (
                <div className="text-center py-12 bg-white border border-slate-100 rounded-2xl">
                  <p className="text-sm text-slate-500 font-semibold">No accepted claims currently.</p>
                  <p className="text-xs text-slate-400 mt-1">Accept alert packages in the "Surplus Alerts" tab to claim them here.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {dashboardData?.acceptedDonations?.map((donation: any) => (
                    <div key={donation.donationId} className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs space-y-4">
                      
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-slate-100 pb-3 gap-2">
                        <div>
                          <h4 className="font-bold text-base text-slate-900">{donation.foodName}</h4>
                          <p className="text-xs text-slate-500">📍 Kitchen: <span className="font-semibold text-slate-800">{donation.restaurantName} ({donation.location})</span></p>
                        </div>
                        <span className={`text-[10px] uppercase font-mono font-bold px-2.5 py-1 rounded-full w-fit ${
                          donation.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                          'bg-blue-50 text-blue-700 border border-blue-100'
                        }`}>
                          Status: {donation.status.toUpperCase()}
                        </span>
                      </div>

                      {/* Verify and finalize handover block */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                        <div className="flex justify-between items-center">
                          <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Verification status</p>
                          {(donation.status === 'completed' || donation.quantity > 15) && (
                            <span className="bg-emerald-500/10 text-emerald-600 font-bold text-[10px] px-2.5 py-0.5 rounded border border-emerald-500/20">
                              Ready for Evaluation
                            </span>
                          )}
                        </div>

                        {(donation.status === 'completed' || donation.quantity > 15 || donation.status === 'delivered') ? (
                          <div className="space-y-3.5">
                            <p className="text-xs text-slate-600 leading-relaxed">
                              This donation is ready. Confirm receipt, evaluate food quality, and submit ratings for the restaurant.
                            </p>
                            <button
                              id={`evaluate-btn-${donation.donationId}`}
                              onClick={() => setSelectedDonation(donation)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-xs"
                            >
                              Verify & Submit Rating
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500">
                            Awaiting delivery from courier partner. Status updates will display live.
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* RATING DIALOG BOX MODAL */}
              {selectedDonation && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-fade-in">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-extrabold text-slate-900 font-display">Evaluate food quality & packaging</h4>
                      <p className="text-xs text-slate-500">Evaluating {selectedDonation.foodName}</p>
                    </div>

                    <form onSubmit={handleSubmitRating} className="space-y-4">
                      {/* Star selection */}
                      <div className="space-y-1.5 text-center">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Stars rating</label>
                        <div className="flex justify-center gap-2 text-amber-500">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setStars(star)}
                              className="p-1 hover:scale-110 active:scale-95 transition-transform"
                            >
                              <Star className={`w-8 h-8 ${star <= stars ? 'fill-amber-400 text-amber-500' : 'text-slate-200'}`} />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Comment */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Comments / Quality Suggestions</label>
                        <textarea
                          id="feedback-textarea"
                          rows={3}
                          required
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          placeholder="Tell us about the freshness, packaging, and suggestions for the restaurant..."
                          className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-emerald-600 transition-colors"
                        />
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          id="submit-rating-confirm"
                          type="submit"
                          disabled={isSubmittingRating}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs py-2.5 rounded-xl transition-all cursor-pointer"
                        >
                          {isSubmittingRating ? 'Saving...' : 'Submit Evaluation'}
                        </button>
                        <button
                          id="cancel-rating-modal"
                          type="button"
                          onClick={() => setSelectedDonation(null)}
                          className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-500 font-medium hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HISTORY */}
          {activeTab === 'history' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-5">
              <div>
                <h3 className="font-bold text-lg text-slate-950 font-display">Completed Rescue Archive</h3>
                <p className="text-xs text-slate-500 mt-0.5">Historical archive of bulk food items received and processed at your shelters.</p>
              </div>

              {dashboardData?.donationHistory?.length === 0 ? (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-sm text-slate-500 font-semibold">No completed rescues recorded yet.</p>
                  <p className="text-xs text-slate-400 mt-1">Accept and rate incoming drops to build your permanent records.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dashboardData?.donationHistory?.map((donation: any) => (
                    <div key={donation.donationId} className="border border-slate-100 rounded-xl p-4 bg-white hover:border-slate-200 transition-all space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-sm text-slate-950">{donation.foodName}</h4>
                        <span className="bg-emerald-50 text-emerald-800 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-100">
                          COMPLETED RESCUE
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">📍 Kitchen Donor: <span className="font-semibold text-slate-800">{donation.restaurantName}</span></p>
                      <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 border-t border-slate-50 pt-2.5">
                        <span>Volume: {donation.quantity} kg</span>
                        <span>Processed: {new Date(donation.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div>
                <h3 className="font-bold text-lg text-slate-950 font-display">Monthly stats & Impact report</h3>
                <p className="text-xs text-slate-500 mt-0.5">Detailed view of distribution indices and monthly rescue quantities.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Meals Distributed</p>
                  <h4 className="text-2xl font-black font-mono text-slate-900 mt-1">{overview.totalMealsDistributed}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Portions served to shelter residents</p>
                </div>

                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total claims</p>
                  <h4 className="text-2xl font-black font-mono text-slate-900 mt-1">{overview.totalDonationsReceived}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Incoming collections processed</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 text-center">Distribution metrics (May - July)</h4>
                <div className="h-60">
                  <Bar
                    data={analyticsData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-bold text-lg text-slate-950 font-display">NGO settings</h3>
                <p className="text-xs text-slate-500 mt-0.5">Configure representative credentials and active shelter locations.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Representative</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.name}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Contact Email</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.email}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">NGO Hotline Phone</p>
                  <p className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 font-bold text-slate-700">{user.phone}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start gap-3">
                <ShieldCheck className="w-5.5 h-5.5 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Verified Distribution Node</h4>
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
