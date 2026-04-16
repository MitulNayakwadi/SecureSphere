import express from 'express';
import axios from 'axios';

const router = express.Router();

router.get('/proxy', async (req, res) => {
  try {
    const { url } = req.query;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const contentType = response.headers['content-type'];
    const base64 = Buffer.from(response.data, 'binary').toString('base64');

    res.json({
      base64: base64,
      mimeType: contentType
    });
  } catch (error: any) {
    console.error('Image Proxy Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch image' });
  }
});

export default router;
