import React, { useState, useEffect } from 'react';
import {
  Sparkles, Heart, Shield, Award, Users, BookOpen, Clock, AlertCircle,
  ArrowRight, Key, Mail, Phone, Building2, MapPin, User, LogIn, UserPlus, Truck
} from 'lucide-react';

import AIAssistant from './components/AIAssistant';
import RestaurantDashboard from './components/RestaurantDashboard';
import DeliveryDashboard from './components/DeliveryDashboard';
import NgoDashboard from './components/NgoDashboard';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('ff_token'));
  const [user, setUser] = useState<any>(null);
  
  // Auth view states
  const [authView, setAuthView] = useState<'none' | 'login' | 'signup'>('none');
  const [selectedRole, setSelectedRole] = useState<'restaurant' | 'delivery' | 'ngo' | null>(null);

  // Form parameters
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Synchronize authenticated user state on load
  const loadUser = async (authToken: string) => {
    try {
      const res = await fetch('/api/me', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
      } else {
        // Clear token if invalid
        handleLogout();
      }
    } catch (err) {
      console.error('Error fetching user:', err);
    }
  };

  useEffect(() => {
    if (token) {
      loadUser(token);
    }
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('ff_token');
    setToken(null);
    setUser(null);
    setAuthView('none');
    setSelectedRole(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('ff_token', data.token);
        setToken(data.token);
        setUser(data.user);
        setAuthView('none');
        // Clear form
        setEmail('');
        setPassword('');
      } else {
        setErrorMsg(data.error || 'Invalid email or password');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Express server connection timed out. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name || !phone || !selectedRole) {
      setErrorMsg('Please enter all required coordinates');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          role: selectedRole,
          phone,
          businessName,
          address
        })
      });

      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('ff_token', data.token);
        setToken(data.token);
        setUser(data.user);
        setAuthView('none');
        // Reset form
        setName('');
        setEmail('');
        setPassword('');
        setPhone('');
        setBusinessName('');
        setAddress('');
      } else {
        setErrorMsg(data.error || 'Registration failed');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Connection error. Is the node backend running?');
    } finally {
      setLoading(false);
    }
  };

  // Helper: Open auth view for a selected role card
  const selectRoleCard = (role: 'restaurant' | 'delivery' | 'ngo') => {
    setSelectedRole(role);
    setAuthView('signup'); // Default to create account, with login toggle option
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 relative overflow-hidden font-sans">
      {/* Frosted Glass background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-emerald-100/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-indigo-100/35 rounded-full blur-[120px]" />
      </div>

      {/* 1. AUTHENTICATED WORKSPACES */}
      {token && user ? (
        <div className="flex-1 relative z-10">
          {user.role === 'restaurant' && (
            <RestaurantDashboard token={token} user={user} onLogout={handleLogout} />
          )}
          {user.role === 'delivery' && (
            <DeliveryDashboard token={token} user={user} onLogout={handleLogout} />
          )}
          {user.role === 'ngo' && (
            <NgoDashboard token={token} user={user} onLogout={handleLogout} />
          )}
          
          {/* Universal Google AI chatbot floating helper */}
          <AIAssistant token={token} />
        </div>
      ) : (
        // 2. PUBLIC SITE AND LANDING PAGE
        <div className="flex-1 flex flex-col relative z-10">
          
          {/* Public Top Navbar */}
          <header className="bg-white/30 backdrop-blur-md border-b border-white/40 py-5 px-4 sm:px-6 sticky top-0 z-40 shadow-xs">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                 <img
        src="https://files.catbox.moe/z0smk2.png"   // Replace with your logo path
        alt="FeedForward Logo"
        className="w-12 h-12 object-contain"
      />
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 leading-none tracking-tight font-display">
                    FeedForward
                  </h1>
                  <span className="text-[9px] font-bold text-indigo-600 font-mono tracking-wider uppercase block mt-1">
                    A Food Donation Platform
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  id="navbar-login"
                  onClick={() => { setAuthView('login'); setErrorMsg(''); }}
                  className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-indigo-600 px-3.5 py-2 rounded-xl hover:bg-white/20 transition-colors cursor-pointer"
                >
                  Log In
                </button>
                <button
                  id="navbar-signup"
                  onClick={() => { setAuthView('signup'); setSelectedRole('restaurant'); setErrorMsg(''); }}
                  className="bg-indigo-600 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-full hover:bg-indigo-700 hover:scale-102 active:scale-98 transition-all cursor-pointer shadow-md"
                >
                  Join Platform
                </button>
              </div>
            </div>
          </header>

          {/* MAIN CONTAINER */}
          <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center">
            
            {/* AUTH DIALOG / MODAL / PANEL */}
            {authView !== 'none' ? (
              <div className="max-w-md w-full mx-auto bg-white/50 backdrop-blur-xl border border-white/60 p-6 sm:p-8 rounded-[32px] shadow-xl space-y-6">
                
                {/* Auth view selector and instructions */}
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-black text-slate-950 font-display">
                    {authView === 'login' ? 'Welcome Back!' : 'Create Your Account'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {authView === 'login' 
                      ? 'Access your rescue dashboards and continue saving surplus food.'
                      : 'Register to connect with local food rescues, deliverers, and distribution sites.'
                    }
                  </p>
                </div>

                {errorMsg && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-700 text-xs p-3.5 rounded-xl flex items-center gap-2.5">
                    <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* LOGIN FORM */}
                {authView === 'login' ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          id="login-email-input"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your-email@domain.org"
                          className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Secure Password</label>
                      <div className="relative">
                        <Key className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          id="login-password-input"
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      id="login-submit-btn"
                      type="submit"
                      disabled={loading}
                      className="w-full bg-indigo-600 text-white font-semibold text-sm py-3.5 rounded-full hover:bg-indigo-700 transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50 animate-fade-in"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Logging you in...</span>
                        </>
                      ) : (
                        <>
                          <LogIn className="w-4 h-4" />
                          <span>Sign In to Dashboard</span>
                        </>
                      )}
                    </button>

                    <p className="text-xs text-center text-slate-500 mt-2">
                      New to FeedForward?{' '}
                      <button
                        type="button"
                        onClick={() => { setAuthView('signup'); setSelectedRole('restaurant'); setErrorMsg(''); }}
                        className="text-indigo-600 font-bold hover:underline"
                      >
                        Create account
                      </button>
                    </p>
                  </form>
                ) : (
                  // SIGNUP FORM
                  <form onSubmit={handleSignupSubmit} className="space-y-4">
                    {/* Role selector dropdown within register form */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Your Platform Role *</label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['restaurant', 'delivery', 'ngo'] as const).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setSelectedRole(role)}
                            className={`py-2 px-3 border rounded-xl text-xs font-semibold capitalize transition-all ${
                              selectedRole === role
                                ? 'bg-indigo-50 text-indigo-800 border-indigo-500/30 font-bold'
                                : 'bg-white/40 border-slate-200 hover:bg-white/60 text-slate-600'
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Full Name *</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          id="signup-name-input"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your official name"
                          className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Email Address *</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          id="signup-email-input"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.org"
                          className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Secure Password *</label>
                      <div className="relative">
                        <Key className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          id="signup-password-input"
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Contact phone Line *</label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          id="signup-phone-input"
                          type="text"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    {/* Dynamic inputs for Business/NGO fields */}
                    {(selectedRole === 'restaurant' || selectedRole === 'ngo') && (
                      <>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            {selectedRole === 'restaurant' ? 'Restaurant Name' : 'NGO Name'}
                          </label>
                          <div className="relative">
                            <Building2 className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                            <input
                              id="signup-business-name"
                              type="text"
                              value={businessName}
                              onChange={(e) => setBusinessName(e.target.value)}
                              placeholder="e.g. Hope Food Center / Green Bistro"
                              className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Physical Address</label>
                          <div className="relative">
                            <MapPin className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                            <input
                              id="signup-address"
                              type="text"
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="Street, City, CA"
                              className="w-full text-sm border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-indigo-600 bg-white/40 transition-colors"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <button
                      id="signup-submit-btn"
                      type="submit"
                      disabled={loading}
                      className="w-full bg-indigo-600 text-white font-semibold text-sm py-3.5 rounded-full hover:bg-indigo-500 transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Compiling credentials...</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Register & Open Dashboard</span>
                        </>
                      )}
                    </button>

                    <p className="text-xs text-center text-slate-500 mt-2">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => { setAuthView('login'); setErrorMsg(''); }}
                        className="text-indigo-600 font-bold hover:underline"
                      >
                        Sign in
                      </button>
                    </p>
                  </form>
                )}

                <div className="border-t border-slate-100 pt-4 text-center">
                  <button
                    onClick={() => setAuthView('none')}
                    className="text-xs text-slate-400 hover:text-slate-600 underline"
                  >
                    ← Back to homepage
                  </button>
                </div>
              </div>
            ) : (
              // PUBLIC HERO AND 3-ROLE SELECTION CARDS
              <div className="space-y-16 py-8">
                {/* Visual Intro */}
                <div className="text-center space-y-4 max-w-3xl mx-auto mb-4">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-indigo-50 rounded-full border border-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
                    <span className="flex h-2 w-2 rounded-full bg-indigo-600"></span>
                    AI-Powered Food Rescue Ecosystem
                  </div>
                  <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-[1.15] font-display tracking-tight">
                    Bridge the Gap Between <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-emerald-500">Surplus and Hunger</span>
                  </h2>
                  <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
                    A real-time, high-transparency platform connecting restaurants, delivery partners, and NGOs to eliminate food waste through intelligent logistics and Google AI.
                  </p>
                </div>

                {/* 3 ROLE CARDS */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
                  {/* Restaurant card */}
                  <div
                    id="role-card-restaurant"
                    onClick={() => selectRoleCard('restaurant')}
                    className="group bg-white/45 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm hover:shadow-xl hover:bg-white/65 transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3.5">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:scale-110 transition-transform">
                        <Building2 className="w-7 h-7" />
                      </div>
                      <h4 className="font-extrabold text-2xl mb-3 text-slate-900 group-hover:text-indigo-600 transition-colors font-display">
                        Restaurant
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed mb-4">
                        Donate surplus inventory instantly. Track your environmental impact and waste reduction metrics.
                      </p>
                    </div>
                    <span className="inline-flex items-center text-indigo-600 font-bold text-sm">
                      Get Started <ArrowRight className="w-4 h-4 ml-1" />
                    </span>
                  </div>

                  {/* Delivery Partner card */}
                  <div
                    id="role-card-delivery"
                    onClick={() => selectRoleCard('delivery')}
                    className="group bg-white/45 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm hover:shadow-xl hover:bg-white/65 transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3.5">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                        <Truck className="w-7 h-7" />
                      </div>
                      <h4 className="font-extrabold text-2xl mb-3 text-slate-900 group-hover:text-indigo-600 transition-colors font-display">
                        Delivery Partner
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed mb-4">
                        Rescue food in your area. Use smart routes, earn badges, and contribute to a sustainable local community.
                      </p>
                    </div>
                    <span className="inline-flex items-center text-indigo-600 font-bold text-sm">
                      Join the Fleet <ArrowRight className="w-4 h-4 ml-1" />
                    </span>
                  </div>

                  {/* NGO card */}
                  <div
                    id="role-card-ngo"
                    onClick={() => selectRoleCard('ngo')}
                    className="group bg-white/45 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm hover:shadow-xl hover:bg-white/65 transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3.5">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:scale-110 transition-transform">
                        <Users className="w-7 h-7" />
                      </div>
                      <h4 className="font-extrabold text-2xl mb-3 text-slate-900 group-hover:text-indigo-600 transition-colors font-display">
                        NGO Partner
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed mb-4">
                        Receive donation alerts tailored to your capacity. Manage distribution with real-time tracking.
                      </p>
                    </div>
                    <span className="inline-flex items-center text-indigo-600 font-bold text-sm">
                      Request Access <ArrowRight className="w-4 h-4 ml-1" />
                    </span>
                  </div>
                </div>

                {/* Platform Core Values list */}
                <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 max-w-4xl mx-auto shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="text-center space-y-2">
                    <Clock className="w-8 h-8 text-indigo-600 mx-auto" />
                    <h5 className="font-bold text-sm text-slate-900 font-display">15-Min Claim Dispatches</h5>
                    <p className="text-xs text-slate-400">Automatic priority courier routing eliminates decay times entirely.</p>
                  </div>
                  <div className="text-center space-y-2">
                    <Award className="w-8 h-8 text-indigo-600 mx-auto" />
                    <h5 className="font-bold text-sm text-slate-900 font-display">Durable Proof Logistics</h5>
                    <p className="text-xs text-slate-400">GPS-authenticated handovers maintain complete transparency.</p>
                  </div>
                  <div className="text-center space-y-2">
                    <Sparkles className="w-8 h-8 text-indigo-600 mx-auto" />
                    <h5 className="font-bold text-sm text-slate-900 font-display">Google AI Integration</h5>
                    <p className="text-xs text-slate-400">Active freshness predicting curves and dynamic density maps.</p>
                  </div>
                </div>
              </div>
            )}
          </main>

          {/* Footer bar */}
          <footer className="border-t border-white/40 bg-white/20 backdrop-blur-sm py-6 px-12 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
            <div className="flex gap-12 text-center sm:text-left">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Meals Saved</span>
                <span className="text-lg font-bold text-indigo-600 tracking-tight">1,248,302</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Partners</span>
                <span className="text-lg font-bold text-slate-800 tracking-tight">4,850+</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CO2 Offset</span>
                <span className="text-lg font-bold text-emerald-600 tracking-tight">840 Tons</span>
              </div>
            </div>
            <p className="font-medium text-slate-500 text-center sm:text-right">
            FeedForward © 2026
            </p>
          </footer>
        </div>
      )}
    </div>
  );
}
