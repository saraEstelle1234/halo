/**
 * HALO Estilistas — Data Store & Booking Engine Multi-Sucursal
 * Centraliza las 3 sucursales oficiales:
 *  - HALO Paseo del Jockey (Lun a Lun 10:00–22:00 · Nancy, Marina, Vanesa, Gabriela)
 *  - HALO Patio Olmos (Lun a Lun 10:00–22:00 · Jorge, Javier, Patricia)
 *  - HALO Urca (Mar a Sáb 09:00–21:00 · Laura, Georgina, Jesica)
 * Seña previa obligatoria: 10% del valor total del servicio.
 * Elección de estilista: puede elegir un estilista puntual o "Cualquiera disponible".
 */

window.HaloStore = (function () {
  const STORAGE_KEY = 'halo_central_bookings_v2';
  const BLOCKS_KEY = 'halo_central_blocks_v2';
  const HOLIDAYS_KEY = 'halo_jockey_holidays_v1';
  const CREDS_KEY = 'halo_jockey_admin_creds_v1';
  const ADMIN_SESSION_KEY = 'halo_jockey_admin_auth_v1';
  const HOLIDAYS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  const CONFIG = {
    brandName: 'HALO Estilistas',
    whatsappNumber: '5493513079311',
    whatsappDisplay: '+54 9 351 307-9311',
    instagram: '@haloestilistas',
    instagramUrl: 'https://www.instagram.com/haloestilistas/',
    depositRate: 0.10, // 10% obligatorio según DATOS HALO.pdf
    defaultAdminUser: 'haloestilistas',
    defaultAdminPass: 'halo2026'
  };

  function buildTimeSlots(startHour, endHour) {
    const out = [];
    for (let h = startHour; h < endHour; h++) {
      out.push(`${String(h).padStart(2, '0')}:00`);
      out.push(`${String(h).padStart(2, '0')}:30`);
    }
    return out;
  }

  // Sucursales oficiales según DATOS HALO.pdf
  const BRANCHES = {
    jockey: {
      id: 'jockey',
      name: 'HALO Paseo del Jockey',
      short: 'Paseo del Jockey',
      address: 'Paseo del Jockey, Local 201 (Primer Piso) — Av. Elías Yofre y Nores Martínez, Barrio Jardín, Córdoba',
      shortAddress: 'Paseo del Jockey, Local 201 · Córdoba',
      phone: '+54 9 351 735-7252',
      phoneRaw: '5493517357252',
      hoursLabel: 'Lunes a lunes de 10:00 a 22:00 hs',
      openDays: [0, 1, 2, 3, 4, 5, 6], // 0=Dom ... 6=Sáb
      startHour: 10,
      endHour: 22,
      timeSlots: buildTimeSlots(10, 22),
      stylists: ['Nancy', 'Marina', 'Vanesa', 'Gabriela'],
      mapQuery: '-31.4494,-64.1806',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Paseo+del+Jockey+Cordoba+Argentina'
    },
    olmos: {
      id: 'olmos',
      name: 'HALO Patio Olmos',
      short: 'Patio Olmos',
      address: 'Patio Olmos Shopping — Av. Vélez Sarsfield 361, Córdoba',
      shortAddress: 'Patio Olmos Shopping · Córdoba',
      phone: '+54 9 351 574-2485',
      phoneRaw: '5493515742485',
      hoursLabel: 'Lunes a lunes de 10:00 a 22:00 hs',
      openDays: [0, 1, 2, 3, 4, 5, 6],
      startHour: 10,
      endHour: 22,
      timeSlots: buildTimeSlots(10, 22),
      stylists: ['Jorge', 'Javier', 'Patricia'],
      mapQuery: '-31.4198,-64.1883',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Patio+Olmos+Shopping+Cordoba+Argentina'
    },
    urca: {
      id: 'urca',
      name: 'HALO Urca',
      short: 'Urca',
      address: 'Emilio Lamarca 4175, Barrio Urca, Córdoba',
      shortAddress: 'Emilio Lamarca 4175 · Urca, Córdoba',
      phone: '+54 9 351 745-2180',
      phoneRaw: '5493517452180',
      hoursLabel: 'Martes a sábado de 9:00 a 21:00 hs',
      openDays: [2, 3, 4, 5, 6], // Martes a sábado (cierra domingo y lunes)
      startHour: 9,
      endHour: 21,
      timeSlots: buildTimeSlots(9, 21),
      stylists: ['Laura', 'Georgina', 'Jesica'],
      mapQuery: '-31.3802,-64.2349',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Emilio+Lamarca+4175+Cordoba+Argentina'
    }
  };

  const BRANCH_LIST = [BRANCHES.jockey, BRANCHES.olmos, BRANCHES.urca];
  const ANY_STYLIST = 'Cualquiera disponible';

  // Bloques globales (09:00 a 21:30) para selectores generales del panel admin
  const ALL_TIME_SLOTS = buildTimeSlots(9, 22);

  // Sectores (paleta oficial HALO)
  const SECTORS = {
    color: {
      id: 'color',
      name: 'Colorimetría & Mechas',
      short: 'Color / Mechas',
      color: '#A2815D',
      bg: '#F4EFE8'
    },
    alisados: {
      id: 'alisados',
      name: 'Alisados & Tratamientos',
      short: 'Alisados',
      color: '#1C1C1B',
      bg: '#E7DFD3'
    },
    corte: {
      id: 'corte',
      name: 'Corte & Peinado',
      short: 'Corte / Peinado',
      color: '#7E6548',
      bg: '#F7F4EF'
    }
  };

  const CATEGORIES = [
    { id: 'color', label: 'Color & Mechas' },
    { id: 'alisados', label: 'Alisados & Tratamientos' },
    { id: 'corte', label: 'Corte & Peinado' },
    { id: 'packs', label: 'Packs & Aditivos' }
  ];

  // Lista oficial exacta del PDF: "Lista de precios HALO Diciembre 2026.pdf" (37 ítems)
  const SERVICES = [
    // ================= COLOR & MECHAS (18) =================
    {
      id: 'col-sunset-beach',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Balayage Sunset Beach + Matización + Brushing',
      priceValue: 149999,
      priceLabel: '$149.999',
      duration: '3-4hs',
      detail: 'Incluye Balayage Sunset Beach, matización y brushing.'
    },
    {
      id: 'col-tostado-playa',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Balayage Tostado de Playa + Matización + Brushing',
      priceValue: 149999,
      priceLabel: '$149.999',
      duration: '3-4hs',
      detail: 'Incluye Balayage Tostado de Playa, matización y brushing.'
    },
    {
      id: 'col-babylights',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Mechas Babylights + Matización + Brushing',
      priceValue: 159999,
      priceLabel: '$159.999',
      duration: '3-4hs',
      detail: 'Incluye Mechas Babylights, matización y brushing.'
    },
    {
      id: 'col-highlights',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Mechas Highlights + Matización + Brushing',
      priceValue: 179999,
      priceLabel: '$179.999',
      duration: '3-4hs',
      detail: 'Incluye Mechas Highlights, matización y brushing.'
    },
    {
      id: 'col-vainilla-blonde',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Balayage Vainilla Blonde + Matización + Brushing',
      priceValue: 169999,
      priceLabel: '$169.999',
      duration: '3-4hs',
      detail: 'Incluye Balayage Vainilla Blonde, matización y brushing.'
    },
    {
      id: 'col-morena-iluminada',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Mechas Morena Iluminada + Matización + Brushing',
      priceValue: 159999,
      priceLabel: '$159.999',
      duration: '3-4hs',
      detail: 'Incluye Mechas Morena Iluminada, matización y brushing.'
    },
    {
      id: 'col-reflejos',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Reflejos + Matización + Brushing',
      priceValue: 149999,
      priceLabel: '$149.999',
      duration: '3-4hs',
      detail: 'Incluye reflejos, matización y brushing.'
    },
    {
      id: 'col-correccion',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Corrección de color: Mechas + Color + Matización + Plex + Brushing',
      priceValue: 249999,
      priceLabel: '$249.999 · 3 CSI',
      duration: '4-5hs',
      detail: 'Incluye mechas, color, matización, Plex y brushing. Hasta 3 cuotas sin interés.'
    },
    {
      id: 'col-money-piece',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Money Piece + Matización + Baño de brillo + Brushing',
      priceValue: 119999,
      priceLabel: '$119.999',
      duration: '3hs',
      detail: 'Incluye Money Piece, matización, baño de brillo y brushing.'
    },
    {
      id: 'col-sunkiss',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Mechas Sunkiss + Brushing',
      priceValue: 159999,
      priceLabel: '$159.999',
      duration: '3hs',
      detail: 'Incluye Mechas Sunkiss y brushing.'
    },
    {
      id: 'col-matizacion-oro',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Matización + Tratamiento Oro Líquido + Brushing',
      priceValue: 79999,
      priceLabel: '$79.999',
      duration: '1h',
      detail: 'Incluye matización, Tratamiento Oro Líquido y brushing.'
    },
    {
      id: 'col-raiz',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Color de raíz + Matización + Brushing + Finalizado',
      priceValue: 84999,
      priceLabel: '$84.999',
      duration: '1h 30min',
      detail: 'Incluye color de raíz, matización, brushing y finalizado.'
    },
    {
      id: 'col-full-raiz',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Combo Full Raíz: Color de raíz + Nutrición Hermetique + Matización + Brushing',
      priceValue: 119999,
      priceLabel: '$119.999',
      duration: '2hs',
      detail: 'Incluye color de raíz, Nutrición Hermetique, matización y brushing.'
    },
    {
      id: 'col-completo',
      category: 'color',
      sector: 'color',
      promo: true,
      name: '(Promo) Color completo + Brushing + Finalizado',
      priceValue: 99999,
      priceLabel: '$99.999',
      duration: '2hs',
      detail: 'Incluye color completo, brushing y finalizado.'
    },
    {
      id: 'col-soft-glow',
      category: 'color',
      sector: 'color',
      promo: false,
      name: 'Balayage Soft Glow + Root Shadow',
      priceValue: 250000,
      priceLabel: 'Desde $250.000',
      duration: '4hs',
      detail: 'Balayage Soft Glow combinado con Root Shadow.'
    },
    {
      id: 'col-barrido',
      category: 'color',
      sector: 'color',
      promo: false,
      name: 'Barrido de color',
      priceValue: 55000,
      priceLabel: 'Desde $55.000',
      duration: '1h',
      detail: 'Servicio de barrido de color.'
    },
    {
      id: 'col-root-shadow',
      category: 'color',
      sector: 'color',
      promo: false,
      name: 'Root shadow',
      priceValue: 80000,
      priceLabel: 'Desde $80.000',
      duration: '1h',
      detail: 'Esfumado de raíz (Root shadow).'
    },
    {
      id: 'col-reflejos-hombres',
      category: 'color',
      sector: 'color',
      promo: false,
      name: 'Reflejos hombres',
      priceValue: 120000,
      priceLabel: 'Desde $120.000',
      duration: '2hs',
      detail: 'Reflejos para caballero.'
    },

    // ================= ALISADOS & TRATAMIENTOS (9) =================
    {
      id: 'ali-xshine',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) Alisado XShine + Corte de puntas',
      priceValue: 149999,
      priceLabel: '$149.999',
      duration: '3hs',
      detail: 'Incluye Alisado XShine y corte de puntas.'
    },
    {
      id: 'ali-luminoliss',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) Alisado Luminoliss + Corte de puntas',
      priceValue: 149999,
      priceLabel: '$149.999',
      duration: '3hs',
      detail: 'Incluye Alisado Luminoliss y corte de puntas.'
    },
    {
      id: 'ali-nanoplastia',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) Nanoplastia sin formol',
      priceValue: 79999,
      priceLabel: '$79.999',
      duration: '2hs',
      detail: 'Alisado Nanoplastia libre de formol.'
    },
    {
      id: 'ali-celulas-madre',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) Tratamiento Reparador de Células Madre: Tratamiento Antifrizz',
      priceValue: 64999,
      priceLabel: '$64.999',
      duration: '1h 30min',
      detail: 'Tratamiento Reparador de Células Madre con efecto antifrizz.'
    },
    {
      id: 'ali-k18',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) Aditivo K18 completo',
      priceValue: 149999,
      priceLabel: '$149.999',
      duration: '45min',
      detail: 'Protocolo completo con Aditivo K18.'
    },
    {
      id: 'ali-hairssime',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) Protocolo Nutritivo Hairssime: Lavado + Nutrición + Brushing',
      priceValue: 64999,
      priceLabel: '$64.999',
      duration: '30min',
      detail: 'Incluye lavado, nutrición Hairssime y brushing.'
    },
    {
      id: 'ali-bigreen',
      category: 'alisados',
      sector: 'alisados',
      promo: true,
      name: '(Promo) BIGREEN + Brushing u ondas',
      priceValue: 84999,
      priceLabel: '$84.999',
      duration: '1h',
      detail: 'Tratamiento BIGREEN con brushing u ondas.'
    },
    {
      id: 'ali-botox-formol',
      category: 'alisados',
      sector: 'alisados',
      promo: false,
      name: 'Botox con formol',
      priceValue: 80000,
      priceLabel: 'Desde $80.000',
      duration: '2hs',
      detail: 'Botox capilar con formol.'
    },
    {
      id: 'ali-alisado-formol',
      category: 'alisados',
      sector: 'alisados',
      promo: false,
      name: 'Alisado con formol',
      priceValue: 110000,
      priceLabel: 'Desde $110.000',
      duration: '3hs',
      detail: 'Alisado tradicional con formol.'
    },

    // ================= CORTE & PEINADO (6) =================
    {
      id: 'cor-completo',
      category: 'corte',
      sector: 'corte',
      promo: true,
      name: '(Promo) Corte completo + Lavado + Finalizado',
      priceValue: 39999,
      priceLabel: '$39.999',
      duration: '45min',
      detail: 'Incluye corte completo, lavado y finalizado.'
    },
    {
      id: 'cor-combo-corte',
      category: 'corte',
      sector: 'corte',
      promo: true,
      name: '(Promo) Combo corte: Corte + Tratamiento nutritivo Hermetique + Brushing',
      priceValue: 64999,
      priceLabel: '$64.999',
      duration: '1h',
      detail: 'Incluye corte, tratamiento nutritivo Hermetique y brushing.'
    },
    {
      id: 'cor-combo-glowing',
      category: 'corte',
      sector: 'corte',
      promo: true,
      name: '(Promo) Combo glowing: Lavado + Baño de brillo + Brushing u ondas',
      priceValue: 54999,
      priceLabel: '$54.999',
      duration: '45min',
      detail: 'Incluye lavado, baño de brillo y brushing u ondas.'
    },
    {
      id: 'cor-combo-peinado',
      category: 'corte',
      sector: 'corte',
      promo: true,
      name: '(Promo) Combo peinado: Lavado + Brushing + Ondas + Peinado semi recogido',
      priceValue: 94999,
      priceLabel: '$94.999',
      duration: '1h',
      detail: 'Incluye lavado, brushing, ondas y peinado semi recogido.'
    },
    {
      id: 'cor-femenino',
      category: 'corte',
      sector: 'corte',
      promo: false,
      name: 'Corte femenino',
      priceValue: 40000,
      priceLabel: 'Desde $40.000',
      duration: '30min',
      detail: 'Corte femenino.'
    },
    {
      id: 'cor-puntas',
      category: 'corte',
      sector: 'corte',
      promo: false,
      name: 'Corte de puntas',
      priceValue: 30000,
      priceLabel: 'Desde $30.000',
      duration: '30min',
      detail: 'Emparejado y corte de puntas.'
    },

    // ================= PACKS & ADITIVOS (4) =================
    {
      id: 'pack-nano-mant',
      category: 'packs',
      sector: 'alisados',
      promo: true,
      isMultiDayPack: true,
      name: '(Promo) Pack Nanoplastia + Mantenimiento: Alisado Nanoplastia + Tratamiento Antifrizz + Hidratante Reparador',
      priceValue: 119999,
      priceLabel: '$119.999',
      duration: 'En días diferentes',
      detail: 'Incluye varios trabajos (Alisado Nanoplastia, Tratamiento Antifrizz e Hidratante Reparador) que se realizan en días diferentes. Al reservar elegís tu primer turno.'
    },
    {
      id: 'pack-nano-hogar',
      category: 'packs',
      sector: 'alisados',
      promo: true,
      isMultiDayPack: true,
      name: '(Promo) Pack Nanoplastia + Mantenimiento: Alisado Nanoplastia + Tratamiento Antifrizz + Hidratante Reparador + Pack Hogar',
      priceValue: 179999,
      priceLabel: '$179.999',
      duration: 'En días diferentes',
      detail: 'Incluye Alisado Nanoplastia, Tratamiento Antifrizz, Hidratante Reparador y Pack Hogar. Los trabajos se realizan en días diferentes; al reservar elegís tu primer turno.'
    },
    {
      id: 'pack-prolaccio',
      category: 'packs',
      sector: 'alisados',
      promo: true,
      isMultiDayPack: true,
      name: '(Promo) Protocolo Nanoplastia Prolaccio: Tratamiento Oro Líquido + Nanoplastia + Mantenimiento Reparador Antifrizz',
      priceValue: 179999,
      priceLabel: '$179.999',
      duration: 'En días diferentes',
      detail: 'Protocolo en etapas (Tratamiento Oro Líquido, Nanoplastia y Mantenimiento Reparador Antifrizz) realizados en días diferentes. Al reservar elegís tu primer turno.'
    },
    {
      id: 'addon-xplex',
      category: 'packs',
      sector: 'color',
      promo: true,
      isAddon: true,
      name: '(Promo) Aditivo XPLEX paso 1 y 2',
      priceValue: 84999,
      priceLabel: '$84.999',
      duration: 'Aditivo en mezcla',
      detail: 'Aditivo protector que se agrega directamente a la mezcla de decoloración (no es un tratamiento independiente). Podés sumarlo al reservar tu servicio de Color & Mechas.'
    }
  ];

  let cloudEnabled = false;

  async function syncFromCloud() {
    if (window.location.protocol === 'file:') return false;
    try {
      const [bRes, blkRes] = await Promise.all([
        fetch('/api/bookings'),
        fetch('/api/blocks')
      ]);
      if (bRes.ok) {
        const bData = await bRes.json();
        if (bData.configured && Array.isArray(bData.bookings)) {
          cloudEnabled = true;
          saveBookings(bData.bookings);
        }
      }
      if (blkRes.ok) {
        const blkData = await blkRes.json();
        if (blkData.configured && Array.isArray(blkData.blocks)) {
          saveBlocks(blkData.blocks);
        }
      }
      return cloudEnabled;
    } catch {
      return false;
    }
  }

  function pushCloudBooking(method, payload, queryId) {
    if (window.location.protocol === 'file:') return Promise.resolve();
    const endpoint = queryId ? `/api/bookings?id=${encodeURIComponent(queryId)}` : '/api/bookings';
    return fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(payload ? { body: JSON.stringify(payload) } : {})
    }).catch(() => {});
  }

  function pushCloudBlock(method, payload, queryId) {
    if (window.location.protocol === 'file:') return Promise.resolve();
    const endpoint = queryId ? `/api/blocks?id=${encodeURIComponent(queryId)}` : '/api/blocks';
    return fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(payload ? { body: JSON.stringify(payload) } : {})
    }).catch(() => {});
  }

  function loadBookings() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, '[]');
      return [];
    }
    try { return JSON.parse(raw); } catch { return []; }
  }

  function saveBookings(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function loadBlocks() {
    const raw = localStorage.getItem(BLOCKS_KEY);
    if (!raw) {
      localStorage.setItem(BLOCKS_KEY, '[]');
      return [];
    }
    try { return JSON.parse(raw); } catch { return []; }
  }

  function saveBlocks(list) {
    localStorage.setItem(BLOCKS_KEY, JSON.stringify(list));
  }

  // ================= FERIADOS DE ARGENTINA =================
  function loadHolidaysCache() {
    try {
      const raw = localStorage.getItem(HOLIDAYS_KEY);
      if (!raw) return { updatedAt: 0, years: [], items: {} };
      const parsed = JSON.parse(raw);
      return {
        updatedAt: Number(parsed.updatedAt) || 0,
        years: Array.isArray(parsed.years) ? parsed.years : [],
        items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {}
      };
    } catch {
      return { updatedAt: 0, years: [], items: {} };
    }
  }

  function saveHolidaysCache(cache) {
    try { localStorage.setItem(HOLIDAYS_KEY, JSON.stringify(cache)); } catch {}
  }

  async function syncHolidays(force = false) {
    const now = Date.now();
    const currentYear = new Date().getFullYear();
    const targetYears = [currentYear, currentYear + 1];
    const cache = loadHolidaysCache();
    const hasYears = targetYears.every(y => cache.years.includes(y));
    const isFresh = cache.updatedAt > 0 && (now - cache.updatedAt) < HOLIDAYS_TTL_MS && hasYears;

    if (!force && isFresh) {
      return { updated: false, fromCache: true, count: Object.keys(cache.items).length, updatedAt: cache.updatedAt };
    }

    try {
      const results = await Promise.all(
        targetYears.map(y =>
          fetch(`https://api.argentinadatos.com/v1/feriados/${y}`)
            .then(r => (r.ok ? r.json() : []))
            .catch(() => [])
        )
      );

      const items = {};
      results.forEach(arr => {
        if (!Array.isArray(arr)) return;
        arr.forEach(h => {
          if (h && h.fecha) {
            items[h.fecha] = {
              fecha: h.fecha,
              nombre: h.nombre || 'Feriado nacional',
              tipo: h.tipo || 'feriado'
            };
          }
        });
      });

      if (Object.keys(items).length > 0) {
        const nextCache = { updatedAt: now, years: targetYears, items };
        saveHolidaysCache(nextCache);
        return { updated: true, fromCache: false, count: Object.keys(items).length, updatedAt: now };
      }
      return { updated: false, fromCache: true, count: Object.keys(cache.items).length, updatedAt: cache.updatedAt };
    } catch {
      return { updated: false, fromCache: true, count: Object.keys(cache.items).length, updatedAt: cache.updatedAt };
    }
  }

  function getHoliday(dateStr) {
    if (!dateStr) return null;
    const cache = loadHolidaysCache();
    return cache.items[dateStr] || null;
  }

  function isHoliday(dateStr) {
    return Boolean(getHoliday(dateStr));
  }

  function getMonthHolidays(year, monthIndex) {
    const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
    const cache = loadHolidaysCache();
    return Object.values(cache.items)
      .filter(h => h.fecha && h.fecha.startsWith(prefix))
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  function getHolidaysMeta() {
    const cache = loadHolidaysCache();
    return {
      updatedAt: cache.updatedAt,
      years: cache.years,
      count: Object.keys(cache.items).length
    };
  }

  // ================= HELPERS DE PRECIO, SEÑA 10% Y SUCURSALES =================
  function getBranchById(id) {
    return BRANCHES[id] || BRANCHES.jockey;
  }

  function getBranchStylists(branchId) {
    const br = getBranchById(branchId);
    return [ANY_STYLIST, ...br.stylists];
  }

  function getAllStylists() {
    const all = [];
    BRANCH_LIST.forEach(br => {
      br.stylists.forEach(st => all.push({ name: st, branchId: br.id, branchShort: br.short }));
    });
    return all;
  }

  function getServiceById(id) {
    return SERVICES.find(s => s.id === id) || null;
  }

  function formatMoney(num) {
    if (typeof num !== 'number' || Number.isNaN(num)) return '';
    return '$' + Math.round(num).toLocaleString('es-AR');
  }

  function calculatePricing(serviceId, addXplex = false) {
    const srv = getServiceById(serviceId);
    if (!srv) return { total: 0, deposit: 0 };
    const xplex = addXplex && srv.category === 'color' ? (getServiceById('addon-xplex')?.priceValue || 0) : 0;
    const total = (srv.priceValue || 0) + xplex;
    const deposit = Math.round(total * CONFIG.depositRate);
    return { total, deposit, xplex };
  }

  function getDayOfWeek(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d).getDay();
  }

  function isBranchOpenOnDate(branchId, dateStr) {
    const br = getBranchById(branchId);
    const dow = getDayOfWeek(dateStr);
    return br.openDays.includes(dow);
  }

  function isSlotBlocked(dateStr, timeStr, branchId, sectorId) {
    const blocks = loadBlocks();
    return blocks.some(b =>
      b.date === dateStr &&
      (b.branchId === 'ALL' || !b.branchId || b.branchId === branchId) &&
      (b.time === 'ALL' || b.time === timeStr) &&
      (b.sector === 'ALL' || !b.sector || b.sector === sectorId)
    );
  }

  function isDayFullyClosed(dateStr, branchId = 'jockey') {
    if (isHoliday(dateStr)) return true;
    if (branchId !== 'ALL' && !isBranchOpenOnDate(branchId, dateStr)) return true;
    const blocks = loadBlocks();
    return blocks.some(b =>
      b.date === dateStr &&
      b.time === 'ALL' &&
      (b.sector === 'ALL' || !b.sector) &&
      (b.branchId === 'ALL' || !b.branchId || b.branchId === branchId)
    );
  }

  // Disponibilidad por sucursal + estilista (o "Cualquiera disponible")
  function getAvailableSlots(dateStr, branchId, sectorId, professional = ANY_STYLIST, ignoreBookingId = null) {
    if (!dateStr || !branchId) return [];
    const br = getBranchById(branchId);
    if (isHoliday(dateStr) || !isBranchOpenOnDate(branchId, dateStr)) return [];

    const dayBookings = loadBookings().filter(
      b => b.date === dateStr && (b.branchId || 'jockey') === branchId && b.status !== 'cancelado' && b.id !== ignoreBookingId
    );

    const capacity = br.stylists.length;

    return br.timeSlots.filter(t => {
      if (isSlotBlocked(dateStr, t, branchId, sectorId)) return false;
      const atTime = dayBookings.filter(b => b.time === t);
      if (professional && professional !== ANY_STYLIST && professional !== 'Sin asignar') {
        // Si eligió un estilista específico, no puede estar ocupado en ese horario
        return !atTime.some(b => b.professional === professional);
      }
      // Si eligió "Cualquiera disponible", hay lugar mientras queden estilistas libres en la sucursal
      return atTime.length < capacity;
    });
  }

  function addBooking(data) {
    const service = getServiceById(data.serviceId);
    if (!service || service.isAddon) {
      throw new Error('Seleccioná un servicio válido para agendar.');
    }
    const branchId = data.branchId || 'jockey';
    const br = getBranchById(branchId);

    const holiday = getHoliday(data.date);
    if (holiday) {
      throw new Error(`No se pueden cargar turnos ese día porque es feriado (${holiday.nombre}).`);
    }
    if (!isBranchOpenOnDate(branchId, data.date)) {
      throw new Error(`${br.name} permanece cerrado ese día (${br.hoursLabel}).`);
    }

    const prof = data.professional || ANY_STYLIST;
    const available = getAvailableSlots(data.date, branchId, service.sector, prof);
    if (!available.includes(data.time)) {
      throw new Error('Ese horario ya no está disponible para la sucursal y estilista seleccionados.');
    }

    const addXplex = Boolean(data.addXplex && service.category === 'color');
    const pricing = calculatePricing(service.id, addXplex);

    const list = loadBookings();
    const booking = {
      id: data.id || ('HALO-' + Math.floor(1000 + Math.random() * 9000)),
      branchId,
      date: data.date,
      time: data.time,
      serviceId: service.id,
      sector: service.sector,
      addXplex,
      totalAmount: pricing.total,
      depositAmount: pricing.deposit,
      depositPaid: data.depositPaid !== undefined ? data.depositPaid : false,
      clientName: data.clientName.trim(),
      clientPhone: data.clientPhone.trim(),
      notes: (data.notes || '').trim(),
      status: data.status || 'pendiente_seña',
      professional: prof,
      source: data.source || 'web',
      paymentId: data.paymentId || null,
      createdAt: new Date().toISOString()
    };
    list.push(booking);
    saveBookings(list);
    pushCloudBooking('POST', booking);
    return booking;
  }

  function updateBooking(id, patch) {
    const list = loadBookings();
    const idx = list.findIndex(b => b.id === id);
    if (idx === -1) throw new Error('Turno no encontrado.');
    const current = list[idx];
    const nextBranch = patch.branchId || current.branchId || 'jockey';
    const nextService = patch.serviceId ? getServiceById(patch.serviceId) : getServiceById(current.serviceId);
    const nextDate = patch.date || current.date;
    const nextTime = patch.time || current.time;
    const nextStatus = patch.status || current.status;
    const nextProf = patch.professional || current.professional || ANY_STYLIST;
    const nextSector = nextService ? nextService.sector : current.sector;
    const nextXplex = patch.addXplex !== undefined ? patch.addXplex : Boolean(current.addXplex);
    const pricing = nextService ? calculatePricing(nextService.id, nextXplex) : { total: current.totalAmount || 0, deposit: current.depositAmount || 0 };

    if (nextStatus !== 'cancelado') {
      const holiday = getHoliday(nextDate);
      if (holiday) {
        throw new Error(`No se pueden mover ni cargar turnos el ${nextDate} porque es feriado (${holiday.nombre}).`);
      }
      if (!isBranchOpenOnDate(nextBranch, nextDate)) {
        const br = getBranchById(nextBranch);
        throw new Error(`${br.name} permanece cerrado ese día (${br.hoursLabel}).`);
      }
      const avail = getAvailableSlots(nextDate, nextBranch, nextSector, nextProf, id);
      if (!avail.includes(nextTime)) {
        throw new Error(`El horario ${nextTime} del ${nextDate} está ocupado o bloqueado en ${getBranchById(nextBranch).name}.`);
      }
    }

    list[idx] = {
      ...current,
      ...patch,
      branchId: nextBranch,
      sector: nextSector,
      professional: nextProf,
      totalAmount: pricing.total,
      depositAmount: pricing.deposit
    };
    saveBookings(list);
    pushCloudBooking('PATCH', list[idx]);
    return list[idx];
  }

  function cancelBooking(id) {
    return updateBooking(id, { status: 'cancelado' });
  }

  function deleteBooking(id) {
    const next = loadBookings().filter(b => b.id !== id);
    saveBookings(next);
    pushCloudBooking('DELETE', null, id);
    return true;
  }

  function addBlock(block) {
    const list = loadBlocks();
    const item = {
      id: 'BLK-' + Date.now(),
      branchId: block.branchId || 'ALL',
      date: block.date,
      time: block.time || 'ALL',
      sector: block.sector || 'ALL',
      reason: (block.reason || 'Agenda cerrada').trim()
    };
    list.push(item);
    saveBlocks(list);
    pushCloudBlock('POST', item);
    return item;
  }

  function removeBlock(id) {
    saveBlocks(loadBlocks().filter(b => b.id !== id));
    pushCloudBlock('DELETE', null, id);
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  function formatDateLong(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('es-AR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  // ================= CREDENCIALES ADMIN =================
  function getAdminCredentials() {
    try {
      const raw = localStorage.getItem(CREDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.user && parsed.pass) return parsed;
      }
    } catch {}
    return { user: CONFIG.defaultAdminUser, pass: CONFIG.defaultAdminPass };
  }

  function changeAdminCredentials(currentPass, newUser, newPass) {
    const creds = getAdminCredentials();
    if (currentPass.trim() !== creds.pass) {
      throw new Error('La contraseña actual es incorrecta.');
    }
    const cleanUser = newUser.trim().toLowerCase();
    const cleanPass = newPass.trim();
    if (cleanUser.length < 3) throw new Error('El usuario debe tener al menos 3 caracteres.');
    if (cleanPass.length < 4) throw new Error('La nueva contraseña debe tener al menos 4 caracteres.');
    localStorage.setItem(CREDS_KEY, JSON.stringify({ user: cleanUser, pass: cleanPass }));
    return true;
  }

  function loginAdmin(user, pass) {
    const creds = getAdminCredentials();
    const ok = user.trim().toLowerCase() === creds.user.toLowerCase() && pass.trim() === creds.pass;
    if (ok) sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    return ok;
  }

  function isAdminLoggedIn() {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  }

  function logoutAdmin() {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  }

  return {
    CONFIG, BRANCHES, BRANCH_LIST, ANY_STYLIST, ALL_TIME_SLOTS, SECTORS, CATEGORIES, SERVICES,
    syncFromCloud, syncHolidays, getHoliday, isHoliday, getMonthHolidays, getHolidaysMeta,
    loadBookings, loadBlocks, getBranchById, getBranchStylists, getAllStylists,
    getServiceById, formatMoney, calculatePricing,
    isBranchOpenOnDate, isSlotBlocked, isDayFullyClosed, getAvailableSlots,
    addBooking, updateBooking, cancelBooking, deleteBooking, addBlock, removeBlock,
    buildWhatsAppUrl, formatDateLong,
    getAdminCredentials, changeAdminCredentials, loginAdmin, isAdminLoggedIn, logoutAdmin
  };
})();
