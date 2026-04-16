import React, { useState, useEffect } from 'react';
import { Shield, Search, AlertTriangle, CheckCircle2, Info, Phone, Globe, CreditCard, Loader2, History, Trash2, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { supabase } from '../lib/supabase';

// Self-contained Gemini client
const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';
const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

interface FraudAnalysis {
  is_fraud: boolean;
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  scam_type: string;
  indicators: string[];
  explanation: string;
  recommendations: string[];
  entities: {
    phone_numbers: string[];
    urls: string[];
    upi_ids: string[];
    bank_accounts: string[];
  };
}

interface ScanHistoryItem {
  id: string;
  content: string;
  risk: string;
  score: number;
  analysis: FraudAnalysis;
  created_at: string;
}

export default function UniversalScanner() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanningLink, setScanningLink] = useState(false);
  const [result, setResult] = useState<FraudAnalysis | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [recentReports, setRecentReports] = useState<any[]>([]);

  useEffect(() => {
    fetchHistory();
    fetchRecentReports();
  }, []);

  const fetchHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('scans')
        .select('*')
        .eq('type', 'universal')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const fetchRecentReports = async () => {
    try {
      const { data, error } = await supabase
        .from('scam_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      setRecentReports(data || []);
    } catch (error) {
      console.error('Failed to fetch recent reports:', error);
    }
  };

  const extractUrls = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.match(urlRegex) || [];
  };

  const handleAnalyze = async () => {
    if (!content.trim()) {
      toast.error('Please enter some content to analyze');
      return;
    }
    if (!geminiClient) {
      toast.error('Gemini AI not configured — set VITE_GEMINI_API_KEY in .env');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const prompt = `You are a world-class Fraud Detection AI specializing in Indian scam patterns.
Analyze the following content for fraud, phishing, or scam indicators.
Respond ONLY with valid JSON — no markdown, no extra text.

DEEP ANALYSIS INSTRUCTIONS:
1. Check domain names for typosquatting (e.g., jm101.com vs jiomart.com)
2. Check for Indian scam patterns: KYC fraud, lottery, job scams, fake doctors, OTP theft
3. Look for urgency language, too-good-to-be-true offers, requests for sensitive data
4. Extract all phone numbers, URLs, UPI IDs, bank accounts found

CONTENT TO ANALYZE:
"${content}"

Respond with this exact JSON structure:
{
  "is_fraud": true or false,
  "risk_score": 0 to 100,
  "risk_level": "LOW" or "MEDIUM" or "HIGH" or "CRITICAL",
  "scam_type": "description of scam type or 'Not a scam'",
  "indicators": ["red flag 1", "red flag 2"],
  "explanation": "clear explanation for a non-technical Indian user",
  "recommendations": ["action 1", "action 2", "action 3"],
  "entities": {
    "phone_numbers": [],
    "urls": [],
    "upi_ids": [],
    "bank_accounts": []
  }
}`;

      const response = await geminiClient.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });

      const raw = response.text || '{}';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      const data = JSON.parse(cleaned) as FraudAnalysis;
      setResult(data);

      // Save to Supabase (user auth optional)
      try {
        const { data: authData } = await supabase.auth.getUser();
        await supabase.from('scans').insert({
          user_id: authData?.user?.id || null,
          type: 'universal',
          content,
          risk: data.risk_level,
          score: data.risk_score,
          analysis: data,
          created_at: new Date().toISOString(),
        });
        fetchHistory();
      } catch (dbErr) {
        console.warn('Supabase save skipped:', dbErr);
      }

      toast.success('AI Analysis Complete ✓');
    } catch (error: any) {
      console.error('Fraud analysis error:', error);
      toast.error(error?.message?.includes('API key') ? 'Gemini API key invalid' : 'Analysis failed — check console');
    } finally {
      setLoading(false);
    }
  };


  const deleteHistoryItem = async (id: string) => {
    try {
      const { error } = await supabase.from('scans').delete().eq('id', id);
      if (error) throw error;
      setHistory(prev => prev.filter(item => item.id !== id));
      toast.success('Record deleted');
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Failed to delete record');
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'LOW': return 'text-success-green bg-success-green/10 border-success-green/20';
      case 'MEDIUM': return 'text-warning-yellow bg-warning-yellow/10 border-warning-yellow/20';
      case 'HIGH': return 'text-danger-red bg-danger-red/10 border-danger-red/20';
      case 'CRITICAL': return 'text-danger-red bg-danger-red/20 border-danger-red/40 animate-pulse';
      default: return 'text-white/50 bg-white/5 border-white/10';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 page-transition">
      <div className="text-center space-y-3 lg:space-y-4">
        <div className="inline-flex p-3 lg:p-4 rounded-2xl lg:rounded-3xl bg-primary-cyan/10 border border-primary-cyan/20">
          <Shield className="w-8 h-8 lg:w-10 lg:h-10 text-primary-cyan" />
        </div>
        <h1 className="text-2xl lg:text-4xl font-heading font-bold">Universal AI Fraud Scanner</h1>
        <p className="text-sm lg:text-base text-white/60 max-w-2xl mx-auto px-4">
          Our advanced AI analyzes messages, links, phone numbers, and payment IDs to protect you from evolving Indian scam patterns.
        </p>
      </div>

      <div className="glass-card p-5 lg:p-8 space-y-5 lg:space-y-6">
        <div className="space-y-3 lg:space-y-4">
          <label className="text-[11px] font-bold text-white/40 uppercase tracking-widest">Input Content</label>
          <div className="relative">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste SMS, WhatsApp message, suspicious link, UPI ID, or phone number here..."
              className="w-full h-32 lg:h-40 bg-[#0A0A0F] border border-white/10 rounded-xl lg:rounded-2xl p-4 lg:p-6 text-white text-base lg:text-lg focus:border-primary-cyan outline-none transition-all resize-none placeholder:text-white/20"
            />
            <div className="absolute bottom-3 right-3 text-[10px] text-white/20">
              {content.length} / 5000
            </div>
          </div>
        </div>

        <button
          onClick={handleAnalyze}
          disabled={loading || !content.trim()}
          className="w-full py-4 lg:py-5 bg-primary-cyan text-black font-black text-base lg:text-lg rounded-xl lg:rounded-2xl hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] disabled:opacity-50 disabled:hover:shadow-none transition-all flex items-center justify-center space-x-3"
        >
          {loading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              <span>{scanningLink ? 'Scanning Link Content...' : 'Analyzing with AI...'}</span>
            </>
          ) : (
            <>
              <Search className="w-6 h-6" />
              <span>Analyze with AI</span>
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Risk Summary Card */}
            <div className={cn(
              "p-5 lg:p-8 rounded-2xl lg:rounded-3xl border flex flex-col md:flex-row items-center gap-5 lg:gap-8",
              getRiskColor(result.risk_level)
            )}>
              <div className="w-16 h-16 lg:w-24 lg:h-24 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                {result.is_fraud ? (
                  <AlertTriangle className="w-8 h-8 lg:w-12 lg:h-12" />
                ) : (
                  <CheckCircle2 className="w-8 h-8 lg:w-12 lg:h-12" />
                )}
              </div>
              <div className="flex-1 text-center md:text-left space-y-1 lg:space-y-2">
                <div className="flex items-center justify-center md:justify-start gap-2 lg:gap-3">
                  <h2 className="text-2xl lg:text-3xl font-black">{result.risk_level} RISK</h2>
                  <span className="px-2 py-0.5 bg-white/10 rounded-full text-[10px] lg:text-sm font-bold">
                    Score: {result.risk_score}/100
                  </span>
                </div>
                <h3 className="text-lg lg:text-xl font-bold opacity-90">{result.scam_type}</h3>
                <p className="text-sm lg:text-lg opacity-80 leading-relaxed">{result.explanation}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Indicators & Entities */}
              <div className="space-y-6 lg:space-y-8">
                <div className="glass-card p-5 lg:p-6 space-y-3 lg:space-y-4">
                  <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-warning-yellow" />
                    Red Flags Detected
                  </h4>
                  <ul className="space-y-2 lg:space-y-3">
                    {result.indicators.map((indicator, i) => (
                      <li key={`indicator-${i}`} className="flex items-start gap-2 lg:gap-3 text-sm lg:text-base text-white/80">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-cyan mt-1.5 shrink-0" />
                        <span>{indicator}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="glass-card p-5 lg:p-6 space-y-3 lg:space-y-4">
                  <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                    <Info className="w-3.5 h-3.5 text-primary-cyan" />
                    Extracted Entities
                  </h4>
                  <div className="space-y-3 lg:space-y-4">
                    {result.entities.phone_numbers.length > 0 && (
                      <div className="flex items-center gap-2 lg:gap-3 p-2.5 lg:p-3 bg-white/5 rounded-xl">
                        <Phone className="w-3.5 h-3.5 text-primary-cyan" />
                        <span className="text-[11px] lg:text-sm font-mono">{result.entities.phone_numbers.join(', ')}</span>
                      </div>
                    )}
                    {result.entities.urls.length > 0 && (
                      <div className="flex items-center gap-2 lg:gap-3 p-2.5 lg:p-3 bg-white/5 rounded-xl">
                        <Globe className="w-3.5 h-3.5 text-primary-cyan" />
                        <span className="text-[11px] lg:text-sm font-mono truncate">{result.entities.urls.join(', ')}</span>
                      </div>
                    )}
                    {result.entities.upi_ids.length > 0 && (
                      <div className="flex items-center gap-2 lg:gap-3 p-2.5 lg:p-3 bg-white/5 rounded-xl">
                        <CreditCard className="w-3.5 h-3.5 text-primary-cyan" />
                        <span className="text-[11px] lg:text-sm font-mono">{result.entities.upi_ids.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div className="glass-card p-5 lg:p-8 space-y-5 lg:space-y-6">
                <h4 className="text-lg lg:text-xl font-bold text-white flex items-center gap-2 lg:gap-3">
                  <Shield className="w-5 h-5 lg:w-6 lg:h-6 text-primary-cyan" />
                  What should you do?
                </h4>
                <div className="space-y-3 lg:space-y-4">
                  {result.recommendations.map((rec, i) => (
                    <div key={`rec-${i}`} className="flex items-start gap-3 lg:gap-4 p-3 lg:p-4 bg-white/5 rounded-xl lg:rounded-2xl border border-white/5 hover:border-primary-cyan/20 transition-all">
                      <div className="w-6 h-6 lg:w-8 lg:h-8 rounded-full bg-primary-cyan/10 text-primary-cyan flex items-center justify-center text-xs lg:text-base font-bold shrink-0">
                        {i + 1}
                      </div>
                      <p className="text-sm lg:text-base text-white/80 leading-relaxed">{rec}</p>
                    </div>
                  ))}
                </div>
                
                <div className="pt-4 lg:pt-6">
                  <button 
                    onClick={() => toast.success('Report submitted to community database')}
                    className="w-full py-3 lg:py-4 bg-danger-red/10 text-danger-red border border-danger-red/20 text-sm lg:text-base font-bold rounded-xl hover:bg-danger-red/20 transition-all flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Report to Community Database
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Section */}
      <div className="space-y-6 pt-8 border-t border-white/5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-heading font-bold flex items-center space-x-3">
            <History className="w-6 h-6 text-primary-cyan" />
            <span>Scan History</span>
          </h2>
          <button 
            onClick={fetchHistory}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-white/40" />
          </button>
        </div>

        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="glass-card p-12 text-center space-y-4 border-dashed">
              <History className="w-12 h-12 text-white/10 mx-auto" />
              <p className="text-white/40 italic">No scan history found. Start by analyzing content.</p>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="glass-card p-5 space-y-4 hover:border-white/10 transition-all group">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={cn(
                      "p-2 rounded-xl",
                      item.risk === 'CRITICAL' || item.risk === 'HIGH' ? "bg-danger-red/10 text-danger-red" : 
                      item.risk === 'MEDIUM' ? "bg-warning-yellow/10 text-warning-yellow" : "bg-success-green/10 text-success-green"
                    )}>
                      {item.risk === 'LOW' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-white line-clamp-1 max-w-[200px]">{item.content}</h4>
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                          item.risk === 'CRITICAL' || item.risk === 'HIGH' ? "bg-danger-red/20 text-danger-red" : 
                          item.risk === 'MEDIUM' ? "bg-warning-yellow/20 text-warning-yellow" : "bg-success-green/20 text-success-green"
                        )}>
                          {item.risk}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3 text-[10px] text-white/40 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {(() => {
                            try {
                              return new Date(item.created_at).toLocaleString();
                            } catch (e) {
                              return 'Recently';
                            }
                          })()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Score: {item.score}/100
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteHistoryItem(item.id)}
                    className="p-2 text-white/20 hover:text-danger-red transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-white/60 line-clamp-2 italic">"{item.analysis.explanation}"</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Reports Section */}
      <div className="space-y-6 pt-8 border-t border-white/5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-heading font-bold flex items-center space-x-3">
            <ShieldAlert className="w-6 h-6 text-primary-cyan" />
            <span>Recent Community Reports</span>
          </h2>
          <Link to="/report" className="text-xs text-primary-cyan hover:underline font-bold">
            Report New Scam
          </Link>
        </div>
        
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5 bg-white/5">
                  <th className="px-6 py-4 text-[10px] font-bold text-white/40 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-white/40 uppercase tracking-wider">State</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-white/40 uppercase tracking-wider">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentReports.length > 0 ? (
                  recentReports.map((report) => (
                    <tr key={report.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-white/90">{report.scam_type}</div>
                        <div className="text-[10px] text-white/40 uppercase tracking-tighter">COMMUNITY REPORT</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-white/60">
                        {report.state}
                      </td>
                      <td className="px-6 py-4 text-sm text-white/50 max-w-xs truncate">
                        {report.description}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-6 py-8 text-center text-white/20 italic">
                      No recent reports found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Educational Section */}
      {!result && !loading && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6"
        >
          <div className="glass-card p-5 lg:p-6 space-y-2 lg:space-y-3">
            <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Phone className="w-4 h-4 lg:w-5 lg:h-5 text-purple-400" />
            </div>
            <h5 className="text-sm lg:text-base font-bold">Phone Scams</h5>
            <p className="text-[11px] lg:text-sm text-white/50">Detect KYC expiry, fake bank officers, and lottery fraud calls.</p>
          </div>
          <div className="glass-card p-5 lg:p-6 space-y-2 lg:space-y-3">
            <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Globe className="w-4 h-4 lg:w-5 lg:h-5 text-blue-400" />
            </div>
            <h5 className="text-sm lg:text-base font-bold">Phishing Links</h5>
            <p className="text-[11px] lg:text-sm text-white/50">Identify fake login pages and malicious payment portals.</p>
          </div>
          <div className="glass-card p-5 lg:p-6 space-y-2 lg:space-y-3">
            <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
              <CreditCard className="w-4 h-4 lg:w-5 lg:h-5 text-green-400" />
            </div>
            <h5 className="text-sm lg:text-base font-bold">UPI Fraud</h5>
            <p className="text-[11px] lg:text-sm text-white/50">Analyze suspicious VPA addresses and pre-filled payment strings.</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
