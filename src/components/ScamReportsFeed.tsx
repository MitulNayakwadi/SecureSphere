import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import RiskBadge from './RiskBadge';
import { Database, AlertTriangle } from 'lucide-react';

interface ScamReport {
  id: string;
  scam_type: string;
  state: string;
  description: string;
  created_at: string;
  risk_level?: string;
}

export default function ScamReportsFeed() {
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = async () => {
    setError(null);
    try {
      const { data, error } = await supabase
        .from('scam_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setReports(data || []);
    } catch (err: any) {
      console.error('Failed to fetch reports:', err);
      setError(err.message || 'Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
    const interval = setInterval(fetchReports, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={`skeleton-${i}`} className="h-16 bg-white/5 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    const isTableMissing = error.includes('scam_reports') || error.includes('schema cache');
    const isNetworkError = error.toLowerCase().includes('network error');
    
    return (
      <div className="p-8 glass-card border-warning-yellow/20 text-center space-y-6">
        <div className="inline-flex p-3 rounded-xl bg-warning-yellow/10 border border-warning-yellow/20">
          <Database className="w-6 h-6 text-warning-yellow" />
        </div>
        <div className="space-y-2">
          <p className="text-warning-yellow font-bold">
            {isNetworkError ? "Connection Error" : "Database Setup Required"}
          </p>
          <p className="text-white/60 text-sm max-w-sm mx-auto">
            {isNetworkError 
              ? "The server could not be reached. Please check if the backend is running."
              : isTableMissing 
                ? "The database tables haven't been created yet. Live reports will be available once setup is complete."
                : error}
          </p>
        </div>
        <div className="flex items-center justify-center space-x-4">
          <button 
            onClick={() => {
              setLoading(true);
              fetchReports();
            }}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="text-center py-12 glass-card">
        <p className="text-white/50">No reports yet. Be the first to report.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((report, i) => (
        <div key={`${report.id}-${i}`} className="glass-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-white/10 transition-colors">
          <div className="flex items-center space-x-4">
            <div className="px-3 py-1 bg-white/5 rounded-lg text-xs font-bold text-white/70 border border-white/10 uppercase">
              {report.scam_type}
            </div>
            <div className="text-sm font-medium text-white/90">
              {report.state}
            </div>
          </div>
          
          <div className="flex-1 text-sm text-white/60 truncate max-w-md">
            {report.description}
          </div>

          <div className="text-xs text-white/40 whitespace-nowrap">
            {(() => {
              try {
                return formatDistanceToNow(new Date(report.created_at), { addSuffix: true });
              } catch (e) {
                return 'recently';
              }
            })()}
          </div>
        </div>
      ))}
    </div>
  );
}
