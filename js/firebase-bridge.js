/**
 * Puente de integración Firebase para Presupuestos (index.html),
 * Contratos (contrato.html), Recibos (recibo.html) y Servicios (servicios.html).
 *
 * - Monta el botón de estado/login de Firebase en el header (#firebase-auth-header)
 * - Inyecta el selector de Clientes desde Firestore (#firebase-client-bar)
 * - Permite guardar un Presupuesto directamente en la ficha del Cliente (cuotas/plan)
 * - Permite registrar un Recibo como pago efectivo en Firebase
 * - Precarga cliente/proyecto cuando se navega desde clientes.html o proyectos.html
 */

import {
  onAuthReady,
  signInWithGoogle,
  mountAuthHeaderButton,
  mountGlobalAuthGate,
  fetchClients,
  getClientById,
  getProjectById,
  getDocumentCounter,
  upsertClientFromQuote,
  recordPayment,
  computePaymentStatus,
  computeNextInstallmentLabel,
  formatDateAR,
  formatMoney,
  getTodayYmd
} from './firebase-service.js';

let cachedClients = [];
let selectedClientId = '';
let paramsApplied = false;
let counterSynced = false;

const pageType = detectPageType();

document.addEventListener('DOMContentLoaded', () => {
  mountAuthHeaderButton('firebase-auth-header');
  mountGlobalAuthGate();

  onAuthReady(async ({ isAuthorized }) => {
    if (!isAuthorized) {
      cachedClients = [];
      renderClientBar(false);
      return;
    }

    try {
      cachedClients = await fetchClients();
    } catch (err) {
      console.error('Error cargando clientes en bridge:', err);
      cachedClients = [];
    }

    renderClientBar(true);

    if (!counterSynced) {
      counterSynced = true;
      await syncMonthlyCounterFromCloud();
    }

    if (!paramsApplied) {
      paramsApplied = true;
      await applyUrlParamsFromFirebase();
    }
  });
});

async function syncMonthlyCounterFromCloud() {
  if (!window.DocNumbering) return;
  if (!['presupuesto', 'contrato', 'recibo'].includes(pageType)) return;

  const inputMap = {
    presupuesto: { numId: 'input-quote-number', dateId: 'input-quote-date' },
    contrato: { numId: 'input-contract-number', dateId: 'input-contract-date' },
    recibo: { numId: 'input-receipt-number', dateId: 'input-receipt-date' }
  };
  const target = inputMap[pageType];
  const numInput = document.getElementById(target.numId);
  const dateInput = document.getElementById(target.dateId);
  const dateYmd = dateInput?.value || window.DocNumbering.getLocalTodayYmd();
  const { monthKey, monthPrefix } = window.DocNumbering.getMonthContext(dateYmd);

  try {
    const cloudCounter = await getDocumentCounter(pageType, monthKey);
    if (!cloudCounter || !cloudCounter.lastSeq) return;

    window.DocNumbering.applyCloudCounter(pageType, monthKey, cloudCounter.lastSeq, cloudCounter.lastNumber);

    // Si el comprobante actual en el editor tiene un número menor o igual al último ya usado en la nube, avanzarlo al siguiente libre
    if (numInput) {
      const currentSeq = window.DocNumbering.parseMonthlyNumber(numInput.value, monthPrefix);
      if (currentSeq === null || currentSeq <= cloudCounter.lastSeq) {
        const nextNum = window.DocNumbering.formatMonthlyNumber(monthPrefix, cloudCounter.lastSeq + 1);
        setFieldValue(target.numId, nextNum);
      }
    }
  } catch (err) {
    console.warn('No se pudo leer el contador mensual desde Firebase:', err?.message || err);
  }
}

function detectPageType() {
  const path = (window.location.pathname || '').toLowerCase();
  if (path.includes('contrato')) return 'contrato';
  if (path.includes('recibo')) return 'recibo';
  if (path.includes('servicios')) return 'servicios';
  return 'presupuesto';
}

function setFieldValue(id, value) {
  const el = document.getElementById(id);
  if (!el || value === undefined || value === null) return;
  el.value = String(value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function setElementValue(el, value) {
  if (!el || value === undefined || value === null) return;
  el.value = String(value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function fillClientInputs(client) {
  if (!client) return;
  selectedClientId = client.id || '';
  const displayName = client.business ? `${client.name} (${client.business})` : client.name;

  setFieldValue('input-client-name', displayName);
  setFieldValue('input-client-dni', client.dni || '');
  setFieldValue('input-client-phone', client.phone || '');
  setFieldValue('input-client-email', client.email || '');
  setFieldValue('input-client-address', client.address || '');
  setFieldValue('input-client-city', client.city || '');

  // En contratos, si el cliente tiene abono mensual y día de vencimiento, ayudar a completarlos
  if (pageType === 'contrato') {
    if (client.installmentAmount > 0) setFieldValue('input-monthly-fee', client.installmentAmount);
    if (client.currency) setFieldValue('select-contract-currency', client.currency);
    if (client.dueDay) setFieldValue('input-pay-day', client.dueDay);
  }

  const selectEl = document.getElementById('fb-client-select');
  if (selectEl && selectedClientId) selectEl.value = selectedClientId;
  renderSelectedClientStatus(client);
}

async function applyUrlParamsFromFirebase() {
  const params = new URLSearchParams(window.location.search);
  const clientId = params.get('clientId');
  const projectId = params.get('projectId');

  let loadedClient = null;
  if (clientId) {
    loadedClient = cachedClients.find((c) => c.id === clientId) || await getClientById(clientId).catch(() => null);
    if (loadedClient) {
      fillClientInputs(loadedClient);
    }
  }

  if (pageType === 'contrato' && projectId) {
    const proj = await getProjectById(projectId).catch(() => null);
    if (proj) {
      setFieldValue('input-project-url', `${proj.name} • ${proj.websiteUrl}`);
      if (proj.monthlyFee > 0) setFieldValue('input-monthly-fee', proj.monthlyFee);
      if (proj.currency) setFieldValue('select-contract-currency', proj.currency);
    }
  }

  if (pageType === 'recibo') {
    const paramAmount = params.get('amount');
    const paramCurrency = params.get('currency');
    const paramPeriod = params.get('period');
    const paramDate = params.get('date');

    if (paramDate) setFieldValue('input-receipt-date', paramDate);
    if (paramCurrency) setFieldValue('select-receipt-currency', paramCurrency);

    // Esperar un instante a que recibo.js renderice los ítems iniciales
    setTimeout(() => {
      const firstPrice = document.querySelector('#receipt-items-editor-container .item-input-price');
      const firstPeriod = document.querySelector('#receipt-items-editor-container .item-input-period');
      const firstConcept = document.querySelector('#receipt-items-editor-container .item-input-concept');

      if (paramAmount && firstPrice) {
        setElementValue(firstPrice, paramAmount);
      } else if (loadedClient && loadedClient.installmentAmount > 0 && firstPrice) {
        setElementValue(firstPrice, loadedClient.installmentAmount);
        if (loadedClient.currency) setFieldValue('select-receipt-currency', loadedClient.currency);
      }

      if (paramPeriod && firstPeriod) {
        setElementValue(firstPeriod, paramPeriod);
      } else if (loadedClient && firstPeriod) {
        const nextLbl = loadedClient.nextInstallmentLabel || computeNextInstallmentLabel(loadedClient, loadedClient.paidInstallments || 0, loadedClient.nextDueDate);
        if (nextLbl) setElementValue(firstPeriod, nextLbl);
      }

      if (loadedClient && loadedClient.planName && firstConcept) {
        setElementValue(firstConcept, loadedClient.planName);
      }
    }, 150);
  }
}

function renderClientBar(isAuthorized) {
  const container = document.getElementById('firebase-client-bar');
  if (!container) return;

  if (!isAuthorized) {
    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-violet-50/70 border border-violet-200/80 text-xs">
        <div class="flex items-center gap-2 text-violet-900">
          <span>☁️</span>
          <span>Conectá Google para cargar tus <strong>Clientes de Firebase</strong> o guardar cuotas.</span>
        </div>
        <button type="button" id="fb-bar-login-btn" class="px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold transition">
          Conectar Google
        </button>
      </div>
    `;
    document.getElementById('fb-bar-login-btn')?.addEventListener('click', () => {
      signInWithGoogle().catch((e) => {
        if (e?.code !== 'auth/popup-closed-by-user') alert(e?.message || 'No se pudo conectar');
      });
    });
    return;
  }

  const optionsHtml = cachedClients.length
    ? cachedClients.map((c) => {
        const st = computePaymentStatus(c);
        return `<option value="${escapeAttr(c.id)}">${escapeHtml(c.name)}${c.business ? ' (' + escapeHtml(c.business) + ')' : ''} — ${escapeHtml(st.label)}</option>`;
      }).join('')
    : '<option value="" disabled>Todavía no hay clientes guardados</option>';

  let extraActionHtml = '';
  if (pageType === 'presupuesto') {
    extraActionHtml = `
      <div class="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-violet-200/60">
        <select id="fb-quote-billing-plan" class="flex-1 min-w-[150px] text-[11px] px-2 py-1.5 rounded-lg border border-violet-200 bg-white font-semibold text-slate-700">
          <option value="cuotas_2">Plan: 2 cuotas (50% seña + 50% saldo)</option>
          <option value="cuotas_3">Plan: 3 cuotas según presupuesto</option>
          <option value="abono_mensual">Plan: Abono mensual recurrente</option>
          <option value="pago_unico">Plan: Pago único</option>
        </select>
        <button type="button" id="fb-save-quote-client-btn" class="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold shadow-sm transition whitespace-nowrap">
          💾 Guardar en Cliente
        </button>
      </div>
    `;
  } else if (pageType === 'recibo') {
    extraActionHtml = `
      <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-emerald-200/70">
        <span class="text-[11px] text-emerald-800">Al cobrar, actualizá la fecha de pago y próxima cuota en Firebase:</span>
        <button type="button" id="fb-record-receipt-payment-btn" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm transition whitespace-nowrap">
          ✓ Registrar Pago en Firebase
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="p-2.5 rounded-xl bg-violet-50/70 border border-violet-200 space-y-2">
      <div class="flex flex-col sm:flex-row sm:items-center gap-2">
        <label for="fb-client-select" class="text-[11px] font-bold text-violet-900 whitespace-nowrap flex items-center gap-1">
          <span>☁️</span><span>Cliente Firebase:</span>
        </label>
        <div class="flex items-center gap-1.5 flex-1">
          <select id="fb-client-select" class="flex-1 text-xs px-2.5 py-1.5 border border-violet-300 rounded-lg bg-white focus:ring-2 focus:ring-violet-500 font-medium">
            <option value="">— Elegir cliente guardado (${cachedClients.length}) —</option>
            ${optionsHtml}
          </select>
          <a href="clientes.html" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-violet-100 text-violet-700 border border-violet-200 text-[11px] font-bold whitespace-nowrap transition" title="Administrar Clientes y Pagos">
            Gestionar ↗
          </a>
        </div>
      </div>
      <div id="fb-selected-client-status" class="hidden text-[11px] px-2.5 py-1.5 rounded-lg bg-white border border-violet-200/80 flex flex-wrap items-center justify-between gap-2"></div>
      ${extraActionHtml}
    </div>
  `;

  const selectEl = document.getElementById('fb-client-select');
  if (selectEl) {
    if (selectedClientId) selectEl.value = selectedClientId;
    selectEl.addEventListener('change', (e) => {
      const cid = e.target.value;
      const client = cachedClients.find((c) => c.id === cid);
      if (client) {
        fillClientInputs(client);
        showBridgeToast(`Cliente "${client.name}" cargado`, 'success');
      } else {
        selectedClientId = '';
        renderSelectedClientStatus(null);
      }
    });
  }

  document.getElementById('fb-save-quote-client-btn')?.addEventListener('click', handleSaveQuoteToClient);
  document.getElementById('fb-record-receipt-payment-btn')?.addEventListener('click', handleRecordReceiptInFirebase);
}

function renderSelectedClientStatus(client) {
  const box = document.getElementById('fb-selected-client-status');
  if (!box) return;
  if (!client) {
    box.classList.add('hidden');
    return;
  }
  const st = computePaymentStatus(client);
  const nextLabel = client.nextInstallmentLabel || computeNextInstallmentLabel(client, client.paidInstallments || 0, client.nextDueDate);
  box.classList.remove('hidden');
  box.innerHTML = `
    <span class="text-slate-600">
      Último pago: <strong class="font-mono text-slate-900">${client.lastPaymentDate ? formatDateAR(client.lastPaymentDate) : 'Sin pagos'}</strong>
      • Debe: <strong class="text-violet-800">${escapeHtml(nextLabel)}</strong>
      ${client.nextDueDate ? `(${formatDateAR(client.nextDueDate)})` : ''}
    </span>
    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.badgeClass}">${escapeHtml(st.label)}</span>
  `;
}

function parseCurrentQuoteTotal() {
  let subtotal = 0;
  document.querySelectorAll('#items-editor-container > div').forEach((card) => {
    const qty = Number(card.querySelector('.item-qty-input')?.value) || 0;
    const price = Number(card.querySelector('.item-price-input')?.value) || 0;
    const disc = Number(card.querySelector('.item-discount-input')?.value) || 0;
    subtotal += qty * price * (1 - disc / 100);
  });
  const globalDisc = Number(document.getElementById('input-global-discount')?.value) || 0;
  return Math.max(0, Math.round(subtotal * (1 - globalDisc / 100)));
}

function getFirstQuoteItemTitle() {
  const firstDesc = document.querySelector('#items-editor-container .item-desc-input')?.value || '';
  return firstDesc.trim().slice(0, 120);
}

async function handleSaveQuoteToClient() {
  const btn = document.getElementById('fb-save-quote-client-btn');
  const clientName = document.getElementById('input-client-name')?.value?.trim() || '';
  if (!clientName) {
    showBridgeToast('Primero escribí el nombre del cliente en el presupuesto', 'error');
    return;
  }

  const planChoice = document.getElementById('fb-quote-billing-plan')?.value || 'cuotas_2';
  const totalAmount = parseCurrentQuoteTotal();
  const currency = document.getElementById('select-currency')?.value || '$';
  const quoteNumber = document.getElementById('input-quote-number')?.value?.trim() || '';

  let billingType = 'cuotas_presupuesto';
  let totalInstallments = 2;
  let installmentAmount = Math.round(totalAmount / 2);

  if (planChoice === 'cuotas_3') {
    billingType = 'cuotas_presupuesto';
    totalInstallments = 3;
    installmentAmount = Math.round(totalAmount / 3);
  } else if (planChoice === 'abono_mensual') {
    billingType = 'abono_mensual';
    totalInstallments = 0;
    // Si hay un ítem de abono mensual en el presupuesto, tomar su monto
    let monthlyItemPrice = 0;
    document.querySelectorAll('#items-editor-container > div').forEach((card) => {
      const desc = (card.querySelector('.item-desc-input')?.value || '').toLowerCase();
      if (desc.includes('abono') || desc.includes('mensual') || desc.includes('hosting')) {
        monthlyItemPrice = Number(card.querySelector('.item-price-input')?.value) || monthlyItemPrice;
      }
    });
    installmentAmount = monthlyItemPrice > 0 ? monthlyItemPrice : totalAmount;
  } else if (planChoice === 'pago_unico') {
    billingType = 'pago_unico';
    totalInstallments = 1;
    installmentAmount = totalAmount;
  }

  try {
    if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
    const res = await upsertClientFromQuote({
      client: {
        name: clientName,
        phone: document.getElementById('input-client-phone')?.value || '',
        email: document.getElementById('input-client-email')?.value || '',
        address: document.getElementById('input-client-address')?.value || '',
        city: document.getElementById('input-client-city')?.value || ''
      },
      quoteNumber,
      currency,
      totalAmount,
      installmentAmount,
      billingType,
      totalInstallments,
      planName: getFirstQuoteItemTitle() || `Presupuesto ${quoteNumber}`
    });

    cachedClients = await fetchClients();
    selectedClientId = res.id;
    renderClientBar(true);
    const updated = cachedClients.find((c) => c.id === res.id);
    if (updated) renderSelectedClientStatus(updated);

    if (quoteNumber && window.DocNumbering) {
      const qDate = document.getElementById('input-quote-date')?.value || window.DocNumbering.getLocalTodayYmd();
      window.DocNumbering.commitUsedNumber('presupuesto', quoteNumber, qDate);
    }

    showBridgeToast(
      res.created
        ? `Cliente "${res.name}" creado en Firebase con el presupuesto (${formatMoney(totalAmount, currency)})`
        : `Presupuesto vinculado al cliente "${res.name}" en Firebase`,
      'success'
    );
  } catch (err) {
    showBridgeToast(err?.message || 'Error al guardar cliente en Firebase', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 Guardar en Cliente'; }
  }
}

async function handleRecordReceiptInFirebase() {
  const btn = document.getElementById('fb-record-receipt-payment-btn');
  const clientName = document.getElementById('input-client-name')?.value?.trim() || '';
  if (!clientName) {
    showBridgeToast('Seleccioná o escribí un cliente antes de registrar el pago', 'error');
    return;
  }

  // Calcular total neto del recibo
  let gross = 0;
  document.querySelectorAll('#receipt-items-editor-container .item-editor-card').forEach((card) => {
    const qty = Number(card.querySelector('.item-input-qty')?.value) || 1;
    const price = Number(card.querySelector('.item-input-price')?.value) || 0;
    gross += qty * price;
  });
  const applyDiscount = Boolean(document.getElementById('check-apply-discount')?.checked);
  const discountVal = applyDiscount ? (Number(document.getElementById('input-discount-val')?.value) || 0) : 0;
  const totalAmount = Math.max(0, gross - discountVal);

  const isPendingReceipt = document.getElementById('btn-status-falta-pago')?.getAttribute('aria-pressed') === 'true';
  const paidInputVal = Math.max(0, Number(document.getElementById('input-paid-amount')?.value) || 0);
  const amountToRecord = isPendingReceipt ? Math.min(totalAmount, paidInputVal) : totalAmount;

  if (isPendingReceipt && amountToRecord <= 0) {
    showBridgeToast('Este recibo está en "Falta Pago" ($0 abonado). Pasalo a "Cobrado" o ingresá la seña antes de registrar el pago.', 'error');
    return;
  }

  if (amountToRecord <= 0) {
    showBridgeToast('El importe total del recibo debe ser mayor a 0', 'error');
    return;
  }

  const currency = document.getElementById('select-receipt-currency')?.value || '$';
  const paymentDate = document.getElementById('input-receipt-date')?.value || getTodayYmd();
  const receiptNumber = document.getElementById('input-receipt-number')?.value?.trim() || '';
  const firstPeriod = document.querySelector('#receipt-items-editor-container .item-input-period')?.value?.trim() || '';
  const firstConcept = document.querySelector('#receipt-items-editor-container .item-input-concept')?.value?.trim() || '';
  const rawMethod = document.getElementById('select-payment-method')?.value || 'Transferencia Bancaria';
  const methodMap = {
    'Transferencia Bancaria': 'Transferencia Bancaria',
    'Mercado Pago': 'Mercado Pago',
    'Efectivo': 'Efectivo',
    'Débito / Crédito': 'Tarjeta',
    'Cripto / USDT': 'USDT / Cripto'
  };
  const method = methodMap[rawMethod] || 'Otro';

  try {
    if (btn) { btn.disabled = true; btn.textContent = 'Registrando...'; }

    let targetClient = selectedClientId
      ? cachedClients.find((c) => c.id === selectedClientId)
      : cachedClients.find((c) => c.name.toLowerCase() === clientName.toLowerCase());

    if (!targetClient) {
      const created = await upsertClientFromQuote({
        client: {
          name: clientName,
          dni: document.getElementById('input-client-dni')?.value || '',
          phone: document.getElementById('input-client-phone')?.value || '',
          email: document.getElementById('input-client-email')?.value || '',
          city: document.getElementById('input-client-city')?.value || ''
        },
        currency,
        totalAmount,
        installmentAmount: totalAmount,
        billingType: 'abono_mensual',
        totalInstallments: 0,
        planName: firstConcept || 'Abono Web'
      });
      targetClient = await getClientById(created.id);
    }

    await recordPayment(targetClient, {
      amount: amountToRecord,
      currency,
      paymentDate,
      installmentLabel: firstPeriod || firstConcept || 'Cobro de servicio',
      method,
      receiptNumber,
      notes: document.getElementById('input-receipt-notes')?.value || ''
    });

    cachedClients = await fetchClients();
    selectedClientId = targetClient.id;
    renderClientBar(true);
    const refreshed = cachedClients.find((c) => c.id === targetClient.id);
    if (refreshed) renderSelectedClientStatus(refreshed);

    if (receiptNumber && window.DocNumbering) {
      window.DocNumbering.commitUsedNumber('recibo', receiptNumber, paymentDate);
    }

    showBridgeToast(`Pago del ${formatDateAR(paymentDate)} registrado para ${targetClient.name}`, 'success');
  } catch (err) {
    showBridgeToast(err?.message || 'Error al registrar pago en Firebase', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✓ Registrar Pago en Firebase'; }
  }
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

function showBridgeToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) {
    alert(message);
    return;
  }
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
  }, 3400);
}
