// GET  /api/worlds   list shared worlds
// POST /api/worlds   share a world: { id, key, name, data }. key is the sharing browser's secret.
import { listWorlds, saveWorld, send, ID_RE, KEY_RE, MAX_BYTES } from '../../lib/store.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      return send(res, 200, { storage: 'vercel-blob', worlds: await listWorlds() });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || typeof body !== 'object' || !body.data || typeof body.data !== 'object') return send(res, 400, { error: 'Missing world data.' });
      const id = String(body.id || ''), key = String(body.key || '');
      if (!ID_RE.test(id)) return send(res, 400, { error: 'Bad world id.' });
      if (!KEY_RE.test(key)) return send(res, 400, { error: 'Missing owner key.' });
      const name = String(body.name || 'Untitled world').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40) || 'Untitled world';
      const year = Math.max(0, Math.min(1e7, Math.floor(Number(body.data.year) || 0)));
      const json = JSON.stringify(body.data);
      if (Buffer.byteLength(json) > MAX_BYTES) return send(res, 413, { error: 'This world is too big to share.' });
      if ((await saveWorld(id, key, name, year, json)) === 'forbidden') return send(res, 403, { error: 'Another player shared this world. Only they can replace it.' });
      return send(res, 200, { id, name, year, savedAt: new Date().toISOString() });
    }
    res.setHeader('Allow', 'GET, POST');
    return send(res, 405, { error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Storage error. Is a Vercel Blob store connected to this project?' });
  }
}
