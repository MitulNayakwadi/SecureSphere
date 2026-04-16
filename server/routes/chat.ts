import express from 'express';
import axios from 'axios';

const router = express.Router();

router.post('/llama', async (req, res) => {
  try {
    const { messages, web_access = false } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const apiKey = process.env.RAPIDAPI_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'RAPIDAPI_KEY is not configured' });
    }

    const options = {
      method: 'POST',
      url: 'https://open-ai21.p.rapidapi.com/conversationllama',
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': 'open-ai21.p.rapidapi.com',
        'Content-Type': 'application/json'
      },
      data: {
        messages: messages,
        web_access: web_access
      }
    };

    const response = await axios.request(options);
    res.json(response.data);
  } catch (error: any) {
    console.error('Llama Chat Error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to get response from AI Assistant',
      details: error.response?.data || error.message
    });
  }
});

export default router;
