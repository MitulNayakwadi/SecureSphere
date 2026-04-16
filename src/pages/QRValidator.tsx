import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  QrCode, Camera, Upload, Shield, AlertCircle, CheckCircle2,
  Globe, Search, Loader2, ShieldAlert, ScanLine, Type as TypeIcon,
  XCircle, RefreshCw, Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { useLanguage } from '../context/LanguageContext';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { supabase } from '../lib/supabase';

// ─── Gemini setup (self-contained, no import from lib/gemini to avoid any path issues) ─
const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';

const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

// ─── Types ────────────────────────────────────────────────────────────────────
interface QRAnalysis {
  risk: 'SAFE' | 'SUSPICIOUS' | 'DANGER';
  confidence: number;
  flags: string[];
  explanation: string;
  valid_format: boolean;
  suspicious_vpa: boolean;
  suspicious_amount: boolean;
  db_reports: number;
  recommendations: string[];
  deep_analysis: string;
  legitimacy_status: string;
}

type TabType = 'camera' | 'upload' | 'manual';

// ─── Rule-based local analysis (works even if Gemini is down) ─────────────────
function localAnalyze(text: string, dbReports: number): QRAnalysis {
  const lower = text.toLowerCase();
  const flags: string[] = [];
  let risk: 'SAFE' | 'SUSPICIOUS' | 'DANGER' = 'SAFE';
  let confidence = 85;

  const isUpi = text.startsWith('upi://');
  let pa = '', pn = '', am = '';

  if (isUpi) {
    try {
      const u = new URL(text);
      pa = u.searchParams.get('pa') || '';
      pn = u.searchParams.get('pn') || '';
      am = u.searchParams.get('am') || '';
    } catch {}
  }

  // Rule checks
  if (dbReports > 0) { flags.push(`Reported ${dbReports}x in database`); risk = 'DANGER'; confidence = 97; }
  if (isUpi && !pa) { flags.push('Missing UPI VPA'); risk = 'SUSPICIOUS'; }
  if (pa && pa.length > 50) { flags.push('Unusually long UPI ID'); risk = 'SUSPICIOUS'; }
  if (am && parseFloat(am) > 50000) { flags.push('Very large pre-filled amount'); if (risk === 'SAFE') risk = 'SUSPICIOUS'; }
  if (lower.includes('prize') || lower.includes('winner') || lower.includes('lottery')) { flags.push('Prize/lottery language detected'); risk = 'DANGER'; }
  if (lower.includes('urgently') || lower.includes('immediately') || lower.includes('expire')) { flags.push('Urgency language'); if (risk !== 'DANGER') risk = 'SUSPICIOUS'; }
  if (!isUpi && (lower.startsWith('http') || lower.startsWith('https'))) {
    const knownScam = ['bit.ly', 'tinyurl', 'goo.gl', 't.co'].some(d => lower.includes(d));
    if (knownScam) { flags.push('Suspicious shortened URL'); risk = 'SUSPICIOUS'; }
  }
  if (pa && (pa.includes('verify') || pa.includes('refund') || pa.includes('kyc'))) {
    flags.push('Suspicious VPA keyword (verify/refund/kyc)'); risk = 'DANGER';
  }

  const tips = [
    'Never pay QR codes from unknown sources',
    'Verify the payee name matches who you expect to pay',
    'Legitimate businesses never pre-fill large amounts',
    'Report suspicious UPI IDs to your bank immediately',
  ];

  return {
    risk,
    confidence,
    flags,
    explanation: risk === 'SAFE'
      ? 'No obvious red flags detected in this QR code based on local rules.'
      : risk === 'SUSPICIOUS'
      ? 'Some suspicious patterns detected. Proceed with caution.'
      : 'HIGH RISK — multiple danger signals found. Do NOT proceed.',
    valid_format: isUpi ? !!pa : text.length > 0,
    suspicious_vpa: pa ? (pa.includes('verify') || pa.includes('kyc') || pa.includes('refund')) : false,
    suspicious_amount: am ? parseFloat(am) > 10000 : false,
    db_reports: dbReports,
    recommendations: tips,
    deep_analysis: `Local rule-based analysis performed on: "${text.substring(0, 100)}${text.length > 100 ? '…' : ''}". ${flags.length > 0 ? 'Issues found: ' + flags.join(', ') + '.' : 'No rule violations detected.'}`,
    legitimacy_status: risk === 'SAFE' ? 'APPEARS LEGITIMATE' : risk === 'SUSPICIOUS' ? 'SUSPICIOUS — VERIFY' : 'LIKELY FRAUDULENT',
  };
}

// ─── Gemini analysis ──────────────────────────────────────────────────────────
async function geminiAnalyze(text: string, dbReports: number): Promise<QRAnalysis> {
  if (!geminiClient) throw new Error('Gemini client not initialized — check VITE_GEMINI_API_KEY');

  const isUpi = text.startsWith('upi://');
  let pa = '', pn = '', am = '', tn = '';
  if (isUpi) {
    try {
      const u = new URL(text);
      pa = u.searchParams.get('pa') || '';
      pn = u.searchParams.get('pn') || '';
      am = u.searchParams.get('am') || '';
      tn = u.searchParams.get('tn') || '';
    } catch {}
  }

  const prompt = `You are a digital fraud expert specializing in Indian UPI scams. Analyze this QR code content and respond ONLY with valid JSON.

QR Content Type: ${isUpi ? 'UPI Payment Request' : 'General Text/URL'}
Decoded Text: ${text}
${isUpi ? `UPI Payee Name: ${pn || 'Not provided'}
UPI ID (VPA): ${pa || 'Not found'}
Pre-filled Amount: ${am ? '₹' + am : 'None'}
Transaction Note: ${tn || 'None'}` : ''}
Previously reported by users: ${dbReports > 0 ? 'YES — ' + dbReports + ' times!' : 'No'}

Analyze for: phishing, fake VPAs, suspicious amounts, scam keywords, typosquatting, social engineering.

Respond with this exact JSON structure:
{
  "risk": "SAFE" | "SUSPICIOUS" | "DANGER",
  "confidence": <0-100>,
  "flags": ["flag1", "flag2"],
  "explanation": "Clear explanation for a non-technical Indian user",
  "valid_format": true | false,
  "suspicious_vpa": true | false,
  "suspicious_amount": true | false,
  "recommendations": ["tip1", "tip2", "tip3"],
  "deep_analysis": "Detailed technical analysis",
  "legitimacy_status": "APPEARS LEGITIMATE" | "SUSPICIOUS — VERIFY" | "LIKELY FRAUDULENT"
}`;

  const response = await geminiClient.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const raw = response.text || '';
  // Strip markdown code fences if present
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned);

  return {
    risk: parsed.risk || 'SUSPICIOUS',
    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 75,
    flags: Array.isArray(parsed.flags) ? parsed.flags : [],
    explanation: parsed.explanation || '',
    valid_format: !!parsed.valid_format,
    suspicious_vpa: !!parsed.suspicious_vpa,
    suspicious_amount: !!parsed.suspicious_amount,
    db_reports: dbReports,
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    deep_analysis: parsed.deep_analysis || '',
    legitimacy_status: parsed.legitimacy_status || parsed.risk || 'UNKNOWN',
  };
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function QRValidator() {
  const [activeTab, setActiveTab] = useState<TabType>('camera');
  const [isScanning, setIsScanning] = useState(false);
  const [decodedText, setDecodedText] = useState('');
  const [manualText, setManualText] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisSource, setAnalysisSource] = useState<'gemini' | 'local' | null>(null);
  const [result, setResult] = useState<QRAnalysis | null>(null);
  const [upiData, setUpiData] = useState<{ pa: string; pn: string; am: string; tn: string } | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchRecentReports();
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const fetchRecentReports = async () => {
    try {
      const { data } = await supabase.from('scam_reports').select('*').order('created_at', { ascending: false }).limit(8);
      setRecentReports(data || []);
    } catch { /* silent */ }
  };

  // ─── Core analysis function ────────────────────────────────────────────────
  const runAnalysis = useCallback(async (text: string) => {
    if (!text.trim()) { toast.error('Empty QR content — nothing to analyze'); return; }

    setLoading(true);
    setResult(null);
    setUpiData(null);

    const isUpi = text.startsWith('upi://');
    if (isUpi) {
      try {
        const u = new URL(text);
        setUpiData({
          pa: u.searchParams.get('pa') || '',
          pn: u.searchParams.get('pn') || '',
          am: u.searchParams.get('am') || '',
          tn: u.searchParams.get('tn') || '',
        });
      } catch {}
    }

    // Check DB reports first
    let dbReports = 0;
    if (isUpi) {
      try {
        const pa = new URL(text).searchParams.get('pa') || '';
        if (pa) {
          const { data } = await supabase.from('reported_upis').select('report_count').eq('upi_id', pa).maybeSingle();
          dbReports = data?.report_count || 0;
        }
      } catch {}
    }

    // Try Gemini first, fall back to local rules
    try {
      if (!geminiClient) throw new Error('no-key');
      toast.loading('AI analyzing QR code…', { id: 'qr-ai' });
      const analysis = await geminiAnalyze(text, dbReports);
      toast.dismiss('qr-ai');
      setResult(analysis);
      setAnalysisSource('gemini');
      toast.success('AI analysis complete ✓');
    } catch (geminiError: any) {
      toast.dismiss('qr-ai');
      console.warn('Gemini failed, using local analysis:', geminiError.message);

      // Run local rule-based analysis
      const analysis = localAnalyze(text, dbReports);
      setResult(analysis);
      setAnalysisSource('local');

      if (geminiError.message === 'no-key') {
        toast('Local analysis used — set VITE_GEMINI_API_KEY for AI analysis', { icon: '⚠️', duration: 5000 });
      } else {
        toast('Gemini unavailable — local analysis applied', { icon: '🔍', duration: 4000 });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Camera scanner ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isScanning || activeTab !== 'camera') return;

    const initScanner = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera not supported in this browser.');

        await new Promise((r) => setTimeout(r, 150));
        const el = document.getElementById('qr-reader');
        if (!el) throw new Error('Scanner element missing.');
        el.innerHTML = '';

        if (scannerRef.current?.isScanning) await scannerRef.current.stop().catch(() => {});

        const scanner = new Html5Qrcode('qr-reader');
        scannerRef.current = scanner;

        const onDecode = (text: string) => {
          setDecodedText(text);
          scanner.stop().then(() => {
            setIsScanning(false);
            runAnalysis(text);
          }).catch(() => {
            setIsScanning(false);
            runAnalysis(text);
          });
        };

        try {
          await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 250 } }, onDecode, () => {});
        } catch {
          await scanner.start({ facingMode: 'user' }, { fps: 10, qrbox: { width: 250, height: 250 } }, onDecode, () => {});
        }
      } catch (err: any) {
        console.error('Camera error:', err);
        toast.error(err?.name === 'NotAllowedError' ? 'Camera permission denied.' : err?.message || 'Camera failed.');
        setIsScanning(false);
      }
    };

    initScanner();
    return () => {
      if (scannerRef.current?.isScanning) scannerRef.current.stop().catch(() => {});
    };
  }, [isScanning, activeTab, runAnalysis]);

  // ─── File upload ───────────────────────────────────────────────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = '';

    setDecodedText('');
    setResult(null);
    toast.loading('Reading QR image…', { id: 'qr-read' });

    // Method 1: html5-qrcode in-browser (fastest)
    try {
      // Create a temporary hidden div for scanner if needed
      let hiddenEl = document.getElementById('qr-hidden-reader');
      if (!hiddenEl) {
        hiddenEl = document.createElement('div');
        hiddenEl.id = 'qr-hidden-reader';
        hiddenEl.style.display = 'none';
        document.body.appendChild(hiddenEl);
      }
      const scanner = new Html5Qrcode('qr-hidden-reader');
      const text = await scanner.scanFile(file, /* showImage */ false);
      await scanner.clear();
      toast.dismiss('qr-read');
      setDecodedText(text);
      toast.success(`QR decoded: "${text.substring(0, 40)}${text.length > 40 ? '…' : ''}"`);
      runAnalysis(text);
      return;
    } catch (clientErr) {
      console.log('Client-side QR read failed, trying server…', clientErr);
    }

    // Method 2: Server RapidAPI fallback
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/qr/scanimage', { method: 'POST', body: form });
      const data = await res.json();
      toast.dismiss('qr-read');

      if (data.success && data.text) {
        setDecodedText(data.text);
        toast.success('QR decoded via server');
        runAnalysis(data.text);
        return;
      }
    } catch (serverErr) {
      console.log('Server QR scan failed:', serverErr);
    }

    // Method 3: Free qrserver.com fallback
    try {
      const objectUrl = URL.createObjectURL(file);
      const serverUrl = `https://api.qrserver.com/v1/read-qr-code/?fileurl=${encodeURIComponent(objectUrl)}`;
      const res = await fetch(serverUrl);
      const data = await res.json();
      const text = data?.[0]?.symbol?.[0]?.data;
      URL.revokeObjectURL(objectUrl);
      if (text && text !== 'null') {
        toast.dismiss('qr-read');
        setDecodedText(text);
        toast.success('QR decoded');
        runAnalysis(text);
        return;
      }
    } catch {}

    toast.dismiss('qr-read');
    toast.error('Could not read this QR image. Try a clearer photo or use the Manual tab to paste the QR text directly.');
  };

  // ─── Manual text submit ────────────────────────────────────────────────────
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) { toast.error('Please enter the QR text or UPI ID'); return; }
    setDecodedText(manualText);
    runAnalysis(manualText);
  };

  const resetAll = () => {
    setResult(null);
    setUpiData(null);
    setDecodedText('');
    setManualText('');
    setAnalysisSource(null);
    if (scannerRef.current?.isScanning) scannerRef.current.stop().catch(() => {});
    setIsScanning(false);
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  const riskColor = result?.risk === 'SAFE' ? 'success-green' : result?.risk === 'DANGER' ? 'danger-red' : 'warning-yellow';

  return (
    <div className="max-w-3xl mx-auto space-y-8 page-transition">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex p-3 rounded-2xl bg-primary-cyan/10 border border-primary-cyan/20">
          <QrCode className="w-8 h-8 text-primary-cyan" />
        </div>
        <h1 className="text-2xl lg:text-3xl font-heading font-bold">UPI QR Validator</h1>
        <p className="text-sm text-white/60">Scan, upload, or paste QR content — AI detects payment scams instantly</p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <span className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border",
            geminiClient ? "bg-primary-cyan/10 border-primary-cyan/30 text-primary-cyan" : "bg-warning-yellow/10 border-warning-yellow/30 text-warning-yellow"
          )}>
            <ScanLine className="w-3 h-3" />
            {geminiClient ? 'Gemini AI Active' : 'Local Analysis Mode'}
          </span>
          {!geminiClient && (
            <span className="text-[10px] text-white/40">Set VITE_GEMINI_API_KEY in .env for AI analysis</span>
          )}
        </div>
      </div>

      {/* Input Card */}
      <div className="glass-card overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-white/5">
          {([
            { id: 'camera', label: 'Camera Scan', icon: Camera },
            { id: 'upload', label: 'Upload Image', icon: Upload },
            { id: 'manual', label: 'Paste Text', icon: TypeIcon },
          ] as { id: TabType; label: string; icon: any }[]).map(({ id, label, icon: Icon }) => (
            <button key={id}
              onClick={() => { setActiveTab(id); if (id !== 'camera' && scannerRef.current?.isScanning) { scannerRef.current.stop().catch(() => {}); setIsScanning(false); } }}
              className={cn(
                "flex-1 py-3.5 text-xs lg:text-sm font-bold flex items-center justify-center gap-1.5 transition-all",
                activeTab === id ? "text-primary-cyan border-b-2 border-primary-cyan bg-primary-cyan/5" : "text-white/40 hover:text-white/70"
              )}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>

        <div className="p-6 lg:p-8">
          {/* Camera Tab */}
          {activeTab === 'camera' && (
            <div className="flex flex-col items-center space-y-5">
              <div id="qr-reader"
                className={cn(
                  "w-full max-w-[280px] aspect-square rounded-2xl overflow-hidden border-2 border-dashed bg-[#1A1A2E] relative",
                  isScanning ? "border-primary-cyan/70 shadow-[0_0_30px_rgba(0,229,255,0.15)]" : "border-white/10"
                )}>
                {!isScanning && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white/20 gap-3">
                    <Camera className="w-12 h-12" />
                    <p className="text-sm">Camera preview appears here</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                {!isScanning ? (
                  <button onClick={() => { setResult(null); setDecodedText(''); setIsScanning(true); }}
                    className="px-8 py-3 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] transition-all flex items-center gap-2">
                    <Camera className="w-4 h-4" /> Start Camera
                  </button>
                ) : (
                  <button onClick={() => { if (scannerRef.current?.isScanning) scannerRef.current.stop().catch(() => {}); setIsScanning(false); }}
                    className="px-8 py-3 bg-white/5 border border-white/10 text-white font-bold rounded-xl hover:bg-white/10 transition-all flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-danger-red" /> Stop
                  </button>
                )}
              </div>

              {decodedText && !result && (
                <div className="w-full p-3 rounded-xl bg-success-green/10 border border-success-green/20 text-sm text-success-green font-mono break-all text-center">
                  Detected: {decodedText}
                </div>
              )}
            </div>
          )}

          {/* Upload Tab */}
          {activeTab === 'upload' && (
            <div className="flex flex-col items-center space-y-5">
              <label className="w-full max-w-md aspect-video rounded-2xl border-2 border-dashed border-primary-cyan/20 bg-primary-cyan/5 flex flex-col items-center justify-center cursor-pointer hover:bg-primary-cyan/10 hover:border-primary-cyan/40 transition-all group">
                <Upload className="w-10 h-10 text-primary-cyan/50 group-hover:text-primary-cyan mb-3 transition-colors" />
                <span className="text-sm text-white/60 group-hover:text-white transition-colors">Click or drag a QR code image</span>
                <span className="text-xs text-white/30 mt-1">JPG · PNG · WebP · GIF · BMP</span>
                <span className="text-[10px] text-primary-cyan/40 mt-2">3-method scan: browser → server → qrserver.com</span>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" disabled={loading} />
              </label>

              {/* Hidden reader for file scanning */}
              <div id="qr-hidden-reader" className="hidden" />
            </div>
          )}

          {/* Manual Text Tab */}
          {activeTab === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-4 max-w-md mx-auto">
              <div>
                <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-2">
                  Paste UPI ID, URL, or full QR text
                </label>
                <textarea
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="upi://pay?pa=merchant@upi&pn=Shop Name&am=500&tn=payment&#10;&#10;or just: suspicious@paytm"
                  rows={4}
                  className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary-cyan outline-none transition-colors resize-none font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  'upi://pay?pa=scam@upi&pn=Fake%20Shop&am=9999',
                  'upi://pay?pa=7894561230@paytm&pn=Test',
                  'https://bit.ly/win-prize-india',
                ].map((ex, i) => (
                  <button key={i} type="button" onClick={() => setManualText(ex)}
                    className="px-2 py-1 bg-white/5 border border-white/10 rounded text-[10px] text-white/50 hover:text-primary-cyan hover:border-primary-cyan/30 transition-all">
                    Example {i + 1}
                  </button>
                ))}
              </div>
              <button type="submit" disabled={loading || !manualText.trim()}
                className="w-full py-3 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Analyze Now
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Loading */}
      <AnimatePresence>
        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center py-12 space-y-4">
            <div className="w-16 h-16 rounded-full border-4 border-primary-cyan/20 border-t-primary-cyan animate-spin" />
            <p className="text-primary-cyan font-bold animate-pulse">Analyzing QR code…</p>
            <p className="text-xs text-white/30">Using {geminiClient ? 'Gemini AI' : 'local fraud rules'}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {result && !loading && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            {/* Analysis source badge */}
            <div className="flex items-center justify-between">
              <span className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border",
                analysisSource === 'gemini'
                  ? "bg-primary-cyan/10 border-primary-cyan/30 text-primary-cyan"
                  : "bg-warning-yellow/10 border-warning-yellow/30 text-warning-yellow"
              )}>
                <Info className="w-3 h-3" />
                {analysisSource === 'gemini' ? 'Gemini AI Analysis' : 'Local Rule Analysis'}
              </span>
              <button onClick={resetAll}
                className="px-4 py-1.5 text-xs font-bold text-white/50 hover:text-white bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3" /> Scan Another
              </button>
            </div>

            {/* Decoded content */}
            {decodedText && (
              <div className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white/70">Decoded QR Content</h3>
                  <span className="text-[9px] font-mono bg-white/5 px-2 py-0.5 rounded text-white/30">
                    {upiData ? 'UPI_PAYMENT' : 'RAW_TEXT'}
                  </span>
                </div>

                {upiData ? (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Payee', val: upiData.pn || 'Not provided' },
                      { label: 'UPI ID', val: upiData.pa || 'Not found', mono: true, highlight: true },
                      { label: 'Amount', val: upiData.am ? `₹ ${upiData.am}` : 'User input needed' },
                      { label: 'Note', val: upiData.tn || 'None' },
                    ].map(({ label, val, mono, highlight }) => (
                      <div key={label} className="p-3 bg-[#1A1A2E] rounded-xl border border-white/5">
                        <div className="text-[9px] text-white/30 uppercase tracking-wider mb-1">{label}</div>
                        <div className={cn("text-sm font-bold break-all", mono && "font-mono", highlight && "text-primary-cyan")}>{val}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-[#1A1A2E] rounded-xl border border-white/5">
                    <div className="text-[9px] text-white/30 uppercase tracking-wider mb-1">Raw Content</div>
                    <div className="font-mono text-xs text-white break-all">{decodedText}</div>
                  </div>
                )}
              </div>
            )}

            {/* Risk Banner */}
            <div className={cn(
              "p-5 lg:p-6 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-start gap-4",
              result.risk === 'SAFE' && "bg-success-green/10 border-success-green/30 text-success-green",
              result.risk === 'SUSPICIOUS' && "bg-warning-yellow/10 border-warning-yellow/30 text-warning-yellow",
              result.risk === 'DANGER' && "bg-danger-red/10 border-danger-red/30 text-danger-red"
            )}>
              <div className="p-3 bg-white/10 rounded-2xl shrink-0">
                {result.risk === 'SAFE' && <CheckCircle2 className="w-10 h-10" />}
                {result.risk === 'SUSPICIOUS' && <AlertCircle className="w-10 h-10" />}
                {result.risk === 'DANGER' && <XCircle className="w-10 h-10" />}
              </div>
              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <h3 className="text-xl font-black uppercase tracking-tight">{result.legitimacy_status}</h3>
                  <span className="px-2.5 py-0.5 bg-white/10 rounded-full text-[10px] font-bold w-fit mx-auto sm:mx-0">
                    Confidence: {result.confidence}%
                  </span>
                </div>
                <p className="text-base font-medium opacity-90 leading-relaxed">{result.explanation}</p>
              </div>
            </div>

            {/* Deep Analysis */}
            <div className="glass-card p-5 space-y-3">
              <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-primary-cyan" /> Analysis Report
              </h4>
              <p className="text-sm text-white/80 leading-relaxed italic">
                &ldquo;{result.deep_analysis}&rdquo;
              </p>
            </div>

            {/* Checklist + Flags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-card p-5 space-y-3">
                <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-primary-cyan" /> Validation Checklist
                </h4>
                <div className="space-y-2">
                  {[
                    { label: upiData ? 'Valid UPI format' : 'Valid QR content', ok: result.valid_format },
                    ...(upiData ? [
                      { label: 'No suspicious amount', ok: !result.suspicious_amount },
                      { label: 'Legitimate VPA pattern', ok: !result.suspicious_vpa },
                    ] : []),
                    { label: 'Not in scam database', ok: result.db_reports === 0 },
                  ].map(({ label, ok }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-xs text-white/60">{label}</span>
                      {ok ? <CheckCircle2 className="w-4 h-4 text-success-green" /> : <XCircle className="w-4 h-4 text-danger-red" />}
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-5 space-y-3">
                <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-warning-yellow" /> Risk Indicators
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {result.flags.map((flag, i) => (
                    <span key={i} className="px-2 py-0.5 bg-danger-red/10 text-danger-red border border-danger-red/20 rounded text-[10px] font-bold">
                      {flag}
                    </span>
                  ))}
                  {result.db_reports > 0 && (
                    <span className="px-2 py-0.5 bg-danger-red/20 text-danger-red border border-danger-red/40 rounded text-[10px] font-bold">
                      ⚠️ Reported {result.db_reports}× in DB
                    </span>
                  )}
                  {result.flags.length === 0 && result.db_reports === 0 && (
                    <span className="text-xs text-white/30 italic">No risk flags detected</span>
                  )}
                </div>
              </div>
            </div>

            {/* Recommendations */}
            {result.recommendations.length > 0 && (
              <div className="glass-card p-5 space-y-3">
                <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-primary-cyan" /> Safety Recommendations
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {result.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-3 bg-white/5 rounded-xl border border-white/5">
                      <div className="w-5 h-5 rounded-full bg-primary-cyan/10 text-primary-cyan flex items-center justify-center text-[10px] font-bold shrink-0">{i + 1}</div>
                      <p className="text-xs text-white/80 leading-relaxed">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={() => toast.success('Thank you for reporting!')}
                className="flex-1 py-3.5 bg-danger-red/10 text-danger-red border border-danger-red/20 font-bold rounded-xl hover:bg-danger-red/20 transition-all text-sm">
                🚨 Report This UPI ID
              </button>
              <button onClick={resetAll}
                className="flex-1 py-3.5 bg-white/5 border border-white/10 text-primary-cyan font-bold rounded-xl hover:bg-white/10 transition-all text-sm flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4" /> Scan Another
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent Reports */}
      <div className="space-y-4 pt-8 border-t border-white/5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-heading font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-primary-cyan" /> Recent UPI Scam Reports
          </h2>
          <Link to="/report" className="text-xs text-primary-cyan hover:underline font-bold">+ Report Scam</Link>
        </div>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5 bg-white/5">
                  {['UPI ID / Type', 'State', 'Description'].map(h => (
                    <th key={h} className="px-4 py-3 text-[10px] font-bold text-white/40 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentReports.length > 0 ? recentReports.map((r) => (
                  <tr key={r.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-xs font-bold text-white/90">{r.upi_id || 'N/A'}</div>
                      <div className="text-[10px] text-white/30 uppercase">{r.scam_type}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-white/50">{r.state}</td>
                    <td className="px-4 py-3 text-xs text-white/40 max-w-xs truncate">{r.description}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={3} className="px-4 py-8 text-center text-white/20 italic text-xs">No scam reports yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
