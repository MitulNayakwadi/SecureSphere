import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { ShieldCheck, Menu, X, Globe, Home, Shield, MessageSquare, QrCode, Mic, Stethoscope, AlertTriangle, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function Sidebar() {
  const { language, setLanguage, t } = useLanguage();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const navigate = useNavigate();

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

  const navLinks = [
    { path: '/', label: t('home'), icon: Home },
    { path: '/ai-scanner', label: 'AI Scanner', icon: Shield },
    { path: '/web-intelligence', label: 'Web Intelligence', icon: Globe },
    { path: '/scanner', label: t('scanMessage'), icon: MessageSquare },
    { path: '/qr-validator', label: t('qrValidator'), icon: QrCode },
    { path: '/audio-detector', label: t('audioDetector'), icon: Mic },
    { path: '/doctor-verify', label: t('doctorVerify'), icon: Stethoscope },
    { path: '/report', label: t('reportScam'), icon: AlertTriangle },
  ];

  const toggleSidebar = () => setIsCollapsed(!isCollapsed);
  const toggleMobile = () => setIsMobileOpen(!isMobileOpen);

  return (
    <>
      <style>{`
        :root {
          --sidebar-width: ${isMobileOpen ? '0px' : (isCollapsed ? '80px' : '280px')};
        }
      `}</style>
      {/* Mobile Toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-[60] flex items-center space-x-4">
        <button
          onClick={toggleMobile}
          className="p-3 rounded-xl bg-background/80 backdrop-blur-md border border-white/10 text-white shadow-xl"
        >
          {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Desktop */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? '80px' : '280px' }}
        className={cn(
          "fixed top-0 left-0 h-full z-50 bg-[#0A0A0F] border-r border-white/5 hidden lg:flex flex-col transition-all duration-300",
          isCollapsed ? "items-center" : "items-stretch"
        )}
      >
        {/* Logo Area */}
        <div className={cn(
          "p-6 flex items-center",
          isCollapsed ? "justify-center" : "justify-between"
        )}>
          {!isCollapsed && (
            <Link to="/" className="flex items-center space-x-3 group">
              <ShieldCheck className="w-8 h-8 text-primary-cyan group-hover:scale-110 transition-transform" />
              <span className="text-xl font-heading font-bold text-primary-cyan">SecureSphere</span>
            </Link>
          )}
          {isCollapsed && (
            <ShieldCheck className="w-8 h-8 text-primary-cyan" />
          )}
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors ml-2"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navLinks.map((link) => (
            <NavLink
              key={`desktop-${link.path}`}
              to={link.path}
              className={({ isActive }) =>
                cn(
                  "flex items-center space-x-3 px-4 py-2.5 rounded-xl transition-all group",
                  isActive
                    ? "bg-primary-cyan/10 text-primary-cyan border border-primary-cyan/20"
                    : "text-white/50 hover:text-white hover:bg-white/5 border border-transparent",
                  isCollapsed && "justify-center px-0"
                )
              }
              title={isCollapsed ? link.label : ''}
            >
              <link.icon className={cn("w-4 h-4 shrink-0", isCollapsed ? "mx-auto" : "")} />
              {!isCollapsed && <span className="font-medium text-sm">{link.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Footer / Settings */}
        <div className="p-4 border-t border-white/5 space-y-4">
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:border-primary-cyan/50 transition-all text-xs font-bold",
              isCollapsed && "justify-center px-0"
            )}
          >
            <Globe className="w-4 h-4" />
            {!isCollapsed && <span>{language === 'en' ? 'EN / हिंदी' : 'हिंदी / EN'}</span>}
          </button>

          <button
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all text-xs font-bold text-red-500",
              isCollapsed && "justify-center px-0"
            )}
          >
            <LogOut className="w-4 h-4" />
            {!isCollapsed && <span>Log Out</span>}
          </button>

          {!isCollapsed && (
            <div className="px-4 py-2 text-[10px] text-white/20 uppercase tracking-widest text-center">
              v1.2.0-beta
            </div>
          )}
        </div>
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={toggleMobile}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 h-full w-[280px] z-[80] bg-[#0A0A0F] border-r border-white/10 lg:hidden flex flex-col"
            >
              <div className="p-6 flex items-center justify-between">
                <Link to="/" onClick={toggleMobile} className="flex items-center space-x-3">
                  <ShieldCheck className="w-8 h-8 text-primary-cyan" />
                  <span className="text-xl font-heading font-bold text-primary-cyan">SecureSphere</span>
                </Link>
                <button onClick={toggleMobile} className="p-2 text-white/40 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="flex-1 px-4 py-6 space-y-2">
                {navLinks.map((link) => (
                  <NavLink
                    key={`mobile-${link.path}`}
                    to={link.path}
                    onClick={toggleMobile}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center space-x-3 px-4 py-3 rounded-xl transition-all",
                        isActive
                          ? "bg-primary-cyan/10 text-primary-cyan border border-primary-cyan/20"
                          : "text-white/50 hover:text-white hover:bg-white/5 border border-transparent"
                      )
                    }
                  >
                    <link.icon className="w-5 h-5" />
                    <span className="text-base font-medium">{link.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="p-6 border-t border-white/5 space-y-4">
                <button
                  onClick={() => {
                    setLanguage(language === 'en' ? 'hi' : 'en');
                    toggleMobile();
                  }}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-4 rounded-xl bg-white/5 border border-white/10 text-sm font-bold"
                >
                  <Globe className="w-5 h-5" />
                  <span>{language === 'en' ? 'Switch to Hindi' : 'Switch to English'}</span>
                </button>

                <button
                  onClick={() => {
                    handleLogout();
                    toggleMobile();
                  }}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm font-bold text-red-500"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Log Out</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
