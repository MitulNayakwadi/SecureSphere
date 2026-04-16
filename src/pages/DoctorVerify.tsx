import React, { useState, useEffect, useRef } from 'react';
import {
  Stethoscope, Search, CheckCircle2, AlertCircle, ExternalLink,
  ChevronDown, ChevronUp, MapPin, Navigation, Loader2, Shield,
  RefreshCw, Map as MapIcon, List, Star, Clock
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '../context/LanguageContext';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { supabase } from '../lib/supabase';

// ── Fix default Leaflet marker icons (Vite asset bundling issue) ──────────────
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom cyan doctor marker
const doctorIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// ── Leaflet helper: auto-recenter when userLocation changes ──────────────────
function MapAutoCenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => { map.setView(center, 14); }, [center, map]);
  return null;
}

// ── Gemini (self-contained, mirrors QRValidator approach) ────────────────────
const GEMINI_KEY =
  (import.meta.env.VITE_GEMINI_API_KEY as string) ||
  (typeof process !== 'undefined' ? (process.env as any)?.GEMINI_API_KEY : '') ||
  '';
const geminiClient = GEMINI_KEY ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const GEMINI_MODEL = 'gemini-2.0-flash';

// ── Types ─────────────────────────────────────────────────────────────────────
interface DoctorResult {
  found: boolean;
  source?: 'database';
  doctor?: {
    name: string;
    registration_number: string;
    specialty: string;
    council: string;
    state: string;
    status: string;
  };
  confidence?: string;
  warning?: string;
  verification_tips?: string[];
  official_links?: { name: string; url: string }[];
  message?: string;
}

interface NearbyDoctor {
  name: string;
  vicinity: string;
  place_id: string;
  rating?: number | null;
  user_ratings_total?: number;
  open_now?: boolean | null;
  business_status?: string;
  photo_reference?: string | null;
  geometry: { location: { lat: number; lng: number } };
}

const SPECIALTIES = [
  'All', 'General Physician', 'Cardiologist', 'Dermatologist', 'Neurologist',
  'Gynecologist', 'Pediatrician', 'Orthopedic', 'Psychiatrist', 'Oncologist', 'Other',
];

const STATES = [
  'All', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep', 'Andaman and Nicobar Islands',
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function DoctorVerify() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'verify' | 'nearby'>('verify');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [formData, setFormData] = useState({ name: '', registrationNumber: '', specialty: 'All', state: 'All' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DoctorResult | null>(null);
  const [expandedTip, setExpandedTip] = useState<number | null>(null);

  // Nearby
  const [nearbyDoctors, setNearbyDoctors] = useState<NearbyDoctor[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<NearbyDoctor | null>(null);
  const [locationError, setLocationError] = useState('');

  // ── Doctor Verification (Gemini AI) ────────────────────────────────────────
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) { toast.error('Doctor name is required'); return; }

    setLoading(true);
    setResult(null);

    try {
      // 1. Search Supabase DB first
      let query = supabase.from('doctors').select('*').ilike('name', `%${formData.name}%`);
      if (formData.registrationNumber) query = query.eq('registration_number', formData.registrationNumber);
      const { data: doctors } = await query;

      if (doctors && doctors.length > 0) {
        setResult({ found: true, source: 'database', doctor: doctors[0] });
        toast.success('Doctor verified in database');
        setLoading(false);
        return;
      }

      // 2. Gemini AI guidance
      if (!geminiClient) throw new Error('Gemini not configured');

      const prompt = `A user wants to verify this doctor in India:
Name: ${formData.name}
Registration Number: ${formData.registrationNumber || 'not provided'}
Specialty: ${formData.specialty}
State: ${formData.state}

Based on general knowledge of Indian medical licensing patterns, provide guidance.
Respond ONLY with this exact JSON:
{
  "found": false,
  "confidence": "LOW" | "MEDIUM" | "HIGH",
  "warning": "string or null",
  "verification_tips": ["tip1", "tip2", "tip3"],
  "official_links": [
    {"name": "NMC India", "url": "https://www.nmc.org.in"},
    {"name": "NMR Search", "url": "https://www.nmc.org.in/information-desk/for-students-starting-their-medical-journey/nmr/"}
  ],
  "message": "explanation for user"
}`;

      const response = await geminiClient.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });

      const raw = response.text || '{}';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      const aiResult = JSON.parse(cleaned);
      setResult(aiResult);
      toast.success('AI guidance generated');
    } catch (error: any) {
      console.error('Doctor verify error:', error);
      toast.error('Verification failed — check console');
    } finally {
      setLoading(false);
    }
  };

  // ── Nearby Doctors via OpenStreetMap Nominatim + Overpass ──────────────────
  const findNearbyDoctors = async () => {
    setNearbyLoading(true);
    setNearbyDoctors([]);
    setLocationError('');
    setSelectedDoctor(null);

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      setNearbyLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude: lat, longitude: lng } = position.coords;
        setUserLocation({ lat, lng });

        // First try RapidAPI Google Maps backend
        try {
          const res = await fetch(`/api/maps/doctors?location=${lat},${lng}&radius=5000&type=doctor`);
          const data = await res.json();

          if (res.ok && data.results && data.results.length > 0) {
            setNearbyDoctors(data.results);
            toast.success(`Found ${data.results.length} doctors via Google Maps`);
            setNearbyLoading(false);
            return;
          }
        } catch (apiErr) {
          console.log('Google Maps API failed, using OpenStreetMap Overpass…', apiErr);
        }

        // Fallback: OpenStreetMap Overpass API (completely free, no key)
        try {
          const delta = 0.05; // ~5.5 km radius
          const bbox = `${lat - delta},${lng - delta},${lat + delta},${lng + delta}`;
          const overpassQuery = `
            [out:json][timeout:25];
            (
              node["amenity"="clinic"](${bbox});
              node["amenity"="doctors"](${bbox});
              node["amenity"="hospital"](${bbox});
              node["healthcare"="doctor"](${bbox});
              node["healthcare"="clinic"](${bbox});
            );
            out body;
          `.trim();

          const overpassRes = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: overpassQuery,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          });

          const overpassData = await overpassRes.json();
          const elements = overpassData.elements || [];

          if (elements.length > 0) {
            const doctors: NearbyDoctor[] = elements.slice(0, 20).map((el: any) => ({
              name: el.tags?.name || el.tags?.['name:en'] || 'Medical Facility',
              vicinity: el.tags?.['addr:street']
                ? `${el.tags['addr:housenumber'] || ''} ${el.tags['addr:street']}, ${el.tags['addr:city'] || ''}`.trim()
                : el.tags?.['addr:city'] || el.tags?.description || 'Nearby',
              place_id: `osm-${el.id}`,
              rating: null,
              user_ratings_total: 0,
              open_now: null,
              business_status: 'OPERATIONAL',
              photo_reference: null,
              geometry: { location: { lat: el.lat, lng: el.lon } },
            }));
            setNearbyDoctors(doctors);
            toast.success(`Found ${doctors.length} medical facilities via OpenStreetMap`);
          } else {
            toast('No medical facilities found nearby via OpenStreetMap.', { icon: '📍' });
          }
        } catch (osmErr: any) {
          console.error('OpenStreetMap Overpass error:', osmErr);
          setLocationError('Could not load nearby doctors. Check your connection.');
          toast.error('Failed to load nearby medical facilities');
        } finally {
          setNearbyLoading(false);
        }
      },
      (err) => {
        setNearbyLoading(false);
        const msg = err.code === 1
          ? 'Location access denied. Please enable location permissions.'
          : 'Could not get your location. Please try again.';
        setLocationError(msg);
        toast.error(msg);
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  // ── OSM directions link ───────────────────────────────────────────────────
  const osmDirectionsUrl = (doc: NearbyDoctor) =>
    `https://www.openstreetmap.org/directions?from=${userLocation?.lat},${userLocation?.lng}&to=${doc.geometry.location.lat},${doc.geometry.location.lng}`;

  const osmMarkerUrl = (doc: NearbyDoctor) =>
    `https://www.openstreetmap.org/?mlat=${doc.geometry.location.lat}&mlon=${doc.geometry.location.lng}&zoom=17`;

  const verificationTips = [
    { title: 'Check NMC Website', content: 'The National Medical Commission (NMC) maintains the Indian Medical Register. You can search by name or registration number at nmc.org.in.' },
    { title: 'Check State Medical Council', content: 'Each state has its own medical council. Doctors must be registered with the council of the state where they practice.' },
    { title: 'Ask for Registration Certificate', content: 'Every registered medical practitioner is required to display their registration certificate. Ask to see it.' },
    { title: 'Call the Hospital Directly', content: 'If the doctor claims affiliate with a specific hospital, call the admin to confirm credentials.' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 page-transition">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-primary-cyan/10 border border-primary-cyan/20 mb-4">
          <Stethoscope className="w-8 h-8 text-primary-cyan" />
        </div>
        <h1 className="text-2xl lg:text-3xl font-heading font-bold">Doctor Verification & Search</h1>
        <p className="text-sm text-white/60">Verify credentials or find trusted medical professionals near you</p>
        <div className="flex items-center justify-center gap-3 flex-wrap pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-cyan/10 border border-primary-cyan/20 text-primary-cyan text-xs font-bold">
            <MapIcon className="w-3 h-3" /> OpenStreetMap Powered
          </span>
          <span className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold",
            geminiClient ? "bg-primary-cyan/10 border-primary-cyan/20 text-primary-cyan" : "bg-warning-yellow/10 border-warning-yellow/20 text-warning-yellow"
          )}>
            {geminiClient ? '🤖 Gemini AI Active' : '⚠️ No Gemini Key'}
          </span>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-white/5">
          {[
            { id: 'verify' as const, label: 'Verify Doctor', icon: Shield },
            { id: 'nearby' as const, label: 'Find Nearby', icon: MapPin },
          ].map(({ id, label, icon: Icon }) => (
            <button key={id}
              onClick={() => {
                setActiveTab(id);
                if (id === 'nearby' && nearbyDoctors.length === 0 && !nearbyLoading) findNearbyDoctors();
              }}
              className={cn(
                "flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors",
                activeTab === id ? "text-primary-cyan border-b-2 border-primary-cyan bg-primary-cyan/5" : "text-white/40 hover:text-white"
              )}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>

        <div className="p-5 lg:p-8">
          {/* ── Verify Tab ─────────────────────────────────────────────────── */}
          {activeTab === 'verify' ? (
            <div className="space-y-8">
              <form onSubmit={handleVerify} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: 'Doctor Name', key: 'name', placeholder: 'e.g. Dr. Rajesh Kumar', required: true },
                    { label: 'Registration Number', key: 'registrationNumber', placeholder: 'e.g. MH-12345' },
                  ].map(({ label, key, placeholder, required }) => (
                    <div key={key} className="space-y-1.5">
                      <label className="text-xs font-bold text-white/40 uppercase tracking-wider">{label}</label>
                      <input type="text" value={(formData as any)[key]}
                        onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                        placeholder={placeholder} required={required}
                        className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary-cyan outline-none transition-colors" />
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-wider">Specialty</label>
                    <select value={formData.specialty} onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                      className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary-cyan outline-none transition-colors">
                      {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-wider">State</label>
                    <select value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full bg-[#1A1A2E] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary-cyan outline-none transition-colors">
                      {STATES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <button type="submit" disabled={loading}
                  className="w-full py-4 bg-primary-cyan text-black font-bold rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.5)] disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Search className="w-5 h-5" /><span>Verify Doctor</span></>}
                </button>
              </form>

              <AnimatePresence>
                {result && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    {result.found && result.doctor ? (
                      <div className="p-6 rounded-2xl bg-success-green/10 border border-success-green/20">
                        <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-success-green/20 rounded-full">
                              <CheckCircle2 className="w-8 h-8 text-success-green" />
                            </div>
                            <div>
                              <h2 className="text-xl font-bold text-white">{result.doctor.name}</h2>
                              <div className="inline-block px-2 py-0.5 bg-success-green/20 text-success-green rounded text-[10px] font-bold mt-1">
                                Reg No: {result.doctor.registration_number}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] text-white/40 uppercase mb-1">Status</div>
                            <div className="text-success-green font-bold uppercase">{result.doctor.status}</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-5 border-t border-white/10">
                          {[
                            ['Specialty', result.doctor.specialty],
                            ['Council', result.doctor.council],
                            ['State', result.doctor.state],
                            ['Source', 'Official Registry'],
                          ].map(([k, v]) => (
                            <div key={k}>
                              <div className="text-[10px] text-white/40 uppercase mb-1">{k}</div>
                              <div className="text-sm font-medium">{v}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 rounded-2xl bg-warning-yellow/10 border border-warning-yellow/20">
                        <div className="flex items-center gap-3 mb-3">
                          <AlertCircle className="w-7 h-7 text-warning-yellow" />
                          <h2 className="text-lg font-bold text-white">Doctor not found in database</h2>
                        </div>
                        <p className="text-sm text-white/70 mb-5 leading-relaxed">
                          {result.message || "This doesn't mean the doctor is fake. Please verify at official registries."}
                        </p>
                        {result.warning && (
                          <div className="p-3 bg-danger-red/10 border border-danger-red/20 rounded-xl text-sm text-danger-red mb-4">
                            ⚠️ {result.warning}
                          </div>
                        )}
                        <div className="space-y-3">
                          <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">AI Verification Guidance</h4>
                          <ul className="space-y-2">
                            {result.verification_tips?.map((tip, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-white/60">
                                <div className="w-1.5 h-1.5 rounded-full bg-primary-cyan mt-2 shrink-0" />
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="mt-5 flex flex-wrap gap-3">
                          {result.official_links?.map((link, i) => (
                            <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold hover:bg-white/10 transition-colors">
                              {link.name} <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            /* ── Nearby Tab ────────────────────────────────────────────────── */
            <div className="space-y-5">
              {/* Controls row */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-primary-cyan" /> Doctors Near You
                  </h3>
                  <div className="flex bg-white/5 rounded-lg p-1 border border-white/10">
                    {[
                      { mode: 'list' as const, icon: List },
                      { mode: 'map' as const, icon: MapIcon },
                    ].map(({ mode, icon: Icon }) => (
                      <button key={mode} onClick={() => setViewMode(mode)}
                        className={cn("p-1.5 rounded-md transition-all", viewMode === mode ? "bg-primary-cyan text-black shadow-lg" : "text-white/40 hover:text-white")}>
                        <Icon className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={findNearbyDoctors} disabled={nearbyLoading}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-bold hover:bg-white/10 transition-all flex items-center gap-2">
                  {nearbyLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  Refresh
                </button>
              </div>

              {/* OSM attribution */}
              <div className="text-[10px] text-white/30 flex items-center gap-1">
                <MapIcon className="w-3 h-3" />
                Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="text-primary-cyan hover:underline">OpenStreetMap</a> contributors · Medical data via Overpass API
              </div>

              {/* Location error */}
              {locationError && !nearbyLoading && (
                <div className="p-4 rounded-xl bg-danger-red/10 border border-danger-red/20 text-sm text-danger-red flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{locationError}</span>
                </div>
              )}

              {/* Loading */}
              {nearbyLoading && (
                <div className="py-12 flex flex-col items-center gap-4">
                  <Loader2 className="w-8 h-8 text-primary-cyan animate-spin" />
                  <p className="text-white/40 animate-pulse">Scanning for nearby medical professionals…</p>
                </div>
              )}

              {/* ── MAP VIEW — Full Leaflet OSM map ────────────────────────── */}
              {!nearbyLoading && viewMode === 'map' && (
                <div className="space-y-3">
                  {userLocation ? (
                    <div className="rounded-2xl overflow-hidden border border-white/10" style={{ height: '450px', zIndex: 0 }}>
                      <MapContainer
                        center={[userLocation.lat, userLocation.lng]}
                        zoom={14}
                        style={{ height: '100%', width: '100%' }}
                        className="z-0"
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <MapAutoCenter center={[userLocation.lat, userLocation.lng]} />

                        {/* User location marker */}
                        <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                          <Popup><strong>📍 Your Location</strong></Popup>
                        </Marker>

                        {/* Doctor markers */}
                        {nearbyDoctors.map((doc) => (
                          <Marker
                            key={doc.place_id}
                            position={[doc.geometry.location.lat, doc.geometry.location.lng]}
                            icon={doctorIcon}
                            eventHandlers={{ click: () => setSelectedDoctor(doc) }}
                          >
                            <Popup>
                              <div className="min-w-[180px]">
                                <strong className="block mb-1">{doc.name}</strong>
                                <p className="text-xs text-gray-600 mb-2">{doc.vicinity}</p>
                                {doc.rating && <p className="text-xs">⭐ {doc.rating}</p>}
                                <a
                                  href={osmDirectionsUrl(doc)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-blue-600 hover:underline block mt-1"
                                >
                                  Get Directions →
                                </a>
                              </div>
                            </Popup>
                          </Marker>
                        ))}
                      </MapContainer>
                    </div>
                  ) : (
                    <div className="h-[450px] rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center bg-black/40">
                      <div className="text-center space-y-4">
                        <MapIcon className="w-12 h-12 text-white/10 mx-auto" />
                        <p className="text-white/40 italic">Click &ldquo;Refresh&rdquo; to load your location on the map.</p>
                        <button onClick={findNearbyDoctors}
                          className="px-6 py-2.5 bg-primary-cyan text-black font-bold text-sm rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all inline-flex items-center gap-2">
                          <Navigation className="w-4 h-4" /> Use My Location
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Selected doctor detail card */}
                  <AnimatePresence>
                    {selectedDoctor && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                        className="glass-card p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <h4 className="font-bold text-white">{selectedDoctor.name}</h4>
                          <p className="text-xs text-white/50 flex items-center gap-1"><MapPin className="w-3 h-3" />{selectedDoctor.vicinity}</p>
                          {selectedDoctor.rating && (
                            <span className="flex items-center gap-1 text-xs text-warning-yellow font-bold">
                              <Star className="w-3 h-3 fill-warning-yellow" />{selectedDoctor.rating}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <a href={osmDirectionsUrl(selectedDoctor)} target="_blank" rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-primary-cyan text-black text-xs font-bold rounded-lg hover:opacity-90 transition-all">
                            Directions
                          </a>
                          <button onClick={() => setSelectedDoctor(null)} className="px-3 py-1.5 bg-white/5 border border-white/10 text-xs font-bold rounded-lg hover:bg-white/10 transition-all">
                            ✕
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* ── LIST VIEW ───────────────────────────────────────────────── */}
              {!nearbyLoading && viewMode === 'list' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {nearbyDoctors.map((doc, i) => (
                    <motion.div key={doc.place_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      className="glass-card p-4 space-y-3 hover:border-primary-cyan/30 transition-all group cursor-pointer"
                      onClick={() => { setViewMode('map'); setSelectedDoctor(doc); }}>

                      {/* Placeholder icon (no photos with OSM) */}
                      <div className="w-full h-24 rounded-xl bg-primary-cyan/5 border border-primary-cyan/10 flex items-center justify-center">
                        <Stethoscope className="w-8 h-8 text-primary-cyan/30" />
                      </div>

                      <div className="space-y-1">
                        <h4 className="font-bold text-white group-hover:text-primary-cyan transition-colors text-sm">{doc.name}</h4>
                        <p className="text-xs text-white/50 flex items-center gap-1"><MapPin className="w-3 h-3 shrink-0" />{doc.vicinity}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {doc.rating && (
                          <span className="flex items-center gap-1 text-xs text-warning-yellow font-bold bg-warning-yellow/10 px-2 py-0.5 rounded-full">
                            <Star className="w-3 h-3 fill-warning-yellow" />{doc.rating}
                          </span>
                        )}
                        {doc.open_now !== null && (
                          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full",
                            doc.open_now ? "bg-success-green/10 text-success-green" : "bg-danger-red/10 text-danger-red")}>
                            <Clock className="w-2.5 h-2.5 inline mr-0.5" />
                            {doc.open_now ? 'Open' : 'Closed'}
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <a href={osmDirectionsUrl(doc)} target="_blank" rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-primary-cyan bg-primary-cyan/5 border border-primary-cyan/20 rounded-xl hover:bg-primary-cyan/10 transition-all">
                          <Navigation className="w-3 h-3" /> Directions
                        </a>
                        <a href={osmMarkerUrl(doc)} target="_blank" rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-white/60 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
                          <MapIcon className="w-3 h-3" /> OSM Map
                        </a>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!nearbyLoading && nearbyDoctors.length === 0 && !locationError && (
                <div className="py-12 text-center space-y-4 glass-card border-dashed">
                  <MapPin className="w-12 h-12 text-white/10 mx-auto" />
                  <p className="text-white/40 italic">No doctors found nearby. Try refreshing or check your location settings.</p>
                  <button onClick={findNearbyDoctors}
                    className="px-6 py-2.5 bg-primary-cyan text-black font-bold text-sm rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all inline-flex items-center gap-2">
                    <Navigation className="w-4 h-4" /> Find Nearby Doctors
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Static verification tips */}
      <div className="space-y-3">
        <h3 className="text-lg font-heading font-bold">How to verify a doctor in India</h3>
        <div className="space-y-2">
          {verificationTips.map((tip, i) => (
            <div key={i} className="glass-card overflow-hidden">
              <button onClick={() => setExpandedTip(expandedTip === i ? null : i)}
                className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                <span className="text-sm font-bold text-white/80">{tip.title}</span>
                {expandedTip === i ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              <AnimatePresence>
                {expandedTip === i && (
                  <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                    <div className="p-4 pt-0 text-sm text-white/60 leading-relaxed">{tip.content}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
