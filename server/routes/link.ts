import { Router } from 'express';
import axios from 'axios';

const router = Router();

router.post('/fetch-content', async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    // Basic URL validation
    const targetUrl = new URL(url);
    if (!['http:', 'https:'].includes(targetUrl.protocol)) {
      throw new Error('Invalid protocol');
    }

    console.log(`Fetching content for: ${url}`);
    
    const response = await axios.get(url, {
      timeout: 8000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      maxContentLength: 2 * 1024 * 1024, // 2MB limit
      maxRedirects: 5,
    });

    const finalUrl = response.request.res.responseUrl || url;
    const html = response.data;
    
    // Extract title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : 'No title';

    // Extract meta description
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || 
                     html.match(/<meta\s+property="og:description"\s+content="([^"]*)"/i);
    const description = descMatch ? descMatch[1].trim() : '';

    // Simple HTML to text conversion (strip tags)
    const text = typeof html === 'string' 
      ? html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gm, '')
            .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gm, '')
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 6000) // Limit to 6000 chars
      : 'Could not parse content';

    res.json({ 
      content: text, 
      title, 
      description,
      finalUrl,
      originalUrl: url,
      isRedirected: finalUrl !== url
    });
  } catch (error: any) {
    console.error(`Error fetching URL ${url}:`, error.message);
    res.status(500).json({ error: 'Failed to fetch URL content', details: error.message });
  }
});

export default router;
