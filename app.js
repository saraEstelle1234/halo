/**
 * HALO Estilistas — Web Pública Centralizada (3 Sucursales), Lenis Smooth Scroll,
 * Sistema de Motion Editorial y Turnero Online con Seña 10%
 */
(function () {
  const S = window.HaloStore;
  const PENDING_KEY = 'halo_pending_checkout_v1';

  // ================= HELPER PARA LIMPIAR "(Promo)" =================
  function formatServiceDisplay(srv) {
    if (!srv) return { isPromo: false, cleanName: '' };
    const isPromo = Boolean(srv.promo) || /^\s*\(?promo\)?\s*/i.test(srv.name);
    const cleanName = srv.name.replace(/^\s*[\(\[]?\s*promo\s*[\)\]]?\s*/i, '').trim();
    return { isPromo, cleanName };
  }

  // ================= LENIS SMOOTH SCROLL =================
  let lenis = null;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof window.Lenis === 'function' && !prefersReducedMotion) {
    lenis = new window.Lenis({
      duration: 1.1,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  function smoothScrollToY(y) {
    const targetY = Math.max(0, y);
    if (lenis) {
      lenis.scrollTo(targetY, { duration: 1.1 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }

  function smoothScrollToEl(el, extraOffset = 8) {
    if (!el) return;
    const navH = document.getElementById('siteNav')?.offsetHeight || 68;
    if (lenis) {
      lenis.scrollTo(el, { offset: -(navH + extraOffset), duration: 1.1 });
    } else {
      const y = el.getBoundingClientRect().top + window.scrollY - navH - extraOffset;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  }

  // ================= ANIMACIÓN DE ENTRADA + STICKY HEADER =================
  const introSection = document.getElementById('inicio');
  const introSplash = document.getElementById('introSplash');
  const introLogoLockup = document.getElementById('introLogoLockup');
  const heroLayer = document.getElementById('heroLayer');
  const siteNav = document.getElementById('siteNav');
  const introScrollBtn = document.getElementById('introScrollBtn');
  const themedSections = Array.from(document.querySelectorAll('[data-nav-theme]'));
  const navAnchors = Array.from(document.querySelectorAll('#navLinks a'));
  let heroEntered = false;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function updateIntroAndNav() {
    if (!introSection || !siteNav) return;
    const rect = introSection.getBoundingClientRect();
    const scrollable = Math.max(1, introSection.offsetHeight - window.innerHeight);
    const scrolled = clamp(-rect.top, 0, scrollable);
    const progress = scrolled / scrollable;

    const navHeight = siteNav.offsetHeight || 68;
    const maxOffset = Math.max(0, window.innerHeight - navHeight);
    const navOffset = Math.round(maxOffset * (1 - progress));
    siteNav.style.transform = `translate3d(0, ${navOffset}px, 0)`;

    // Desvanecer logo inicial con leve desplazamiento vertical (-12px)
    const splashOpacity = clamp(1 - progress * 1.6, 0, 1);
    if (introSplash) {
      introSplash.style.opacity = splashOpacity.toFixed(3);
      introSplash.style.pointerEvents = splashOpacity > 0.15 ? 'auto' : 'none';
    }
    if (introLogoLockup) {
      const lift = -progress * 12;
      introLogoLockup.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0)`;
    }

    // Revelar portada + disparar entrada en cascada y zoom-out sutil (1.05 -> 1)
    const heroOpacity = clamp((progress - 0.14) / 0.58, 0, 1);
    if (heroLayer) {
      heroLayer.style.opacity = heroOpacity.toFixed(3);
      heroLayer.style.pointerEvents = heroOpacity > 0.35 ? 'auto' : 'none';
      if (progress >= 0.38 && !heroEntered) {
        heroEntered = true;
        heroLayer.classList.add('hero-entered');
      } else if (progress < 0.05 && heroEntered) {
        heroEntered = false;
        heroLayer.classList.remove('hero-entered');
      }
    }

    // Sección activa en navbar (estilo oscuro minimalista unificado en todo el sitio)
    let activeId = '';
    if (progress >= 0.98) {
      const checkY = navHeight + 28;
      for (const sec of themedSections) {
        const r = sec.getBoundingClientRect();
        if (r.top <= checkY && r.bottom > checkY) {
          activeId = sec.id;
          break;
        }
      }
    }

    navAnchors.forEach(a => {
      const href = a.getAttribute('href') || '';
      a.classList.toggle('active', href === '#' + activeId);
    });
  }

  let rafPending = false;
  function onScrollOrResize() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      updateIntroAndNav();
      rafPending = false;
    });
  }

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize);
  if (lenis) lenis.on('scroll', updateIntroAndNav);
  updateIntroAndNav();

  if (introScrollBtn && introSection) {
    introScrollBtn.addEventListener('click', () => {
      const targetY = Math.max(0, introSection.offsetHeight - window.innerHeight);
      smoothScrollToY(targetY);
    });
  }

  // Conectar enlaces ancla con Lenis
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (href === '#inicio') {
        smoothScrollToY(0);
      } else {
        smoothScrollToEl(target, 0);
      }
    });
  });

  // Menú móvil
  const navMobileToggle = document.getElementById('navMobileToggle');
  const navLinksEl = document.getElementById('navLinks');
  if (navMobileToggle && navLinksEl) {
    navMobileToggle.addEventListener('click', () => {
      const open = navLinksEl.classList.toggle('open');
      navMobileToggle.setAttribute('aria-expanded', String(open));
    });
    navLinksEl.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        navLinksEl.classList.remove('open');
        navMobileToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ================= SCROLL-REVEAL EDITORIAL + STAGGER =================
  function initScrollReveal() {
    const headers = document.querySelectorAll('.section-header');
    const dividers = document.querySelectorAll('.section-divider');
    const staggerGroups = [
      document.querySelectorAll('.services-triptych .service-photo-card'),
      document.querySelectorAll('.about-pillars-grid .about-pillar-card'),
      document.querySelectorAll('.reviews-grid .review-card'),
      document.querySelectorAll('.contact-grid .contact-card')
    ];

    headers.forEach(el => el.classList.add('reveal-up'));
    staggerGroups.forEach(group => {
      group.forEach((el, idx) => {
        el.classList.add('reveal-up');
        el.style.transitionDelay = `${idx * 0.08}s`;
      });
    });

    const allTargets = [
      ...document.querySelectorAll('.reveal-up'),
      ...dividers
    ];

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      allTargets.forEach(el => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    allTargets.forEach(el => observer.observe(el));
  }

  // ================= CATÁLOGO DE SERVICIOS (Sección #servicios) =================
  let activeCatalogCat = 'color';

  function renderServicesCatalog() {
    const tabsEl = document.getElementById('servicesCatalogTabs');
    const gridEl = document.getElementById('servicesCatalogGrid');
    if (!tabsEl || !gridEl) return;

    tabsEl.innerHTML = S.CATEGORIES.map(c => `
      <button type="button" class="halo-tab ${c.id === activeCatalogCat ? 'active' : ''}" data-catalog-cat="${c.id}" role="tab" aria-selected="${c.id === activeCatalogCat}">
        ${c.label}
      </button>
    `).join('');

    const items = S.SERVICES.filter(s => s.category === activeCatalogCat);
    gridEl.innerHTML = items.map(s => {
      const { isPromo, cleanName } = formatServiceDisplay(s);
      return `
        <article class="service-list-item">
          <div>
            ${isPromo ? '<span class="srv-promo-tag">PROMO</span>' : ''}
            <div class="service-list-top">
              <h4>${cleanName}</h4>
              <span class="service-price-note">${s.priceLabel}</span>
            </div>
            <p class="service-list-desc">${s.detail}</p>
          </div>
          <div class="service-list-foot">
            <span class="service-duration">${s.duration}</span>
            ${s.isAddon
              ? `<button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" data-add-xplex="1">Sumar a Color</button>`
              : `<button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" data-book-service="${s.id}">${s.isMultiDayPack ? 'Reservar 1er turno' : 'Reservar'}</button>`
            }
          </div>
        </article>
      `;
    }).join('');

    tabsEl.querySelectorAll('[data-catalog-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCatalogCat = btn.getAttribute('data-catalog-cat');
        renderServicesCatalog();
      });
    });

    gridEl.querySelectorAll('[data-add-xplex]').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingState.selectedCategory = 'color';
        bookingState.selectedServiceId = null;
        bookingState.selectedDate = null;
        bookingState.selectedTime = null;
        bookingState.lastBooking = null;
        bookingState.addXplex = true;
        bookingState.step = 1;
        renderBooking();
        scrollToTurnos();
      });
    });

    gridEl.querySelectorAll('[data-book-service]').forEach(btn => {
      btn.addEventListener('click', () => {
        const srvId = btn.getAttribute('data-book-service');
        const srv = S.getServiceById(srvId);
        if (!srv || srv.isAddon) return;
        bookingState.selectedCategory = srv.category;
        bookingState.selectedServiceId = srv.id;
        bookingState.selectedDate = null;
        bookingState.selectedTime = null;
        bookingState.lastBooking = null;
        if (srv.category !== 'color') bookingState.addXplex = false;
        bookingState.step = 2;
        renderBooking();
        scrollToTurnos();
      });
    });
  }

  document.querySelectorAll('[data-jump-category]').forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.getAttribute('data-jump-category');
      activeCatalogCat = cat;
      renderServicesCatalog();
      const tabsEl = document.getElementById('servicesCatalogTabs');
      if (tabsEl) smoothScrollToEl(tabsEl, 20);
    });
  });

  // ================= SECCIÓN UBICACIÓN / 3 SUCURSALES =================
  let activeLocationBranch = 'jockey';

  function renderLocationSection() {
    const tabsEl = document.getElementById('locationBranchTabs');
    const detailEl = document.getElementById('locationBranchDetail');
    if (!tabsEl || !detailEl) return;

    tabsEl.innerHTML = S.BRANCH_LIST.map(br => `
      <button type="button" class="halo-tab ${br.id === activeLocationBranch ? 'active' : ''}" data-loc-branch="${br.id}" role="tab" aria-selected="${br.id === activeLocationBranch}">
        ${br.name}
      </button>
    `).join('');

    const br = S.getBranchById(activeLocationBranch);
    detailEl.innerHTML = `
      <div class="location-info">
        <div>
          <div class="location-item">
            <span>Sucursal</span>
            <strong>${br.name}</strong>
            <p>${br.address}</p>
          </div>

          <div class="location-item">
            <span>Días y Horarios de Atención</span>
            <p>${br.hoursLabel}</p>
          </div>

          <div class="location-item">
            <span>Equipo de Estilistas</span>
            <p>${br.stylists.join(' · ')}</p>
          </div>

          <div class="location-item">
            <span>Teléfonos / WhatsApp</span>
            <p class="location-phones">
              <span class="phone-line"><small>Call Center (turnos):</small> <a href="https://wa.me/${S.CONFIG.whatsappNumber}" target="_blank" rel="noopener">${S.CONFIG.whatsappDisplay}</a></span>
              <span class="phone-line"><small>${br.name}:</small> <a href="tel:+${br.phoneRaw}">${br.phone}</a></span>
            </p>
          </div>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          <a href="${br.mapsUrl}" target="_blank" rel="noopener" class="btn-halo btn-halo-dark btn-halo-sm">
            Abrir en Google Maps
          </a>
          <button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" data-reserve-branch="${br.id}">
            Reservar en ${br.short}
          </button>
        </div>
      </div>

      <div class="location-map">
        <iframe
          title="Mapa de ${br.name}"
          src="https://maps.google.com/maps?q=${encodeURIComponent(br.mapQuery)}&z=16&hl=es&output=embed"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
        ></iframe>
      </div>
    `;

    tabsEl.querySelectorAll('[data-loc-branch]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeLocationBranch = btn.getAttribute('data-loc-branch');
        renderLocationSection();
      });
    });

    const reserveBtn = detailEl.querySelector('[data-reserve-branch]');
    if (reserveBtn) {
      reserveBtn.addEventListener('click', () => {
        selectBranch(reserveBtn.getAttribute('data-reserve-branch'));
        scrollToTurnos();
      });
    }
  }

  // ================= TURNERO ONLINE CENTRALIZADO (3 Sucursales · Seña 10%) =================
  const today = new Date();
  const bookingState = {
    branchId: 'jockey',
    step: 1,
    selectedCategory: 'color',
    selectedServiceId: null,
    calYear: today.getFullYear(),
    calMonth: today.getMonth(),
    selectedDate: null,
    selectedTime: null,
    professional: S.ANY_STYLIST,
    clientName: '',
    clientPhone: '',
    clientNotes: '',
    addXplex: false,
    lastBooking: null,
    mpMode: 'offline'
  };

  function selectBranch(branchId) {
    if (bookingState.branchId === branchId && !bookingState.lastBooking) return;
    bookingState.branchId = branchId;
    bookingState.professional = S.ANY_STYLIST;
    bookingState.selectedDate = null;
    bookingState.selectedTime = null;
    bookingState.lastBooking = null;
    renderBranchSelector();
    renderBooking();
  }

  function renderBranchSelector() {
    const grid = document.getElementById('branchSelectorGrid');
    if (!grid) return;
    // Tarjetas de sucursal limpias: solo nombre y días/horarios (sin lista de estilistas)
    grid.innerHTML = S.BRANCH_LIST.map(br => `
      <button type="button" class="branch-card ${br.id === bookingState.branchId ? 'selected' : ''}" data-pick-branch="${br.id}" role="radio" aria-checked="${br.id === bookingState.branchId}">
        <span class="branch-card-name">${br.name}</span>
        <span class="branch-card-hours">${br.hoursLabel}</span>
      </button>
    `).join('');

    grid.querySelectorAll('[data-pick-branch]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectBranch(btn.getAttribute('data-pick-branch'));
      });
    });
  }

  async function detectMercadoPago() {
    if (window.location.protocol === 'file:') return;
    try {
      const res = await fetch('/api/mp-config');
      if (!res.ok) return;
      const data = await res.json();
      if (data.configured) {
        bookingState.mpMode = data.mode || 'live';
        if (bookingState.step === 3) renderBooking();
      }
    } catch {
      bookingState.mpMode = 'offline';
    }
  }

  function handleMercadoPagoReturn() {
    const params = new URLSearchParams(window.location.search);
    const mpStatus = params.get('mp_status');
    const bookingId = params.get('booking_id');
    const paymentId = params.get('payment_id') || params.get('collection_id') || null;
    if (!mpStatus || !bookingId) return;

    const rawDraft = sessionStorage.getItem(PENDING_KEY);
    const draft = rawDraft ? JSON.parse(rawDraft) : null;

    if (mpStatus === 'approved' && draft && draft.id === bookingId) {
      let saved = S.loadBookings().find(b => b.id === bookingId);
      if (!saved) {
        try {
          saved = S.addBooking({ ...draft, status: 'seña_pagada', depositPaid: true, source: 'web', paymentId });
        } catch {}
      }
      sessionStorage.removeItem(PENDING_KEY);
      if (saved) {
        bookingState.branchId = saved.branchId;
        bookingState.lastBooking = saved;
        bookingState.selectedServiceId = saved.serviceId;
        bookingState.selectedDate = saved.date;
        bookingState.selectedTime = saved.time;
        bookingState.professional = saved.professional;
        setTimeout(() => scrollToTurnos(), 180);
      }
    }
    window.history.replaceState({}, document.title, window.location.pathname + '#turnos');
  }

  function toISODate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function scrollToTurnos() {
    const sec = document.getElementById('turnos');
    if (sec) smoothScrollToEl(sec, 0);
  }

  document.querySelectorAll('#bookingStepsBar .step-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      if (bookingState.lastBooking) return;
      const target = Number(pill.getAttribute('data-step'));
      if (target < bookingState.step) {
        bookingState.step = target;
        renderBooking();
      }
    });
  });

  // Animar texto del resumen cuando cambia
  function setSummaryVal(el, nextText) {
    if (!el || el.textContent === nextText) return;
    el.textContent = nextText;
    el.classList.remove('summary-val-enter');
    void el.offsetWidth;
    el.classList.add('summary-val-enter');
  }

  // Botón principal integrado dentro del Resumen del Turno
  const btnSummaryNext = document.getElementById('btnSummaryNext');
  if (btnSummaryNext) {
    btnSummaryNext.addEventListener('click', () => {
      if (bookingState.lastBooking) return;
      if (bookingState.step === 1 && bookingState.selectedServiceId) {
        bookingState.step = 2;
        renderBooking();
        scrollToTurnos();
      } else if (bookingState.step === 2 && bookingState.selectedDate && bookingState.selectedTime) {
        bookingState.step = 3;
        renderBooking();
        scrollToTurnos();
      }
    });
  }

  function updateSummary() {
    const br = S.getBranchById(bookingState.branchId);
    const srv = S.getServiceById(bookingState.selectedServiceId);
    const { cleanName } = formatServiceDisplay(srv);
    const pricing = srv ? S.calculatePricing(srv.id, bookingState.addXplex) : { total: 0, deposit: 0 };

    setSummaryVal(document.getElementById('sumBranch'), br.name);
    setSummaryVal(
      document.getElementById('sumService'),
      srv ? cleanName + (bookingState.addXplex && srv.category === 'color' ? ' + Aditivo XPLEX' : '') : 'Sin seleccionar'
    );
    setSummaryVal(
      document.getElementById('sumDuration'),
      srv ? `${S.formatMoney(pricing.total)} · ${srv.duration}` : '—'
    );
    setSummaryVal(
      document.getElementById('sumDeposit'),
      srv ? `${S.formatMoney(pricing.deposit)} (10%)` : '—'
    );
    setSummaryVal(
      document.getElementById('sumProfessional'),
      bookingState.professional || S.ANY_STYLIST
    );

    const dtText = bookingState.selectedDate && bookingState.selectedTime
      ? `${S.formatDateLong(bookingState.selectedDate)} · ${bookingState.selectedTime} hs`
      : bookingState.selectedDate
        ? `${S.formatDateLong(bookingState.selectedDate)} (elegí horario)`
        : 'Sin seleccionar';
    setSummaryVal(document.getElementById('sumDateTime'), dtText);

    // Actualizar botón principal integrado en el Resumen
    const ctaWrap = document.getElementById('summaryCtaWrap');
    if (ctaWrap && btnSummaryNext) {
      if (bookingState.lastBooking || bookingState.step === 3) {
        ctaWrap.style.display = 'none';
      } else if (bookingState.step === 1) {
        ctaWrap.style.display = 'block';
        btnSummaryNext.disabled = !bookingState.selectedServiceId;
        btnSummaryNext.innerHTML = 'ELEGIR ESTILISTA, DÍA Y HORA <span class="btn-arrow" aria-hidden="true">→</span>';
      } else if (bookingState.step === 2) {
        ctaWrap.style.display = 'block';
        btnSummaryNext.disabled = !(bookingState.selectedDate && bookingState.selectedTime);
        btnSummaryNext.innerHTML = 'CONTINUAR A DATOS Y SEÑA <span class="btn-arrow" aria-hidden="true">→</span>';
      }
    }

    document.querySelectorAll('#bookingStepsBar .step-pill').forEach(pill => {
      const n = Number(pill.getAttribute('data-step'));
      pill.classList.remove('active', 'done');
      if (bookingState.lastBooking) pill.classList.add('done');
      else if (n === bookingState.step) pill.classList.add('active');
      else if (n < bookingState.step) pill.classList.add('done');
    });
  }

  function renderBooking() {
    const main = document.getElementById('bookingMain');
    if (!main) return;
    updateSummary();

    if (bookingState.lastBooking) {
      renderConfirmation(main);
      return;
    }

    if (bookingState.step === 1) renderStep1(main);
    else if (bookingState.step === 2) renderStep2(main);
    else if (bookingState.step === 3) renderStep3(main);
  }

  function renderStep1(container) {
    const br = S.getBranchById(bookingState.branchId);
    const items = S.SERVICES.filter(s => s.category === bookingState.selectedCategory && !s.isAddon);
    const addonXplex = S.SERVICES.find(s => s.isAddon);
    const showXplexNotice = bookingState.selectedCategory === 'packs' && addonXplex;

    container.innerHTML = `
      <div>
        <h3 class="bk-step-title">1. Elegí tu servicio</h3>
        <p class="bk-step-sub">Sucursal seleccionada: <strong>${br.name}</strong> (${br.hoursLabel}).</p>

        ${bookingState.addXplex && bookingState.selectedCategory === 'color' ? `
          <div class="alert">
            <strong>Aditivo XPLEX paso 1 y 2 (+$84.999)</strong> seleccionado para sumar a tu servicio de decoloración / mechas.
          </div>
        ` : ''}

        <div class="bk-cat-pills">
          ${S.CATEGORIES.map(c => `
            <button type="button" class="halo-tab ${c.id === bookingState.selectedCategory ? 'active' : ''}" data-bk-cat="${c.id}">
              ${c.label}
            </button>
          `).join('')}
        </div>

        <div class="bk-service-grid" data-lenis-prevent>
          ${items.map(s => {
            const selected = s.id === bookingState.selectedServiceId;
            const { isPromo, cleanName } = formatServiceDisplay(s);
            return `
              <button type="button" class="bk-service-option ${selected ? 'selected' : ''}" data-pick-srv="${s.id}">
                <div class="bk-opt-head">
                  <div class="bk-opt-title-wrap">
                    ${isPromo ? '<span class="srv-promo-tag">PROMO</span>' : ''}
                    <strong>${cleanName}</strong>
                  </div>
                  <span class="bk-opt-price">${s.priceLabel}</span>
                </div>
                <span class="bk-opt-desc">${s.duration}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${showXplexNotice ? `
          <div class="alert" style="margin-top:18px;margin-bottom:0;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
            <div>
              <strong>Aditivo XPLEX paso 1 y 2 — ${addonXplex.priceLabel}</strong><br />
              <span>Es un aditivo que se agrega a la mezcla de decoloración (no es un turno independiente). Podés sumarlo al reservar un servicio de Color &amp; Mechas.</span>
            </div>
            <button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" id="btnPickXplexColor">
              Elegir Color + XPLEX
            </button>
          </div>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-bk-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingState.selectedCategory = btn.getAttribute('data-bk-cat');
        bookingState.selectedServiceId = null;
        bookingState.selectedDate = null;
        bookingState.selectedTime = null;
        if (bookingState.selectedCategory !== 'color') bookingState.addXplex = false;
        renderBooking();
      });
    });

    const xplexBtn = document.getElementById('btnPickXplexColor');
    if (xplexBtn) {
      xplexBtn.addEventListener('click', () => {
        bookingState.selectedCategory = 'color';
        bookingState.selectedServiceId = null;
        bookingState.addXplex = true;
        renderBooking();
      });
    }

    container.querySelectorAll('[data-pick-srv]').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingState.selectedServiceId = btn.getAttribute('data-pick-srv');
        bookingState.selectedDate = null;
        bookingState.selectedTime = null;
        renderBooking();
      });
    });
  }

  function renderStep2(container) {
    const br = S.getBranchById(bookingState.branchId);
    const srv = S.getServiceById(bookingState.selectedServiceId);
    if (!srv) { bookingState.step = 1; renderBooking(); return; }

    const stylists = S.getBranchStylists(br.id);
    if (!stylists.includes(bookingState.professional)) {
      bookingState.professional = S.ANY_STYLIST;
    }

    const monthLabel = new Date(bookingState.calYear, bookingState.calMonth, 1).toLocaleDateString('es-AR', {
      month: 'long', year: 'numeric'
    });
    const firstDay = new Date(bookingState.calYear, bookingState.calMonth, 1).getDay();
    const startOffset = (firstDay + 6) % 7;
    const daysInMonth = new Date(bookingState.calYear, bookingState.calMonth + 1, 0).getDate();
    const todayStr = toISODate(new Date());

    let cells = '';
    for (let i = 0; i < startOffset; i++) cells += '<div></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${bookingState.calYear}-${String(bookingState.calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isPast = dateStr < todayStr;
      const holiday = S.getHoliday(dateStr);
      const closed = S.isDayFullyClosed(dateStr, br.id);
      const slots = (!isPast && !closed) ? S.getAvailableSlots(dateStr, br.id, srv.sector, bookingState.professional) : [];
      const disabled = isPast || closed || slots.length === 0;
      const selected = bookingState.selectedDate === dateStr;

      cells += `
        <button type="button" class="cal-day ${selected ? 'selected' : ''} ${holiday ? 'is-holiday' : ''}" data-date="${dateStr}" ${disabled ? 'disabled' : ''}>
          <span>${d}</span>
          ${holiday
            ? '<span class="cal-holiday-tag">Feriado</span>'
            : (!disabled ? '<span class="cal-dot"></span>' : '')}
        </button>
      `;
    }

    const monthHolidays = S.getMonthHolidays(bookingState.calYear, bookingState.calMonth);
    const holidaysNoteHtml = monthHolidays.length
      ? `<div class="cal-holidays-note"><strong>Feriados del mes (cerrado):</strong> ${monthHolidays.map(h => `${Number(h.fecha.split('-')[2])} — ${escapeHtml(h.nombre)}`).join(' · ')}</div>`
      : '';

    const daySlots = bookingState.selectedDate
      ? S.getAvailableSlots(bookingState.selectedDate, br.id, srv.sector, bookingState.professional)
      : [];
    const morningSlots = daySlots.filter(t => t < '14:00');
    const afternoonSlots = daySlots.filter(t => t >= '14:00');

    const renderSlotGroup = (title, list) => list.length ? `
      <div class="slot-group">
        <span class="slot-group-label">${title}</span>
        <div class="slots-grid">
          ${list.map(t => `<button type="button" class="slot-btn ${bookingState.selectedTime === t ? 'selected' : ''}" data-time="${t}">${t}</button>`).join('')}
        </div>
      </div>` : '';

    container.innerHTML = `
      <div>
        <h3 class="bk-step-title">2. Estilista, día y horario</h3>
        <p class="bk-step-sub">${srv.isMultiDayPack
          ? `Este pack incluye varios trabajos en días diferentes. Elegí estilista y tu primera sesión en ${br.name}.`
          : `${br.name} · ${br.hoursLabel}. Duración estimada: ${srv.duration}.`}</p>

        <div class="stylist-picker-box">
          <span class="stylist-picker-label">¿Con quién querés atenderte en ${br.short}?</span>
          <div class="stylist-pills">
            ${stylists.map(st => `
              <button type="button" class="halo-tab ${bookingState.professional === st ? 'active' : ''}" data-pick-stylist="${escapeHtml(st)}">
                ${escapeHtml(st)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="cal-header">
          <div class="cal-title">${monthLabel}</div>
          <div class="cal-nav">
            <button type="button" id="calPrev" aria-label="Mes anterior">‹</button>
            <button type="button" id="calNext" aria-label="Mes siguiente">›</button>
          </div>
        </div>

        <div class="cal-weekdays">
          <span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span>
        </div>
        <div class="cal-grid">${cells}</div>
        ${holidaysNoteHtml}

        ${bookingState.selectedDate ? `
          <div class="inline-slots-box" id="inlineSlotsBox">
            <p style="font-family:var(--font-subtitle);font-size:0.74rem;letter-spacing:0.16em;text-transform:uppercase;margin-bottom:12px;">
              Horarios en ${br.short} para el ${S.formatDateLong(bookingState.selectedDate)}
            </p>
            ${daySlots.length === 0
              ? '<div class="alert alert-danger">No quedan horarios libres para esta selección. Probá otro día o elegí "Cualquiera disponible".</div>'
              : renderSlotGroup(`Mañana (${String(br.startHour).padStart(2, '0')}:00 a 13:30)`, morningSlots) +
                renderSlotGroup(`Tarde / Noche (14:00 a ${String(br.endHour - 1).padStart(2, '0')}:30)`, afternoonSlots)
            }
          </div>
        ` : ''}
      </div>

      <div class="step-actions">
        <button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" id="btnBack2">← Cambiar servicio</button>
      </div>
    `;

    container.querySelectorAll('[data-pick-stylist]').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingState.professional = btn.getAttribute('data-pick-stylist');
        bookingState.selectedTime = null;
        renderBooking();
      });
    });

    document.getElementById('calPrev').addEventListener('click', () => {
      bookingState.calMonth--;
      if (bookingState.calMonth < 0) { bookingState.calMonth = 11; bookingState.calYear--; }
      renderBooking();
    });
    document.getElementById('calNext').addEventListener('click', () => {
      bookingState.calMonth++;
      if (bookingState.calMonth > 11) { bookingState.calMonth = 0; bookingState.calYear++; }
      renderBooking();
    });

    container.querySelectorAll('.cal-day:not(:disabled)').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingState.selectedDate = btn.getAttribute('data-date');
        bookingState.selectedTime = null;
        renderBooking();
      });
    });

    container.querySelectorAll('.slot-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingState.selectedTime = btn.getAttribute('data-time');
        renderBooking();
      });
    });

    document.getElementById('btnBack2').addEventListener('click', () => {
      bookingState.step = 1;
      renderBooking();
    });
  }

  function renderStep3(container) {
    const br = S.getBranchById(bookingState.branchId);
    const srv = S.getServiceById(bookingState.selectedServiceId);
    if (!srv) { bookingState.step = 1; renderBooking(); return; }

    const { cleanName } = formatServiceDisplay(srv);
    const pricing = S.calculatePricing(srv.id, bookingState.addXplex);

    container.innerHTML = `
      <div>
        <h3 class="bk-step-title">3. Tus datos y seña (10%)</h3>
        <p class="bk-step-sub">Completá tus datos para reservar en <strong>${br.name}</strong> y confirmar con la seña obligatoria del 10%.</p>

        ${srv.isMultiDayPack ? `<div class="alert"><strong>Pack en varios días:</strong> Reservás tu primera sesión y en el salón coordinamos los días restantes del protocolo.</div>` : ''}
        <div id="step3Error"></div>

        <div class="form-row">
          <div class="field">
            <label for="bkName">Nombre y Apellido *</label>
            <input type="text" id="bkName" placeholder="Ej: Sofía Martínez" value="${escapeHtml(bookingState.clientName)}" required />
          </div>
          <div class="field">
            <label for="bkPhone">WhatsApp / Teléfono *</label>
            <input type="tel" id="bkPhone" placeholder="Ej: 351 555 1234" value="${escapeHtml(bookingState.clientPhone)}" required />
          </div>
        </div>

        <div class="field">
          <label for="bkNotes">Observaciones (opcional)</label>
          <input type="text" id="bkNotes" placeholder="Ej: pelo largo, tintura previa..." value="${escapeHtml(bookingState.clientNotes)}" />
        </div>

        ${srv.category === 'color' ? `
          <label class="xplex-addon-check">
            <input type="checkbox" id="bkAddXplex" ${bookingState.addXplex ? 'checked' : ''} />
            <span>
              <strong>Sumar Aditivo XPLEX paso 1 y 2 (+$84.999)</strong>
              <small>Aditivo que se agrega directamente a la mezcla de decoloración. Se recalcula la seña del 10%.</small>
            </span>
          </label>
        ` : ''}

        <div class="deposit-card">
          <div class="deposit-card-head">
            <strong>Seña previa (10%) — Coordinación vía Call Center</strong>
            <span class="deposit-badge">Call Center</span>
          </div>
          <div class="deposit-breakdown">
            <div><span>${cleanName}</span><span>${srv.priceLabel}</span></div>
            ${bookingState.addXplex && srv.category === 'color' ? `<div><span>Aditivo XPLEX paso 1 y 2</span><span>$84.999</span></div>` : ''}
            <div class="deposit-total-row">
              <span>Seña a transferir (10%)</span>
              <span>${S.formatMoney(pricing.deposit)}</span>
            </div>
          </div>
          <p style="font-size:0.78rem;font-weight:300;color:rgba(26,26,26,0.74);margin-bottom:14px;line-height:1.5;">
            Tu turno queda agendado en el calendario. En el siguiente paso enviás tus datos al <strong>HALO Call Center</strong> por WhatsApp para recibir el alias de transferencia, confirmar la seña y dejar tu lugar asegurado.
          </p>
          <button type="button" class="btn-halo btn-halo-dark btn-halo-sm btn-halo-block" id="btnConfirmBooking">
            Agendar turno y enviar a WhatsApp <span class="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <div class="step-actions">
        <button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" id="btnBack3">← Cambiar estilista / horario</button>
        <span style="font-size:0.78rem;font-weight:300;color:rgba(26,26,26,0.68);">La seña del 10% se abona por transferencia al Call Center</span>
      </div>
    `;

    const xplexCheck = document.getElementById('bkAddXplex');
    if (xplexCheck) {
      xplexCheck.addEventListener('change', () => {
        bookingState.clientName = document.getElementById('bkName').value;
        bookingState.clientPhone = document.getElementById('bkPhone').value;
        bookingState.clientNotes = document.getElementById('bkNotes').value;
        bookingState.addXplex = xplexCheck.checked;
        renderBooking();
      });
    }

    document.getElementById('btnBack3').addEventListener('click', () => {
      bookingState.clientName = document.getElementById('bkName').value;
      bookingState.clientPhone = document.getElementById('bkPhone').value;
      bookingState.clientNotes = document.getElementById('bkNotes').value;
      bookingState.step = 2;
      renderBooking();
    });

    document.getElementById('btnConfirmBooking').addEventListener('click', async () => {
      const name = document.getElementById('bkName').value.trim();
      const phone = document.getElementById('bkPhone').value.trim();
      const rawNotes = document.getElementById('bkNotes').value.trim();
      const withXplex = Boolean(xplexCheck && xplexCheck.checked);
      const finalNotes = withXplex
        ? (`+ Aditivo XPLEX paso 1 y 2 ($84.999)` + (rawNotes ? ` · ${rawNotes}` : ''))
        : rawNotes;
      const errBox = document.getElementById('step3Error');
      const btn = document.getElementById('btnConfirmBooking');

      if (!name || !phone) {
        errBox.innerHTML = '<div class="alert alert-danger">Por favor completá tu nombre y tu número de WhatsApp.</div>';
        return;
      }

      const calc = S.calculatePricing(srv.id, withXplex);

      try {
        const created = S.addBooking({
          branchId: bookingState.branchId,
          date: bookingState.selectedDate,
          time: bookingState.selectedTime,
          serviceId: bookingState.selectedServiceId,
          addXplex: withXplex,
          clientName: name,
          clientPhone: phone,
          professional: bookingState.professional,
          notes: finalNotes,
          status: 'pendiente_seña',
          depositPaid: false,
          source: 'web'
        });
        bookingState.clientName = name;
        bookingState.clientPhone = phone;
        bookingState.clientNotes = rawNotes;
        bookingState.addXplex = withXplex;
        bookingState.lastBooking = created;
        renderBooking();
      } catch (err) {
        errBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
      }
    });
  }

  function buildCalendarLinks(b, srv, br) {
    const { cleanName } = formatServiceDisplay(srv);
    const [y, m, d] = b.date.split('-').map(Number);
    const [hh, mm] = b.time.split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0);
    const end = new Date(start.getTime() + 60 * 60000);
    const pad = n => String(n).padStart(2, '0');
    const fmt = dt =>
      `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;

    const title = `Turno ${br.name} — ${cleanName}`;
    const location = br.address;
    const details =
      `Código de reserva: ${b.id}\n` +
      `Sucursal: ${br.name} (${br.shortAddress})\n` +
      `Servicio: ${cleanName}\n` +
      `Estilista: ${b.professional}\n` +
      `Seña 10%: ${S.formatMoney(b.depositAmount || 0)}\n` +
      `WhatsApp HALO: ${S.CONFIG.whatsappDisplay}`;

    const gcalUrl =
      `https://calendar.google.com/calendar/render?action=TEMPLATE` +
      `&text=${encodeURIComponent(title)}` +
      `&dates=${fmt(start)}/${fmt(end)}` +
      `&ctz=America/Argentina/Cordoba` +
      `&location=${encodeURIComponent(location)}` +
      `&details=${encodeURIComponent(details)}`;

    const escIcs = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//HALO Estilistas//Turnos//ES',
      'BEGIN:VEVENT',
      `UID:${b.id}@haloestilistas`,
      `DTSTART;TZID=America/Argentina/Cordoba:${fmt(start)}`,
      `DTEND;TZID=America/Argentina/Cordoba:${fmt(end)}`,
      `SUMMARY:${escIcs(title)}`,
      `LOCATION:${escIcs(location)}`,
      `DESCRIPTION:${escIcs(details)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    return { gcalUrl, icsContent };
  }

  function renderConfirmation(container) {
    const b = bookingState.lastBooking;
    const br = S.getBranchById(b.branchId);
    const srv = S.getServiceById(b.serviceId);
    const { cleanName } = formatServiceDisplay(srv);
    const waText =
      `Hola HALO Call Center! Agendé un turno desde la web y quiero coordinar la seña del 10% para confirmarlo:\n` +
      `• Código: ${b.id}\n` +
      `• Sucursal: ${br.name}\n` +
      `• Nombre: ${b.clientName}\n` +
      `• Teléfono: ${b.clientPhone}\n` +
      `• Servicio: ${cleanName || b.serviceId}\n` +
      `• Estilista preferido: ${b.professional}\n` +
      `• Fecha: ${S.formatDateLong(b.date)}\n` +
      `• Horario: ${b.time} hs\n` +
      `• Valor estimado: ${S.formatMoney(b.totalAmount || 0)}\n` +
      `• Seña a transferir (10%): ${S.formatMoney(b.depositAmount || 0)}\n` +
      (b.notes ? `• Detalle: ${b.notes}\n` : '') +
      `¿Me pasan el alias para abonar la seña? ¡Gracias!`;

    const waUrl = S.buildWhatsAppUrl(waText);
    const { gcalUrl, icsContent } = buildCalendarLinks(b, srv, br);
    const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent);

    container.innerHTML = `
      <div>
        <div class="alert alert-success">
          <strong>Turno pre-agendado en ${br.name}.</strong> Para finalizar y confirmar tu lugar, enviá este resumen al Call Center por WhatsApp para recibir el alias de la seña del 10% (${S.formatMoney(b.depositAmount || 0)}).
        </div>

        <h3 class="bk-step-title">Comprobante · ${b.id}</h3>
        <div class="confirm-ticket">
          <div><span>Estado</span><strong>Pendiente de seña vía Call Center</strong></div>
          <div><span>Sucursal</span><strong>${br.name} · ${br.shortAddress}</strong></div>
          <div><span>Servicio</span><strong>${cleanName || b.serviceId}</strong></div>
          <div><span>Valor / Seña (10%)</span><strong>${S.formatMoney(b.totalAmount || 0)} · Seña ${S.formatMoney(b.depositAmount || 0)}</strong></div>
          <div><span>Estilista preferido</span><strong>${b.professional}</strong></div>
          <div><span>Día y Horario</span><strong style="text-transform:capitalize;">${S.formatDateLong(b.date)} · ${b.time} hs</strong></div>
          ${b.notes ? `<div><span>Detalle / Aditivo</span><strong>${escapeHtml(b.notes)}</strong></div>` : ''}
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-halo btn-halo-dark btn-halo-sm btn-halo-block">
            Enviar a WhatsApp y pedir alias <span class="btn-arrow" aria-hidden="true">→</span>
          </a>
          ${isIOS
            ? '<button type="button" class="btn-halo btn-halo-beige btn-halo-sm btn-halo-block" id="btnDownloadIcs">Agregar a mi Calendario (iPhone)</button>'
            : `<a href="${gcalUrl}" target="_blank" rel="noopener" class="btn-halo btn-halo-beige btn-halo-sm btn-halo-block">Agregar a Google Calendar</a>`
          }
          <button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm btn-halo-block" id="btnNewBooking">
            Sacar otro turno
          </button>
        </div>
      </div>
    `;

    const icsBtn = document.getElementById('btnDownloadIcs');
    if (icsBtn) {
      icsBtn.addEventListener('click', () => {
        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `turno-halo-${b.date}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }

    document.getElementById('btnNewBooking').addEventListener('click', () => {
      bookingState.lastBooking = null;
      bookingState.selectedServiceId = null;
      bookingState.selectedDate = null;
      bookingState.selectedTime = null;
      bookingState.addXplex = false;
      bookingState.step = 1;
      renderBooking();
    });
  }

  // Inicialización
  renderServicesCatalog();
  renderLocationSection();
  renderBranchSelector();
  handleMercadoPagoReturn();
  renderBooking();
  detectMercadoPago();
  initScrollReveal();

  Promise.all([S.syncFromCloud(), S.syncHolidays()]).then(() => {
    renderBooking();
  });
})();
