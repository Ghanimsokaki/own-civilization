// GET    /api/worlds/:id   load one shared world
// DELETE /api/worlds/:id   stop sharing it; needs the owner key in the X-Owner-Key header
import { readWorld, deleteWorld, send, ID_RE, KEY_RE } from '../../lib/store.js';

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (!ID_RE.test(id)) return send(res, 400, { error: 'Bad world id.' });
  try {
    if (req.method === 'GET') {
      const json = await readWorld(id);
      if (!json) return send(res, 404, { error: 'World not found.' });
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json');
      return res.status(200).send(json);
    }
    if (req.method === 'DELETE') {
      const key = String(req.headers['x-owner-key'] || '');
      if (!KEY_RE.test(key)) return send(res, 400, { error: 'Missing owner key.' });
      const r = await deleteWorld(id, key);
      if (r === 'missing') return send(res, 404, { error: 'World not found.' });
      if (r === 'forbidden') return send(res, 403, { error: 'Only the player who shared this world can delete it.' });
      return send(res, 200, { ok: true });
    }
    res.setHeader('Allow', 'GET, DELETE');
    return send(res, 405, { error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Storage error. Is a Vercel Blob store connected to this project?' });
  }
}
