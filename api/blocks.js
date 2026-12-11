/**
 * Vercel Serverless API — /api/blocks (conectado a Supabase)
 * Requiere en Vercel Environment Variables:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

function toRow(b) {
  return {
    id: b.id,
    branch_id: b.branchId || 'ALL',
    date: b.date,
    time: b.time || 'ALL',
    sector: b.sector || 'ALL',
    reason: b.reason || 'Agenda cerrada'
  };
}

function fromRow(r) {
  return {
    id: r.id,
    branchId: r.branch_id || 'ALL',
    date: r.date,
    time: r.time || 'ALL',
    sector: r.sector || 'ALL',
    reason: r.reason || 'Agenda cerrada'
  };
}

module.exports = async function handler(req, res) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return res.status(200).json({ configured: false, blocks: [] });
  }

  const cleanUrl = url.replace(/\/rest\/v1\/?$/i, '').replace(/\/$/, '');
  const base = `${cleanUrl}/rest/v1/halo_blocks`;
  const headers = {
    apikey: key,
    ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  };

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${base}?select=*&order=date.asc`, { headers });
      if (!r.ok) throw new Error(await r.text());
      const rows = await r.json();
      return res.status(200).json({ configured: true, blocks: rows.map(fromRow) });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const r = await fetch(base, {
        method: 'POST',
        headers,
        body: JSON.stringify(toRow(body))
      });
      if (!r.ok) throw new Error(await r.text());
      const saved = await r.json();
      return res.status(200).json({ ok: true, block: saved[0] ? fromRow(saved[0]) : body });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      const r = await fetch(`${base}?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers
      });
      if (!r.ok) throw new Error(await r.text());
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Supabase error' });
  }
};
