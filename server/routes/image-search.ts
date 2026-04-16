import express from 'express';
import axios from 'axios';

const router = express.Router();

router.get('/search', async (req, res) => {
  try {
    const { query, limit = 10, safe_search = 'off', region = 'us' } = req.query;

    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const apiKey = process.env.RAPIDAPI_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'RAPIDAPI_KEY is not configured' });
    }

    const options = {
      method: 'GET',
      url: 'https://real-time-image-search.p.rapidapi.com/search',
      params: {
        query: query,
        limit: limit,
        size: 'any',
        color: 'any',
        type: 'any',
        time: 'any',
        usage_rights: 'any',
        file_type: 'any',
        aspect_ratio: 'any',
        safe_search: safe_search,
        region: region
      },
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': 'real-time-image-search.p.rapidapi.com'
      }
    };

    const response = await axios.request(options);
    res.json(response.data);
  } catch (error: any) {
    console.error('Image Search Error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to perform image search',
      details: error.response?.data || error.message
    });
  }
});

export default router;
