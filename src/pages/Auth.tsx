import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import {
  Shield,
  Mail,
  Lock,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  Search,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const Auth = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [loading, setLoading] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    // Check session on mount
    supabase.auth.getSession().then((res) => {
      if (res.data?.session) navigate('/home');
    }).catch(err => {
      console.error('Auth page session error:', err);
    });

    // Entry animation
    setTimeout(() => {
      setMounted(true);
      setFormVisible(true);
    }, 50);
  }, [navigate]);

  const triggerShake = () => {
    setShaking(true);
    setTimeout(() => setShaking(false), 400);
  };

  const switchTab = (tab: 'login' | 'signup') => {
    if (tab === activeTab) return;
    setFormVisible(false);
    setTimeout(() => {
      setActiveTab(tab);
      setFormVisible(true);
      setShowPassword(false);
      setShowConfirmPassword(false);
    }, 150);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) {
      toast.error('Please fill in all fields');
      triggerShake();
      return;
    }
    if (!loginForm.email.includes('@')) {
      toast.error('Please enter a valid email');
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginForm.email,
        password: loginForm.password
      });

      if (error) {
        if (error.message === 'Invalid login credentials') {
          toast.error('Wrong email or password');
        } else if (error.message.includes('Email not confirmed')) {
          toast.error('Please confirm your email first. Check your inbox or disable "Confirm email" in Supabase settings.', { duration: 6000 });
        } else {
          toast.error(error.message);
        }
        triggerShake();
        setLoading(false);
      } else {
        toast.success('Welcome back! 🛡️');
        navigate('/home');
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
      triggerShake();
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, email, password, confirmPassword } = signupForm;

    if (!name || !email || !password || !confirmPassword) {
      toast.error('Please fill in all fields');
      triggerShake();
      return;
    }
    if (name.length < 2) {
      toast.error('Name must be at least 2 characters');
      triggerShake();
      return;
    }
    if (!email.includes('@')) {
      toast.error('Please enter a valid email');
      triggerShake();
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      triggerShake();
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            avatar_url: null
          }
        }
      });

      if (error) {
        toast.error(error.message);
        triggerShake();
        setLoading(false);
      } else {
        if (data.session) {
          // Email confirmation is disabled, user is logged in
          setShowSuccess(true);
          toast.success('Account created! Welcome to SecureSphere 🛡️');
          setTimeout(() => {
            navigate('/home');
          }, 1500);
        } else {
          // Email confirmation is enabled
          toast.success('Signup successful! Please check your email to confirm your account.', { duration: 6000 });
          setLoading(false);
          switchTab('login');
        }
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
      triggerShake();
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/'
        }
      });
      if (error) throw error;
    } catch (err) {
      toast.error('Google sign in failed. Try again.');
    }
  };

  const handleForgotPassword = async () => {
    if (!loginForm.email) {
      toast.error('Enter your email first, then click Forgot Password');
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(loginForm.email, {
        redirectTo: window.location.origin + '/reset-password'
      });
      if (error) throw error;
      toast.success('Password reset link sent to your email!');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const getPasswordStrength = (password: string) => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strengthConfig: Record<number, { label: string; color: string }> = {
    0: { label: '', color: 'transparent' },
    1: { label: 'Weak', color: '#FF4C4C' },
    2: { label: 'Fair', color: '#FF8C00' },
    3: { label: 'Good', color: '#FFD600' },
    4: { label: 'Strong', color: '#00FF88' }
  };

  const strength = getPasswordStrength(signupForm.password);

  return (
    <div className="min-h-screen w-full flex bg-[#0A0A0F] overflow-hidden font-['DM_Sans'] selection:bg-[#00E5FF]/30">
      <style>{`
        @keyframes scan {
          0% { transform: translateY(0); }
          100% { transform: translateY(240px); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0) }
          20% { transform: translateX(-8px) }
          40% { transform: translateX(8px) }
          60% { transform: translateX(-8px) }
          80% { transform: translateX(8px) }
        }
        @keyframes drawCheck {
          to { stroke-dashoffset: 0; }
        }
        @keyframes pulse-dot {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.1); }
        }
        .animate-scan {
          animation: scan 3s ease-in-out infinite;
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
        .dot-pulse {
          animation: pulse-dot 1s infinite ease-in-out;
        }
        .draw-check {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: drawCheck 0.6s ease-out forwards 0.2s;
        }
        .auth-input:focus-within label,
        .auth-input.has-value label {
          transform: translateY(-24px) scale(0.85);
          color: #00E5FF;
        }
        .auth-input label {
          transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
          pointer-events: none;
        }
      `}</style>

      {/* Left Panel */}
      <div className={`hidden md:flex w-[40%] h-screen bg-[#0A0A0F] relative flex-col items-center justify-center p-12 transition-all duration-500 ${mounted ? 'translate-x-0 opacity-100' : '-translate-x-10 opacity-0'}`}>
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#0D0D16] to-transparent pointer-events-none"></div>

        <div className="relative w-64 h-64 mb-12">
          <svg viewBox="0 0 200 200" className="w-full h-full text-[#00E5FF]">
            <path
              d="M100 20 L160 45 C160 45 165 130 100 175 C35 130 40 45 40 45 L100 20 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="opacity-20"
            />
            <path
              d="M100 35 L145 55 C145 55 150 120 100 155 C50 120 55 55 55 55 L100 35 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
            <rect x="40" y="20" width="120" height="2" className="animate-scan fill-current opacity-60" fill="url(#scanGradient)" />
            <defs>
              <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="50%" stopColor="#00E5FF" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="text-center space-y-4 relative z-10">
          <h1 className="text-5xl font-['Sora'] font-bold text-[#00E5FF] tracking-tight">SecureSphere</h1>
          <p className="text-lg text-white/60 font-medium">India's Digital Safety Layer</p>

          <div className="pt-8 space-y-4">
            {[
              { icon: Shield, text: "Real-time scam detection" },
              { icon: Search, text: "UPI fraud prevention" },
              { icon: ShieldCheck, text: "Doctor verification" }
            ].map((item, i) => (
              <div key={i} className="flex items-center space-x-3 text-[#A0A0B0] text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]"></div>
                <item.icon className="w-4 h-4 text-[#00E5FF]/40" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className={`flex-1 h-screen bg-[#0D0D16] flex items-center justify-center p-6 transition-all duration-500 delay-100 ${mounted ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'}`}>
        <div className={`w-full max-w-[420px] bg-[#12121A] border border-[#00E5FF]/15 rounded-2xl p-8 lg:p-10 shadow-[0_0_60px_rgba(0,229,255,0.06),0_20px_60px_rgba(0,0,0,0.5)] relative ${shaking ? 'animate-shake' : ''}`}>

          {/* Mobile Logo */}
          <div className="md:hidden flex flex-col items-center mb-8">
            <div className="w-12 h-12 bg-[#00E5FF]/10 rounded-xl flex items-center justify-center mb-3 border border-[#00E5FF]/20">
              <Shield className="w-6 h-6 text-[#00E5FF]" />
            </div>
            <h1 className="text-2xl font-['Sora'] font-bold text-[#00E5FF]">SecureSphere</h1>
          </div>

          <div className="flex flex-col items-center mb-8">
            <div className="px-3 py-1 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/20 text-[#00E5FF] text-[11px] font-bold mb-4 flex items-center space-x-2">
              <Lock className="w-3 h-3" />
              <span>SECURE ACCESS</span>
            </div>
            <h2 className="text-[1.75rem] font-['Sora'] font-bold text-white mb-2">
              {activeTab === 'login' ? 'Welcome back' : 'Join SecureSphere'}
            </h2>
            <p className="text-sm text-[#A0A0B0]">
              {activeTab === 'login' ? 'Sign in to your account' : 'Create your free account'}
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="bg-[#1A1A2E] p-1 rounded-xl flex mb-8 relative">
            <div
              className="absolute top-1 bottom-1 transition-all duration-200 ease-out bg-[#00E5FF] rounded-lg"
              style={{
                left: activeTab === 'login' ? '4px' : 'calc(50% + 0px)',
                width: 'calc(50% - 4px)'
              }}
            ></div>
            <button
              onClick={() => switchTab('login')}
              className={`flex-1 py-2.5 text-sm font-bold relative z-10 transition-colors duration-200 ${activeTab === 'login' ? 'text-black' : 'text-[#A0A0B0]'}`}
            >
              Login
            </button>
            <button
              onClick={() => switchTab('signup')}
              className={`flex-1 py-2.5 text-sm font-bold relative z-10 transition-colors duration-200 ${activeTab === 'signup' ? 'text-black' : 'text-[#A0A0B0]'}`}
            >
              Sign Up
            </button>
          </div>

          <div className={`transition-all duration-200 ${formVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
            {activeTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className={`auth-input relative ${loginForm.email ? 'has-value' : ''}`}>
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#A0A0B0] transition-colors group-focus-within:text-[#00E5FF]" />
                  <label className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-[#A0A0B0]">Email Address</label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    className="w-full h-[52px] bg-[#1A1A2E] border border-white/10 rounded-xl pl-11 pr-4 text-white text-sm focus:border-[#00E5FF] focus:ring-4 focus:ring-[#00E5FF]/10 outline-none transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <div className={`auth-input relative ${loginForm.password ? 'has-value' : ''}`}>
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#A0A0B0]" />
                    <label className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-[#A0A0B0]">Password</label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      className="w-full h-[52px] bg-[#1A1A2E] border border-white/10 rounded-xl pl-11 pr-12 text-white text-sm focus:border-[#00E5FF] focus:ring-4 focus:ring-[#00E5FF]/10 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A0A0B0] hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[12px] text-[#00E5FF] hover:underline font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[52px] bg-[#00E5FF] text-black font-['Sora'] font-bold rounded-xl hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] hover:brightness-110 active:translate-y-0 -translate-y-[1px] disabled:opacity-70 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                >
                  {loading ? (
                    <div className="flex space-x-1.5">
                      <div className="w-2 h-2 bg-black rounded-full dot-pulse [animation-delay:-0.3s]"></div>
                      <div className="w-2 h-2 bg-black rounded-full dot-pulse [animation-delay:-0.15s]"></div>
                      <div className="w-2 h-2 bg-black rounded-full dot-pulse"></div>
                    </div>
                  ) : (
                    <span>Sign In</span>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignup} className="space-y-5">
                <div className={`auth-input relative ${signupForm.name ? 'has-value' : ''}`}>
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#A0A0B0]" />
                  <label className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-[#A0A0B0]">Full Name</label>
                  <input
                    type="text"
                    autoComplete="name"
                    value={signupForm.name}
                    onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                    className="w-full h-[52px] bg-[#1A1A2E] border border-white/10 rounded-xl pl-11 pr-4 text-white text-sm focus:border-[#00E5FF] focus:ring-4 focus:ring-[#00E5FF]/10 outline-none transition-all"
                  />
                </div>

                <div className={`auth-input relative ${signupForm.email ? 'has-value' : ''}`}>
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#A0A0B0]" />
                  <label className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-[#A0A0B0]">Email Address</label>
                  <input
                    type="email"
                    value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                    className="w-full h-[52px] bg-[#1A1A2E] border border-white/10 rounded-xl pl-11 pr-4 text-white text-sm focus:border-[#00E5FF] focus:ring-4 focus:ring-[#00E5FF]/10 outline-none transition-all"
                  />
                </div>

                <div className="space-y-3">
                  <div className={`auth-input relative ${signupForm.password ? 'has-value' : ''}`}>
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#A0A0B0]" />
                    <label className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-[#A0A0B0]">Password</label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={signupForm.password}
                      onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                      className="w-full h-[52px] bg-[#1A1A2E] border border-white/10 rounded-xl pl-11 pr-12 text-white text-sm focus:border-[#00E5FF] focus:ring-4 focus:ring-[#00E5FF]/10 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A0A0B0] hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                    </button>
                  </div>

                  {signupForm.password && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex space-x-1">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className="w-8 h-1 rounded-full transition-all duration-300"
                              style={{ backgroundColor: i <= strength ? strengthConfig[strength].color : 'rgba(255,255,255,0.06)' }}
                            ></div>
                          ))}
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: strengthConfig[strength].color }}>
                          {strengthConfig[strength].label}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className={`auth-input relative ${signupForm.confirmPassword ? 'has-value' : ''}`}>
                  <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#A0A0B0]" />
                  <label className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-[#A0A0B0]">Confirm Password</label>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={signupForm.confirmPassword}
                    onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                    className="w-full h-[52px] bg-[#1A1A2E] border border-white/10 rounded-xl pl-11 pr-12 text-white text-sm focus:border-[#00E5FF] focus:ring-4 focus:ring-[#00E5FF]/10 outline-none transition-all"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                    {signupForm.password && signupForm.confirmPassword && signupForm.password === signupForm.confirmPassword && (
                      <CheckCircle2 className="w-4 h-4 text-[#00FF88]" />
                    )}
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="text-[#A0A0B0] hover:text-white transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[52px] bg-[#00E5FF] text-black font-['Sora'] font-bold rounded-xl hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] hover:brightness-110 active:translate-y-0 -translate-y-[1px] disabled:opacity-70 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                >
                  {loading ? (
                    <div className="flex space-x-1.5">
                      <div className="w-2 h-2 bg-black rounded-full dot-pulse [animation-delay:-0.3s]"></div>
                      <div className="w-2 h-2 bg-black rounded-full dot-pulse [animation-delay:-0.15s]"></div>
                      <div className="w-2 h-2 bg-black rounded-full dot-pulse"></div>
                    </div>
                  ) : (
                    <span>Create Account</span>
                  )}
                </button>
              </form>
            )}

            <div className="my-8 flex items-center space-x-4">
              <div className="flex-1 h-[1px] bg-white/5"></div>
              <span className="text-[12px] text-[#555570] font-medium uppercase tracking-widest">or continue with</span>
              <div className="flex-1 h-[1px] bg-white/5"></div>
            </div>

            <button
              onClick={handleGoogleAuth}
              className="w-full h-[48px] bg-transparent border border-white/10 rounded-xl text-white text-sm font-medium hover:bg-white/[0.04] hover:border-white/20 transition-all flex items-center justify-center space-x-3"
            >
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4" />
                <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853" />
                <path d="M3.964 10.706A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05" />
                <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.962L3.964 7.294C4.672 5.167 6.656 3.58 9 3.58z" fill="#EA4335" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="mt-8 text-center">
              <p className="text-[13px] text-[#A0A0B0]">
                {activeTab === 'login' ? (
                  <>Don't have an account? <span onClick={() => switchTab('signup')} className="text-[#00E5FF] cursor-pointer font-bold hover:underline">Sign up</span></>
                ) : (
                  <>Already have an account? <span onClick={() => switchTab('login')} className="text-[#00E5FF] cursor-pointer font-bold hover:underline">Log in</span></>
                )}
              </p>
            </div>
          </div>

          {/* Success Overlay */}
          {showSuccess && (
            <div className="absolute inset-0 bg-[#12121A] rounded-2xl flex flex-col items-center justify-center p-10 z-50 animate-in fade-in duration-300">
              <div className="w-20 h-20 rounded-full border-4 border-[#00FF88]/20 flex items-center justify-center mb-6">
                <svg viewBox="0 0 52 52" className="w-12 h-12 text-[#00FF88]">
                  <path
                    className="draw-check"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.1 27.2l7.1 7.2 16.7-16.8"
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-['Sora'] font-bold text-white mb-2">Account Created!</h3>
              <p className="text-[#A0A0B0] text-center">Redirecting you to the dashboard...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
