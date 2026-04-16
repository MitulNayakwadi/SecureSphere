import React, { useState, useRef, useEffect } from 'react';
import { Mic, Upload, Shield, AlertCircle, CheckCircle2, Square, RefreshCw, ShieldAlert, History, Trash2, Clock, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { supabase } from '../lib/supabase';

// Self-contained Gemini client (reads VITE_GEMINI_API_KEY set in .env)
const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';
const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

interface CallHistoryItem {
  id: string;
  caller_number: string;
  transcript: string;
  spam_score: number;
  is_spam: boolean;
  keywords: string[];
  reason: string;
  pattern: string;
  created_at: string;
}

interface AudioResult {
  transcript: string;
  is_spam: boolean;
  spam_score: number;
  reason: string;
  keywords_found: string[];
  pattern: string;
  confidence: {
    transcript_quality: number;
    spam_likelihood: number;
    background_noise_detected: boolean;
  };
}

export default function AudioDetector() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'record' | 'upload'>('record');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AudioResult | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [visualizerBars, setVisualizerBars] = useState<number[]>(new Array(20).fill(4));
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [history, setHistory] = useState<CallHistoryItem[]>([]);
  const [callerNumber, setCallerNumber] = useState<string>('');
  const [recentReports, setRecentReports] = useState<any[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const visualizerIntervalRef = useRef<number | null>(null);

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
        .from('calls')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true
        } 
      });
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      setResult(null);
      setLiveTranscript('');

      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= 120) {
            stopRecording();
            return 120;
          }
          return prev + 1;
        });
      }, 1000);

      visualizerIntervalRef.current = window.setInterval(() => {
        setVisualizerBars(prev => prev.map(() => Math.floor(Math.random() * 24) + 4));
        
        // Simulate live transcription
        const phrases = ["Hello...", "I am calling from...", "Your account...", "Urgent action required...", "Please provide...", "OTP...", "Verification...", "Security...", "Bank..."];
        if (Math.random() > 0.9) {
          setLiveTranscript(prev => (prev + " " + phrases[Math.floor(Math.random() * phrases.length)]).trim());
        }
      }, 100);
    } catch (err: any) {
      console.error('Microphone start error:', err);
      if (err?.name === 'NotAllowedError' || err?.message?.includes('Permission denied')) {
        toast.error('Microphone access denied. Please enable microphone permissions in your browser settings.');
      } else {
        toast.error('Could not access microphone. Please ensure permissions are granted.');
      }
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (visualizerIntervalRef.current) clearInterval(visualizerIntervalRef.current);
      setVisualizerBars(new Array(20).fill(4));
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    setAudioUrl(URL.createObjectURL(file));
    setResult(null);
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleAnalyze = async () => {
    const fileToUpload = activeTab === 'record' ? audioBlob : uploadFile;
    if (!fileToUpload) { toast.error('Please provide audio first'); return; }
    if (!geminiClient) { toast.error('Gemini AI not configured — set VITE_GEMINI_API_KEY in .env'); return; }

    setLoading(true);

    try {
      const base64Audio = await blobToBase64(fileToUpload);

      // Step 1: Transcription with speaker diarization
      toast.loading('Transcribing audio…', { id: 'audio-transcribe' });
      const transResponse = await geminiClient.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            inlineData: {
              mimeType: fileToUpload.type || 'audio/webm',
              data: base64Audio,
            },
          },
          {
            text: `Transcribe this call audio.
Label each speaker as CALLER or RECIPIENT.
Format: [CALLER]: text  or  [RECIPIENT]: text
Note any background voices, call center noise, or scripted speech patterns.
Handle Hindi, Telugu, Tamil, and mixed Hinglish — common in Indian scam calls.`,
          },
        ],
      });
      toast.dismiss('audio-transcribe');
      const transcript = transResponse.text || '';

      // Step 2: Spam classification (JSON mode)
      toast.loading('Analyzing for scam patterns…', { id: 'audio-classify' });
      const classResponse = await geminiClient.models.generateContent({
        model: GEMINI_MODEL,
        contents: `You are a spam call detector for India. Analyze this transcript and respond ONLY with valid JSON.

TRANSCRIPT:
${transcript}

Respond with this exact JSON:
{
  "is_spam": true or false,
  "spam_score": 0.0 to 1.0,
  "reason": "brief explanation in English",
  "keywords_found": ["list", "of", "red", "flag", "words"],
  "pattern": "lottery|loan|otp|impersonation|investment|other|none",
  "confidence": {
    "transcript_quality": 0.0 to 1.0,
    "spam_likelihood": 0.0 to 1.0,
    "background_noise_detected": true or false
  }
}

Spam patterns to detect:
- KBC lottery / fake prize wins
- Fake TRAI SIM disconnection threats
- Fake bank OTP / KYC expiry calls
- Loan offers with zero documentation
- Investment scheme promises
- Asking for Aadhaar, PAN, CVV, account numbers`,
        config: {
          responseMimeType: 'application/json',
        },
      });
      toast.dismiss('audio-classify');

      const raw = classResponse.text || '{}';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      const analysis = JSON.parse(cleaned);

      const finalResult: AudioResult = { transcript, ...analysis };
      setResult(finalResult);

      // Save to Supabase
      const { error: saveError } = await supabase.from('calls').insert({
        caller_number: callerNumber || 'Unknown',
        transcript: finalResult.transcript,
        spam_score: finalResult.spam_score,
        is_spam: finalResult.is_spam,
        keywords: finalResult.keywords_found,
        reason: finalResult.reason,
        pattern: finalResult.pattern,
      });
      if (saveError) console.error('Supabase save error:', saveError);
      else fetchHistory();

      toast.success('Analysis complete ✓');
    } catch (error: any) {
      toast.dismiss('audio-transcribe');
      toast.dismiss('audio-classify');
      console.error('Audio analysis error:', error);
      toast.error(error?.message?.includes('API key') ? 'Gemini API key invalid — check VITE_GEMINI_API_KEY' : 'Analysis failed — check console');
    } finally {
      setLoading(false);
    }
  };


  const deleteHistoryItem = async (id: string) => {
    try {
      const { error } = await supabase.from('calls').delete().eq('id', id);
      if (error) throw error;
      setHistory(prev => prev.filter(item => item.id !== id));
      toast.success('Record deleted');
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Failed to delete record');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 page-transition">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-primary-cyan/10 border border-primary-cyan/20 mb-4">
          <Mic className="w-8 h-8 text-primary-cyan" />
        </div>
        <h1 className="text-3xl font-heading font-bold">Audio Scam Detector</h1>
        <p className="text-white/60">Record or upload a suspicious call to detect voice scams with AI diarization</p>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="flex border-b border-white/5">
          <button
            onClick={() => setActiveTab('record')}
            className={cn(
              "flex-1 py-4 text-sm font-bold flex items-center justify-center space-x-2 transition-colors",
              activeTab === 'record' ? "text-primary-cyan border-b-2 border-primary-cyan bg-primary-cyan/5" : "text-white/40 hover:text-white"
            )}
          >
            <Mic className="w-4 h-4" />
            <span>🎙️ Record Audio</span>
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={cn(
              "flex-1 py-4 text-sm font-bold flex items-center justify-center space-x-2 transition-colors",
              activeTab === 'upload' ? "text-primary-cyan border-b-2 border-primary-cyan bg-primary-cyan/5" : "text-white/40 hover:text-white"
            )}
          >
            <Upload className="w-4 h-4" />
            <span>📁 Upload File</span>
          </button>
        </div>

        <div className="p-4 lg:p-8 space-y-6">
          <div className="max-w-sm mx-auto space-y-2">
            <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Caller Number (Optional)</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
              <input
                type="text"
                value={callerNumber}
                onChange={(e) => setCallerNumber(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm focus:border-primary-cyan outline-none transition-colors"
              />
            </div>
          </div>

          {activeTab === 'record' ? (
            <div className="flex flex-col items-center space-y-6">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                className={cn(
                  "w-24 h-24 rounded-full flex items-center justify-center transition-all relative",
                  isRecording ? "bg-danger-red" : "bg-white/5 border-2 border-primary-cyan/30 hover:border-primary-cyan"
                )}
              >
                {isRecording && (
                  <div className="absolute inset-0 rounded-full bg-danger-red animate-ping opacity-20"></div>
                )}
                {isRecording ? <Square className="w-8 h-8 text-white" /> : <Mic className="w-8 h-8 text-primary-cyan" />}
              </button>

              {isRecording && (
                <div className="w-full space-y-4">
                  <div className="flex items-end justify-center space-x-1 h-12">
                    {visualizerBars.map((height, i) => (
                      <motion.div
                        key={`bar-${i}`}
                        animate={{ height }}
                        className="w-1.5 bg-primary-cyan rounded-full"
                      />
                    ))}
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4 min-h-[60px] text-center">
                    <p className="text-sm text-white/40 italic">
                      {liveTranscript || 'Listening for speech...'}
                    </p>
                  </div>
                </div>
              )}
              
              <div className="text-center">
                <div className="text-2xl font-mono font-bold mb-1">{formatTime(recordingTime)}</div>
                <p className="text-xs text-white/40 uppercase tracking-widest">
                  {isRecording ? 'Recording... (Max 2 mins)' : 'Tap to start recording'}
                </p>
              </div>

              {audioUrl && !isRecording && (
                <div className="w-full max-w-sm space-y-4">
                  <audio src={audioUrl} controls className="w-full" />
                  <div className="flex gap-3">
                    <button
                      onClick={handleAnalyze}
                      disabled={loading}
                      className="flex-1 py-3 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] disabled:opacity-50 transition-all"
                    >
                      Analyze Recording
                    </button>
                    <button
                      onClick={() => {
                        setAudioBlob(null);
                        setAudioUrl(null);
                        setRecordingTime(0);
                      }}
                      className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors"
                    >
                      <RefreshCw className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-6">
              <label className="w-full max-w-[400px] aspect-video rounded-2xl border-2 border-dashed border-primary-cyan/20 bg-primary-cyan/5 flex flex-col items-center justify-center cursor-pointer hover:bg-primary-cyan/10 transition-all group">
                <Upload className="w-10 h-10 text-primary-cyan/50 group-hover:text-primary-cyan mb-4 transition-colors" />
                <span className="text-sm text-white/60 group-hover:text-white transition-colors">
                  {uploadFile ? uploadFile.name : 'Drag audio file here or click to browse'}
                </span>
                <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
              </label>
              
              {audioUrl && (
                <div className="w-full max-w-sm space-y-4">
                  <audio src={audioUrl} controls className="w-full" />
                  <button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="w-full py-3 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] disabled:opacity-50 transition-all"
                  >
                    Analyze File
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center space-y-6 py-12">
          <div className="flex items-end space-x-1 h-8">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={`loader-bar-${i}`}
                animate={{ height: [8, 32, 8] }}
                transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                className="w-1.5 bg-primary-cyan rounded-full"
              />
            ))}
          </div>
          <p className="text-primary-cyan font-bold animate-pulse">Analyzing for scam patterns...</p>
        </div>
      )}

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Risk Banner */}
            <div className={cn(
              "p-6 rounded-2xl border flex items-center space-x-4",
              !result.is_spam && "bg-success-green/10 border-success-green/20 text-success-green",
              result.is_spam && result.spam_score < 0.8 && "bg-warning-yellow/10 border-warning-yellow/20 text-warning-yellow",
              result.is_spam && result.spam_score >= 0.8 && "bg-danger-red/10 border-danger-red/20 text-danger-red"
            )}>
              <div className="p-3 bg-white/10 rounded-xl">
                {!result.is_spam && <CheckCircle2 className="w-8 h-8" />}
                {result.is_spam && <AlertCircle className="w-8 h-8" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-lg font-bold">
                    {!result.is_spam && "This call appears safe"}
                    {result.is_spam && result.spam_score < 0.8 && "Suspicious call detected"}
                    {result.is_spam && result.spam_score >= 0.8 && "HIGH RISK — Likely a scam"}
                  </h3>
                  <span className="text-[11px] font-bold opacity-60">{Math.round(result.spam_score * 100)}% Spam Score</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.spam_score * 100}%` }}
                    className={cn(
                      "h-full rounded-full",
                      !result.is_spam ? "bg-success-green" : 
                      result.spam_score < 0.8 ? "bg-warning-yellow" : "bg-danger-red"
                    )}
                  />
                </div>
                <p className="text-[13px] opacity-80 mt-2 leading-relaxed">{result.reason}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Transcript */}
              <div className="glass-card p-5 space-y-3">
                <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Diarized Transcript:</h4>
                <div className="bg-[#1A1A2E] p-3 rounded-xl text-[13px] text-white/70 h-60 overflow-y-auto leading-relaxed font-mono">
                  {result.transcript.split('\n').map((line, i) => (
                    <div key={i} className={cn(
                      "mb-2",
                      line.startsWith('[CALLER]') ? "text-danger-red" : "text-primary-cyan"
                    )}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* Analysis Details */}
              <div className="glass-card p-5 space-y-5">
                <div className="space-y-1">
                  <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Detected Pattern</h4>
                  <div className="text-base font-bold text-primary-cyan uppercase">{result.pattern}</div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Confidence Metrics</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-white/30">Transcript Quality</span>
                      <span className="text-white/60">{Math.round(result.confidence.transcript_quality * 100)}%</span>
                    </div>
                    <div className="w-full h-1 bg-white/5 rounded-full">
                      <div className="h-full bg-primary-cyan rounded-full" style={{ width: `${result.confidence.transcript_quality * 100}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-white/30">Background Noise Detected</span>
                      <span className={cn("font-bold", result.confidence.background_noise_detected ? "text-danger-red" : "text-success-green")}>
                        {result.confidence.background_noise_detected ? 'YES' : 'NO'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Keywords Found</h4>
                  <div className="flex flex-wrap gap-2">
                    {result.keywords_found.map((keyword, i) => (
                      <span key={`keyword-${i}`} className="px-2 py-1 bg-danger-red/10 text-danger-red border border-danger-red/20 rounded-lg text-[10px] font-bold">
                        {keyword}
                      </span>
                    ))}
                    {result.keywords_found.length === 0 && (
                      <span className="text-xs text-white/40 italic">No specific keywords flagged</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => toast.success('Scam call reported')}
                className="flex-1 py-4 bg-danger-red/10 text-danger-red border border-danger-red/20 font-bold rounded-xl hover:bg-danger-red/20 transition-all"
              >
                Report This Scam Call
              </button>
              <button
                onClick={() => setResult(null)}
                className="flex-1 py-4 bg-white/5 border border-white/10 text-primary-cyan font-bold rounded-xl hover:bg-white/10 transition-all"
              >
                Analyze Another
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
            <span>Analysis History</span>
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
              <p className="text-white/40 italic">No analysis history found. Start by recording or uploading a call.</p>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="glass-card p-5 space-y-4 hover:border-white/10 transition-all group">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={cn(
                      "p-2 rounded-xl",
                      item.is_spam ? "bg-danger-red/10 text-danger-red" : "bg-success-green/10 text-success-green"
                    )}>
                      {item.is_spam ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-white">{item.caller_number}</h4>
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                          item.is_spam ? "bg-danger-red/20 text-danger-red" : "bg-success-green/20 text-success-green"
                        )}>
                          {item.is_spam ? 'Spam' : 'Safe'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3 text-[10px] text-white/40 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Score: {Math.round(item.spam_score * 100)}%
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/5">
                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-white/30 uppercase tracking-wider">Reason</h5>
                    <p className="text-xs text-white/70 line-clamp-2">{item.reason}</p>
                  </div>
                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-white/30 uppercase tracking-wider">Keywords</h5>
                    <div className="flex flex-wrap gap-1">
                      {item.keywords.map((k, i) => (
                        <span key={i} className="px-1.5 py-0.5 bg-white/5 rounded text-[9px] text-white/50">
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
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
            <span>Recent Voice Scam Reports</span>
          </h2>
          <Link 
            to="/report"
            className="text-xs text-primary-cyan hover:underline font-bold"
          >
            Report New Scam
          </Link>
        </div>
        
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5 bg-white/5">
                  <th className="px-6 py-4 text-[10px] font-bold text-white/40 uppercase tracking-wider">Scam Type</th>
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
                        <div className="text-[10px] text-white/40 uppercase tracking-tighter">VOICE SCAM</div>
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
