import React, { useEffect, useState } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { LanguageProvider } from './context/LanguageContext';
import { cn } from './lib/utils';
import { supabase } from './lib/supabase';

// Components
import Sidebar from './components/Sidebar';
import EmergencyButton from './components/EmergencyButton';
import AIAssistantBot from './components/AIAssistantBot';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import Home from './pages/Home';
import MessageScanner from './pages/MessageScanner';
import QRValidator from './pages/QRValidator';
import AudioDetector from './pages/AudioDetector';
import DoctorVerify from './pages/DoctorVerify';
import ReportScam from './pages/ReportScam';
import UniversalScanner from './pages/UniversalScanner';
import WebIntelligence from './pages/WebIntelligence';
import Auth from './pages/Auth';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then((res) => {
      setSession(res.data?.session ?? null);
      setLoading(false);
    }).catch(err => {
      console.error('Auth session error:', err);
      setLoading(false);
    });

    const { data: authData } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      if (authData?.subscription) {
        authData.subscription.unsubscribe();
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary-cyan/30 border-t-primary-cyan rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/auth';

  return (
    <LanguageProvider>
      <div className="min-h-screen bg-background text-white selection:bg-primary-cyan/30 flex">
        {!isAuthPage && <Sidebar />}
        <main className={cn("flex-1 transition-all duration-300", !isAuthPage && "lg:ml-[var(--sidebar-width)]")}>
          <div className={cn("container mx-auto px-4 py-8 pb-24 lg:pt-12", isAuthPage && "p-0 max-w-none")}>
            <ErrorBoundary>
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
                <Route path="/" element={<Navigate to="/home" replace />} />
                <Route path="/ai-scanner" element={<ProtectedRoute><UniversalScanner /></ProtectedRoute>} />
                <Route path="/web-intelligence" element={<ProtectedRoute><WebIntelligence /></ProtectedRoute>} />
                <Route path="/scanner" element={<ProtectedRoute><MessageScanner /></ProtectedRoute>} />
                <Route path="/qr-validator" element={<ProtectedRoute><QRValidator /></ProtectedRoute>} />
                <Route path="/audio-detector" element={<ProtectedRoute><AudioDetector /></ProtectedRoute>} />
                <Route path="/doctor-verify" element={<ProtectedRoute><DoctorVerify /></ProtectedRoute>} />
                <Route path="/report" element={<ProtectedRoute><ReportScam /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ErrorBoundary>
          </div>
        </main>
        {!isAuthPage && <EmergencyButton />}
        {!isAuthPage && <AIAssistantBot />}
        <Toaster 
          position="top-center"
          toastOptions={{
            style: {
              background: '#12121A',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.1)',
            },
          }}
        />
      </div>
    </LanguageProvider>
  );
}
