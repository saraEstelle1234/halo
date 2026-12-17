/**
 * HALO Estilistas — Panel de Administración Centralizado (3 Sucursales)
 * Credenciales iniciales: haloestilistas / halo2026 (editables desde el botón "Contraseña")
 */
(function () {
  const S = window.HaloStore;

  function getTodayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  const nowInit = new Date();
  const state = {
    year: nowInit.getFullYear(),
    month: nowInit.getMonth(),
    selectedDate: getTodayISO(),
    filterBranch: 'ALL',
    filterSector: 'ALL',
    filterProfessional: 'ALL',
    viewMode: 'cal'
  };

  const loginScreen = document.getElementById('adminLoginScreen');
  const appScreen = document.getElementById('adminAppScreen');
  const loginForm = document.getElementById('adminLoginForm');
  const loginError = document.getElementById('loginError');

  function checkAuth() {
    if (S.isAdminLoggedIn()) {
      loginScreen.style.display = 'none';
      appScreen.style.display = 'block';
      initAdminUI();
    } else {
      loginScreen.style.display = 'flex';
      appScreen.style.display = 'none';
    }
  }

  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const u = document.getElementById('loginUser').value;
    const p = document.getElementById('loginPass').value;
    if (S.loginAdmin(u, p)) {
      loginError.innerHTML = '';
      checkAuth();
    } else {
      loginError.innerHTML = '<div class="alert alert-danger">Usuario o contraseña incorrectos.</div>';
    }
  });

  document.getElementById('btnLogout').addEventListener('click', () => {
    S.logoutAdmin();
    checkAuth();
  });

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.getAttribute('data-close-modal')).classList.remove('open');
    });
  });

  let initialized = false;
  function initAdminUI() {
    if (!initialized) {
      initialized = true;
      populateSelects();
      bindEvents();
    }
    renderAll();
    Promise.all([S.syncFromCloud(), S.syncHolidays()]).then(() => {
      renderAll();
      renderHolidaysSyncInfo();
    });
  }

  function renderHolidaysSyncInfo() {
    const infoEl = document.getElementById('holidaysSyncInfo');
    if (!infoEl) return;
    const meta = S.getHolidaysMeta();
    if (meta.updatedAt) {
      const dt = new Date(meta.updatedAt).toLocaleDateString('es-AR', {
        day: 'numeric', month: 'short', year: 'numeric'
      });
      infoEl.textContent = `${meta.count} feriados cargados (${meta.years.join('–')}) · Último chequeo: ${dt}.`;
    } else {
      infoEl.textContent = 'Chequeo automático semanal · No se permiten turnos en feriados.';
    }
  }

  function populateStylistsForSelect(selectId, branchId, selectedValue) {
    const el = document.getElementById(selectId);
    if (!el) return;
    const list = S.getBranchStylists(branchId);
    el.innerHTML = list.map(p => `<option value="${p}">${p}</option>`).join('');
    if (selectedValue && list.includes(selectedValue)) el.value = selectedValue;
  }

  function populateTimesForSelect(selectId, branchId, selectedValue) {
    const el = document.getElementById(selectId);
    if (!el) return;
    const slots = branchId === 'ALL' ? S.ALL_TIME_SLOTS : S.getBranchById(branchId).timeSlots;
    el.innerHTML = slots.map(t => `<option value="${t}">${t} hs</option>`).join('');
    if (selectedValue && slots.includes(selectedValue)) el.value = selectedValue;
  }

  function populateFilterProfessional() {
    const el = document.getElementById('filterProfessional');
    if (!el) return;
    let opts = '<option value="ALL">Todos los estilistas</option>';
    opts += `<option value="${S.ANY_STYLIST}">${S.ANY_STYLIST}</option>`;
    if (state.filterBranch === 'ALL') {
      S.getAllStylists().forEach(st => {
        opts += `<option value="${st.name}">${st.name} (${st.branchShort})</option>`;
      });
    } else {
      S.getBranchById(state.filterBranch).stylists.forEach(name => {
        opts += `<option value="${name}">${name}</option>`;
      });
    }
    el.innerHTML = opts;
    state.filterProfessional = 'ALL';
  }

  function populateSelects() {
    const srvOptions = S.SERVICES.filter(s => !s.isAddon).map(s =>
      `<option value="${s.id}">${s.name} — ${s.priceLabel} (${S.SECTORS[s.sector].short})</option>`
    ).join('');
    document.getElementById('editServiceId').innerHTML = srvOptions;
    document.getElementById('newServiceId').innerHTML = srvOptions;

    populateFilterProfessional();
    populateStylistsForSelect('newProfessional', 'jockey');
    populateTimesForSelect('newTime', 'jockey');
    populateStylistsForSelect('editProfessional', 'jockey');
    populateTimesForSelect('editTime', 'jockey');

    const timeOptions = S.ALL_TIME_SLOTS.map(t => `<option value="${t}">${t} hs</option>`).join('');
    document.getElementById('blkTime').innerHTML = '<option value="ALL">Todo el día (Cerrado)</option>' + timeOptions;
  }

  function bindEvents() {
    document.getElementById('btnPrevMonth').addEventListener('click', () => {
      state.month--;
      if (state.month < 0) { state.month = 11; state.year--; }
      state.selectedDate = `${state.year}-${String(state.month + 1).padStart(2, '0')}-01`;
      renderAll();
    });

    document.getElementById('btnNextMonth').addEventListener('click', () => {
      state.month++;
      if (state.month > 11) { state.month = 0; state.year++; }
      state.selectedDate = `${state.year}-${String(state.month + 1).padStart(2, '0')}-01`;
      renderAll();
    });

    document.getElementById('filterBranch').addEventListener('change', e => {
      state.filterBranch = e.target.value;
      populateFilterProfessional();
      renderAll();
    });

    document.getElementById('filterSector').addEventListener('change', e => {
      state.filterSector = e.target.value;
      renderAll();
    });

    document.getElementById('filterProfessional').addEventListener('change', e => {
      state.filterProfessional = e.target.value;
      renderAll();
    });

    document.getElementById('viewModeCal').addEventListener('click', () => {
      state.viewMode = 'cal';
      document.getElementById('viewModeCal').classList.add('active');
      document.getElementById('viewModeList').classList.remove('active');
      renderAll();
    });

    document.getElementById('viewModeList').addEventListener('click', () => {
      state.viewMode = 'list';
      document.getElementById('viewModeList').classList.add('active');
      document.getElementById('viewModeCal').classList.remove('active');
      renderAll();
    });

    document.getElementById('newBranchId').addEventListener('change', e => {
      populateStylistsForSelect('newProfessional', e.target.value);
      populateTimesForSelect('newTime', e.target.value);
    });

    document.getElementById('editBranchId').addEventListener('change', e => {
      populateStylistsForSelect('editProfessional', e.target.value);
      populateTimesForSelect('editTime', e.target.value);
    });

    document.getElementById('btnOpenNewBooking').addEventListener('click', () => {
      document.getElementById('newModalError').innerHTML = '';
      document.getElementById('newBookingForm').reset();
      const defaultBranch = state.filterBranch === 'ALL' ? 'jockey' : state.filterBranch;
      document.getElementById('newBranchId').value = defaultBranch;
      populateStylistsForSelect('newProfessional', defaultBranch);
      populateTimesForSelect('newTime', defaultBranch);
      document.getElementById('newDate').value = state.selectedDate || getTodayISO();
      document.getElementById('newModal').classList.add('open');
    });

    document.getElementById('newBookingForm').addEventListener('submit', e => {
      e.preventDefault();
      const errBox = document.getElementById('newModalError');
      try {
        const st = document.getElementById('newStatus').value;
        S.addBooking({
          branchId: document.getElementById('newBranchId').value,
          clientName: document.getElementById('newClientName').value,
          clientPhone: document.getElementById('newClientPhone').value,
          serviceId: document.getElementById('newServiceId').value,
          date: document.getElementById('newDate').value,
          time: document.getElementById('newTime').value,
          status: st,
          depositPaid: st === 'seña_pagada',
          source: 'manual',
          professional: document.getElementById('newProfessional').value,
          notes: document.getElementById('newNotes').value
        });
        document.getElementById('newModal').classList.remove('open');
        state.selectedDate = document.getElementById('newDate').value;
        const [y, m] = state.selectedDate.split('-').map(Number);
        state.year = y; state.month = m - 1;
        renderAll();
      } catch (err) {
        errBox.innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
      }
    });

    document.getElementById('editBookingForm').addEventListener('submit', e => {
      e.preventDefault();
      const errBox = document.getElementById('editModalError');
      const id = document.getElementById('editId').value;
      try {
        const st = document.getElementById('editStatus').value;
        S.updateBooking(id, {
          branchId: document.getElementById('editBranchId').value,
          clientName: document.getElementById('editClientName').value.trim(),
          clientPhone: document.getElementById('editClientPhone').value.trim(),
          serviceId: document.getElementById('editServiceId').value,
          date: document.getElementById('editDate').value,
          time: document.getElementById('editTime').value,
          status: st,
          depositPaid: st === 'seña_pagada',
          professional: document.getElementById('editProfessional').value,
          notes: document.getElementById('editNotes').value.trim()
        });
        document.getElementById('editModal').classList.remove('open');
        renderAll();
      } catch (err) {
        errBox.innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
      }
    });

    document.getElementById('btnCancelBooking').addEventListener('click', () => {
      const id = document.getElementById('editId').value;
      if (!confirm('¿Marcar este turno como cancelado? El horario volverá a quedar libre en la web.')) return;
      S.cancelBooking(id);
      document.getElementById('editModal').classList.remove('open');
      renderAll();
    });

    document.getElementById('btnDeleteBooking').addEventListener('click', () => {
      const id = document.getElementById('editId').value;
      if (!confirm('¿Eliminar este turno definitivamente de la agenda y de la base de datos? Esta acción no se puede deshacer.')) return;
      S.deleteBooking(id);
      document.getElementById('editModal').classList.remove('open');
      renderAll();
    });

    document.getElementById('btnOpenBlocks').addEventListener('click', () => {
      document.getElementById('blkDate').value = state.selectedDate || getTodayISO();
      renderBlocksList();
      renderHolidaysSyncInfo();
      document.getElementById('blocksModal').classList.add('open');
    });

    document.getElementById('btnRefreshHolidays').addEventListener('click', async () => {
      const btn = document.getElementById('btnRefreshHolidays');
      btn.disabled = true;
      btn.textContent = 'Actualizando...';
      await S.syncHolidays(true);
      renderHolidaysSyncInfo();
      renderAll();
      btn.disabled = false;
      btn.textContent = 'Actualizar';
    });

    document.getElementById('blockForm').addEventListener('submit', e => {
      e.preventDefault();
      S.addBlock({
        branchId: document.getElementById('blkBranch').value,
        date: document.getElementById('blkDate').value,
        time: document.getElementById('blkTime').value,
        sector: document.getElementById('blkSector').value,
        reason: document.getElementById('blkReason').value || 'Agenda cerrada'
      });
      document.getElementById('blkReason').value = '';
      renderBlocksList();
      renderAll();
    });

    document.getElementById('btnOpenPassword').addEventListener('click', () => {
      const creds = S.getAdminCredentials();
      document.getElementById('passwordModalFeedback').innerHTML = '';
      document.getElementById('passwordForm').reset();
      document.getElementById('passNewUser').value = creds.user;
      document.getElementById('passwordModal').classList.add('open');
    });

    document.getElementById('passwordForm').addEventListener('submit', e => {
      e.preventDefault();
      const fb = document.getElementById('passwordModalFeedback');
      try {
        S.changeAdminCredentials(
          document.getElementById('passCurrent').value,
          document.getElementById('passNewUser').value,
          document.getElementById('passNew').value
        );
        fb.innerHTML = '<div class="alert alert-success">Credenciales actualizadas correctamente.</div>';
        document.getElementById('passCurrent').value = '';
        document.getElementById('passNew').value = '';
      } catch (err) {
        fb.innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
      }
    });
  }

  function getMonthPrefix() {
    return `${state.year}-${String(state.month + 1).padStart(2, '0')}`;
  }

  function getFilteredMonthBookings() {
    const prefix = getMonthPrefix();
    return S.loadBookings()
      .filter(b => b.date.startsWith(prefix))
      .filter(b => state.filterBranch === 'ALL' || (b.branchId || 'jockey') === state.filterBranch)
      .filter(b => state.filterSector === 'ALL' || b.sector === state.filterSector)
      .filter(b => state.filterProfessional === 'ALL' || (b.professional || S.ANY_STYLIST) === state.filterProfessional)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  function renderAll() {
    const monthLabel = new Date(state.year, state.month, 1).toLocaleDateString('es-AR', {
      month: 'long', year: 'numeric'
    });
    document.getElementById('adminMonthTitle').textContent = monthLabel;

    const monthBookings = getFilteredMonthBookings();
    const activeCount = monthBookings.filter(b => b.status !== 'cancelado').length;
    const pendingCount = monthBookings.filter(b => b.status === 'pendiente_seña').length;
    const paidBookings = monthBookings.filter(b => b.status === 'seña_pagada');
    const totalDeposits = paidBookings.reduce((acc, b) => acc + (Number(b.depositAmount) || 0), 0);

    document.getElementById('adminStats').innerHTML = `
      <div class="stat-card"><span>Turnos activos</span><strong>${activeCount}</strong></div>
      <div class="stat-card"><span>Pendientes de seña</span><strong>${pendingCount}</strong></div>
      <div class="stat-card"><span>Confirmados (seña 10%)</span><strong>${paidBookings.length}</strong></div>
      <div class="stat-card"><span>Señas cobradas (10%)</span><strong>${S.formatMoney(totalDeposits)}</strong></div>
    `;

    if (state.viewMode === 'cal') {
      document.getElementById('adminCalView').style.display = 'grid';
      document.getElementById('adminMonthListView').style.display = 'none';
      renderMonthCalendar(monthBookings);
      renderSelectedDay(monthBookings);
    } else {
      document.getElementById('adminCalView').style.display = 'none';
      document.getElementById('adminMonthListView').style.display = 'block';
      renderMonthList(monthBookings);
    }
  }

  function renderMonthCalendar(monthBookings) {
    const grid = document.getElementById('adminCalGrid');
    const firstDay = new Date(state.year, state.month, 1).getDay();
    const startOffset = (firstDay + 6) % 7;
    const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
    const todayStr = getTodayISO();

    let html = '';
    for (let i = 0; i < startOffset; i++) html += '<div></div>';

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${state.year}-${String(state.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayItems = monthBookings.filter(b => b.date === dateStr && b.status !== 'cancelado');
      const holiday = S.getHoliday(dateStr);
      const closed = S.isDayFullyClosed(dateStr, state.filterBranch);
      const selected = state.selectedDate === dateStr;
      const isToday = dateStr === todayStr;

      html += `
        <button type="button" class="admin-cal-day ${selected ? 'selected' : ''} ${closed ? 'closed' : ''} ${isToday ? 'is-today' : ''}" data-day="${dateStr}" ${holiday ? `title="Feriado: ${holiday.nombre}"` : ''}>
          <span class="admin-day-head">
            <span class="admin-day-num">${d}</span>
            ${isToday ? '<span class="today-badge">HOY</span>' : ''}
          </span>
          ${holiday
            ? '<span class="admin-day-count">Feriado</span>'
            : closed
              ? '<span class="admin-day-count">Cerrado</span>'
              : dayItems.length > 0
                ? `<span class="admin-day-count">${dayItems.length} turno${dayItems.length > 1 ? 's' : ''}</span>`
                : ''}
        </button>
      `;
    }

    grid.innerHTML = html;
    grid.querySelectorAll('[data-day]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedDate = btn.getAttribute('data-day');
        renderAll();
      });
    });
  }

  function renderSelectedDay(monthBookings) {
    const heading = document.getElementById('selectedDayHeading');
    const listEl = document.getElementById('selectedDayList');
    const isToday = state.selectedDate === getTodayISO();
    heading.innerHTML = `${S.formatDateLong(state.selectedDate)} ${isToday ? '<span class="today-badge" style="vertical-align:middle;margin-left:6px;">HOY</span>' : ''}`;

    const holiday = S.getHoliday(state.selectedDate);
    const blocks = S.loadBlocks().filter(b =>
      b.date === state.selectedDate &&
      (state.filterBranch === 'ALL' || !b.branchId || b.branchId === 'ALL' || b.branchId === state.filterBranch)
    );
    const items = monthBookings.filter(b => b.date === state.selectedDate);

    let html = '';
    if (holiday) {
      html += `<div class="alert alert-danger"><strong>Feriado nacional (cerrado):</strong> ${holiday.nombre}.</div>`;
    }
    if (blocks.length > 0) {
      html += blocks.map(blk => `
        <div class="alert alert-danger">
          <strong>Bloqueo:</strong> ${blk.branchId === 'ALL' || !blk.branchId ? 'Todas las sucursales' : S.getBranchById(blk.branchId).short} ·
          ${blk.time === 'ALL' ? 'Todo el día' : blk.time + ' hs'} — ${blk.reason}
        </div>
      `).join('');
    }

    if (items.length === 0) {
      html += '<p style="font-size:0.88rem;font-weight:300;color:rgba(28,28,27,0.65);">No hay turnos cargados para este día.</p>';
    } else {
      html += items.map(renderBookingCard).join('');
    }

    listEl.innerHTML = html;
    bindBookingCardClicks(listEl);
  }

  function renderMonthList(monthBookings) {
    const wrap = document.getElementById('adminMonthListView');
    if (monthBookings.length === 0) {
      wrap.innerHTML = '<p style="font-size:0.88rem;font-weight:300;color:rgba(28,28,27,0.65);">No hay turnos registrados en este mes.</p>';
      return;
    }

    const grouped = {};
    monthBookings.forEach(b => {
      if (!grouped[b.date]) grouped[b.date] = [];
      grouped[b.date].push(b);
    });

    wrap.innerHTML = Object.keys(grouped).sort().map(dateStr => `
      <div class="month-day-group">
        <h4>${S.formatDateLong(dateStr)} (${grouped[dateStr].filter(x => x.status !== 'cancelado').length} activos)</h4>
        ${grouped[dateStr].map(renderBookingCard).join('')}
      </div>
    `).join('');

    bindBookingCardClicks(wrap);
  }

  function renderBookingCard(b) {
    const br = S.getBranchById(b.branchId || 'jockey');
    const srv = S.getServiceById(b.serviceId);
    const sec = S.SECTORS[b.sector] || S.SECTORS.color;
    const statusLabels = {
      pendiente_seña: `Pendiente seña (${S.formatMoney(b.depositAmount || 0)})`,
      seña_pagada: `Confirmado · Seña (${S.formatMoney(b.depositAmount || 0)})`,
      confirmado: 'Confirmado',
      manual: 'Manual',
      cancelado: 'Cancelado'
    };

    const statusClass = b.status === 'seña_pagada'
      ? 'confirmado'
      : b.status === 'pendiente_seña'
        ? 'pendiente'
        : b.status;

    const cleanPhone = (b.clientPhone || '').replace(/\D/g, '');
    const waPhone = cleanPhone.startsWith('54') ? cleanPhone : '549' + cleanPhone;
    const waMsg = `Hola ${b.clientName}! Te escribimos de ${br.name} por tu turno del ${S.formatDateLong(b.date)} a las ${b.time} hs (${srv ? srv.name : ''}).`;
    const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`;

    return `
      <div class="booking-item ${b.status === 'cancelado' ? 'cancelled' : ''}" style="border-left-color: ${sec.color};" data-open-booking="${b.id}">
        <div class="booking-item-head">
          <strong style="font-family:var(--font-title);font-weight:400;">${b.time} hs · ${b.clientName}</strong>
          <span class="status-chip status-${statusClass}">${statusLabels[b.status] || b.status}</span>
        </div>
        <div style="font-size:0.86rem;font-weight:300;margin-bottom:6px;">
          ${srv ? srv.name : b.serviceId}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:0.78rem;font-weight:300;color:rgba(28,28,27,0.72);margin-bottom:10px;">
          <span class="sector-chip" style="background:${sec.bg};color:${sec.color};">${br.short}</span>
          <span>Tel: ${b.clientPhone}</span>
          ${b.notes ? `<span>· ${b.notes}</span>` : ''}
        </div>
        <div class="booking-item-actions">
          ${b.status === 'pendiente_seña'
            ? `<button type="button" class="bk-act-btn bk-act-confirm" data-act-confirm="${b.id}">✓ Confirmar seña</button>`
            : ''}
          <button type="button" class="bk-act-btn" data-act-edit="${b.id}">Editar / Mover</button>
          <a href="${waHref}" target="_blank" rel="noopener" class="bk-act-btn" data-act-wa="1">WhatsApp</a>
          <button type="button" class="bk-act-btn bk-act-delete" data-act-delete="${b.id}">Eliminar</button>
        </div>
      </div>
    `;
  }

  function bindBookingCardClicks(container) {
    container.querySelectorAll('[data-open-booking]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.booking-item-actions')) return;
        openEditModal(el.getAttribute('data-open-booking'));
      });
    });

    container.querySelectorAll('[data-act-confirm]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.getAttribute('data-act-confirm');
        try {
          S.updateBooking(id, { status: 'seña_pagada', depositPaid: true });
          renderAll();
        } catch (err) {
          alert(err.message);
        }
      });
    });

    container.querySelectorAll('[data-act-edit]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        openEditModal(btn.getAttribute('data-act-edit'));
      });
    });

    container.querySelectorAll('[data-act-delete]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.getAttribute('data-act-delete');
        if (!confirm('¿Eliminar este turno definitivamente? El horario quedará libre al instante.')) return;
        S.deleteBooking(id);
        renderAll();
      });
    });
  }

  function openEditModal(id) {
    const b = S.loadBookings().find(x => x.id === id);
    if (!b) return;
    const branchId = b.branchId || 'jockey';
    const br = S.getBranchById(branchId);
    const srv = S.getServiceById(b.serviceId);

    document.getElementById('editModalError').innerHTML = '';
    document.getElementById('editModalTitle').textContent = `Turno ${b.id}`;
    document.getElementById('editId').value = b.id;
    document.getElementById('editBranchId').value = branchId;
    populateStylistsForSelect('editProfessional', branchId, b.professional || S.ANY_STYLIST);
    populateTimesForSelect('editTime', branchId, b.time);

    document.getElementById('editClientName').value = b.clientName;
    document.getElementById('editClientPhone').value = b.clientPhone;
    document.getElementById('editServiceId').value = b.serviceId;
    document.getElementById('editDate').value = b.date;
    document.getElementById('editStatus').value = b.status === 'confirmado' ? 'seña_pagada' : b.status;
    document.getElementById('editNotes').value = b.notes || '';

    const cleanPhone = b.clientPhone.replace(/\D/g, '');
    const waPhone = cleanPhone.startsWith('54') ? cleanPhone : '549' + cleanPhone;
    const msg = `Hola ${b.clientName}! Te escribimos de ${br.name} por tu turno del ${S.formatDateLong(b.date)} a las ${b.time} hs (${srv ? srv.name : ''}).`;
    document.getElementById('editWaBtn').href = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;

    document.getElementById('editModal').classList.add('open');
  }

  function renderBlocksList() {
    const list = S.loadBlocks();
    const el = document.getElementById('activeBlocksList');
    if (list.length === 0) {
      el.innerHTML = '<p style="font-size:0.84rem;font-weight:300;color:rgba(28,28,27,0.65);">No hay bloqueos cargados.</p>';
      return;
    }
    el.innerHTML = list.map(b => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--line-dark-soft);margin-bottom:8px;font-size:0.84rem;font-weight:300;">
        <div>
          <strong>${b.date}</strong> · ${b.branchId === 'ALL' || !b.branchId ? 'Todas' : S.getBranchById(b.branchId).short} ·
          ${b.time === 'ALL' ? 'Todo el día' : b.time + ' hs'}<br/>
          <span style="color:rgba(28,28,27,0.68);">${b.reason}</span>
        </div>
        <button type="button" class="btn-halo btn-halo-outline-dark btn-halo-sm" data-rm-block="${b.id}">Quitar</button>
      </div>
    `).join('');

    el.querySelectorAll('[data-rm-block]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.removeBlock(btn.getAttribute('data-rm-block'));
        renderBlocksList();
        renderAll();
      });
    });
  }

  checkAuth();
})();
