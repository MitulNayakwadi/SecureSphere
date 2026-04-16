import express from 'express';
import axios from 'axios';
import multer from 'multer';
import FormData from 'form-data';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';
const QR_HOST = 'qr-scanner-api.p.rapidapi.com';

// ─── POST /api/qr/scanimage — Scan a QR from an uploaded file ─────────────────
router.post('/scanimage', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No file uploaded' });
  }

  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ success: false, error: 'RAPIDAPI_KEY not configured' });
  }

  try {
    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: req.file.originalname || 'qr.png',
      contentType: req.file.mimetype || 'image/png',
    });

    const response = await axios.post(
      `https://${QR_HOST}/api/QR/scanimage`,
      form,
      {
        headers: {
          ...form.getHeaders(),
          'x-rapidapi-key': RAPIDAPI_KEY,
          'x-rapidapi-host': QR_HOST,
        },
      }
    );

    const data = response.data;
    const text =
      typeof data === 'string'
        ? data
        : data?.text || data?.data || data?.result || data?.value || null;

    if (text) {
      return res.json({ success: true, text });
    } else {
      return res.json({ success: false, error: 'No QR code found in the image', raw: data });
    }
  } catch (error: any) {
    console.error('QR scanimage error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      success: false,
      error: 'Failed to scan QR image via RapidAPI',
      details: error.response?.data || error.message,
    });
  }
});

// ─── GET /api/qr/decode — Decode QR from a remote image URL ──────────────────
router.get('/decode', async (req, res) => {
  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ success: false, error: 'URL is required' });
  }

  if (!RAPIDAPI_KEY) {
    // Fallback to free qrserver.com
    try {
      const qrServerUrl = `https://api.qrserver.com/v1/read-qr-code/?fileurl=${encodeURIComponent(url)}`;
      const response = await axios.get(qrServerUrl);
      const result = response.data?.[0];
      if (result?.symbol?.[0]?.data) {
        return res.json({ success: true, text: result.symbol[0].data });
      }
      return res.json({ success: false, error: 'Could not find a valid QR code' });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  try {
    const response = await axios.get(`https://${QR_HOST}/api/QR/scanimage`, {
      params: { url },
      headers: {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': QR_HOST,
      },
    });

    const data = response.data;
    const text =
      typeof data === 'string'
        ? data
        : data?.text || data?.data || data?.result || data?.value || null;

    if (text) {
      return res.json({ success: true, text });
    }

    // Fallback if RapidAPI doesn't return useful data
    const fallbackUrl = `https://api.qrserver.com/v1/read-qr-code/?fileurl=${encodeURIComponent(url)}`;
    const fallback = await axios.get(fallbackUrl);
    const fbResult = fallback.data?.[0];
    if (fbResult?.symbol?.[0]?.data) {
      return res.json({ success: true, text: fbResult.symbol[0].data });
    }

    return res.json({ success: false, error: 'Could not find a valid QR code in the image' });
  } catch (error: any) {
    console.error('QR decode error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      success: false,
      error: 'Failed to decode QR from URL',
      details: error.response?.data || error.message,
    });
  }
});

export default router;
