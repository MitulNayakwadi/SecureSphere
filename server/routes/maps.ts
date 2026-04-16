import express from 'express';
import axios from 'axios';

const router = express.Router();

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';
const MAPS_HOST = 'google-map-places.p.rapidapi.com';
const MAPS_BASE = `https://${MAPS_HOST}`;

// ─── Helper headers ────────────────────────────────────────────────────────────
const rapidHeaders = () => ({
  'x-rapidapi-key': RAPIDAPI_KEY,
  'x-rapidapi-host': MAPS_HOST,
});

// ─── GET /api/maps/doctors — Nearby doctor/clinic search ──────────────────────
router.get('/doctors', async (req, res) => {
  const { location, radius = '5000', type = 'doctor' } = req.query;

  if (!location) {
    return res.status(400).json({ error: 'Location (lat,lng) is required' });
  }

  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ error: 'RAPIDAPI_KEY not configured on server' });
  }

  try {
    const response = await axios.get(`${MAPS_BASE}/maps/api/place/nearbysearch/json`, {
      params: {
        location,
        radius,
        type,
        keyword: 'doctor clinic hospital physician',
        language: 'en',
      },
      headers: rapidHeaders(),
    });

    const data = response.data;

    // Normalize the results into a consistent shape
    const results = (data.results || []).map((place: any) => ({
      name: place.name,
      vicinity: place.vicinity || place.formatted_address || '',
      place_id: place.place_id,
      rating: place.rating || null,
      user_ratings_total: place.user_ratings_total || 0,
      open_now: place.opening_hours?.open_now ?? null,
      business_status: place.business_status || 'OPERATIONAL',
      photo_reference: place.photos?.[0]?.photo_reference || null,
      geometry: {
        location: {
          lat: place.geometry?.location?.lat || 0,
          lng: place.geometry?.location?.lng || 0,
        },
      },
    }));

    return res.json({
      status: data.status,
      results,
      next_page_token: data.next_page_token || null,
    });
  } catch (error: any) {
    console.error('Maps /doctors error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      error: 'Failed to find nearby doctors',
      details: error.response?.data || error.message,
    });
  }
});

// ─── GET /api/maps/place-details — Get details for a specific place ───────────
router.get('/place-details', async (req, res) => {
  const { place_id } = req.query;

  if (!place_id) {
    return res.status(400).json({ error: 'place_id is required' });
  }

  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ error: 'RAPIDAPI_KEY not configured on server' });
  }

  try {
    const response = await axios.get(`${MAPS_BASE}/maps/api/place/details/json`, {
      params: {
        place_id,
        fields: 'name,formatted_address,formatted_phone_number,website,rating,opening_hours,reviews',
        language: 'en',
      },
      headers: rapidHeaders(),
    });

    return res.json(response.data);
  } catch (error: any) {
    console.error('Maps /place-details error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      error: 'Failed to get place details',
      details: error.response?.data || error.message,
    });
  }
});

// ─── GET /api/maps/photo — Proxy a Place photo ────────────────────────────────
router.get('/photo', async (req, res) => {
  const { photo_reference, maxwidth = '400' } = req.query;

  if (!photo_reference) {
    return res.status(400).json({ error: 'photo_reference is required' });
  }

  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ error: 'RAPIDAPI_KEY not configured on server' });
  }

  try {
    const response = await axios.get(`${MAPS_BASE}/maps/api/place/photo`, {
      params: { photo_reference, maxwidth },
      headers: rapidHeaders(),
      responseType: 'arraybuffer',
    });

    res.set('Content-Type', response.headers['content-type'] || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(response.data);
  } catch (error: any) {
    console.error('Maps /photo error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({ error: 'Failed to load photo' });
  }
});

// ─── GET /api/maps/streetview — Proxy a Street View image ────────────────────
router.get('/streetview', async (req, res) => {
  const { location, size = '600x400' } = req.query;

  if (!location) {
    return res.status(400).json({ error: 'Location is required' });
  }

  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ error: 'RAPIDAPI_KEY not configured on server' });
  }

  try {
    const response = await axios.get(`${MAPS_BASE}/maps/api/streetview`, {
      params: { location, size },
      headers: rapidHeaders(),
      responseType: 'arraybuffer',
    });

    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(response.data);
  } catch (error: any) {
    console.error('StreetView error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({ error: 'Failed to get street view' });
  }
});

export default router;
