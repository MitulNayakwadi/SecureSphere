import React from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, QrCode, Mic, Stethoscope, ArrowRight, Shield } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ScamReportsFeed from '../components/ScamReportsFeed';
import ProfileHeader from '../components/ProfileHeader';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Home() {
  const { t } = useLanguage();

  const features = [
    {
      icon: Shield,
      title: 'Universal AI Scanner',
      desc: 'Our most advanced AI model analyzes any text, link, or phone number for fraud.',
      link: '/ai-scanner',
      color: 'text-primary-cyan',
    },
    {
      icon: MessageSquare,
      title: t('phishingTitle'),
      desc: t('phishingDesc'),
      link: '/scanner',
      color: 'text-primary-cyan',
    },
    {
      icon: QrCode,
      title: t('qrTitle'),
      desc: t('qrDesc'),
      link: '/qr-validator',
      color: 'text-primary-cyan',
    },
    {
      icon: Mic,
      title: t('audioTitle'),
      desc: t('audioDesc'),
      link: '/audio-detector',
      color: 'text-primary-cyan',
    },
    {
      icon: Stethoscope,
      title: t('doctorTitle'),
      desc: t('doctorDesc'),
      link: '/doctor-verify',
      color: 'text-primary-cyan',
    },
  ];

  return (
    <div className="space-y-12 page-transition">
      <ProfileHeader />
      
      {/* Hero Section */}
      <section className="relative py-12 lg:py-20 overflow-hidden rounded-3xl">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-cyan/10 via-background to-purple-500/10 animate-pulse duration-[10s]"></div>
        <div className="relative z-10 text-center max-w-4xl mx-auto px-4">
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-3xl md:text-6xl font-heading font-bold mb-4 lg:mb-6 leading-tight"
          >
            {t('heroTitle')}
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-base lg:text-xl text-white/70 mb-8 lg:mb-10"
          >
            {t('heroSub')}
          </motion.p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/ai-scanner"
              className="w-full sm:w-auto px-8 py-4 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] transition-all flex items-center justify-center space-x-2"
            >
              <span>{t('startScanning')}</span>
            </Link>
            <Link
              to="/report"
              className="w-full sm:w-auto px-8 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-xl hover:bg-white/10 transition-all"
            >
              {t('reportA')}
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 pt-12 border-t border-white/5">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-cyan mb-1">900M+</div>
              <div className="text-xs text-white/40 uppercase tracking-widest">{t('stats1')}</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-cyan mb-1">4</div>
              <div className="text-xs text-white/40 uppercase tracking-widest">{t('stats2')}</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-cyan mb-1">24/7</div>
              <div className="text-xs text-white/40 uppercase tracking-widest">{t('stats3')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feature, i) => (
            <Link
              key={`feature-${feature.link}-${i}`}
              to={feature.link}
              className="glass-card p-5 lg:p-8 group hover:border-primary-cyan/30 transition-all"
            >
              <div className="flex items-start justify-between mb-4 lg:mb-6">
                <div className={`p-3 lg:p-4 rounded-2xl bg-white/5 border border-white/5 group-hover:border-primary-cyan/20 transition-colors`}>
                  <feature.icon className={`w-6 h-6 lg:w-8 lg:h-8 ${feature.color}`} />
                </div>
                <ArrowRight className="w-5 h-5 lg:w-6 lg:h-6 text-white/20 group-hover:text-primary-cyan group-hover:translate-x-1 transition-all" />
              </div>
              <h3 className="text-xl lg:text-2xl font-heading font-bold mb-2 lg:mb-3">{feature.title}</h3>
              <p className="text-sm lg:text-base text-white/60 leading-relaxed">{feature.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Live Feed */}
      <section className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-2.5 h-2.5 bg-danger-red rounded-full animate-pulse"></div>
            <h2 className="text-2xl font-heading font-bold">{t('liveReports')}</h2>
          </div>
          <Link to="/report" className="text-sm text-primary-cyan hover:underline">
            View all reports
          </Link>
        </div>
        <ScamReportsFeed />
      </section>
    </div>
  );
}
