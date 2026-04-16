import React, { useState, useEffect } from 'react';
import { AlertTriangle, Send, CheckCircle2, ShieldAlert, Calendar, MapPin, Clipboard } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { GoogleGenAI } from '@google/genai';

const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';
const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

const SCAM_TYPES = [
  'Voice/Phone Call', 'SMS or WhatsApp', 'UPI or QR Code', 
  'Fake Doctor', 'Fake Website', 'Social Media', 'Email', 'Other'
];

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir', 
  'Ladakh', 'Puducherry', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep', 'Andaman and Nicobar Islands'
];

interface RecentReport {
  id: string;
  scam_type: string;
  state: string;
  description: string;
  created_at: string;
  risk_level?: string;
}

export default function ReportScam() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    scam_type: 'Voice/Phone Call',
    phone_number: '',
    upi_id: '',
    description: '',
    state: 'Maharashtra',
    date_occurred: format(new Date(), 'yyyy-MM-dd'),
    agreed: false
  });
  const [loading, setLoading] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);
  const [recentReports, setRecentReports] = useState<RecentReport[]>([]);

  useEffect(() => {
    fetchRecentReports();
  }, []);

  const fetchRecentReports = async () => {
    try {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (!user) return;

      const { data, error } = await supabase
        .from('scam_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setRecentReports(data || []);
    } catch (error) {
      console.error('Failed to fetch recent reports:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.agreed) {
      toast.error('Please agree to the terms');
      return;
    }
    if (formData.description.length < 20) {
      toast.error('Description must be at least 20 characters');
      return;
    }

    setLoading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (!user) {
        toast.error('You must be logged in to report');
        setLoading(false);
        return;
      }

      // 1. AI Assessment to get risk level
      let aiAssessment = { risk_level: 'MEDIUM', category: 'General', summary: '' };
      if (geminiClient) {
        try {
          const response = await geminiClient.models.generateContent({
            model: GEMINI_MODEL,
            contents: `You are a fraud analyst. Categorize this scam report and assign a risk level.
Respond ONLY with valid JSON — no markdown.

Type: ${formData.scam_type}
Description: ${formData.description}

Respond with:
{
  "risk_level": "LOW" or "MEDIUM" or "HIGH" or "CRITICAL",
  "category": "brief category name",
  "summary": "1-2 sentence summary"
}`,
            config: { responseMimeType: 'application/json' },
          });
          const raw = response.text || '{}';
          const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
          aiAssessment = JSON.parse(cleaned);
        } catch (aiErr) {
          console.error('AI Assessment failed:', aiErr);
        }
      }

      // 2. Submit to Supabase
      const { data, error } = await supabase
        .from('scam_reports')
        .insert([{
          ...formData,
          user_id: user.id,
          risk_level: aiAssessment.risk_level,
          ai_category: aiAssessment.category,
          ai_summary: aiAssessment.summary,
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;

      setReportId(data.id);
      toast.success('Report submitted successfully');
      fetchRecentReports();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.origin);
    toast.success('Link copied to clipboard');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 page-transition">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-danger-red/10 border border-danger-red/20 mb-4">
          <AlertTriangle className="w-8 h-8 text-danger-red" />
        </div>
        <h1 className="text-3xl font-heading font-bold">Report a Scam</h1>
        <p className="text-white/60">Help protect others by reporting scams you've encountered</p>
      </div>

      <AnimatePresence mode="wait">
        {reportId ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-12 text-center space-y-6 border-success-green/20"
          >
            <div className="w-20 h-20 bg-success-green/20 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10 text-success-green" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold">Report Submitted!</h2>
              <p className="text-white/60">Your Report ID: <span className="text-primary-cyan font-mono font-bold">{reportId}</span></p>
            </div>
            <p className="text-lg text-white/80 max-w-md mx-auto">
              Thank you for helping protect the community. Your report has been added to our live detection system.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <button
                onClick={copyToClipboard}
                className="px-8 py-3 bg-primary-cyan text-black font-bold rounded-xl flex items-center justify-center space-x-2 hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all"
              >
                <Clipboard className="w-4 h-4" />
                <span>Share this tool</span>
              </button>
              <button
                onClick={() => setReportId(null)}
                className="px-8 py-3 bg-white/5 border border-white/10 text-white font-bold rounded-xl hover:bg-white/10 transition-all"
              >
                Submit Another
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit}
            className="glass-card p-8 space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/70">Scam Type</label>
                  <select
                    value={formData.scam_type}
                    onChange={(e) => setFormData({ ...formData, scam_type: e.target.value })}
                    className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary-cyan outline-none transition-colors"
                  >
                    {SCAM_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/70">Phone Number Involved (Optional)</label>
                  <input
                    type="tel"
                    value={formData.phone_number}
                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    placeholder="+91 00000 00000"
                    className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary-cyan outline-none transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/70">UPI ID Involved (Optional)</label>
                  <input
                    type="text"
                    value={formData.upi_id}
                    onChange={(e) => setFormData({ ...formData, upi_id: e.target.value })}
                    placeholder="example@upi"
                    className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary-cyan outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/70">Your State</label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary-cyan outline-none transition-colors"
                  >
                    {STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/70">Date it happened</label>
                  <div className="relative">
                    <input
                      type="date"
                      max={format(new Date(), 'yyyy-MM-dd')}
                      value={formData.date_occurred}
                      onChange={(e) => setFormData({ ...formData, date_occurred: e.target.value })}
                      className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary-cyan outline-none transition-colors"
                    />
                    <Calendar className="absolute right-4 top-3.5 w-5 h-5 text-white/20 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-white/70">Describe what happened</label>
                    <span className="text-xs text-white/40">{formData.description.length} / 1000</span>
                  </div>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Please provide details about the scam..."
                    className="w-full h-[124px] bg-[#1A1A2E] border border-white/10 rounded-xl p-4 text-white focus:border-primary-cyan outline-none transition-colors resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5">
              <label className="flex items-center space-x-3 cursor-pointer group">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={formData.agreed}
                    onChange={(e) => setFormData({ ...formData, agreed: e.target.checked })}
                    className="sr-only"
                  />
                  <div className={cn(
                    "w-6 h-6 rounded-lg border-2 transition-all flex items-center justify-center",
                    formData.agreed ? "bg-danger-red border-danger-red" : "border-white/10 group-hover:border-white/20"
                  )}>
                    {formData.agreed && <CheckCircle2 className="w-4 h-4 text-white" />}
                  </div>
                </div>
                <span className="text-sm text-white/60 group-hover:text-white transition-colors">I agree this report is truthful and accurate to the best of my knowledge.</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-danger-red text-white font-bold rounded-xl hover:shadow-[0_0_20px_rgba(255,76,76,0.4)] disabled:opacity-50 transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>Submit Report</span>
                </>
              )}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        <h2 className="text-2xl font-heading font-bold flex items-center space-x-3">
          <ShieldAlert className="w-6 h-6 text-primary-cyan" />
          <span>Recent Reports</span>
        </h2>
        
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5 bg-white/5">
                  <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">State</th>
                  <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentReports.map((report) => (
                  <tr key={report.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-white/5 rounded text-[10px] font-bold text-white/70 border border-white/10 uppercase">
                        {report.scam_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-white/80">
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-3.5 h-3.5 text-white/30" />
                        <span>{report.state}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white/60">
                      {(() => {
                        try {
                          return format(new Date(report.created_at), 'MMM dd, yyyy');
                        } catch (e) {
                          return 'Unknown Date';
                        }
                      })()}
                    </td>
                    <td className="px-6 py-4 text-sm text-white/50 max-w-xs truncate">
                      {report.description}
                    </td>
                  </tr>
                ))}
                {recentReports.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-white/30 italic">
                      No reports found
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
