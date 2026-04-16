import React, { useState } from 'react';
import { Phone, X, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';

export default function EmergencyButton() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-12 h-12 lg:w-14 lg:h-14 bg-danger-red rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform group"
      >
        <div className="absolute inset-0 rounded-full bg-danger-red animate-ping opacity-20"></div>
        <Phone className="w-5 h-5 lg:w-6 lg:h-6" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md glass-card p-8 text-center"
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute top-4 right-4 p-2 text-white/50 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-16 h-16 bg-danger-red/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Phone className="w-8 h-8 text-danger-red" />
              </div>

              <h2 className="text-2xl font-heading font-bold mb-2">{t('emergencyTitle')}</h2>
              <p className="text-white/70 mb-8">{t('emergencySub')}</p>

              <a
                href="tel:1930"
                className="block w-full py-4 bg-danger-red text-white text-3xl font-bold rounded-xl mb-6 hover:shadow-[0_0_20px_rgba(255,76,76,0.4)] transition-shadow"
              >
                1930
              </a>

              <div className="space-y-4 text-sm">
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center space-x-2 text-primary-cyan hover:underline"
                >
                  <span>cybercrime.gov.in</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <p className="text-white/40 italic">{t('emergencyNote')}</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
