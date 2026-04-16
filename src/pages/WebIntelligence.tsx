import React, { useState, useEffect } from 'react';
import {
  Search, Globe, ExternalLink, ShieldAlert, ShieldCheck,
  Loader2, AlertCircle, TrendingUp, Newspaper, Clock,
  Radio
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';

// ─── RapidAPI: Real-Time News Data ───────────────────────────────────────────
const RAPIDAPI_KEY = import.meta.env.VITE_RAPIDAPI_KEY as string;
const NEWS_API_HOST = 'real-time-news-data.p.rapidapi.com';
const NEWS_API_BASE = `https://${NEWS_API_HOST}`;

interface NewsArticle {
  title: string;
  link: string;
  snippet: string;
  source_name: string;
  source_url?: string;
  published_datetime_utc?: string;
  photo_url?: string;
  authors?: string[];
}

interface NewsResponse {
  status: string;
  request_id?: string;
  data: NewsArticle[];
}

interface RelatedSearch {
  text: string;
  displayText: string;
}

// ─── Fetch live news via RapidAPI ────────────────────────────────────────────
async function fetchNewsIntelligence(query: string): Promise<NewsResponse> {
  const params = new URLSearchParams({
    query,
    limit: '10',
    time_published: 'anytime',
    country: 'IN',
    lang: 'en',
  });

  const res = await fetch(`${NEWS_API_BASE}/search?${params}`, {
    method: 'GET',
    headers: {
      'x-rapidapi-key': RAPIDAPI_KEY,
      'x-rapidapi-host': NEWS_API_HOST,
    },
  });

  if (!res.ok) {
    throw new Error(`News API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// ─── Derive related searches from query ──────────────────────────────────────
function deriveRelated(query: string): RelatedSearch[] {
  const base = query.toLowerCase();
  const suggestions = [
    `${base} complaint`,
    `${base} fraud India`,
    `${base} victim report`,
    `how to avoid ${base}`,
    `${base} RBI alert`,
    `${base} cybercrime`,
  ];
  return suggestions.slice(0, 5).map((t) => ({
    text: t,
    displayText: t.charAt(0).toUpperCase() + t.slice(1),
  }));
}

// ─── Format date helper ───────────────────────────────────────────────────────
function formatDate(iso?: string) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch {
    return iso;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function WebIntelligence() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [related, setRelated] = useState<RelatedSearch[]>([]);
  const [lastQuery, setLastQuery] = useState('');

  useEffect(() => {
    handleSearch('UPI scam India fraud alert');
  }, []);

  const handleSearch = async (searchQuery?: string) => {
    const q = (searchQuery || query).trim();
    if (!q) {
      toast.error('Please enter a search query');
      return;
    }

    setLoading(true);
    setArticles([]);
    setRelated([]);

    try {
      const data = await fetchNewsIntelligence(q);
      if (data.status !== 'OK' && data.status !== 'ok') {
        throw new Error('API returned non-OK status: ' + data.status);
      }
      setArticles(data.data || []);
      setRelated(deriveRelated(q));
      setLastQuery(q);
      toast.success(`Found ${data.data?.length ?? 0} live news results`);
    } catch (error: any) {
      console.error('News API error:', error);
      toast.error('Failed to fetch news — check RapidAPI key or quota');
    } finally {
      setLoading(false);
    }
  };

  const quickSearches = [
    'UPI scam India 2025',
    'suspicious job offers WhatsApp fraud',
    'fake electricity bill SMS scam',
    'phishing website India cyber crime',
    'OTP scam bank fraud India',
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8 page-transition">
      {/* Header */}
      <div className="text-center space-y-3 lg:space-y-4">
        <div className="inline-flex p-3 lg:p-4 rounded-2xl lg:rounded-3xl bg-primary-cyan/10 border border-primary-cyan/20">
          <Globe className="w-8 h-8 lg:w-10 lg:h-10 text-primary-cyan" />
        </div>
        <h1 className="text-2xl lg:text-4xl font-heading font-bold">
          Web Intelligence Engine
        </h1>
        <p className="text-sm lg:text-base text-white/60 max-w-2xl mx-auto px-4">
          Search live news and scam reports using Real-Time News Data API.
          Stay ahead of fraud with up-to-the-minute intelligence.
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs">
          <Radio className="w-3 h-3 animate-pulse" />
          Live News Feed — Powered by RapidAPI
        </div>
      </div>

      {/* Search card */}
      <div className="glass-card p-5 lg:p-8 space-y-5 lg:space-y-6">
        <div className="space-y-3 lg:space-y-4">
          <label className="text-[11px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            Intelligence Query
          </label>
          <div className="flex flex-col sm:flex-row gap-3 lg:gap-4">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search: company name, scam type, phone number..."
              className="flex-1 bg-[#0A0A0F] border border-white/10 rounded-xl px-4 lg:px-6 py-3 lg:py-4 text-sm lg:text-base text-white focus:border-primary-cyan outline-none transition-all"
            />
            <button
              onClick={() => handleSearch()}
              disabled={loading || !query.trim()}
              className="px-6 lg:px-8 py-3 lg:py-4 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span className="text-sm lg:text-base">Analyze</span>
            </button>
          </div>
        </div>

        {/* Quick searches */}
        <div className="flex flex-wrap gap-1.5 lg:gap-2">
          {quickSearches.map((q, i) => (
            <button
              key={`quick-${i}`}
              onClick={() => {
                setQuery(q);
                handleSearch(q);
              }}
              className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-[10px] lg:text-xs text-white/60 hover:border-primary-cyan hover:text-primary-cyan transition-all"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-16 space-y-4"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-primary-cyan/20 border-t-primary-cyan animate-spin" />
              <Radio className="absolute inset-0 m-auto w-6 h-6 text-primary-cyan" />
            </div>
            <p className="text-white/50 text-sm animate-pulse">
              Scanning live news feeds…
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {!loading && articles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-4 gap-8"
          >
            {/* Main results */}
            <div className="lg:col-span-3 space-y-3 lg:space-y-4">
              <h3 className="text-lg lg:text-xl font-bold flex items-center gap-2 mb-4 lg:mb-6">
                <Newspaper className="w-4 h-4 lg:w-5 lg:h-5 text-warning-yellow" />
                Live News Results
                {lastQuery && (
                  <span className="text-sm font-normal text-white/40 ml-1">
                    for &quot;{lastQuery}&quot;
                  </span>
                )}
              </h3>

              {articles.map((article, i) => (
                <motion.div
                  key={`${article.link}-${i}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="glass-card p-4 lg:p-6 hover:border-white/20 transition-all group"
                >
                  <div className="flex justify-between items-start gap-3 lg:gap-4">
                    <div className="space-y-1.5 lg:space-y-2 flex-1 min-w-0">
                      <a
                        href={article.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base lg:text-lg font-bold text-white group-hover:text-primary-cyan transition-colors line-clamp-2 block"
                      >
                        {article.title}
                      </a>

                      <div className="flex flex-wrap items-center gap-3 text-[10px] text-white/40 uppercase tracking-widest">
                        <span className="flex items-center gap-1">
                          <Globe className="w-2.5 h-2.5" />
                          {article.source_name}
                        </span>
                        {article.published_datetime_utc && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {formatDate(article.published_datetime_utc)}
                          </span>
                        )}
                      </div>

                      {article.snippet && (
                        <p className="text-[13px] lg:text-sm text-white/60 leading-relaxed line-clamp-3">
                          {article.snippet}
                        </p>
                      )}
                    </div>

                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 p-1.5 lg:p-2 bg-white/5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                    </a>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-4 lg:space-y-6">
              <div className="glass-card p-5 lg:p-6 space-y-3 lg:space-y-4">
                <h4 className="text-[11px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-primary-cyan" />
                  Related Intel
                </h4>
                <div className="space-y-1.5 lg:space-y-2">
                  {related.map((s, i) => (
                    <button
                      key={`related-${i}`}
                      onClick={() => {
                        setQuery(s.text);
                        handleSearch(s.text);
                      }}
                      className="w-full text-left p-2.5 lg:p-3 rounded-xl bg-white/5 border border-white/5 hover:border-primary-cyan/30 text-[12px] lg:text-sm text-white/70 hover:text-white transition-all"
                    >
                      {s.displayText}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-card p-5 lg:p-6 bg-primary-cyan/5 border-primary-cyan/20 space-y-3 lg:space-y-4">
                <div className="flex items-center gap-2 text-primary-cyan">
                  <ShieldCheck className="w-4 h-4 lg:w-5 lg:h-5" />
                  <h4 className="text-[11px] font-bold uppercase tracking-widest">
                    Pro Tip
                  </h4>
                </div>
                <p className="text-[11px] lg:text-xs text-white/70 leading-relaxed">
                  Look for keywords like &quot;scam&quot;, &quot;fraud&quot;,
                  &quot;complaint&quot;, or &quot;fake&quot; in the
                  snippets. If multiple independent sources report similar
                  issues, the risk is extremely high.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* No results */}
      <AnimatePresence>
        {!loading && lastQuery && articles.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center space-y-4"
          >
            <AlertCircle className="w-12 h-12 text-white/10 mx-auto" />
            <p className="text-white/40 italic">
              No news results found for &quot;{lastQuery}&quot;. Try a broader
              query.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* No API key warning */}
      {!RAPIDAPI_KEY && (
        <div className="glass-card p-6 border-red-500/30 bg-red-500/5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-sm text-red-300">
            <strong>Missing API Key:</strong> Set{' '}
            <code className="bg-red-900/30 px-1 rounded">VITE_RAPIDAPI_KEY</code>{' '}
            in your <code>.env</code> file to enable live news fetching.
          </p>
        </div>
      )}
    </div>
  );
}
