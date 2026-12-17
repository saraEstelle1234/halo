/**
 * Vercel Serverless API — /api/bookings (conectado a Supabase)
 * Requiere en Vercel Environment Variables:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

function toRow(b) {
  return {
    id: b.id,
    branch_id: b.branchId || 'jockey',
    date: b.date,
    time: b.time,
    service_id: b.serviceId,
    sector: b.sector || 'color',
    add_xplex: Boolean(b.addXplex),
    total_amount: Number(b.totalAmount) || 0,
    deposit_amount: Number(b.depositAmount) || 0,
    deposit_paid: Boolean(b.depositPaid),
    client_name: b.clientName || '',
    client_phone: b.clientPhone || '',
    notes: b.notes || '',
    status: b.status || 'pendiente_seña',
    professional: b.professional || 'Cualquiera disponible',
    source: b.source || 'web',
    payment_id: b.paymentId || null,
    created_at: b.createdAt || new Date().toISOString()
  };
}

function fromRow(r) {
  return {
    id: r.id,
    branchId: r.branch_id || 'jockey',
    date: r.date,
    time: r.time,
    serviceId: r.service_id,
    sector: r.sector || 'color',
    addXplex: Boolean(r.add_xplex),
    totalAmount: Number(r.total_amount) || 0,
    depositAmount: Number(r.deposit_amount) || 0,
    depositPaid: Boolean(r.deposit_paid),
    clientName: r.client_name || '',
    clientPhone: r.client_phone || '',
    notes: r.notes || '',
    status: r.status || 'pendiente_seña',
    professional: r.professional || 'Cualquiera disponible',
    source: r.source || 'web',
    paymentId: r.payment_id || null,
    createdAt: r.created_at
  };
}

module.exports = async function handler(req, res) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return res.status(200).json({ configured: false, bookings: [] });
  }

  const cleanUrl = url.replace(/\/rest\/v1\/?$/i, '').replace(/\/$/, '');
  const base = `${cleanUrl}/rest/v1/halo_bookings`;
  const headers = {
    apikey: key,
    ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  };

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${base}?select=*&order=date.asc,time.asc`, { headers });
      if (!r.ok) throw new Error(await r.text());
      const rows = await r.json();
      return res.status(200).json({ configured: true, bookings: rows.map(fromRow) });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const r = await fetch(base, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(toRow(body))
      });
      if (!r.ok) throw new Error(await r.text());
      const saved = await r.json();
      return res.status(200).json({ ok: true, booking: saved[0] ? fromRow(saved[0]) : body });
    }

    if (req.method === 'PATCH') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || !body.id) return res.status(400).json({ error: 'Missing id' });
      const r = await fetch(`${base}?id=eq.${encodeURIComponent(body.id)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(toRow(body))
      });
      if (!r.ok) throw new Error(await r.text());
      const saved = await r.json();
      return res.status(200).json({ ok: true, booking: saved[0] ? fromRow(saved[0]) : body });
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
