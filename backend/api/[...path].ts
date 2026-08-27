import { createApp } from '../server.js';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: any, res: any) {
  try {
    appPromise ??= createApp();
    const app = await appPromise;

    // Vercel may strip the function prefix before invoking a catch-all handler.
    if (typeof req.url === 'string' && !req.url.startsWith('/api/')) {
      req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
    }

    return app(req, res);
  } catch (error) {
    console.error('[Vercel API] Request failed:', error);
    return res.status(500).json({ error: 'API initialization failed' });
  }
}