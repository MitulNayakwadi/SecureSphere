import React, { useState, useEffect } from 'react';
import { Shield, Send, X, AlertCircle, CheckCircle2, ChevronRight, Loader2, Search, History, Trash2, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import toast from 'react-hot-toast';
import RiskBadge from '../components/RiskBadge';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { supabase } from '../lib/supabase';

const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';
const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

interface ScanResult {
  risk: 'SAFE' | 'SUSPICIOUS' | 'DANGER';
  confidence: number;
  reasons: string[];
  suspicious_keywords: string[];
  explanation: string;
  scam_type: string | null;
  recommendations: string[];
  deep_analysis: string;
  legitimacy_status: string;
}

interface ScanHistoryItem {
  id: string;
  content: string;
  risk: string;
  score: number;
  analysis: ScanResult;
  created_at: string;
}

const LANGUAGES = [
  { id: 'English', label: 'English' },
  { id: 'Hindi', label: 'हिंदी (Hindi)' },
  { id: 'Telugu', label: 'తెలుగు (Telugu)' },
  { id: 'Tamil', label: 'தமிழ் (Tamil)' },
  { id: 'Bengali', label: 'বাংলা (Bengali)' },
  { id: 'Marathi', label: 'మరాठी (Marathi)' },
];

export default function MessageScanner() {
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [scanningLink, setScanningLink] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [recentReports, setRecentReports] = useState<any[]>([]);

  useEffect(() => {
    fetchHistory();
    fetchRecentReports();
  }, []);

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

  const fetchHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('scans')
        .select('*')
        .eq('type', 'message')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const extractUrls = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.match(urlRegex) || [];
  };

  const handleScan = async () => {
    if (!message.trim()) { toast.error('Please paste a message first'); return; }
    if (!geminiClient) { toast.error('Gemini AI not configured — add VITE_GEMINI_API_KEY to .env'); return; }

    setLoading(true);
    setResult(null);

    try {
      const prompt = `You are a scam and phishing detection expert for India.
Analyze this message and respond ONLY with valid JSON.

INSTRUCTIONS:
1. Check domain names for typosquatting (e.g., jm101.com vs jiomart.com)
2. Check for Indian scam patterns: KYC, Lottery, Job, Fake Doctor, OTP theft
3. Look for urgency, too-good-to-be-true offers, or requests for sensitive info

Language: ${language}
Message: ${message}

Respond with this exact JSON:
{
  "risk": "SAFE" or "SUSPICIOUS" or "DANGER",
  "confidence": 0 to 100,
  "reasons": ["reason 1", "reason 2"],
  "suspicious_keywords": ["keyword1", "keyword2"],
  "explanation": "plain-language explanation for the user",
  "scam_type": "type of scam or null",
  "recommendations": ["action 1", "action 2"],
  "deep_analysis": "detailed analysis paragraph",
  "legitimacy_status": "one-liner verdict"
}`;

      const response = await geminiClient.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });

      const raw = response.text || '{}';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      const data = JSON.parse(cleaned) as ScanResult;
      setResult(data);

      // Save to Supabase (login not required for scanning)
      try {
        const { data: authData } = await supabase.auth.getUser();
        await supabase.from('scans').insert({
          user_id: authData?.user?.id || null,
          type: 'message',
          content: message,
          risk: data.risk,
          score: data.confidence,
          analysis: data,
          created_at: new Date().toISOString(),
        });
        fetchHistory();
      } catch (dbErr) {
        console.warn('Supabase save skipped:', dbErr);
      }

      toast.success('Analysis complete ✓');
    } catch (error: any) {
      console.error('Scan error:', error);
      toast.error(error?.message?.includes('API key') ? 'Invalid Gemini API key' : 'Failed to analyze message');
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

  const reset = () => {
    setMessage('');
    setResult(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 page-transition">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-primary-cyan/10 border border-primary-cyan/20 mb-4">
          <Shield className="w-8 h-8 text-primary-cyan" />
        </div>
        <h1 className="text-3xl font-heading font-bold">Message Phishing Scanner</h1>
        <p className="text-white/60">Paste any suspicious SMS, WhatsApp or chat message below</p>
      </div>

      <div className="glass-card p-6 space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-white/70">Message Content</label>
            <span className="text-xs text-white/40">{message.length} / 2000</span>
          </div>
          <div className="relative">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste message here..."
              className="w-full h-48 bg-[#1A1A2E] border border-white/10 rounded-xl p-4 text-white focus:border-primary-cyan outline-none transition-colors resize-none"
            />
            {message && (
              <button
                onClick={() => setMessage('')}
                className="absolute top-3 right-3 p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-white/50 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-white/70">Message Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary-cyan outline-none transition-colors"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>{lang.label}</option>
              ))}
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={handleScan}
              disabled={loading}
              className="w-full h-[50px] bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] disabled:opacity-50 disabled:hover:shadow-none transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-xs">{scanningLink ? 'Scanning Link...' : 'Analyzing...'}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Scan Message</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Risk Banner */}
            <div className={cn(
              "p-6 rounded-2xl border flex flex-col md:flex-row items-center md:items-start gap-6",
              result.risk === 'SAFE' && "bg-success-green/10 border-success-green/20 text-success-green",
              result.risk === 'SUSPICIOUS' && "bg-warning-yellow/10 border-warning-yellow/20 text-warning-yellow",
              result.risk === 'DANGER' && "bg-danger-red/10 border-danger-red/20 text-danger-red"
            )}>
              <div className="p-4 bg-white/10 rounded-2xl shrink-0">
                {result.risk === 'SAFE' && <CheckCircle2 className="w-12 h-12" />}
                {result.risk === 'SUSPICIOUS' && <AlertCircle className="w-12 h-12" />}
                {result.risk === 'DANGER' && <AlertCircle className="w-12 h-12" />}
              </div>
              <div className="flex-1 text-center md:text-left space-y-2">
                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                  <h3 className="text-2xl font-black uppercase tracking-tight">
                    {result.legitimacy_status}
                  </h3>
                  <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-bold w-fit mx-auto md:mx-0">
                    Confidence: {result.confidence}%
                  </span>
                </div>
                <p className="text-lg font-medium opacity-90 leading-relaxed">{result.explanation}</p>
              </div>
            </div>

            {/* Deep Analysis Section */}
            <div className="glass-card p-8 space-y-4">
              <h4 className="text-sm font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                <Search className="w-4 h-4 text-primary-cyan" />
                Deep AI Analysis Report
              </h4>
              <div className="prose prose-invert max-w-none">
                <p className="text-white/80 leading-relaxed italic">
                  "{result.deep_analysis}"
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Confidence & Reasons */}
              <div className="glass-card p-6 space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>AI Confidence</span>
                    <span>{result.confidence}%</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${result.confidence}%` }}
                      className={cn(
                        "h-full transition-all duration-1000",
                        result.risk === 'SAFE' ? "bg-success-green" : 
                        result.risk === 'SUSPICIOUS' ? "bg-warning-yellow" : "bg-danger-red"
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-white/70 uppercase tracking-wider">Why is this suspicious?</h4>
                  <ul className="space-y-2">
                    {result.reasons.map((reason, i) => (
                      <li key={`reason-${i}`} className="flex items-start space-x-2 text-sm text-white/60">
                        <ChevronRight className="w-4 h-4 text-primary-cyan mt-0.5 shrink-0" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Keywords & Highlights */}
              <div className="glass-card p-6 space-y-6">
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-white/70 uppercase tracking-wider">Detected Keywords</h4>
                  <div className="flex flex-wrap gap-2">
                    {result.suspicious_keywords.map((kw, i) => (
                      <span key={`kw-${i}`} className="px-3 py-1 bg-danger-red/10 text-danger-red border border-danger-red/20 rounded-lg text-xs font-bold">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-white/70 uppercase tracking-wider">Scam Type</h4>
                  <div className="text-lg font-bold text-primary-cyan">
                    {result.scam_type || 'Unknown'}
                  </div>
                </div>
              </div>
            </div>

            {/* Recommendations Section */}
            <div className="glass-card p-6 space-y-4">
              <h4 className="text-sm font-bold text-white/70 uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary-cyan" />
                AI Security Recommendations
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {result.recommendations.map((rec, i) => (
                  <div key={`rec-${i}`} className="flex items-start gap-3 p-3 bg-white/5 rounded-xl border border-white/5">
                    <div className="w-6 h-6 rounded-full bg-primary-cyan/10 text-primary-cyan flex items-center justify-center text-xs font-bold shrink-0">
                      {i + 1}
                    </div>
                    <p className="text-sm text-white/80">{rec}</p>
                  </div>
                ))}
                {result.recommendations.length === 0 && (
                  <p className="text-sm text-white/40 italic col-span-full">No specific recommendations.</p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => toast.success('Reported successfully')}
                className="flex-1 py-4 bg-danger-red/10 text-danger-red border border-danger-red/20 font-bold rounded-xl hover:bg-danger-red/20 transition-all"
              >
                Report This Scam
              </button>
              <button
                onClick={reset}
                className="flex-1 py-4 bg-white/5 border border-white/10 text-primary-cyan font-bold rounded-xl hover:bg-white/10 transition-all"
              >
                Scan Another
              </button>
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
              <p className="text-white/40 italic">No scan history found. Start by scanning a message.</p>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="glass-card p-5 space-y-4 hover:border-white/10 transition-all group">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={cn(
                      "p-2 rounded-xl",
                      item.risk === 'DANGER' ? "bg-danger-red/10 text-danger-red" : 
                      item.risk === 'SUSPICIOUS' ? "bg-warning-yellow/10 text-warning-yellow" : "bg-success-green/10 text-success-green"
                    )}>
                      {item.risk === 'SAFE' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-white line-clamp-1 max-w-[200px]">{item.content}</h4>
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                          item.risk === 'DANGER' ? "bg-danger-red/20 text-danger-red" : 
                          item.risk === 'SUSPICIOUS' ? "bg-warning-yellow/20 text-warning-yellow" : "bg-success-green/20 text-success-green"
                        )}>
                          {item.risk}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3 text-[10px] text-white/40 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Confidence: {item.score}%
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
    </div>
  );
}
