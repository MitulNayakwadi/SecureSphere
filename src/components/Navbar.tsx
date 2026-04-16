import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { ShieldCheck, Menu, X, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../lib/utils';

export default function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const navLinks = [
    { path: '/', label: t('home') },
    { path: '/ai-scanner', label: 'AI Scanner' },
    { path: '/scanner', label: t('scanMessage') },
    { path: '/qr-validator', label: t('qrValidator') },
    { path: '/audio-detector', label: t('audioDetector') },
    { path: '/doctor-verify', label: t('doctorVerify') },
    { path: '/report', label: t('reportScam') },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-white/5">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 group">
            <ShieldCheck className="w-8 h-8 text-primary-cyan group-hover:scale-110 transition-transform" />
            <span className="text-xl font-heading font-bold text-primary-cyan">SecureSphere</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center space-x-8 overflow-x-auto scrollbar-none px-4">
            {navLinks.map((link) => (
              <NavLink
                key={`nav-desktop-${link.path}`}
                to={link.path}
                className={({ isActive }) =>
                  cn(
                    "text-sm font-medium transition-colors hover:text-primary-cyan",
                    isActive ? "text-primary-cyan" : "text-white/70"
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:border-primary-cyan/50 transition-colors text-xs font-bold"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'EN / हिंदी' : 'हिंदी / EN'}</span>
            </button>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 text-white/70 hover:text-white"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {isOpen && (
        <div className="lg:hidden bg-background border-b border-white/5 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="px-4 py-6 space-y-4">
            {navLinks.map((link) => (
              <NavLink
                key={`nav-mobile-${link.path}`}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "block text-lg font-medium transition-colors",
                    isActive ? "text-primary-cyan" : "text-white/70"
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
