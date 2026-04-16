import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { User, LogOut, Shield } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function ProfileHeader() {
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then((res) => {
      setUser(res.data?.user ?? null);
    }).catch(err => {
      console.error('Profile header user error:', err);
    });

    const { data: authData } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      if (authData?.subscription) {
        authData.subscription.unsubscribe();
      }
    };
  }, []);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success('Logged out successfully');
      navigate('/auth');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  if (!user) return null;

  const displayName = user.user_metadata?.full_name || user.email?.split('@')?.[0] || 'User';
  const avatarUrl = user.user_metadata?.avatar_url;

  return (
    <div className="flex items-center justify-between mb-8 p-4 glass-card border-primary-cyan/20">
      <div className="flex items-center space-x-4">
        <div className="relative">
          {avatarUrl ? (
            <img 
              src={avatarUrl} 
              alt={displayName} 
              className="w-12 h-12 rounded-xl border border-primary-cyan/30 object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl border border-primary-cyan/30 bg-primary-cyan/10 flex items-center justify-center">
              <User className="w-6 h-6 text-primary-cyan" />
            </div>
          )}
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-success-green rounded-full border-2 border-[#0A0A0F]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>{displayName}</span>
            <Shield className="w-4 h-4 text-primary-cyan" />
          </h2>
          <p className="text-xs text-white/40 font-mono uppercase tracking-wider">Verified Citizen</p>
        </div>
      </div>

      <button
        onClick={handleLogout}
        className="p-2 rounded-lg bg-white/5 hover:bg-red-500/10 text-white/40 hover:text-red-500 transition-all border border-transparent hover:border-red-500/20"
        title="Logout"
      >
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  );
}
