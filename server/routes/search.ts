import express from 'express';
import axios from 'axios';

const router = express.Router();

router.get('/web', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const apiKey = process.env.BING_SEARCH_KEY || process.env.RAPIDAPI_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Search API key is not configured' });
    }

    const options = {
      method: 'GET',
      url: 'https://real-time-news-data.p.rapidapi.com/search',
      params: {
        query: q,
        limit: 10,
        time_published: 'anytime',
        lang: 'en'
      },
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': 'real-time-news-data.p.rapidapi.com'
      }
    };

    const response = await axios.request(options);
    
    // Map the response to the format expected by the frontend
    const articles = response.data.data || [];
    const mappedResults = {
      webPages: {
        value: articles.map((article: any) => {
          let hostname = '';
          try {
            hostname = new URL(article.link).hostname;
          } catch (e) {
            hostname = article.source || 'web';
          }
          
          return {
            name: article.title,
            url: article.link,
            snippet: article.snippet || article.title,
            displayUrl: hostname,
            dateLastCrawled: article.published_datetime_utc
          };
        })
      },
      relatedSearches: {
        value: [] // This API doesn't provide related searches in the same way
      }
    };

    res.json(mappedResults);
  } catch (error: any) {
    console.error('Search Engine Error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to perform web search',
      details: error.response?.data || error.message
    });
  }
});

export default router;
