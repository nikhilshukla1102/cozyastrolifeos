import express, { type Request, type Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
app.use(express.json());

// In-memory deterministic cache for Time Zone API lookups (rounded lat/lng + timestamp hour bucket)
const tzCache = new Map<string, { data: unknown; expiresAt: number }>();

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    engine: 'Jyotish Kendra Ephemeris',
    engineVersion: '1.0.0',
    ephemerisLibrary: 'astronomy-engine (MIT)',
  });
});

// Server-side proxy for Google Maps Platform Time Zone API (avoids browser CORS trap CF1)
app.get('/api/timezone', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const timestamp = Number(req.query.timestamp);

  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180 ||
    !Number.isFinite(timestamp)
  ) {
    res.status(400).json({ error: 'Invalid lat, lng, or timestamp parameter.' });
    return;
  }

  const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  if (!apiKey) {
    res.status(503).json({
      error: 'Time Zone API key not configured',
      fallback: true,
    });
    return;
  }

  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}:${Math.floor(timestamp / 3600)}`;
  const cached = tzCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.data);
    return;
  }

  try {
    const url = new URL('https://maps.googleapis.com/maps/api/timezone/json');
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('timestamp', String(Math.floor(timestamp)));
    url.searchParams.set('key', apiKey);

    const apiRes = await fetch(url.toString());
    if (apiRes.status === 429) {
      res.status(429).json({
        error: 'RESOURCE_EXHAUSTED',
        status: 'RESOURCE_EXHAUSTED',
      });
      return;
    }

    const payload = (await apiRes.json()) as {
      status?: string;
      rawOffset?: number;
      dstOffset?: number;
      timeZoneId?: string;
      timeZoneName?: string;
      errorMessage?: string;
    };

    if (payload.status === 'OVER_QUERY_LIMIT') {
      res.status(429).json({
        error: 'RESOURCE_EXHAUSTED',
        status: 'RESOURCE_EXHAUSTED',
      });
      return;
    }

    if (payload.status !== 'OK') {
      res.status(422).json({
        error: payload.errorMessage || payload.status || 'Unable to resolve timezone.',
        status: payload.status,
      });
      return;
    }

    const result = {
      status: 'OK',
      rawOffset: payload.rawOffset ?? 0,
      dstOffset: payload.dstOffset ?? 0,
      totalOffsetMinutes: Math.round(((payload.rawOffset ?? 0) + (payload.dstOffset ?? 0)) / 60),
      timeZoneId: payload.timeZoneId ?? 'UTC',
      timeZoneName: payload.timeZoneName ?? 'UTC',
    };

    tzCache.set(cacheKey, { data: result, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
    res.json(result);
  } catch (err) {
    console.error('Time Zone proxy error:', err);
    res.status(502).json({ error: 'Time Zone API request failed.', fallback: true });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Jyotish Kendra server listening on http://localhost:${port}`);
  });
}

startServer();
