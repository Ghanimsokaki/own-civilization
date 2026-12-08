// GET    /api/worlds/:id   load one saved world
// DELETE /api/worlds/:id   delete it
import { readWorld, deleteWorld, send, ID_RE } from '../../lib/store.js';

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
      return (await deleteWorld(id)) ? send(res, 200, { ok: true }) : send(res, 404, { error: 'World not found.' });
    }
    res.setHeader('Allow', 'GET, DELETE');
    return send(res, 405, { error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Storage error. Is a Vercel Blob store connected to this project?' });
  }
}
