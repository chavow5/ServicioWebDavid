/**
 * Módulo de Clientes, Pagos y Control de Cuotas (Firebase Firestore)
 * Mobile-first para David Ramirez (CHAVO - Web Developer)
 */

import FirebaseService, {
  ADMIN_EMAIL,
  onAuthReady,
  signInWithGoogle,
  logout,
  mountAuthHeaderButton,
  getTodayYmd,
  formatDateAR,
  formatMoney,
  computeNextDueDate,
  computeInitialDueDate,
  computeNextInstallmentLabel,
  computePaymentStatus,
  subscribeClients,
  createClient,
  updateClient,
  deleteClient,
  subscribePayments,
  recordPayment,
  deletePayment,
  subscribeProjects
} from './firebase-service.js';

let clientsList = [];
let paymentsList = [];
let projectsList = [];
let activeFilter = 'todos';
let activeView = 'clients'; // 'clients' | 'payments'
let searchTerm = '';

let unsubClients = null;
let unsubPayments = null;
let unsubProjects = null;

document.addEventListener('DOMContentLoaded', () => {
  mountAuthHeaderButton('firebase-auth-header');
  setupUIEvents();
  setupAuthSubscription();
});

function setupAuthSubscription() {
  onAuthReady(({ user, isAuthorized }) => {
    const loadingEl = document.getElementById('auth-loading');
    const gateEl = document.getElementById('auth-gate');
    const appEl = document.getElementById('app-content');
    const fabEl = document.getElementById('btn-fab-new-client');
    const gateMsg = document.getElementById('auth-gate-message');
    const signInBtnText = document.getElementById('btn-google-signin-text');

    loadingEl?.classList.add('hidden');
    cleanupRealtimeListeners();

    if (!user) {
      gateEl?.classList.remove('hidden');
      appEl?.classList.add('hidden');
      fabEl?.classList.add('hidden');
      if (gateMsg) {
        gateMsg.textContent = 'Iniciá sesión con tu cuenta de Google para ver y gestionar tus clientes, fechas de pago y cuotas desde tu celular o PC.';
      }
      if (signInBtnText) signInBtnText.textContent = 'Iniciar sesión con Google';
      return;
    }

    if (!isAuthorized) {
      gateEl?.classList.remove('hidden');
      appEl?.classList.add('hidden');
      fabEl?.classList.add('hidden');
      if (gateMsg) {
        gateMsg.textContent = 'La cuenta con la que iniciaste sesión no tiene permiso para acceder a esta base de datos privada.';
      }
      if (signInBtnText) signInBtnText.textContent = 'Cambiar a cuenta autorizada';
      return;
    }

    // Usuario autorizado
    gateEl?.classList.add('hidden');
    appEl?.classList.remove('hidden');
    fabEl?.classList.remove('hidden');
    startRealtimeSync();
  });
}

function cleanupRealtimeListeners() {
  if (unsubClients) { unsubClients(); unsubClients = null; }
  if (unsubPayments) { unsubPayments(); unsubPayments = null; }
  if (unsubProjects) { unsubProjects(); unsubProjects = null; }
}

function startRealtimeSync() {
  unsubClients = subscribeClients(
    (list) => {
      clientsList = list;
      renderAll();
    },
    (err) => showToast('Error cargando clientes: ' + (err.message || err.code), 'error')
  );

  unsubPayments = subscribePayments(
    (list) => {
      paymentsList = list;
      renderAll();
    },
    (err) => showToast('Error cargando pagos: ' + (err.message || err.code), 'error')
  );

  unsubProjects = subscribeProjects(
    (list) => {
      projectsList = list;
      renderClientsGrid();
    },
    () => {}
  );
}

// ===============================================================
// Renderizado Principal
// ===============================================================

function renderAll() {
  renderKpis();
  renderClientsGrid();
  renderPaymentsLedger();
  const badgeC = document.getElementById('badge-clients-count');
  const badgeP = document.getElementById('badge-payments-count');
  if (badgeC) badgeC.textContent = String(clientsList.length);
  if (badgeP) badgeP.textContent = String(paymentsList.length);
}

function renderKpis() {
  let overdue = 0;
  let dueSoon = 0;
  let upToDate = 0;

  clientsList.forEach((c) => {
    const st = computePaymentStatus(c);
    if (st.code === 'vencido') overdue++;
    else if (st.code === 'por_vencer') dueSoon++;
    else if (st.code === 'al_dia' || st.code === 'pagado') upToDate++;
  });

  // Cobrado este mes
  const currentMonthPrefix = getTodayYmd().slice(0, 7); // YYYY-MM
  const monthPayments = paymentsList.filter((p) => (p.paymentDate || '').startsWith(currentMonthPrefix));
  const totalsByCurrency = {};
  monthPayments.forEach((p) => {
    const cur = p.currency || '$';
    totalsByCurrency[cur] = (totalsByCurrency[cur] || 0) + (Number(p.amount) || 0);
  });

  const incomeSummary = Object.keys(totalsByCurrency).length
    ? Object.entries(totalsByCurrency).map(([cur, val]) => formatMoney(val, cur)).join(' + ')
    : '$ 0';

  setText('kpi-overdue', overdue);
  setText('kpi-due-soon', dueSoon);
  setText('kpi-up-to-date', upToDate);
  setText('kpi-total-clients', clientsList.length);
  setText('kpi-month-income', incomeSummary);
  setText(
    'kpi-month-count',
    monthPayments.length === 1 ? '1 pago este mes' : `${monthPayments.length} pagos este mes`
  );
}

function getFilteredClients() {
  const q = searchTerm.trim().toLowerCase();

  return clientsList
    .filter((c) => {
      const st = computePaymentStatus(c);
      if (activeFilter === 'vencido' && st.code !== 'vencido') return false;
      if (activeFilter === 'por_vencer' && st.code !== 'por_vencer') return false;
      if (activeFilter === 'al_dia' && st.code !== 'al_dia' && st.code !== 'pagado') return false;
      if (activeFilter === 'pagado' && st.code !== 'pagado') return false;
      if (activeFilter === 'cuotas_presupuesto' && c.billingType !== 'cuotas_presupuesto') return false;
      if (activeFilter === 'abono_mensual' && c.billingType !== 'abono_mensual') return false;

      if (!q) return true;
      const haystack = [
        c.name, c.business, c.phone, c.email, c.city,
        c.planName, c.quoteRef, c.nextInstallmentLabel, c.notes
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => {
      // Ordenar primero los vencidos, luego por vencer, luego al día, y dentro por próxima fecha
      const sa = computePaymentStatus(a);
      const sb = computePaymentStatus(b);
      if (sa.priority !== sb.priority) return sa.priority - sb.priority;
      return (a.nextDueDate || '9999-99-99').localeCompare(b.nextDueDate || '9999-99-99');
    });
}

function renderClientsGrid() {
  const grid = document.getElementById('clients-grid');
  const emptyEl = document.getElementById('clients-empty');
  if (!grid || !emptyEl) return;

  const filtered = getFilteredClients();
  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  grid.innerHTML = filtered.map((client) => buildClientCardHtml(client)).join('');
}

function buildClientCardHtml(c) {
  const payStatus = computePaymentStatus(c);
  const currency = c.currency || '$';
  const clientProjects = projectsList.filter((p) => p.clientId === c.id);
  const clientPayments = paymentsList.filter((p) => p.clientId === c.id);
  const totalPaidSum = clientPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  const billingTypeLabels = {
    abono_mensual: '🔄 Abono Mensual',
    cuotas_presupuesto: '📋 Cuotas Presupuesto',
    pago_unico: '💵 Pago Único',
    sin_plan: '⏸️ Sin Plan'
  };

  // Barra de progreso si tiene cuotas o presupuesto total
  let progressHtml = '';
  if (c.billingType === 'cuotas_presupuesto' && c.totalInstallments > 0) {
    const pct = Math.min(100, Math.round(((c.paidInstallments || 0) / c.totalInstallments) * 100));
    const remaining = Math.max(0, (Number(c.quotedTotal) || 0) - totalPaidSum);
    progressHtml = `
      <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80 space-y-1.5">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold text-slate-700">Progreso: ${c.paidInstallments || 0} / ${c.totalInstallments} cuotas</span>
          <span class="font-mono font-bold text-violet-700">${pct}%</span>
        </div>
        <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full transition-all" style="width:${pct}%"></div>
        </div>
        <div class="flex items-center justify-between text-[10px] text-slate-500">
          <span>Presup: <strong class="font-mono text-slate-700">${formatMoney(c.quotedTotal, currency)}</strong>${c.quoteRef ? ` (${escapeHtml(c.quoteRef)})` : ''}</span>
          ${c.quotedTotal > 0 ? `<span>Resta: <strong class="font-mono text-slate-700">${formatMoney(remaining, currency)}</strong></span>` : ''}
        </div>
      </div>
    `;
  } else if (c.quotedTotal > 0 || c.quoteRef) {
    progressHtml = `
      <div class="flex items-center justify-between text-[11px] px-2.5 py-1.5 bg-slate-50 rounded-xl border border-slate-200/70">
        <span class="text-slate-500 truncate">${c.quoteRef ? `Presup. ${escapeHtml(c.quoteRef)}` : 'Presupuesto acordado'}</span>
        <span class="font-mono font-bold text-slate-800">${formatMoney(c.quotedTotal, currency)}</span>
      </div>
    `;
  }

  // Proyectos vinculados
  const projectsHtml = clientProjects.length
    ? `
      <div class="flex flex-wrap gap-1.5">
        ${clientProjects.map((p) => `
          <a href="${escapeAttr(p.websiteUrl)}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-semibold transition max-w-full">
            <span>🌐</span>
            <span class="truncate max-w-[180px]">${escapeHtml(p.name)}</span>
            <span class="text-[10px] opacity-70">↗</span>
          </a>
        `).join('')}
      </div>
    `
    : '';

  const nextLabel = c.nextInstallmentLabel || computeNextInstallmentLabel(c, c.paidInstallments || 0, c.nextDueDate);
  const cleanPhone = (c.phone || '').replace(/[^\d]/g, '');

  const borderAccent = payStatus.code === 'vencido'
    ? 'border-red-300 ring-1 ring-red-100'
    : (payStatus.code === 'por_vencer' ? 'border-amber-300' : 'border-slate-200');

  return `
    <article class="bg-white rounded-2xl border ${borderAccent} shadow-sm flex flex-col justify-between overflow-hidden transition hover:shadow-md">
      <div class="p-4 space-y-3">
        <!-- Header Row -->
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="text-base font-extrabold text-slate-900 leading-tight truncate">${escapeHtml(c.name)}</h3>
            <p class="text-xs text-slate-500 truncate mt-0.5">
              ${c.business ? escapeHtml(c.business) : (c.planName ? escapeHtml(c.planName) : 'Sin rubro asignado')}
            </p>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border whitespace-nowrap flex-shrink-0 ${payStatus.badgeClass}">
            ${escapeHtml(payStatus.label)}
          </span>
        </div>

        <!-- Badges Row -->
        <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">${billingTypeLabels[c.billingType] || 'Plan'}</span>
          ${c.planName && c.business ? `<span class="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 font-semibold truncate max-w-[200px]">${escapeHtml(c.planName)}</span>` : ''}
          ${c.phone ? `<span class="px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 font-mono border border-slate-200">📞 ${escapeHtml(c.phone)}</span>` : ''}
        </div>

        <!-- Payment Dates & Next Installment Box (Hero info requested by David!) -->
        <div class="grid grid-cols-2 gap-2">
          <div class="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <div class="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Último Pago</div>
            <div class="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5 font-mono">
              ${c.lastPaymentDate ? formatDateAR(c.lastPaymentDate) : 'Sin pagos'}
            </div>
            <div class="text-[11px] font-semibold text-emerald-800 mt-0.5 font-mono">
              ${c.lastPaymentAmount > 0 ? formatMoney(c.lastPaymentAmount, currency) : '—'}
            </div>
          </div>

          <div class="p-2.5 rounded-xl ${payStatus.code === 'vencido' ? 'bg-red-50/80 border-red-200' : (payStatus.code === 'por_vencer' ? 'bg-amber-50/80 border-amber-200' : 'bg-violet-50/70 border-violet-200/80')} border">
            <div class="text-[10px] font-bold uppercase tracking-wide ${payStatus.code === 'vencido' ? 'text-red-700' : (payStatus.code === 'por_vencer' ? 'text-amber-700' : 'text-violet-700')}">
              Debe Pagar
            </div>
            <div class="text-xs font-extrabold text-slate-900 mt-0.5 leading-snug truncate" title="${escapeAttr(nextLabel)}">
              ${escapeHtml(nextLabel)}
            </div>
            <div class="text-[11px] font-bold mt-0.5 flex items-center justify-between gap-1 font-mono ${payStatus.code === 'vencido' ? 'text-red-700' : 'text-slate-700'}">
              <span>${c.installmentAmount > 0 ? formatMoney(c.installmentAmount, currency) : '—'}</span>
              ${c.nextDueDate ? `<span class="text-[10px] opacity-80">${formatDateAR(c.nextDueDate)}</span>` : ''}
            </div>
          </div>
        </div>

        ${progressHtml}
        ${projectsHtml}
      </div>

      <!-- Card Footer Actions (Thumb-friendly on mobile) -->
      <div class="px-3.5 py-3 bg-slate-50 border-t border-slate-200/80 space-y-2">
        <div class="grid grid-cols-2 gap-2">
          <button type="button" data-action="pay" data-id="${escapeAttr(c.id)}"
            class="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 transition">
            <span>✓</span><span>Registrar Pago</span>
          </button>
          ${cleanPhone ? `
            <button type="button" data-action="whatsapp" data-id="${escapeAttr(c.id)}"
              class="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition">
              <span>💬</span><span>WhatsApp</span>
            </button>
          ` : `
            <button type="button" data-action="history" data-id="${escapeAttr(c.id)}"
              class="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition">
              <span>🧾</span><span>Pagos (${clientPayments.length})</span>
            </button>
          `}
        </div>

        <!-- Secondary Quick Links -->
        <div class="grid grid-cols-5 gap-1 text-[11px]">
          <button type="button" data-action="history" data-id="${escapeAttr(c.id)}" class="py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-semibold transition" title="Ver historial de pagos">
            Pagos (${clientPayments.length})
          </button>
          <a href="recibo.html?clientId=${encodeURIComponent(c.id)}" class="py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 font-semibold text-center transition" title="Emitir Recibo">
            Recibo
          </a>
          <a href="index.html?clientId=${encodeURIComponent(c.id)}" class="py-1.5 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 font-semibold text-center transition" title="Crear Presupuesto">
            Presup.
          </a>
          <a href="contrato.html?clientId=${encodeURIComponent(c.id)}" class="py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 font-semibold text-center transition" title="Crear Contrato">
            Contrato
          </a>
          <button type="button" data-action="edit" data-id="${escapeAttr(c.id)}" class="py-1.5 rounded-lg bg-white hover:bg-violet-50 text-violet-700 border border-slate-200 font-bold transition" title="Editar cliente">
            Editar
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderPaymentsLedger() {
  const container = document.getElementById('payments-list');
  const emptyEl = document.getElementById('payments-empty');
  if (!container || !emptyEl) return;

  const q = searchTerm.trim().toLowerCase();
  const filtered = paymentsList.filter((p) => {
    if (!q) return true;
    const text = [p.clientName, p.installmentLabel, p.method, p.paymentDate, p.notes].join(' ').toLowerCase();
    return text.includes(q);
  });

  if (filtered.length === 0) {
    container.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  container.innerHTML = filtered.map((p) => `
    <div class="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-start gap-3 min-w-0">
        <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-extrabold text-sm flex-shrink-0">
          ✓
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <h4 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(p.clientName)}</h4>
            <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">${escapeHtml(p.installmentLabel)}</span>
          </div>
          <div class="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span>📅 Pagó el <strong class="font-mono text-slate-800">${formatDateAR(p.paymentDate)}</strong></span>
            <span>💳 ${escapeHtml(p.method)}</span>
            ${p.notes ? `<span class="truncate max-w-xs">📝 ${escapeHtml(p.notes)}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
        <span class="text-base font-black font-mono text-emerald-700">${formatMoney(p.amount, p.currency || '$')}</span>
        <div class="flex items-center gap-1.5">
          <a href="recibo.html?clientId=${encodeURIComponent(p.clientId)}&amount=${encodeURIComponent(p.amount)}&currency=${encodeURIComponent(p.currency || '$')}&period=${encodeURIComponent(p.installmentLabel)}&date=${encodeURIComponent(p.paymentDate)}"
            class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-bold transition">
            🧾 Recibo
          </a>
          <button type="button" data-action="delete-payment" data-id="${escapeAttr(p.id)}"
            class="px-2 py-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 text-xs transition" title="Eliminar registro de pago">
            🗑️
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

// ===============================================================
// Eventos e Interacciones
// ===============================================================

function setupUIEvents() {
  // Google Sign-In button inside gate
  document.getElementById('btn-google-signin')?.addEventListener('click', async () => {
    try {
      if (FirebaseService.getCurrentUser() && !FirebaseService.isAuthorized()) {
        await logout();
      }
      await signInWithGoogle();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        showToast(err?.message || 'Error al iniciar sesión con Google', 'error');
      }
    }
  });

  // Open new client modal
  ['btn-new-client-top', 'btn-fab-new-client', 'btn-empty-new-client'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', () => openClientModal(null));
  });

  // Close client modal
  ['btn-close-client-modal', 'btn-cancel-client'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', () => closeModal('modal-client'));
  });
  document.getElementById('modal-client')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-client') closeModal('modal-client');
  });

  // Auto-calculate installment amount when quoted total or total installments changes
  const quotedInput = document.getElementById('f-quoted-total');
  const totalInstInput = document.getElementById('f-total-installments');
  const instAmountInput = document.getElementById('f-installment-amount');
  const billingTypeSelect = document.getElementById('f-billing-type');

  function syncBillingFormUI() {
    const mode = billingTypeSelect?.value || 'abono_mensual';
    const wrapTotalInst = document.getElementById('wrap-total-installments');
    const fieldsBox = document.getElementById('billing-fields-box');
    const datesBox = document.getElementById('billing-dates-box');

    if (mode === 'sin_plan') {
      fieldsBox?.classList.add('opacity-50');
      datesBox?.classList.add('opacity-50');
    } else {
      fieldsBox?.classList.remove('opacity-50');
      datesBox?.classList.remove('opacity-50');
    }

    if (wrapTotalInst) {
      wrapTotalInst.classList.toggle('hidden', mode !== 'cuotas_presupuesto');
    }
  }

  billingTypeSelect?.addEventListener('change', () => {
    syncBillingFormUI();
    if (billingTypeSelect.value === 'cuotas_presupuesto' && Number(totalInstInput.value) === 0) {
      totalInstInput.value = '2';
    }
    const nextDueEl = document.getElementById('f-next-due-date');
    if (billingTypeSelect.value !== 'sin_plan' && nextDueEl && !nextDueEl.value) {
      nextDueEl.value = computeInitialDueDate(document.getElementById('f-due-day')?.value || 10);
    }
  });

  function maybeAutoCalcInstallment() {
    if (billingTypeSelect?.value !== 'cuotas_presupuesto') return;
    const total = Number(quotedInput?.value) || 0;
    const count = Number(totalInstInput?.value) || 0;
    if (total > 0 && count > 0 && instAmountInput) {
      instAmountInput.value = String(Math.round(total / count));
    }
  }
  quotedInput?.addEventListener('input', maybeAutoCalcInstallment);
  totalInstInput?.addEventListener('input', maybeAutoCalcInstallment);

  // Submit Client Form
  document.getElementById('form-client')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('btn-submit-client');
    const id = document.getElementById('client-id')?.value || '';
    const payload = {
      name: val('f-name'),
      business: val('f-business'),
      phone: val('f-phone'),
      dni: val('f-dni'),
      email: val('f-email'),
      city: val('f-city'),
      address: val('f-address'),
      status: val('f-status'),
      billingType: val('f-billing-type'),
      currency: val('f-currency'),
      planName: val('f-plan-name'),
      quoteRef: val('f-quote-ref'),
      quotedTotal: Number(val('f-quoted-total')) || 0,
      installmentAmount: Number(val('f-installment-amount')) || 0,
      totalInstallments: Number(val('f-total-installments')) || 0,
      paidInstallments: Number(val('f-paid-installments')) || 0,
      dueDay: Number(val('f-due-day')) || 10,
      lastPaymentDate: val('f-last-payment-date'),
      lastPaymentAmount: Number(val('f-last-payment-amount')) || 0,
      nextDueDate: val('f-next-due-date'),
      nextInstallmentLabel: val('f-next-installment-label'),
      notes: val('f-notes')
    };

    try {
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Guardando...'; }
      if (id) {
        await updateClient(id, payload);
        showToast('Cliente actualizado en Firebase', 'success');
      } else {
        await createClient(payload);
        showToast('Cliente guardado en Firebase', 'success');
      }
      closeModal('modal-client');
    } catch (err) {
      showToast(err?.message || 'Error al guardar cliente', 'error');
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Guardar Cliente'; }
    }
  });

  // Delete client
  document.getElementById('btn-delete-client')?.addEventListener('click', async () => {
    const id = document.getElementById('client-id')?.value;
    if (!id) return;
    if (!confirm('¿Eliminar este cliente de Firebase? Sus proyectos vinculados se mantendrán sin asignar.')) return;
    try {
      await deleteClient(id);
      closeModal('modal-client');
      showToast('Cliente eliminado', 'info');
    } catch (err) {
      showToast(err?.message || 'No se pudo eliminar el cliente', 'error');
    }
  });

  // Payment modal events
  document.getElementById('btn-close-payment-modal')?.addEventListener('click', () => closeModal('modal-payment'));
  document.getElementById('modal-payment')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-payment') closeModal('modal-payment');
  });

  async function submitPayment(openReceiptAfter = false) {
    const clientId = val('pay-client-id');
    const client = clientsList.find((c) => c.id === clientId);
    if (!client) return;

    const paymentInput = {
      paymentDate: val('pay-date'),
      currency: val('pay-currency'),
      amount: Number(val('pay-amount')) || 0,
      installmentLabel: val('pay-label'),
      method: val('pay-method'),
      customNextDueDate: val('pay-next-due'),
      notes: val('pay-notes')
    };

    try {
      await recordPayment(client, paymentInput);
      closeModal('modal-payment');
      showToast(`Pago registrado para ${client.name}`, 'success');
      if (openReceiptAfter) {
        const params = new URLSearchParams({
          clientId: client.id,
          amount: String(paymentInput.amount),
          currency: paymentInput.currency,
          period: paymentInput.installmentLabel,
          date: paymentInput.paymentDate
        });
        window.location.href = `recibo.html?${params.toString()}`;
      }
    } catch (err) {
      showToast(err?.message || 'No se pudo registrar el pago', 'error');
    }
  }

  document.getElementById('form-payment')?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitPayment(false);
  });

  document.getElementById('btn-save-payment-and-receipt')?.addEventListener('click', () => {
    const form = document.getElementById('form-payment');
    if (form && !form.reportValidity()) return;
    submitPayment(true);
  });

  // History modal close
  document.getElementById('btn-close-history-modal')?.addEventListener('click', () => closeModal('modal-client-history'));
  document.getElementById('modal-client-history')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-client-history') closeModal('modal-client-history');
  });

  // Search input
  document.getElementById('input-search')?.addEventListener('input', (e) => {
    searchTerm = e.target.value || '';
    renderClientsGrid();
    renderPaymentsLedger();
  });

  // Tabs: Clients vs Payments
  document.getElementById('tab-view-clients')?.addEventListener('click', () => switchMainView('clients'));
  document.getElementById('tab-view-payments')?.addEventListener('click', () => switchMainView('payments'));

  // Filter pills + KPI shortcuts
  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => setClientFilter(btn.dataset.filter || 'todos'));
  });
  document.querySelectorAll('[data-kpi-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchMainView('clients');
      setClientFilter(btn.dataset.kpiFilter || 'todos');
    });
  });

  // Delegated clicks inside Clients Grid
  document.getElementById('clients-grid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    const client = clientsList.find((c) => c.id === id);
    if (!client) return;

    if (action === 'edit') openClientModal(client);
    else if (action === 'pay') openPaymentModal(client);
    else if (action === 'history') openClientHistoryModal(client);
    else if (action === 'whatsapp') sendWhatsAppReminder(client);
  });

  // Delegated clicks inside Payments Ledger & History Modal
  const handleDeletePaymentClick = async (e) => {
    const btn = e.target.closest('button[data-action="delete-payment"]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!id || !confirm('¿Eliminar este registro de pago del historial?')) return;
    try {
      await deletePayment(id);
      showToast('Registro de pago eliminado', 'info');
      const histModal = document.getElementById('modal-client-history');
      if (histModal && !histModal.classList.contains('hidden')) {
        const cid = histModal.dataset.clientId;
        const c = clientsList.find((x) => x.id === cid);
        if (c) openClientHistoryModal(c);
      }
    } catch (err) {
      showToast(err?.message || 'Error al eliminar pago', 'error');
    }
  };
  document.getElementById('payments-list')?.addEventListener('click', handleDeletePaymentClick);
  document.getElementById('history-modal-body')?.addEventListener('click', handleDeletePaymentClick);
}

function switchMainView(view) {
  activeView = view;
  const tabC = document.getElementById('tab-view-clients');
  const tabP = document.getElementById('tab-view-payments');
  const secC = document.getElementById('view-clients-section');
  const secP = document.getElementById('view-payments-section');
  const filterBar = document.getElementById('client-filter-bar');

  if (view === 'clients') {
    secC?.classList.remove('hidden');
    secP?.classList.add('hidden');
    filterBar?.classList.remove('hidden');
    tabC?.classList.add('bg-white', 'text-violet-700', 'shadow-sm', 'font-bold');
    tabC?.classList.remove('text-slate-600', 'font-semibold');
    tabP?.classList.remove('bg-white', 'text-violet-700', 'shadow-sm', 'font-bold');
    tabP?.classList.add('text-slate-600', 'font-semibold');
  } else {
    secC?.classList.add('hidden');
    secP?.classList.remove('hidden');
    filterBar?.classList.add('hidden');
    tabP?.classList.add('bg-white', 'text-violet-700', 'shadow-sm', 'font-bold');
    tabP?.classList.remove('text-slate-600', 'font-semibold');
    tabC?.classList.remove('bg-white', 'text-violet-700', 'shadow-sm', 'font-bold');
    tabC?.classList.add('text-slate-600', 'font-semibold');
  }
}

function setClientFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('.filter-pill').forEach((btn) => {
    const isMatch = btn.dataset.filter === filter;
    btn.classList.toggle('bg-slate-900', isMatch);
    btn.classList.toggle('text-white', isMatch);
    btn.classList.toggle('font-bold', isMatch);
    btn.classList.toggle('bg-slate-100', !isMatch);
    btn.classList.toggle('text-slate-700', !isMatch);
    btn.classList.toggle('font-semibold', !isMatch);
  });
  renderClientsGrid();
}

// ===============================================================
// Modales y Acciones
// ===============================================================

function openClientModal(client) {
  const modal = document.getElementById('modal-client');
  const titleEl = document.getElementById('modal-client-title');
  const deleteBtn = document.getElementById('btn-delete-client');

  if (client) {
    setVal('client-id', client.id);
    setVal('f-name', client.name);
    setVal('f-business', client.business);
    setVal('f-phone', client.phone);
    setVal('f-dni', client.dni);
    setVal('f-email', client.email);
    setVal('f-city', client.city);
    setVal('f-address', client.address);
    setVal('f-status', client.status || 'activo');
    setVal('f-billing-type', client.billingType || 'abono_mensual');
    setVal('f-currency', client.currency || '$');
    setVal('f-plan-name', client.planName);
    setVal('f-quote-ref', client.quoteRef);
    setVal('f-quoted-total', client.quotedTotal || 0);
    setVal('f-installment-amount', client.installmentAmount || 0);
    setVal('f-total-installments', client.totalInstallments || 0);
    setVal('f-paid-installments', client.paidInstallments || 0);
    setVal('f-due-day', client.dueDay || 10);
    setVal('f-last-payment-date', client.lastPaymentDate || '');
    setVal('f-last-payment-amount', client.lastPaymentAmount || 0);
    setVal('f-next-due-date', client.nextDueDate || '');
    setVal('f-next-installment-label', client.nextInstallmentLabel || '');
    setVal('f-notes', client.notes || '');
    if (titleEl) titleEl.textContent = `Editar: ${client.name}`;
    deleteBtn?.classList.remove('hidden');
  } else {
    document.getElementById('form-client')?.reset();
    setVal('client-id', '');
    setVal('f-status', 'activo');
    setVal('f-billing-type', 'abono_mensual');
    setVal('f-currency', '$');
    setVal('f-due-day', '10');
    setVal('f-next-due-date', computeInitialDueDate(10));
    setVal('f-quoted-total', '0');
    setVal('f-installment-amount', '0');
    setVal('f-total-installments', '0');
    setVal('f-paid-installments', '0');
    setVal('f-last-payment-amount', '0');
    if (titleEl) titleEl.textContent = 'Nuevo Cliente';
    deleteBtn?.classList.add('hidden');
  }

  document.getElementById('f-billing-type')?.dispatchEvent(new Event('change'));
  modal?.classList.remove('hidden');
}

function openPaymentModal(client) {
  const modal = document.getElementById('modal-payment');
  const today = getTodayYmd();
  const nextLabel = client.nextInstallmentLabel || computeNextInstallmentLabel(client, client.paidInstallments || 0, client.nextDueDate);

  setText('pay-modal-client-name', `${client.name}${client.planName ? ' • ' + client.planName : ''}`);
  setVal('pay-client-id', client.id);
  setVal('pay-date', today);
  setVal('pay-currency', client.currency || '$');
  setVal('pay-amount', client.installmentAmount > 0 ? client.installmentAmount : (client.quotedTotal || ''));
  setVal('pay-label', nextLabel);
  setVal('pay-method', 'Transferencia Bancaria');
  setVal('pay-notes', '');

  const baseForNext = client.nextDueDate && client.nextDueDate >= today ? client.nextDueDate : today;
  const totalInst = Number(client.totalInstallments) || 0;
  const willComplete =
    (client.billingType === 'cuotas_presupuesto' && totalInst > 0 && (client.paidInstallments || 0) + 1 >= totalInst) ||
    client.billingType === 'pago_unico' ||
    client.billingType === 'sin_plan';
  setVal('pay-next-due', willComplete ? '' : computeNextDueDate(baseForNext, client.dueDay || 10));

  modal?.classList.remove('hidden');
}

function openClientHistoryModal(client) {
  const modal = document.getElementById('modal-client-history');
  const body = document.getElementById('history-modal-body');
  if (!modal || !body) return;

  modal.dataset.clientId = client.id;
  setText('history-modal-client-name', `${client.name} • ${client.planName || 'Historial de cobros'}`);

  const rows = paymentsList.filter((p) => p.clientId === client.id);
  if (rows.length === 0) {
    body.innerHTML = `
      <div class="text-center py-8 text-xs text-slate-500 space-y-2">
        <div class="text-3xl">🧾</div>
        <p>Este cliente todavía no tiene pagos registrados.</p>
      </div>
    `;
  } else {
    body.innerHTML = rows.map((p) => `
      <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(p.installmentLabel)}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">
            📅 ${formatDateAR(p.paymentDate)} • ${escapeHtml(p.method)}
          </div>
          ${p.notes ? `<div class="text-[11px] text-slate-500 mt-0.5 italic">${escapeHtml(p.notes)}</div>` : ''}
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <span class="text-sm font-black font-mono text-emerald-700">${formatMoney(p.amount, p.currency || '$')}</span>
          <a href="recibo.html?clientId=${encodeURIComponent(p.clientId)}&amount=${encodeURIComponent(p.amount)}&currency=${encodeURIComponent(p.currency || '$')}&period=${encodeURIComponent(p.installmentLabel)}&date=${encodeURIComponent(p.paymentDate)}"
            class="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50">
            Recibo
          </a>
          <button type="button" data-action="delete-payment" data-id="${escapeAttr(p.id)}" class="p-1 text-slate-400 hover:text-red-600">🗑️</button>
        </div>
      </div>
    `).join('');
  }

  modal.classList.remove('hidden');
}

function sendWhatsAppReminder(client) {
  let digits = (client.phone || '').replace(/[^\d]/g, '');
  if (!digits) {
    showToast('Este cliente no tiene teléfono cargado', 'error');
    return;
  }
  if (!digits.startsWith('54') && digits.length <= 10) {
    digits = '549' + digits;
  }

  const nextLabel = client.nextInstallmentLabel || computeNextInstallmentLabel(client, client.paidInstallments || 0, client.nextDueDate);
  const amountStr = client.installmentAmount > 0 ? formatMoney(client.installmentAmount, client.currency || '$') : '';
  const dueStr = client.nextDueDate ? formatDateAR(client.nextDueDate) : '';

  const lines = [
    `Hola ${client.name}, ¿cómo estás? Te escribe David Ramirez.`,
    `Te recuerdo el vencimiento de *${nextLabel}*${client.planName ? ` (${client.planName})` : ''}${amountStr ? ` por un monto de *${amountStr}*` : ''}${dueStr ? ` (vencimiento: ${dueStr})` : ''}.`,
    `Podés transferir al alias *chavow5.bna* (Banco Nación Argentina). ¡Muchas gracias!`
  ];

  const url = `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

// ===============================================================
// Utilidades
// ===============================================================

function val(id) {
  return document.getElementById(id)?.value ?? '';
}

function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.value = v !== undefined && v !== null ? v : '';
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = String(text ?? '');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return escapeHtml(str);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const styles = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-red-600 text-white',
    info: 'bg-slate-900 text-white'
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2 animate-fade-in ${styles[type] || styles.info}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}
