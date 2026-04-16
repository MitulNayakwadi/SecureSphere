import express from 'express';
import axios from 'axios';

const router = express.Router();

router.post('/search', async (req, res) => {
  try {
    const { imageUrl, language = 'en' } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ error: 'Image URL is required' });
    }

    const apiKey = process.env.RAPIDAPI_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'RAPIDAPI_KEY is not configured' });
    }

    const options = {
      method: 'GET',
      url: 'https://real-time-lens-data.p.rapidapi.com/search',
      params: {
        url: imageUrl,
        lang: language
      },
      headers: {
        'x-api-key': apiKey,
        'x-api-host': 'real-time-lens-data.p.rapidapi.com'
      }
    };

    const response = await axios.request(options);
    console.log('Lens Search Success:', response.status);
    res.json(response.data);
  } catch (error: any) {
    console.error('Lens Search Error Status:', error.response?.status);
    console.error('Lens Search Error Data:', JSON.stringify(error.response?.data || {}, null, 2));
    console.error('Lens Search Error Message:', error.message);
    
    res.status(error.response?.status || 500).json({
      error: 'Failed to perform visual search',
      details: error.response?.data || error.message
    });
  }
});

export default router;
