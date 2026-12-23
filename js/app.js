/**
 * Generador de Presupuestos Pro - David Ramirez
 * Adaptado al formato de Comprobante Tipo X y optimizado para impresión A4
 */

// Storage Keys
const STORAGE_KEYS = {
  ISSUER: 'budget_issuer_profile_v1',
  HISTORY: 'budget_history_quotes_v1',
  PIN: 'budget_security_pin_v1',
  CURRENT: 'budget_current_draft_v1',
  LAST_CLIENT: 'budget_last_client_v1'
};

// Default Issuer Profile (David Ramirez)
const DEFAULT_ISSUER = {
  trade: 'CHAVO',
  name: 'David Ramirez',
  subtitle: 'Web Developer',
  documentLabel: 'Presupuesto de Desarrollo Web',
  phone: '+54 9 3804 201334',
  dni: '43416310',
  web: 'https://davidramirezweb.vercel.app/',
  location: 'La Rioja, Argentina',
  city: 'La Rioja',
  alias: 'chavow5.bna',
  bank: 'Alias: chavow5.bna\nBanco: Banco Nacion Argentina',
  logo: 'assets/logo.png',
  invertLogo: true
};

// Local Date & Monthly Numbering Helpers (backed by js/doc-numbering.js)
function getTodayDateLocal() {
  if (window.DocNumbering) return window.DocNumbering.getLocalTodayYmd();
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDueDate14Days(fromYmd) {
  if (window.DocNumbering) return window.DocNumbering.addDaysToYmd(fromYmd || getTodayDateLocal(), 14);
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getInitialQuoteNumber(dateYmd) {
  const histNums = getSavedQuotes().map(q => q.number);
  if (window.DocNumbering) {
    return window.DocNumbering.getNextNumber('presupuesto', dateYmd || getTodayDateLocal(), histNums);
  }
  const m = String(new Date().getMonth() + 1).padStart(2, '0');
  return `${m}-100`;
}

// Default Quote Template matching David's core business model (Setup + Abono Mensual)
const DEFAULT_QUOTE = {
  id: 'quote_' + Date.now(),
  number: getInitialQuoteNumber(),
  date: getTodayDateLocal(),
  dueDate: getDueDate14Days(getTodayDateLocal()),
  currency: '$',
  paymentCond: '50% Anticipo - Saldo contra entrega',
  client: {
    name: '',
    phone: '',
    email: '',
    address: '',
    city: ''
  },
  notes: 'Modalidad: Subida de proyecto (pago inicial) + Abono mensual recurrente. El abono incluye hosting cloud de alta velocidad, certificado SSL (20 USD) y soporte técnico continuo.',
  items: [
    {
      id: 1,
      description: 'MDO - DESARROLLO DE SITIO WEB RESPONSIVE (REACT + TAILWIND CSS) Y DEPLOY',
      quantity: 1,
      unitPrice: 150000,
      discount: 0
    },
    {
      id: 2,
      description: 'Abono Mensual: Mantenimiento Web, Hosting Cloud y Certificado de Seguridad SSL Oficial',
      quantity: 1,
      unitPrice: 50000,
      discount: 0
    }
  ],
  globalDiscount: 0,
  advancePct: 50,
  showAdvance: true,
  showSignature: true,
  status: 'Pendiente'
};

// App State
let issuerState = { ...DEFAULT_ISSUER };
let quoteState = { ...DEFAULT_QUOTE };
let isHistoryUnlocked = false;
let currentQuoteMode = 'monthly';
let activeBlocksTab = 'tiendanube';

// -------------------------------------------------------------
// Initialization
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  loadSavedIssuer();
  loadSavedDraft();
  setupEventListeners();

  // Check URL params for service preloading from servicios.html
  const urlParams = new URLSearchParams(window.location.search);
  const sParam = urlParams.get('service');
  const mParam = urlParams.get('mode') || 'monthly';
  if (sParam) {
    currentQuoteMode = mParam;
    applyServiceToQuote(sParam, mParam);
  }

  renderAll();
  renderExpressServiceChips();
  syncExpressPriceControls();
  renderBaseItemsChips();
  updateHistoryBadge();
  switchMobileTab('editor');
  setTimeout(updatePreviewScale, 100);
});

// Load Issuer Profile from LocalStorage (Shared with Contratos)
function loadSavedIssuer() {
  const saved = localStorage.getItem(STORAGE_KEYS.ISSUER);
  if (saved) {
    try {
      issuerState = { ...DEFAULT_ISSUER, ...JSON.parse(saved) };
      if (issuerState.phone?.includes('0000-0000') || issuerState.phone === '5493804201' || !issuerState.phone) issuerState.phone = DEFAULT_ISSUER.phone;
      if (issuerState.dni === '20-38491820-4' || !issuerState.dni) issuerState.dni = DEFAULT_ISSUER.dni;
      if (issuerState.alias === 'david.dev.mp' || issuerState.alias === 'chavo651' || !issuerState.alias) issuerState.alias = DEFAULT_ISSUER.alias;
      if (issuerState.bank?.includes('Mercado Pago') || !issuerState.bank) issuerState.bank = DEFAULT_ISSUER.bank;
      if (issuerState.location?.includes('Buenos Aires') || issuerState.location?.includes('Capital') || !issuerState.location) issuerState.location = DEFAULT_ISSUER.location;
      if (issuerState.city?.includes('Buenos Aires') || issuerState.city?.includes('Capital') || !issuerState.city) issuerState.city = DEFAULT_ISSUER.city;
      if (issuerState.documentLabel === undefined || issuerState.documentLabel === null || /servicios profesionales freelance|desarrollo web y soluciones digitales/i.test(issuerState.documentLabel)) {
        issuerState.documentLabel = DEFAULT_ISSUER.documentLabel;
      }
    } catch (e) {
      console.error('Error reading issuer storage:', e);
    }
  }
  
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  setVal('input-issuer-trade', issuerState.trade);
  setVal('input-issuer-name', issuerState.name);
  setVal('input-issuer-subtitle', issuerState.subtitle);
  setVal('input-issuer-document-label', issuerState.documentLabel);
  setVal('input-issuer-phone', issuerState.phone);
  setVal('input-issuer-web', issuerState.web);
  setVal('input-issuer-location', issuerState.location);
  setVal('input-issuer-bank', issuerState.bank);
  
  const checkInvert = document.getElementById('check-invert-logo');
  if (checkInvert) checkInvert.checked = !!issuerState.invertLogo;
}

// Load draft or default
function loadSavedDraft() {
  const saved = localStorage.getItem(STORAGE_KEYS.CURRENT);
  if (saved) {
    try {
      quoteState = { ...DEFAULT_QUOTE, ...JSON.parse(saved) };
      if (quoteState.client?.name === 'Castillo, Daniel') {
        quoteState.client = { name: '', phone: '', email: '', address: '', city: '' };
      }
      if (quoteState.items?.some(i => i.unitPrice === 207332 || i.description?.includes('MDO - DESARROLLO'))) {
        quoteState.items = [...DEFAULT_QUOTE.items];
        quoteState.notes = DEFAULT_QUOTE.notes;
      }
    } catch (e) {
      console.error('Error loading draft:', e);
    }
  } else {
    quoteState = { ...DEFAULT_QUOTE };
  }
  
  const lastClient = localStorage.getItem(STORAGE_KEYS.LAST_CLIENT);
  if (lastClient && lastClient.includes('Castillo, Daniel')) {
    localStorage.removeItem(STORAGE_KEYS.LAST_CLIENT);
  }

  // Fecha de emisión siempre al día de hoy y vencimiento 14 días después (salvo al reabrir un presupuesto viejo del historial)
  const todayLocal = getTodayDateLocal();
  if (!quoteState._loadedFromHistory) {
    quoteState.date = todayLocal;
    quoteState.dueDate = getDueDate14Days(todayLocal);
  } else if (!quoteState.dueDate) {
    quoteState.dueDate = getDueDate14Days(quoteState.date || todayLocal);
  }

  // Asegurar formato mensual corto MM-100 / MM-101 del mes vigente
  const histNums = getSavedQuotes().map(q => q.number);
  if (window.DocNumbering && !quoteState._loadedFromHistory) {
    quoteState.number = window.DocNumbering.ensureCurrentMonthNumber(
      'presupuesto',
      quoteState.number,
      quoteState.date,
      histNums
    );
  }

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  setVal('input-quote-number', quoteState.number || getInitialQuoteNumber(quoteState.date));
  setVal('input-quote-date', quoteState.date || todayLocal);
  setVal('input-quote-due-date', quoteState.dueDate || getDueDate14Days(quoteState.date || todayLocal));
  setVal('select-currency', quoteState.currency || '$');
  setVal('input-quote-payment-condition', quoteState.paymentCond || '50% Anticipo - Saldo contra entrega');
  
  setVal('input-client-name', quoteState.client?.name || '');
  setVal('input-client-phone', quoteState.client?.phone || '');
  setVal('input-client-email', quoteState.client?.email || '');
  setVal('input-client-address', quoteState.client?.address || '');
  setVal('input-client-city', quoteState.client?.city || '');
  setVal('input-quote-notes', quoteState.notes || '');

  setVal('input-global-discount', quoteState.globalDiscount || 0);
  setVal('input-advance-percentage', quoteState.advancePct || 50);

  const checkAdv = document.getElementById('check-show-advance');
  if (checkAdv) checkAdv.checked = quoteState.showAdvance !== false;

  const checkSig = document.getElementById('check-show-signature');
  if (checkSig) checkSig.checked = quoteState.showSignature !== false;
}

// -------------------------------------------------------------
// Formatters
// -------------------------------------------------------------
function formatCurrency(amount, symbol = '$') {
  const num = Number(amount) || 0;
  const parts = num.toFixed(2).split('.');
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decPart = parts[1];
  return `${symbol} ${intPart},${decPart}`;
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-');
  return `${d}/${m}/${y}`;
}

// -------------------------------------------------------------
// Rendering Functions
// -------------------------------------------------------------
function renderAll() {
  renderIssuerSection();
  renderQuoteHeader();
  renderClientSection();
  renderItemsTable();
  renderTotals();
  autoSaveDraft();
  updatePreviewScale();
}

function renderIssuerSection() {
  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  };

  setElText('view-issuer-trade', issuerState.trade);
  setElText('view-issuer-name', issuerState.name);
  setElText('view-issuer-subtitle', issuerState.subtitle);
  const docLabelEl = document.getElementById('view-issuer-document-label');
  if (docLabelEl) {
    const labelText = (issuerState.documentLabel || '').trim();
    docLabelEl.textContent = labelText;
    docLabelEl.classList.toggle('hidden', !labelText);
  }
  setElText('view-issuer-phone', 'TEL: ' + issuerState.phone);
  setElText('view-issuer-web', issuerState.web);
  setElText('view-issuer-location', (issuerState.location || '').toUpperCase());
  setElText('view-issuer-contact-name', issuerState.name);
  setElText('view-sig-issuer-name', (issuerState.name || 'DAVID RAMIREZ').toUpperCase());
  setElText('view-sig-issuer-subtitle', issuerState.subtitle || 'Web Developer');
  setElText('view-bank-details', issuerState.bank);

  // Logo Previews
  const logoEl = document.getElementById('view-issuer-logo');
  const logoPreview = document.getElementById('logo-img-preview');
  if (logoEl) logoEl.src = issuerState.logo;
  if (logoPreview) logoPreview.src = issuerState.logo;

  [logoEl, logoPreview].forEach(el => {
    if (!el) return;
    if (issuerState.invertLogo) {
      el.classList.add('filter-dark');
    } else {
      el.classList.remove('filter-dark');
    }
  });
}

function renderQuoteHeader() {
  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  };
  setElText('view-quote-number', `Nº ${quoteState.number}`);
  setElText('view-quote-date', formatDate(quoteState.date));
  setElText('view-quote-due-date', formatDate(quoteState.dueDate));
  setElText('view-payment-cond', quoteState.paymentCond);
}

function renderClientSection() {
  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  };
  setElText('view-client-name', quoteState.client.name ? quoteState.client.name.toUpperCase() : '');
  setElText('view-client-phone', quoteState.client.phone || '-');
  setElText('view-client-email', quoteState.client.email || '-');
  setElText('view-client-address', quoteState.client.address || '-');
  setElText('view-client-city', quoteState.client.city || '-');
  setElText('view-quote-notes', quoteState.notes || '');
  const notesBox = document.getElementById('view-quote-notes-box');
  if (notesBox) notesBox.classList.toggle('hidden', !quoteState.notes?.trim());
}

function renderItemsTable() {
  // 1. Render in Editor list
  const editorContainer = document.getElementById('items-editor-container');
  if (!editorContainer) return;
  editorContainer.innerHTML = '';

  const isUsd = (quoteState.currency === 'USD $');
  const stepSmall = isUsd ? 5 : 5000;
  const stepBig = isUsd ? 10 : 10000;
  const labelSmall = isUsd ? '5' : '5k';
  const labelBig = isUsd ? '10' : '10k';

  quoteState.items.forEach((item, index) => {
    const rowSubtotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) * (1 - (Number(item.discount) || 0) / 100);
    const hasObs = Boolean((item.observations || '').trim());

    const div = document.createElement('div');
    div.className = 'p-3 bg-slate-50/90 border border-slate-200 rounded-xl space-y-2 relative group hover:border-slate-300 transition';
    div.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Ítem #${index + 1}</span>
          <button type="button" class="btn-toggle-item-obs text-[10px] font-semibold px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-500 hover:text-sky-700 hover:border-sky-300 transition" data-index="${index}">
            ${hasObs ? 'Ocultar nota' : '+ Nota'}
          </button>
        </div>
        <div class="flex items-center gap-0.5">
          <button type="button" class="btn-duplicate-item text-slate-400 hover:text-sky-600 p-1 hover:bg-sky-50 rounded-md transition" data-index="${index}" title="Duplicar ítem">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
          </button>
          <button type="button" class="btn-delete-item text-slate-400 hover:text-rose-600 p-1 hover:bg-rose-50 rounded-md transition" data-index="${index}" title="Eliminar ítem">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <div>
        <input type="text" value="${escapeHtml(item.description)}" class="item-desc-input w-full text-xs px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-sky-500 font-semibold text-slate-800" data-index="${index}" placeholder="Descripción del servicio o producto...">
      </div>
      <div class="item-obs-wrap ${hasObs ? '' : 'hidden'}" data-index="${index}">
        <textarea rows="1" class="item-observations-input w-full text-xs px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-sky-500 text-slate-600" data-index="${index}" placeholder="Observaciones del ítem...">${escapeHtml(item.observations || '')}</textarea>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
        <div class="col-span-1 sm:col-span-2">
          <label class="block text-[10px] font-medium text-slate-500 mb-0.5">Cant.</label>
          <input type="number" step="0.5" min="0" inputmode="decimal" value="${item.quantity}" class="item-qty-input w-full text-xs px-2 py-1.5 border border-slate-300 bg-white rounded-lg text-center tabular-nums" data-index="${index}">
        </div>
        <div class="col-span-1 sm:col-span-2">
          <label class="block text-[10px] font-medium text-slate-500 mb-0.5">% Desc</label>
          <input type="number" step="1" min="0" max="100" inputmode="numeric" value="${item.discount || 0}" class="item-disc-input w-full text-xs px-2 py-1.5 border border-slate-300 bg-white rounded-lg text-center tabular-nums" data-index="${index}">
        </div>
        <div class="col-span-1 sm:col-span-5">
          <label class="block text-[10px] font-medium text-slate-500 mb-0.5">Precio Uni. <span class="text-slate-400 font-normal">(ej. 40k)</span></label>
          <input type="text" inputmode="decimal" value="${Number(item.unitPrice) || 0}" class="item-price-input quick-price-input w-full text-xs px-2 py-1.5 border border-slate-300 bg-white rounded-lg font-mono font-bold text-right text-slate-900" data-index="${index}">
        </div>
        <div class="col-span-1 sm:col-span-3 text-right bg-white sm:bg-transparent p-1.5 sm:p-0 rounded-lg border border-slate-200 sm:border-0">
          <label class="block text-[10px] font-medium text-slate-500 mb-0.5">Subtotal</label>
          <span data-index="${index}" class="item-subtotal text-xs font-mono font-bold text-slate-900 leading-tight block truncate">${formatCurrency(rowSubtotal, quoteState.currency)}</span>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-1 pt-0.5">
        <button type="button" class="btn-item-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600" data-index="${index}" data-delta="${-stepBig}">-${labelBig}</button>
        <button type="button" class="btn-item-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600" data-index="${index}" data-delta="${-stepSmall}">-${labelSmall}</button>
        <button type="button" class="btn-item-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 text-slate-700" data-index="${index}" data-delta="${stepSmall}">+${labelSmall}</button>
        <button type="button" class="btn-item-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 text-slate-700" data-index="${index}" data-delta="${stepBig}">+${labelBig}</button>
      </div>
    `;
    editorContainer.appendChild(div);
  });

  renderPrintedItemsTable();
  syncExpressPriceControls();
}

function renderPrintedItemsTable() {
  const tbody = document.getElementById('view-items-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (quoteState.items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-4 text-center text-slate-400 italic">No hay ítems agregados al presupuesto.</td>
      </tr>
    `;
    return;
  }

  quoteState.items.forEach((item) => {
    const rowSubtotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) * (1 - (Number(item.discount) || 0) / 100);
    const tr = document.createElement('tr');
    tr.className = 'border-b border-black text-[11px]';
    tr.innerHTML = `
      <td class="py-1 px-2.5 text-left border-r border-black leading-tight">
        <div class="font-medium">${escapeHtml(item.description)}</div>
        ${item.observations?.trim() ? `<div class="mt-0.5 text-[10px] text-slate-600 whitespace-pre-line">${escapeHtml(item.observations)}</div>` : ''}
      </td>
      <td class="py-1 px-2 text-center border-r border-black font-mono">${Number(item.quantity).toFixed(2).replace('.', ',')}</td>
      <td class="py-1 px-2.5 text-right border-r border-black font-mono">${formatCurrency(item.unitPrice, '').trim()}</td>
      <td class="py-1 px-2 text-center border-r border-black font-mono">${item.discount ? Number(item.discount).toFixed(2).replace('.', ',') : '0,00'}</td>
      <td class="py-1 px-2.5 text-right font-mono font-bold">${formatCurrency(rowSubtotal, '').trim()}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderTotals() {
  const currency = quoteState.currency || '$';
  
  // Calculate Subtotal from items
  let subtotal = 0;
  quoteState.items.forEach(item => {
    subtotal += (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) * (1 - (Number(item.discount) || 0) / 100);
  });

  // Global Discount
  const discountPct = Number(quoteState.globalDiscount) || 0;
  const discountAmount = subtotal * (discountPct / 100);
  const total = Math.max(0, subtotal - discountAmount);

  // Advance / Seña
  const advancePct = Number(quoteState.advancePct) || 50;
  const advanceAmount = total * (advancePct / 100);
  const balanceAmount = total - advanceAmount;

  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  };

  setElText('view-subtotal-val', formatCurrency(subtotal, currency));
  setElText('view-discount-val', formatCurrency(discountAmount, currency));
  setElText('view-total-val', formatCurrency(total, currency));

  // Update Mobile Sticky Bottom Bar Total
  const mobileBarTotal = document.getElementById('mobile-bar-total');
  if (mobileBarTotal) {
    mobileBarTotal.textContent = formatCurrency(total, currency);
  }

  // Advance Breakdown Box
  const advanceBox = document.getElementById('view-advance-box');
  if (advanceBox) {
    if (quoteState.showAdvance) {
      advanceBox.classList.remove('hidden');
      setElText('view-advance-pct', advancePct);
      setElText('view-advance-val', formatCurrency(advanceAmount, currency));
      setElText('view-balance-val', formatCurrency(balanceAmount, currency));
    } else {
      advanceBox.classList.add('hidden');
    }
  }

  // Signature Box
  const sigBox = document.getElementById('view-quote-signature-box');
  if (sigBox) {
    sigBox.classList.toggle('hidden', quoteState.showSignature === false);
  }

  updatePreviewScale();
}

// -------------------------------------------------------------
// Responsive Mobile Navigation & A4 Preview Scaling
// -------------------------------------------------------------
let previewZoomMode = 'fit'; // 'fit' | '100' | 'custom'
let previewZoomLevel = 1.0;
let currentMobileTab = 'editor'; // 'editor' | 'preview'

function switchMobileTab(tab) {
  currentMobileTab = tab;
  const tabEditor = document.getElementById('tab-btn-editor');
  const tabPreview = document.getElementById('tab-btn-preview');
  const panelEditor = document.getElementById('panel-editor');
  const panelPreview = document.getElementById('panel-preview');
  const mobileBottomBar = document.getElementById('mobile-bottom-bar');

  if (tab === 'editor') {
    if (tabEditor) {
      tabEditor.className = 'flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-sky-50 text-sky-700 border border-sky-200 shadow-sm transition text-center flex items-center justify-center gap-1.5';
    }
    if (tabPreview) {
      tabPreview.className = 'flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition text-center flex items-center justify-center gap-1.5';
    }
    if (panelEditor) panelEditor.classList.remove('mobile-hidden');
    if (panelPreview) panelPreview.classList.add('mobile-hidden');
    if (mobileBottomBar) mobileBottomBar.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    if (tabPreview) {
      tabPreview.className = 'flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-sky-50 text-sky-700 border border-sky-200 shadow-sm transition text-center flex items-center justify-center gap-1.5';
    }
    if (tabEditor) {
      tabEditor.className = 'flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition text-center flex items-center justify-center gap-1.5';
    }
    if (panelEditor) panelEditor.classList.add('mobile-hidden');
    if (panelPreview) panelPreview.classList.remove('mobile-hidden');
    if (mobileBottomBar) mobileBottomBar.classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(updatePreviewScale, 60);
  }
}

function updatePreviewScale() {
  const wrapper = document.getElementById('preview-wrapper');
  const scaler = document.getElementById('preview-scaler');
  const printArea = document.getElementById('print-area');
  const btnFit = document.getElementById('btn-zoom-fit');
  const btn100 = document.getElementById('btn-zoom-100');

  if (!wrapper || !scaler || !printArea) return;

  const sheetWidth = 794;
  const sheetHeight = printArea.offsetHeight || 1123;
  const availableWidth = wrapper.clientWidth - 16;

  if (previewZoomMode === 'fit') {
    const fitScale = Math.min(1.0, Math.max(0.25, availableWidth / sheetWidth));
    previewZoomLevel = fitScale;

    if (btnFit) {
      btnFit.className = 'px-2 py-1 rounded text-[11px] font-bold bg-sky-100 text-sky-700 transition';
    }
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
  } else if (previewZoomMode === '100') {
    previewZoomLevel = 1.0;
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-bold bg-sky-100 text-sky-700 transition';
    }
    if (btnFit) {
      btnFit.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
  } else {
    if (btnFit) {
      btnFit.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
  }

  scaler.style.transform = `scale(${previewZoomLevel})`;

  const scaledHeight = Math.ceil(sheetHeight * previewZoomLevel);
  wrapper.style.height = `${scaledHeight + 20}px`;

  if (previewZoomLevel * sheetWidth > availableWidth + 8) {
    wrapper.classList.add('overflow-x-auto');
    scaler.style.transformOrigin = 'top left';
  } else {
    wrapper.classList.remove('overflow-x-auto');
    scaler.style.transformOrigin = 'top center';
  }
}

// -------------------------------------------------------------
// Event Listeners Setup
// -------------------------------------------------------------
function setupEventListeners() {
  // Mobile Tab Switching & View Toggles
  const tabEditor = document.getElementById('tab-btn-editor');
  const tabPreview = document.getElementById('tab-btn-preview');
  const btnBackToEditor = document.getElementById('btn-back-to-editor');
  const btnMobilePreviewShortcut = document.getElementById('btn-mobile-preview-shortcut');
  const btnMobileSaveShortcut = document.getElementById('btn-mobile-save-shortcut');
  const btnPrintMobileView = document.getElementById('btn-print-mobile-view');

  if (tabEditor) tabEditor.addEventListener('click', () => switchMobileTab('editor'));
  if (tabPreview) tabPreview.addEventListener('click', () => switchMobileTab('preview'));
  if (btnBackToEditor) btnBackToEditor.addEventListener('click', () => switchMobileTab('editor'));
  if (btnMobilePreviewShortcut) btnMobilePreviewShortcut.addEventListener('click', () => switchMobileTab('preview'));
  if (btnMobileSaveShortcut) btnMobileSaveShortcut.addEventListener('click', saveCurrentQuote);
  if (btnPrintMobileView) btnPrintMobileView.addEventListener('click', triggerPrint);

  // Preview Zoom & Scale Controls
  const btnZoomFit = document.getElementById('btn-zoom-fit');
  const btnZoom100 = document.getElementById('btn-zoom-100');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');

  if (btnZoomFit) {
    btnZoomFit.addEventListener('click', () => {
      previewZoomMode = 'fit';
      updatePreviewScale();
      showToast('Vista ajustada al ancho de pantalla', 'info');
    });
  }

  if (btnZoom100) {
    btnZoom100.addEventListener('click', () => {
      previewZoomMode = '100';
      updatePreviewScale();
      showToast('Zoom al 100% (tamaño real A4)', 'info');
    });
  }

  if (btnZoomIn) {
    btnZoomIn.addEventListener('click', () => {
      previewZoomMode = 'custom';
      previewZoomLevel = Math.min(1.5, Math.round((previewZoomLevel + 0.1) * 10) / 10);
      updatePreviewScale();
    });
  }

  if (btnZoomOut) {
    btnZoomOut.addEventListener('click', () => {
      previewZoomMode = 'custom';
      previewZoomLevel = Math.max(0.25, Math.round((previewZoomLevel - 0.1) * 10) / 10);
      updatePreviewScale();
    });
  }

  window.addEventListener('resize', () => {
    if (previewZoomMode === 'fit') updatePreviewScale();
  });

  const previewWrapper = document.getElementById('preview-wrapper');
  if (previewWrapper && window.ResizeObserver) {
    const resizeObserver = new ResizeObserver(() => {
      if (previewZoomMode === 'fit') updatePreviewScale();
    });
    resizeObserver.observe(previewWrapper);
  }

  // Toggle Issuer Section
  const toggleIssuer = document.getElementById('toggle-issuer-section');
  const issuerContent = document.getElementById('issuer-content');
  const issuerArrow = document.getElementById('issuer-arrow');
  if (toggleIssuer) {
    toggleIssuer.addEventListener('click', () => {
      issuerContent.classList.toggle('hidden');
      issuerArrow.classList.toggle('rotate-180');
    });
  }

  // Logo File Upload
  const logoInput = document.getElementById('input-logo-file');
  if (logoInput) {
    logoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        issuerState.logo = event.target.result;
        renderIssuerSection();
        showToast('Logo cargado correctamente', 'success');
      };
      reader.readAsDataURL(file);
    });
  }

  // Logo Invert Checkbox
  const checkInvertLogo = document.getElementById('check-invert-logo');
  if (checkInvertLogo) {
    checkInvertLogo.addEventListener('change', (e) => {
      issuerState.invertLogo = e.target.checked;
      renderIssuerSection();
    });
  }

  // Issuer Inputs Live Update
  ['input-issuer-trade', 'input-issuer-name', 'input-issuer-subtitle', 'input-issuer-document-label', 'input-issuer-phone', 'input-issuer-web', 'input-issuer-location', 'input-issuer-bank'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      issuerState.trade = document.getElementById('input-issuer-trade')?.value || '';
      issuerState.name = document.getElementById('input-issuer-name')?.value || '';
      issuerState.subtitle = document.getElementById('input-issuer-subtitle')?.value || '';
      issuerState.documentLabel = document.getElementById('input-issuer-document-label')?.value || '';
      issuerState.phone = document.getElementById('input-issuer-phone')?.value || '';
      issuerState.web = document.getElementById('input-issuer-web')?.value || '';
      issuerState.location = document.getElementById('input-issuer-location')?.value || '';
      issuerState.bank = document.getElementById('input-issuer-bank')?.value || '';
      renderIssuerSection();
    });
  });

  // Save Default Issuer Button
  const btnSaveIssuer = document.getElementById('btn-save-issuer-defaults');
  if (btnSaveIssuer) {
    btnSaveIssuer.addEventListener('click', () => {
      localStorage.setItem(STORAGE_KEYS.ISSUER, JSON.stringify(issuerState));
      showToast('Tus datos fijos fueron guardados con éxito', 'success');
    });
  }

  // Currency
  const selCurrency = document.getElementById('select-currency');
  if (selCurrency) {
    selCurrency.addEventListener('change', (e) => {
      quoteState.currency = e.target.value;
      renderExpressServiceChips();
      renderBaseItemsChips();
      renderItemsTable();
      renderTotals();
      autoSaveDraft();
    });
  }

  const quoteInputs = [
    { id: 'input-quote-number', key: 'number', fn: renderQuoteHeader },
    { id: 'input-quote-date', key: 'date', fn: renderQuoteHeader },
    { id: 'input-quote-due-date', key: 'dueDate', fn: renderQuoteHeader },
    { id: 'input-quote-payment-condition', key: 'paymentCond', fn: renderQuoteHeader },
    { id: 'input-quote-notes', key: 'notes', fn: renderClientSection }
  ];

  quoteInputs.forEach(({ id, key, fn }) => {
    const el = document.getElementById(id);
    if (el) {
      const handleFieldUpdate = (e) => {
        quoteState[key] = e.target.value;
        // Al cambiar la fecha de emisión, recalcular automáticamente el vencimiento a +14 días
        if (key === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(quoteState.date)) {
          const newDue = getDueDate14Days(quoteState.date);
          quoteState.dueDate = newDue;
          const dueEl = document.getElementById('input-quote-due-date');
          if (dueEl) dueEl.value = newDue;
        }
        fn();
        autoSaveDraft();
      };
      el.addEventListener('input', handleFieldUpdate);
      if (key === 'date' || key === 'dueDate') {
        el.addEventListener('change', handleFieldUpdate);
      }
    }
  });

  // Client Inputs
  ['input-client-name', 'input-client-phone', 'input-client-email', 'input-client-address', 'input-client-city'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      quoteState.client = {
        name: document.getElementById('input-client-name')?.value || '',
        phone: document.getElementById('input-client-phone')?.value || '',
        email: document.getElementById('input-client-email')?.value || '',
        address: document.getElementById('input-client-address')?.value || '',
        city: document.getElementById('input-client-city')?.value || ''
      };
      // Keep last client saved for cross-page sync with Contratos
      localStorage.setItem(STORAGE_KEYS.LAST_CLIENT, JSON.stringify(quoteState.client));
      renderClientSection();
      autoSaveDraft();
    });
  });

  // Discount & Advance inputs
  const inputDiscount = document.getElementById('input-global-discount');
  if (inputDiscount) {
    inputDiscount.addEventListener('input', (e) => {
      quoteState.globalDiscount = Number(e.target.value) || 0;
      renderTotals();
      autoSaveDraft();
    });
  }

  const inputAdvance = document.getElementById('input-advance-percentage');
  if (inputAdvance) {
    inputAdvance.addEventListener('input', (e) => {
      quoteState.advancePct = Number(e.target.value) || 50;
      renderTotals();
      autoSaveDraft();
    });
  }

  const checkAdvance = document.getElementById('check-show-advance');
  if (checkAdvance) {
    checkAdvance.addEventListener('change', (e) => {
      quoteState.showAdvance = e.target.checked;
      renderTotals();
      autoSaveDraft();
    });
  }

  const checkSignature = document.getElementById('check-show-signature');
  if (checkSignature) {
    checkSignature.addEventListener('change', (e) => {
      quoteState.showSignature = e.target.checked;
      renderTotals();
      autoSaveDraft();
    });
  }

  // Add Item Button
  const btnAddItem = document.getElementById('btn-add-item');
  if (btnAddItem) {
    btnAddItem.addEventListener('click', () => {
      quoteState.items.push({
        id: Date.now(),
        description: 'Nuevo servicio / ítem',
        observations: '',
        quantity: 1,
        unitPrice: 0,
        discount: 0
      });
      renderItemsTable();
      renderTotals();
      autoSaveDraft();
    });
  }

  // Service Pack Templates (David Ramirez Core Business Model)
  document.querySelectorAll('.btn-quote-mode').forEach(btn => {
    btn.addEventListener('click', () => {
      currentQuoteMode = btn.dataset.mode || 'monthly';
      updateQuoteModeButtons();
      if (quoteState.activeServiceId) {
        applyServiceToQuote(quoteState.activeServiceId, currentQuoteMode);
      }
    });
  });

  // Express Blocks Tab Switcher (Tienda Nube vs Web a Medida)
  document.querySelectorAll('[data-blocks-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeBlocksTab = btn.dataset.blocksTab || 'tiendanube';
      updateBlocksTabButtons();
      renderBaseItemsChips();
    });
  });

  // Express Direct Price Inputs (Setup + Monthly)
  setupExpressPriceControls();

  // Cross-document 1-click Handoff (Presupuesto -> Contrato / Recibo)
  const btnToContract = document.getElementById('btn-send-to-contract');
  if (btnToContract) {
    btnToContract.addEventListener('click', () => navigateWithCurrentOffer('contrato.html'));
  }
  const btnToReceipt = document.getElementById('btn-send-to-receipt');
  if (btnToReceipt) {
    btnToReceipt.addEventListener('click', () => navigateWithCurrentOffer('recibo.html'));
  }

  // Legacy item Presets
  document.querySelectorAll('.btn-preset-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const desc = btn.dataset.desc;
      const price = Number(btn.dataset.price);
      quoteState.items.push({
        id: Date.now(),
        description: desc,
        observations: '',
        quantity: 1,
        unitPrice: price,
        discount: 0
      });
      renderItemsTable();
      renderTotals();
      autoSaveDraft();
      showToast(`Ítem "${desc}" agregado`, 'info');
    });
  });

  // Apply service pack to quote (with clean Tienda Nube copy & technical breakdown)
  window.applyServiceToQuote = function(serviceId, mode = 'monthly') {
    if (!window.ServiciosData) return;
    const service = window.ServiciosData.getById(serviceId);
    if (!service) return;

    quoteState.activeServiceId = service.id;
    currentQuoteMode = mode;
    updateQuoteModeButtons();

    // Auto-select matching quick blocks tab
    activeBlocksTab = (service.id === 'ecommerce-tiendanube') ? 'tiendanube' : 'web';
    updateBlocksTabButtons();

    const isUsd = (quoteState.currency === 'USD $');
    const isTiendaNube = (service.id === 'ecommerce-tiendanube');
    const isCustomHosting = service.includesHosting !== false;
    const getBase = (id) => window.ServiciosData.getBaseItemById ? window.ServiciosData.getBaseItemById(id) : null;
    const basePrice = (item) => (!item ? 0 : (isUsd ? (Number(item.priceUsd) || 0) : (Number(item.price) || 0)));

    const webBreakdownIds = ['landing-page', 'catalogo-digital', 'ecommerce-whatsapp', 'software-personalizado'];
    const useTechBreakdown = webBreakdownIds.includes(service.id);

    const buildTechnicalSetupItems = (targetTotal, includeProdDeploy) => {
      const cfgItem = getBase('config-carpetas');
      const devDeployItem = getBase('deploy-prueba');
      const dbItem = service.id === 'software-personalizado' ? getBase('base-datos-firebase') : null;
      const prodItem = includeProdDeploy ? getBase('deploy-produccion-ssl') : null;

      const items = [];
      let baseSum = 0;
      const now = Date.now();

      if (cfgItem) {
        const p = basePrice(cfgItem);
        baseSum += p;
        items.push({
          id: now,
          itemRole: 'setup-part',
          description: cfgItem.name,
          observations: cfgItem.observations || '',
          quantity: 1,
          unitPrice: p,
          discount: 0
        });
      }

      if (devDeployItem) {
        const p = basePrice(devDeployItem);
        baseSum += p;
        items.push({
          id: now + 1,
          itemRole: 'setup-part',
          description: devDeployItem.name,
          observations: devDeployItem.observations || '',
          quantity: 1,
          unitPrice: p,
          discount: 0
        });
      }

      if (dbItem) {
        const p = basePrice(dbItem);
        baseSum += p;
        items.push({
          id: now + 2,
          itemRole: 'setup-part',
          description: dbItem.name,
          observations: dbItem.observations || '',
          quantity: 1,
          unitPrice: p,
          discount: 0
        });
      }

      const prodCost = prodItem ? basePrice(prodItem) : 0;
      const mainDevCost = Math.max(0, targetTotal - baseSum - prodCost);

      items.push({
        id: now + 3,
        itemRole: 'setup',
        description: `Desarrollo y maquetación responsive: ${service.name}`,
        observations: service.shortDesc || '',
        quantity: 1,
        unitPrice: mainDevCost,
        discount: 0
      });

      if (prodItem) {
        items.push({
          id: now + 4,
          itemRole: 'setup-part',
          description: prodItem.name,
          observations: prodItem.observations || '',
          quantity: 1,
          unitPrice: prodCost,
          discount: 0
        });
      }

      return items;
    };

    const buildMonthlyItem = (monthlyTarget) => {
      if (isTiendaNube) {
        return {
          id: Date.now() + 10,
          itemRole: 'monthly',
          description: 'Mantención Mensual: Ecommerce Tienda Nube (Soporte, banners y actualizaciones)',
          observations: 'Soporte técnico, actualización de banners, promos y ajustes operativos. La suscripción del plan Tienda Nube corre aparte por cuenta del cliente.',
          quantity: 1,
          unitPrice: monthlyTarget,
          discount: 0
        };
      }
      if (!isCustomHosting) {
        return {
          id: Date.now() + 10,
          itemRole: 'monthly',
          description: `Mantención Mensual: ${service.name} (Soporte y actualizaciones)`,
          observations: service.hostingText || 'Soporte técnico y mantenimiento mensual.',
          quantity: 1,
          unitPrice: monthlyTarget,
          discount: 0
        };
      }
      return {
        id: Date.now() + 10,
        itemRole: 'monthly',
        description: `Abono Mensual: ${service.name} (Hosting Cloud, Certificado SSL y Mantenimiento)`,
        observations: service.hostingText || 'Incluye hosting cloud, certificado SSL oficial y soporte técnico.',
        quantity: 1,
        unitPrice: monthlyTarget,
        discount: 0
      };
    };

    if (service.id === 'hosting-ssl') {
      quoteState.items = [
        {
          id: Date.now(),
          itemRole: 'monthly',
          description: 'Hosting Cloud Administrado de Alta Velocidad + Certificado SSL Oficial (HTTPS)',
          observations: 'Alojamiento cloud de alta disponibilidad, candado HTTPS y monitoreo continuo.',
          quantity: 1,
          unitPrice: isUsd ? 20 : service.monthlyPrice,
          discount: 0
        }
      ];
      quoteState.notes = 'Servicio oficial de Hosting Cloud Administrado y Certificado de Seguridad SSL Oficial (Tarifa oficial: 20 USD mensuales).';
    } else if (mode === 'monthly') {
      const setupTarget = isUsd ? service.setupPriceUsd : service.setupPrice;
      const monthlyTarget = isUsd ? service.monthlyPriceUsd : service.monthlyPrice;
      const setupItems = useTechBreakdown
        ? buildTechnicalSetupItems(setupTarget, false)
        : [
            {
              id: Date.now(),
              itemRole: 'setup',
              description: isTiendaNube
                ? 'Configuración y puesta en marcha: Ecommerce Tienda Nube'
                : `Subida de Proyecto: ${service.name} (Diseño, configuración y carga inicial)`,
              observations: isTiendaNube
                ? 'Diseño con identidad de marca, medios de pago (Mercado Pago / transferencia), logística/envíos, carga inicial de catálogo y dominio propio.'
                : (service.shortDesc || ''),
              quantity: 1,
              unitPrice: setupTarget,
              discount: 0
            }
          ];
      setupItems.push(buildMonthlyItem(monthlyTarget));
      quoteState.items = setupItems;
      quoteState.notes = isTiendaNube
        ? `Configuración inicial de Tienda Nube llave en mano + Mantención mensual (soporte, banners y actualizaciones). El plan mensual de la plataforma Tienda Nube corre por cuenta del cliente. Plazo estimado: ${service.deliveryDays}.`
        : (service.notesQuote || `Modalidad: Subida de proyecto (pago inicial) + Abono mensual recurrente. Incluye link de prueba previo al lanzamiento, hosting cloud, certificado SSL (20 USD) y soporte continuo. Plazo estimado: ${service.deliveryDays}.`);
    } else if (mode === 'monthly-only') {
      quoteState.items = [buildMonthlyItem(isUsd ? service.monthlyPriceUsd : service.monthlyPrice)];
      quoteState.notes = isTiendaNube
        ? 'Mantención mensual de Tienda Nube (soporte, actualización de banners, promos y ajustes). Cobro del 1 al 10 de cada mes. Plan de plataforma Tienda Nube aparte.'
        : 'Abono mensual de servicio web. Cobro del 1 al 10 de cada mes por transferencia bancaria. Incluye hosting y soporte continuo.';
    } else if (mode === 'setup-only') {
      const setupTarget = isUsd ? service.setupPriceUsd : service.setupPrice;
      quoteState.items = useTechBreakdown
        ? buildTechnicalSetupItems(setupTarget, false)
        : [
            {
              id: Date.now(),
              itemRole: 'setup',
              description: isTiendaNube
                ? 'Configuración y puesta en marcha: Ecommerce Tienda Nube'
                : `Subida de Proyecto: ${service.name} (Diseño, configuración y puesta en marcha)`,
              observations: isTiendaNube
                ? 'Diseño con identidad de marca, medios de pago, envíos, carga inicial y vinculación de dominio.'
                : (service.shortDesc || ''),
              quantity: 1,
              unitPrice: setupTarget,
              discount: 0
            }
          ];
      quoteState.notes = isTiendaNube
        ? `Configuración inicial de Tienda Nube lista para vender. Plazo de entrega estimado: ${service.deliveryDays}. 50% anticipo al iniciar y 50% contra entrega.`
        : `Subida y puesta en marcha de proyecto con link de prueba previo a publicación. Plazo de entrega estimado: ${service.deliveryDays}. 50% anticipo al iniciar y 50% contra entrega.`;
    } else if (mode === 'full') {
      const fullTarget = isUsd ? service.fullPriceUsd : service.fullPrice;
      quoteState.items = useTechBreakdown
        ? buildTechnicalSetupItems(fullTarget, true)
        : [
            {
              id: Date.now(),
              itemRole: 'setup',
              description: isTiendaNube
                ? 'Configuración Integral Llave en Mano: Ecommerce Tienda Nube'
                : `Desarrollo Integral Llave en Mano: ${service.name}`,
              observations: service.shortDesc || '',
              quantity: 1,
              unitPrice: fullTarget,
              discount: 0
            }
          ];
      quoteState.notes = isTiendaNube
        ? `Configuración integral llave en mano de Tienda Nube. Plazo estimado: ${service.deliveryDays}. 50% anticipo al iniciar y 50% contra entrega.`
        : `Desarrollo completo llave en mano (incluye arquitectura inicial, link de prueba online y deploy final). Plazo de entrega estimado: ${service.deliveryDays}. 50% de anticipo para inicio y 50% contra entrega final.`;
    }

    const notesEl = document.getElementById('input-quote-notes');
    if (notesEl) notesEl.value = quoteState.notes;
    renderExpressServiceChips();
    renderBaseItemsChips();
    renderItemsTable();
    renderTotals();
    autoSaveDraft();
    showToast(`Cargado: ${service.name}`, 'info');
  };

  // Base Development Items (append 1-click chips + quick price editor modal)
  setupBaseItemsModal();

  // Dynamic Item List Delegation
  const editorContainer = document.getElementById('items-editor-container');
  if (editorContainer) {
    // Auto-select numeric/price fields on focus so user can type immediately without deleting
    editorContainer.addEventListener('focusin', (e) => {
      if (e.target.classList.contains('item-price-input') || e.target.classList.contains('item-qty-input') || e.target.classList.contains('item-disc-input')) {
        e.target.select();
      }
    });

    const resolveItemPriceInput = (inputEl, idx) => {
      const parsed = window.ServiciosData?.parseQuickPrice
        ? window.ServiciosData.parseQuickPrice(inputEl.value)
        : (Number(inputEl.value) || 0);
      quoteState.items[idx].unitPrice = parsed;
      inputEl.value = String(parsed);
      const subtotalEl = editorContainer.querySelector(`.item-subtotal[data-index="${idx}"]`);
      if (subtotalEl) {
        const item = quoteState.items[idx];
        const subtotal = item.quantity * item.unitPrice * (1 - item.discount / 100);
        subtotalEl.textContent = formatCurrency(subtotal, quoteState.currency);
      }
      renderPrintedItemsTable();
      renderTotals();
      syncExpressPriceControls();
      autoSaveDraft();
    };

    editorContainer.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.index);
      if (isNaN(idx) || !quoteState.items[idx]) return;

      if (e.target.classList.contains('item-desc-input')) {
        quoteState.items[idx].description = e.target.value;
      } else if (e.target.classList.contains('item-observations-input')) {
        quoteState.items[idx].observations = e.target.value;
      } else if (e.target.classList.contains('item-qty-input')) {
        quoteState.items[idx].quantity = Number(e.target.value) || 0;
      } else if (e.target.classList.contains('item-price-input')) {
        const raw = e.target.value.trim();
        const parsed = window.ServiciosData?.parseQuickPrice
          ? window.ServiciosData.parseQuickPrice(raw)
          : (Number(raw) || 0);
        quoteState.items[idx].unitPrice = parsed;
        // Convert shorthand like "40k" immediately when "k" is typed
        if (/^\d+([.,]\d+)?k$/i.test(raw)) {
          e.target.value = String(parsed);
        }
      } else if (e.target.classList.contains('item-disc-input')) {
        quoteState.items[idx].discount = Number(e.target.value) || 0;
      }

      const subtotalEl = editorContainer.querySelector(`.item-subtotal[data-index="${idx}"]`);
      if (subtotalEl) {
        const item = quoteState.items[idx];
        const subtotal = item.quantity * item.unitPrice * (1 - item.discount / 100);
        subtotalEl.textContent = formatCurrency(subtotal, quoteState.currency);
      }
      renderPrintedItemsTable();
      renderTotals();
      syncExpressPriceControls();
      autoSaveDraft();
    });

    editorContainer.addEventListener('focusout', (e) => {
      if (!e.target.classList.contains('item-price-input')) return;
      const idx = Number(e.target.dataset.index);
      if (!isNaN(idx) && quoteState.items[idx]) {
        resolveItemPriceInput(e.target, idx);
      }
    });

    editorContainer.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.classList.contains('item-price-input')) {
        e.preventDefault();
        const idx = Number(e.target.dataset.index);
        if (!isNaN(idx) && quoteState.items[idx]) {
          resolveItemPriceInput(e.target, idx);
          e.target.blur();
        }
      }
    });

    editorContainer.addEventListener('click', (e) => {
      const stepBtn = e.target.closest('.btn-item-price-step');
      if (stepBtn) {
        const idx = Number(stepBtn.dataset.index);
        const delta = Number(stepBtn.dataset.delta) || 0;
        if (!isNaN(idx) && quoteState.items[idx]) {
          quoteState.items[idx].unitPrice = Math.max(0, (Number(quoteState.items[idx].unitPrice) || 0) + delta);
          renderItemsTable();
          renderTotals();
          autoSaveDraft();
        }
        return;
      }

      const toggleObsBtn = e.target.closest('.btn-toggle-item-obs');
      if (toggleObsBtn) {
        const idx = Number(toggleObsBtn.dataset.index);
        const wrap = editorContainer.querySelector(`.item-obs-wrap[data-index="${idx}"]`);
        if (wrap) {
          const isHidden = wrap.classList.toggle('hidden');
          toggleObsBtn.textContent = isHidden ? '+ Nota' : 'Ocultar nota';
          if (!isHidden) wrap.querySelector('textarea')?.focus();
        }
        return;
      }

      const dupBtn = e.target.closest('.btn-duplicate-item');
      if (dupBtn) {
        const idx = Number(dupBtn.dataset.index);
        if (!isNaN(idx) && quoteState.items[idx]) {
          const copy = { ...quoteState.items[idx], id: Date.now() };
          quoteState.items.splice(idx + 1, 0, copy);
          renderItemsTable();
          renderTotals();
          autoSaveDraft();
          showToast('Ítem duplicado', 'info');
        }
        return;
      }

      const deleteBtn = e.target.closest('.btn-delete-item');
      if (!deleteBtn) return;
      const idx = Number(deleteBtn.dataset.index);
      if (isNaN(idx)) return;
      
      quoteState.items.splice(idx, 1);
      renderItemsTable();
      renderTotals();
      autoSaveDraft();
    });
  }

  // Header action buttons
  const btnPrintMain = document.getElementById('btn-print-main');
  const btnPrintSec = document.getElementById('btn-print-secondary');
  if (btnPrintMain) btnPrintMain.addEventListener('click', triggerPrint);
  if (btnPrintSec) btnPrintSec.addEventListener('click', triggerPrint);

  const btnNewQuote = document.getElementById('btn-new-quote');
  if (btnNewQuote) btnNewQuote.addEventListener('click', createNewQuote);

  const btnSaveQuote = document.getElementById('btn-save-quote');
  if (btnSaveQuote) btnSaveQuote.addEventListener('click', saveCurrentQuote);

  // History & PIN Modal
  setupHistoryModal();
}

// -------------------------------------------------------------
// Print Action
// -------------------------------------------------------------
function triggerPrint() {
  const originalTitle = document.title;
  const clientName = quoteState.client?.name?.trim();
  if (clientName) {
    document.title = `Presupuesto - ${clientName} - ${quoteState.number}`;
    window.addEventListener('afterprint', () => {
      document.title = originalTitle;
    }, { once: true });
  }
  window.print();
}

// -------------------------------------------------------------
// New Quote Handler
// -------------------------------------------------------------
function createNewQuote() {
  if (confirm('¿Deseas iniciar un nuevo presupuesto? Se generará un nuevo número correlativo y se limpiará la lista de ítems.')) {
    const todayLocal = getTodayDateLocal();
    const dueLocal = getDueDate14Days(todayLocal);

    // Confirmar el número actual en el contador mensual antes de pasar al siguiente (100 -> 101 -> 102...)
    if (window.DocNumbering && quoteState.number) {
      window.DocNumbering.commitUsedNumber('presupuesto', quoteState.number, quoteState.date || todayLocal);
    }

    const histNums = getSavedQuotes().map(q => q.number);
    if (quoteState.number) histNums.push(quoteState.number);
    const nextNum = window.DocNumbering
      ? window.DocNumbering.getNextNumber('presupuesto', todayLocal, histNums)
      : getInitialQuoteNumber(todayLocal);

    quoteState = {
      ...DEFAULT_QUOTE,
      id: 'quote_' + Date.now(),
      number: nextNum,
      date: todayLocal,
      dueDate: dueLocal,
      _loadedFromHistory: false,
      client: {
        name: '',
        phone: '',
        email: '',
        address: '',
        city: ''
      },
      notes: '',
      items: [
        {
          id: Date.now(),
          description: '',
          observations: '',
          quantity: 1,
          unitPrice: 0,
          discount: 0
        }
      ]
    };

    autoSaveDraft();
    loadSavedDraft();
    renderAll();
    showToast('Nuevo presupuesto iniciado con Nº ' + nextNum, 'success');
  }
}

// -------------------------------------------------------------
// History & PIN Protection System
// -------------------------------------------------------------
function getSavedQuotes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  } catch (e) {
    return [];
  }
}

function saveQuotesList(list) {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list));
  updateHistoryBadge();
}

function updateHistoryBadge() {
  const list = getSavedQuotes();
  const badge = document.getElementById('badge-history-count');
  if (badge) badge.textContent = list.length;
}

function getStoredPin() {
  return localStorage.getItem(STORAGE_KEYS.PIN) || '1234';
}

function saveCurrentQuote() {
  const list = getSavedQuotes();
  const existingIdx = list.findIndex(q => q.id === quoteState.id || q.number === quoteState.number);

  const quoteRecord = {
    ...quoteState,
    savedAt: new Date().toISOString(),
    totalCalculated: calculateTotalNumber()
  };

  if (existingIdx >= 0) {
    list[existingIdx] = quoteRecord;
    showToast(`Presupuesto ${quoteState.number} actualizado`, 'success');
  } else {
    list.unshift(quoteRecord);
    showToast(`Presupuesto ${quoteState.number} guardado en el historial`, 'success');
  }

  saveQuotesList(list);
  if (window.DocNumbering && quoteState.number) {
    window.DocNumbering.commitUsedNumber('presupuesto', quoteState.number, quoteState.date);
  }
  if (isHistoryUnlocked) renderHistoryList();
}

function calculateTotalNumber() {
  let subtotal = 0;
  quoteState.items.forEach(item => {
    subtotal += (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) * (1 - (Number(item.discount) || 0) / 100);
  });
  const discountAmount = subtotal * ((Number(quoteState.globalDiscount) || 0) / 100);
  return Math.max(0, subtotal - discountAmount);
}

function setupHistoryModal() {
  const modal = document.getElementById('modal-history');
  const btnOpen = document.getElementById('btn-open-history');
  const btnClose = document.getElementById('btn-close-history-modal');
  const lockedView = document.getElementById('history-locked-view');
  const unlockedView = document.getElementById('history-unlocked-view');
  const inputPin = document.getElementById('input-pin-auth');
  const btnSubmitPin = document.getElementById('btn-submit-pin');
  const pinErrorMsg = document.getElementById('pin-error-msg');
  const btnLock = document.getElementById('btn-lock-history');
  const btnChangePin = document.getElementById('btn-change-pin');
  const searchInput = document.getElementById('input-search-history');

  if (!modal || !btnOpen || !btnClose) return;

  btnOpen.addEventListener('click', () => {
    modal.classList.remove('hidden');
    if (isHistoryUnlocked) {
      if (lockedView) lockedView.classList.add('hidden');
      if (unlockedView) unlockedView.classList.remove('hidden');
      renderHistoryList();
    } else {
      if (lockedView) lockedView.classList.remove('hidden');
      if (unlockedView) unlockedView.classList.add('hidden');
      if (inputPin) {
        inputPin.value = '';
        setTimeout(() => inputPin.focus(), 150);
      }
      if (pinErrorMsg) pinErrorMsg.classList.add('hidden');
    }
  });

  btnClose.addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  // Unlock with PIN
  function tryUnlock() {
    if (!inputPin) return;
    const entered = inputPin.value.trim();
    const stored = getStoredPin();

    if (entered === stored) {
      isHistoryUnlocked = true;
      if (lockedView) lockedView.classList.add('hidden');
      if (unlockedView) unlockedView.classList.remove('hidden');
      if (pinErrorMsg) pinErrorMsg.classList.add('hidden');
      renderHistoryList();
      showToast('Acceso concedido al historial', 'success');
    } else {
      if (pinErrorMsg) pinErrorMsg.classList.remove('hidden');
      inputPin.value = '';
      inputPin.focus();
    }
  }

  if (btnSubmitPin) btnSubmitPin.addEventListener('click', tryUnlock);
  if (inputPin) {
    inputPin.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') tryUnlock();
    });
  }

  // Lock button
  if (btnLock) {
    btnLock.addEventListener('click', () => {
      isHistoryUnlocked = false;
      if (lockedView) lockedView.classList.remove('hidden');
      if (unlockedView) unlockedView.classList.add('hidden');
      if (inputPin) inputPin.value = '';
      showToast('Historial bloqueado', 'info');
    });
  }

  // Change PIN
  if (btnChangePin) {
    btnChangePin.addEventListener('click', () => {
      const currentPin = prompt('Ingresa tu PIN actual:');
      if (currentPin !== getStoredPin()) {
        alert('PIN actual incorrecto.');
        return;
      }
      const newPin = prompt('Ingresa tu NUEVO PIN (4 a 6 dígitos):');
      if (!newPin || newPin.length < 4) {
        alert('El PIN debe tener al menos 4 caracteres.');
        return;
      }
      localStorage.setItem(STORAGE_KEYS.PIN, newPin);
      alert('¡PIN actualizado correctamente!');
      showToast('Nuevo PIN guardado', 'success');
    });
  }

  // Search filter
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderHistoryList(searchInput.value);
    });
  }
}

function renderHistoryList(filterQuery = '') {
  const container = document.getElementById('history-items-list');
  if (!container) return;

  const quotes = getSavedQuotes();
  container.innerHTML = '';

  const q = filterQuery.toLowerCase().trim();
  const filtered = quotes.filter(item => {
    const clientName = (item.client?.name || '').toLowerCase();
    const num = (item.number || '').toLowerCase();
    return !q || clientName.includes(q) || num.includes(q);
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="py-8 text-center text-slate-400">
        <p class="text-xs">No hay presupuestos guardados ${q ? 'que coincidan con la búsqueda' : 'aún'}.</p>
      </div>
    `;
    return;
  }

  filtered.forEach(quote => {
    const div = document.createElement('div');
    div.className = 'w-full';

    let statusBadge = 'bg-amber-100 text-amber-800 border-amber-300';
    if (quote.status === 'Aprobado') statusBadge = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (quote.status === 'Cobrado') statusBadge = 'bg-blue-100 text-blue-800 border-blue-300';
    if (quote.status === 'Cancelado') statusBadge = 'bg-rose-100 text-rose-800 border-rose-300';

    div.innerHTML = `
      <div class="w-full flex flex-col sm:flex-row sm:items-center justify-between p-3 hover:bg-slate-50 transition rounded-xl gap-2 border sm:border-0 border-slate-100 mb-1.5 sm:mb-0">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold bg-sky-100 text-sky-700 border border-sky-200">PRESUPUESTO</span>
            <span class="font-mono font-bold text-xs text-slate-900">${quote.number}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold border ${statusBadge}">${quote.status || 'Pendiente'}</span>
            <span class="text-[10px] text-slate-400 font-mono">${formatDate(quote.date)}</span>
          </div>
          <p class="text-xs font-semibold text-slate-700 truncate mt-0.5">${escapeHtml(quote.client?.name || 'Consumidor Final')}</p>
          <p class="text-[11px] font-bold text-slate-900 font-mono mt-0.5">
            ${formatCurrency(quote.totalCalculated || 0, quote.currency || '$')}
          </p>
        </div>
        <div class="flex items-center gap-2 justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 flex-shrink-0">
          <select class="history-status-select text-[11px] border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium" data-id="${quote.id}">
            <option value="Pendiente" ${quote.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
            <option value="Aprobado" ${quote.status === 'Aprobado' ? 'selected' : ''}>Aprobado</option>
            <option value="Cobrado" ${quote.status === 'Cobrado' ? 'selected' : ''}>Cobrado</option>
            <option value="Cancelado" ${quote.status === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
          </select>

          <button type="button" class="btn-load-history px-3 py-1 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 transition" data-id="${quote.id}">
            Cargar
          </button>

          <button type="button" class="btn-delete-history p-1.5 text-slate-400 hover:text-rose-600 transition rounded-lg hover:bg-rose-50" data-id="${quote.id}" title="Eliminar">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
    `;

    container.appendChild(div);
  });

  // Attach history actions
  container.querySelectorAll('.btn-load-history').forEach(btn => {
    btn.addEventListener('click', () => {
      const qId = btn.dataset.id;
      const quotes = getSavedQuotes();
      const target = quotes.find(q => q.id === qId);
      if (target) {
        quoteState = JSON.parse(JSON.stringify(target));
        quoteState._loadedFromHistory = true;
        autoSaveDraft();
        loadSavedDraft();
        renderAll();
        document.getElementById('modal-history').classList.add('hidden');
        showToast(`Presupuesto ${target.number} cargado en el editor`, 'success');
      }
    });
  });

  container.querySelectorAll('.history-status-select').forEach(sel => {
    sel.addEventListener('change', (e) => {
      const qId = sel.dataset.id;
      const quotes = getSavedQuotes();
      const target = quotes.find(q => q.id === qId);
      if (target) {
        target.status = e.target.value;
        saveQuotesList(quotes);
        renderHistoryList(document.getElementById('input-search-history')?.value || '');
        showToast('Estado actualizado a ' + target.status, 'info');
      }
    });
  });

  container.querySelectorAll('.btn-delete-history').forEach(btn => {
    btn.addEventListener('click', () => {
      const qId = btn.dataset.id;
      if (confirm('¿Seguro que deseas eliminar este presupuesto del historial?')) {
        let quotes = getSavedQuotes();
        quotes = quotes.filter(q => q.id !== qId);
        saveQuotesList(quotes);
        renderHistoryList(document.getElementById('input-search-history')?.value || '');
        showToast('Presupuesto eliminado del historial', 'info');
      }
    });
  });
}

// -------------------------------------------------------------
// Autosave Draft
// -------------------------------------------------------------
function autoSaveDraft() {
  localStorage.setItem(STORAGE_KEYS.CURRENT, JSON.stringify(quoteState));
}

// -------------------------------------------------------------
// Toast Notifications
// -------------------------------------------------------------
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');

  const bgStyles = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-slate-800 text-white'
  };

  toast.className = `px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 transform transition-all duration-300 pointer-events-auto ${bgStyles[type] || bgStyles.info} animate-fade-in`;
  toast.innerHTML = `
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// Helper: Escape HTML
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// -------------------------------------------------------------
// Base Development Items (1-Click Append & Editable Base Prices)
// -------------------------------------------------------------
function formatShortChipPrice(val, isUsd) {
  const n = Number(val) || 0;
  if (isUsd) return `USD ${n}`;
  if (n >= 1000 && n % 1000 === 0) return `$${n / 1000}k`;
  return `$${new Intl.NumberFormat('es-AR').format(n)}`;
}

function updateQuoteModeButtons() {
  document.querySelectorAll('.btn-quote-mode').forEach(b => {
    const isActive = (b.dataset.mode || 'monthly') === currentQuoteMode;
    b.className = isActive
      ? 'btn-quote-mode quick-chip-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-600 text-white'
      : 'btn-quote-mode quick-chip-btn px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200';
  });
}

function updateBlocksTabButtons() {
  const tnBtn = document.getElementById('btn-tab-blocks-tn');
  const webBtn = document.getElementById('btn-tab-blocks-web');
  if (tnBtn) {
    tnBtn.className = activeBlocksTab === 'tiendanube'
      ? 'quick-chip-btn px-2.5 py-1 rounded-md font-bold bg-white text-sky-700 shadow-xs'
      : 'quick-chip-btn px-2.5 py-1 rounded-md font-medium text-slate-600 hover:text-slate-900';
  }
  if (webBtn) {
    webBtn.className = activeBlocksTab === 'web'
      ? 'quick-chip-btn px-2.5 py-1 rounded-md font-bold bg-white text-amber-800 shadow-xs'
      : 'quick-chip-btn px-2.5 py-1 rounded-md font-medium text-slate-600 hover:text-slate-900';
  }
}

function renderExpressServiceChips() {
  const container = document.getElementById('express-service-chips');
  if (!container || !window.ServiciosData?.getAll) return;

  const isUsd = (quoteState.currency === 'USD $');
  const all = window.ServiciosData.getAll();
  // Put Tienda Nube first for immediate access, keep the rest in catalog order
  const ordered = [
    ...all.filter(s => s.id === 'ecommerce-tiendanube'),
    ...all.filter(s => s.id !== 'ecommerce-tiendanube')
  ];

  const shortNames = {
    'ecommerce-tiendanube': 'Tienda Nube',
    'landing-page': 'Landing Page',
    'catalogo-digital': 'Catálogo Digital',
    'ecommerce-whatsapp': 'Ecom WhatsApp',
    'software-personalizado': 'Software',
    'excel-formulas': 'Excel Fórmulas',
    'hosting-ssl': 'Hosting + SSL'
  };

  container.innerHTML = ordered.map(s => {
    const active = quoteState.activeServiceId === s.id;
    const setupVal = isUsd ? s.setupPriceUsd : s.setupPrice;
    const monthlyVal = isUsd ? s.monthlyPriceUsd : s.monthlyPrice;
    const priceTag = s.id === 'hosting-ssl'
      ? `${formatShortChipPrice(monthlyVal, isUsd)}/m`
      : (setupVal > 0 && monthlyVal > 0 && s.id !== 'excel-formulas')
        ? `${formatShortChipPrice(setupVal, isUsd)} + ${formatShortChipPrice(monthlyVal, isUsd)}/m`
        : formatShortChipPrice(setupVal || monthlyVal, isUsd);

    const btnClass = active
      ? 'btn-load-service-pack quick-chip-btn px-2.5 py-1.5 bg-sky-600 text-white rounded-lg border border-sky-700 font-bold flex items-center gap-1.5 shadow-xs'
      : 'btn-load-service-pack quick-chip-btn px-2.5 py-1.5 bg-white hover:bg-sky-50 text-slate-800 hover:text-sky-800 rounded-lg border border-slate-200 hover:border-sky-300 font-medium flex items-center gap-1.5';

    const badgeClass = active
      ? 'font-mono text-[10px] font-bold bg-sky-700/80 text-sky-50 px-1.5 py-0.5 rounded'
      : 'font-mono text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded';

    return `
      <button type="button" class="${btnClass}" data-service="${escapeHtml(s.id)}">
        <span>${escapeHtml(shortNames[s.id] || s.name)}</span>
        <span class="${badgeClass}">${priceTag}</span>
      </button>
    `;
  }).join('');

  container.querySelectorAll('.btn-load-service-pack').forEach(btn => {
    btn.addEventListener('click', () => {
      applyServiceToQuote(btn.dataset.service, currentQuoteMode);
    });
  });
}

function findMonthlyItemIndex() {
  const byRole = quoteState.items.findIndex(it => it.itemRole === 'monthly');
  if (byRole >= 0) return byRole;
  return quoteState.items.findIndex(it => /abono|mensual|mantenci[oó]n|mantenimiento|hosting/i.test(it.description || ''));
}

function findSetupItemIndices() {
  const monthlyIdx = findMonthlyItemIndex();
  const byRole = quoteState.items
    .map((it, i) => ({ it, i }))
    .filter(({ it, i }) => i !== monthlyIdx && (it.itemRole === 'setup' || it.itemRole === 'setup-part'));
  if (byRole.length > 0) return byRole.map(x => x.i);

  const nonMonthly = quoteState.items
    .map((_, i) => i)
    .filter(i => i !== monthlyIdx);
  return nonMonthly;
}

function getCurrentOfferNumbers() {
  const monthlyIdx = findMonthlyItemIndex();
  const setupIndices = findSetupItemIndices();
  const setupTotal = setupIndices.reduce((sum, i) => sum + ((Number(quoteState.items[i]?.unitPrice) || 0) * (Number(quoteState.items[i]?.quantity) || 1)), 0);
  const monthlyTotal = monthlyIdx >= 0 ? (Number(quoteState.items[monthlyIdx]?.unitPrice) || 0) : 0;
  return { setupTotal, monthlyTotal, monthlyIdx, setupIndices };
}

function setExpressSetupPrice(newPrice) {
  const val = Math.max(0, Number(newPrice) || 0);
  const { setupIndices } = getCurrentOfferNumbers();

  if (setupIndices.length === 0) {
    const srv = quoteState.activeServiceId ? window.ServiciosData?.getById(quoteState.activeServiceId) : null;
    const isTN = quoteState.activeServiceId === 'ecommerce-tiendanube';
    quoteState.items.unshift({
      id: Date.now(),
      itemRole: 'setup',
      description: isTN
        ? 'Configuración y puesta en marcha: Ecommerce Tienda Nube'
        : `Configuración / Subida de Proyecto${srv ? ': ' + srv.name : ''}`,
      observations: isTN ? 'Diseño, medios de pago, envíos, carga inicial y dominio.' : '',
      quantity: 1,
      unitPrice: val,
      discount: 0
    });
  } else if (setupIndices.length === 1) {
    quoteState.items[setupIndices[0]].unitPrice = val;
  } else {
    // Adjust main setup item (or last non-monthly) so total setup matches requested value
    const mainIdx = setupIndices.find(i => quoteState.items[i]?.itemRole === 'setup') ?? setupIndices[setupIndices.length - 1];
    const othersSum = setupIndices.reduce((s, i) => i === mainIdx ? s : s + (Number(quoteState.items[i]?.unitPrice) || 0), 0);
    if (val >= othersSum) {
      quoteState.items[mainIdx].unitPrice = val - othersSum;
    } else {
      // Collapse multi-part setup cleanly into single setup line with exact requested amount
      const firstIdx = setupIndices[0];
      const keepMonthly = quoteState.items.filter((_, i) => !setupIndices.includes(i));
      const srv = quoteState.activeServiceId ? window.ServiciosData?.getById(quoteState.activeServiceId) : null;
      const collapsed = {
        id: Date.now(),
        itemRole: 'setup',
        description: srv ? `Subida y configuración: ${srv.name}` : (quoteState.items[firstIdx]?.description || 'Configuración inicial'),
        observations: srv?.shortDesc || '',
        quantity: 1,
        unitPrice: val,
        discount: 0
      };
      quoteState.items = [collapsed, ...keepMonthly];
    }
  }

  renderItemsTable();
  renderTotals();
  autoSaveDraft();
}

function setExpressMonthlyPrice(newPrice) {
  const val = Math.max(0, Number(newPrice) || 0);
  const { monthlyIdx } = getCurrentOfferNumbers();

  if (monthlyIdx >= 0) {
    if (val === 0) {
      quoteState.items[monthlyIdx].unitPrice = 0;
    } else {
      quoteState.items[monthlyIdx].unitPrice = val;
    }
  } else if (val > 0) {
    const isTN = quoteState.activeServiceId === 'ecommerce-tiendanube' || activeBlocksTab === 'tiendanube';
    quoteState.items.push({
      id: Date.now() + 5,
      itemRole: 'monthly',
      description: isTN
        ? 'Mantención Mensual: Ecommerce Tienda Nube (Soporte, banners y actualizaciones)'
        : 'Abono Mensual: Hosting Cloud, Certificado SSL y Mantenimiento',
      observations: isTN
        ? 'Soporte técnico, actualización de banners, promos y ajustes. Plan Tienda Nube aparte.'
        : 'Infraestructura cloud 24/7, certificado HTTPS y soporte técnico continuo.',
      quantity: 1,
      unitPrice: val,
      discount: 0
    });
  }

  renderItemsTable();
  renderTotals();
  autoSaveDraft();
}

function syncExpressPriceControls() {
  const setupInput = document.getElementById('express-setup-price');
  const monthlyInput = document.getElementById('express-monthly-price');
  const setupCurr = document.getElementById('express-setup-curr');
  const monthlyCurr = document.getElementById('express-monthly-curr');
  const setupPresetsEl = document.getElementById('express-setup-presets');
  const monthlyPresetsEl = document.getElementById('express-monthly-presets');

  const isUsd = (quoteState.currency === 'USD $');
  const currSymbol = quoteState.currency || '$';
  const { setupTotal, monthlyTotal } = getCurrentOfferNumbers();

  if (setupCurr) setupCurr.textContent = currSymbol;
  if (monthlyCurr) monthlyCurr.textContent = `${currSymbol}/mes`;

  if (setupInput && document.activeElement !== setupInput) {
    setupInput.value = String(setupTotal);
  }
  if (monthlyInput && document.activeElement !== monthlyInput) {
    monthlyInput.value = String(monthlyTotal);
  }

  const setupPresets = isUsd ? [60, 80, 100, 120, 150] : [80000, 100000, 130000, 150000, 200000];
  const monthlyPresets = isUsd ? [20, 25, 30, 40, 50] : [25000, 35000, 40000, 50000, 60000];

  if (setupPresetsEl) {
    setupPresetsEl.innerHTML = setupPresets.map(v => {
      const active = setupTotal === v;
      return `<button type="button" data-express-preset="setup" data-val="${v}" class="quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border ${active ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'}">${formatShortChipPrice(v, isUsd)}</button>`;
    }).join('');
  }

  if (monthlyPresetsEl) {
    monthlyPresetsEl.innerHTML = monthlyPresets.map(v => {
      const active = monthlyTotal === v;
      return `<button type="button" data-express-preset="monthly" data-val="${v}" class="quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border ${active ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'}">${formatShortChipPrice(v, isUsd)}</button>`;
    }).join('');
  }
}

function setupExpressPriceControls() {
  const setupInput = document.getElementById('express-setup-price');
  const monthlyInput = document.getElementById('express-monthly-price');

  const bindField = (inputEl, setter) => {
    if (!inputEl) return;
    inputEl.addEventListener('focus', () => inputEl.select());
    inputEl.addEventListener('input', () => {
      const raw = inputEl.value.trim();
      const parsed = window.ServiciosData?.parseQuickPrice
        ? window.ServiciosData.parseQuickPrice(raw)
        : (Number(raw) || 0);
      if (/^\d+([.,]\d+)?k$/i.test(raw)) {
        inputEl.value = String(parsed);
      }
      setter(parsed);
    });
    inputEl.addEventListener('blur', () => {
      const parsed = window.ServiciosData?.parseQuickPrice
        ? window.ServiciosData.parseQuickPrice(inputEl.value)
        : (Number(inputEl.value) || 0);
      inputEl.value = String(parsed);
      setter(parsed);
    });
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        inputEl.blur();
      }
    });
  };

  bindField(setupInput, setExpressSetupPrice);
  bindField(monthlyInput, setExpressMonthlyPrice);

  document.querySelectorAll('[data-express-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.expressStep;
      const isUsd = (quoteState.currency === 'USD $');
      const delta = isUsd ? (Number(btn.dataset.deltaUsd) || 0) : (Number(btn.dataset.delta) || 0);
      const { setupTotal, monthlyTotal } = getCurrentOfferNumbers();
      if (target === 'setup') {
        setExpressSetupPrice(Math.max(0, setupTotal + delta));
      } else {
        setExpressMonthlyPrice(Math.max(0, monthlyTotal + delta));
      }
    });
  });

  ['express-setup-presets', 'express-monthly-presets'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-express-preset]');
      if (!btn) return;
      const val = Number(btn.dataset.val) || 0;
      if (btn.dataset.expressPreset === 'setup') {
        setExpressSetupPrice(val);
      } else {
        setExpressMonthlyPrice(val);
      }
    });
  });
}

function navigateWithCurrentOffer(targetPage) {
  // Ensure latest client info is stored for cross-page sync
  localStorage.setItem(STORAGE_KEYS.LAST_CLIENT, JSON.stringify(quoteState.client || {}));
  const { setupTotal, monthlyTotal } = getCurrentOfferNumbers();
  const payload = {
    service: quoteState.activeServiceId || '',
    setup: setupTotal > 0 ? setupTotal : '',
    monthly: monthlyTotal > 0 ? monthlyTotal : '',
    currency: quoteState.currency || '$',
    client: quoteState.client?.name?.trim() || '',
    target: targetPage,
    ts: Date.now()
  };
  try {
    sessionStorage.setItem('david_express_handoff_v1', JSON.stringify(payload));
  } catch (e) {}

  const params = new URLSearchParams();
  if (payload.service) params.set('service', payload.service);
  if (payload.setup !== '') params.set('setup', String(payload.setup));
  if (payload.monthly !== '') params.set('monthly', String(payload.monthly));
  if (payload.currency) params.set('currency', payload.currency);
  if (payload.client) params.set('client', payload.client);
  window.location.href = `${targetPage}?${params.toString()}`;
}

function renderBaseItemsChips() {
  const container = document.getElementById('base-items-chips');
  if (!container || !window.ServiciosData?.getBaseItems) return;

  const isUsd = (quoteState.currency === 'USD $');
  updateBlocksTabButtons();

  if (activeBlocksTab === 'tiendanube' && window.ServiciosData.getTiendaNubeItems) {
    const tnItems = window.ServiciosData.getTiendaNubeItems();
    container.innerHTML = tnItems.map(item => {
      const p = isUsd ? item.priceUsd : item.price;
      const accent = item.isMonthly
        ? 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200 hover:border-sky-400'
        : 'bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-900 border-slate-200 hover:border-sky-300';
      return `
        <button type="button" data-tn-id="${escapeHtml(item.id)}"
          class="quick-chip-btn px-2 py-1 ${accent} rounded-lg border font-medium whitespace-nowrap flex items-center gap-1"
          title="${escapeHtml(item.name)} — ${escapeHtml(item.observations || '')}">
          <span>+ ${escapeHtml(item.shortLabel || item.name)}</span>
          <span class="font-mono text-[10px] font-bold text-sky-800 bg-sky-100/80 px-1 rounded">${formatShortChipPrice(p, isUsd)}</span>
        </button>
      `;
    }).join('');

    container.querySelectorAll('button[data-tn-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = window.ServiciosData.getTiendaNubeItems().find(x => x.id === btn.dataset.tnId);
        if (item) {
          appendBaseItemsToQuote([{
            ...item,
            itemRole: item.isMonthly ? 'monthly' : (item.isSetup ? 'setup' : undefined)
          }]);
        }
      });
    });
    return;
  }

  const items = window.ServiciosData.getBaseItems();
  const packIds = ['config-carpetas', 'deploy-prueba', 'deploy-produccion-ssl'];
  const packSum = packIds.reduce((sum, id) => {
    const it = items.find(x => x.id === id);
    return sum + (it ? (isUsd ? (Number(it.priceUsd) || 0) : (Number(it.price) || 0)) : 0);
  }, 0);

  const packBtnHtml = `
    <button type="button" data-base-pack="arranque"
      class="quick-chip-btn px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold whitespace-nowrap flex items-center gap-1 shadow-xs"
      title="Suma: Configuración de carpetas + Deploy/Link de prueba + Deploy Producción y SSL">
      <span>+ Pack Base (${formatShortChipPrice(packSum, isUsd)})</span>
    </button>
  `;

  const chipsHtml = items.map(item => {
    const p = isUsd ? item.priceUsd : item.price;
    return `
      <button type="button" data-base-id="${escapeHtml(item.id)}"
        class="quick-chip-btn px-2 py-1 bg-white hover:bg-amber-100/70 text-slate-700 hover:text-amber-950 rounded-lg border border-amber-200/90 hover:border-amber-400 font-medium whitespace-nowrap flex items-center gap-1"
        title="${escapeHtml(item.name)} — ${escapeHtml(item.observations || '')}">
        <span>+ ${escapeHtml(item.shortLabel || item.name)}</span>
        <span class="font-mono text-[10px] font-bold text-amber-800 bg-amber-100/80 px-1 rounded">${formatShortChipPrice(p, isUsd)}</span>
      </button>
    `;
  }).join('');

  container.innerHTML = packBtnHtml + chipsHtml;

  container.querySelectorAll('button[data-base-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = window.ServiciosData.getBaseItemById(btn.dataset.baseId);
      if (item) appendBaseItemsToQuote([item]);
    });
  });

  const packBtn = container.querySelector('button[data-base-pack="arranque"]');
  if (packBtn) {
    packBtn.addEventListener('click', () => {
      const packItems = packIds
        .map(id => window.ServiciosData.getBaseItemById(id))
        .filter(Boolean);
      if (packItems.length) appendBaseItemsToQuote(packItems, 'Pack Base Completo agregado');
    });
  }
}

function appendBaseItemsToQuote(baseItems, customToast) {
  if (!Array.isArray(baseItems) || baseItems.length === 0) return;
  const isUsd = (quoteState.currency === 'USD $');

  // Si solo hay un ítem vacío en blanco ($0), reemplazarlo para no dejar fila vacía arriba
  if (
    quoteState.items.length === 1 &&
    !(quoteState.items[0].description || '').trim() &&
    (Number(quoteState.items[0].unitPrice) || 0) === 0
  ) {
    quoteState.items = [];
  }

  const baseTs = Date.now();
  baseItems.forEach((b, idx) => {
    quoteState.items.push({
      id: baseTs + idx,
      itemRole: b.itemRole,
      description: b.name,
      observations: b.observations || '',
      quantity: 1,
      unitPrice: isUsd ? (Number(b.priceUsd) || 0) : (Number(b.price) || 0),
      discount: 0
    });
  });

  renderItemsTable();
  renderTotals();
  autoSaveDraft();
  showToast(customToast || `Sumado: ${baseItems[0].shortLabel || baseItems[0].name}`, 'success');
}

function setupBaseItemsModal() {
  const modal = document.getElementById('modal-base-items');
  const listEl = document.getElementById('base-items-editor-list');
  const btnOpen = document.getElementById('btn-edit-base-items');
  const btnClose = document.getElementById('btn-close-base-modal');
  const btnCancel = document.getElementById('btn-cancel-base-modal');
  const btnSave = document.getElementById('btn-save-base-items');
  const btnReset = document.getElementById('btn-reset-base-items');

  if (!modal || !listEl || !btnOpen) return;

  function renderEditorRows() {
    const items = window.ServiciosData?.getBaseItems?.() || [];
    listEl.innerHTML = items.map(item => `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2" data-edit-base-id="${escapeHtml(item.id)}">
        <div class="flex items-center gap-2">
          <span class="text-base">${item.icon || '🧱'}</span>
          <input type="text" class="base-edit-name flex-1 text-xs font-bold px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white" value="${escapeHtml(item.name)}">
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Etiqueta botón</label>
            <input type="text" class="base-edit-short w-full text-xs px-2 py-1 border border-slate-300 rounded-lg bg-white" value="${escapeHtml(item.shortLabel || '')}">
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">Base ARS ($)</label>
            <input type="number" min="0" step="1000" class="base-edit-price w-full text-xs font-mono font-bold px-2 py-1 border border-amber-300 rounded-lg bg-white" value="${Number(item.price) || 0}">
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">Base USD ($)</label>
            <input type="number" min="0" step="1" class="base-edit-price-usd w-full text-xs font-mono font-bold px-2 py-1 border border-slate-300 rounded-lg bg-white" value="${Number(item.priceUsd) || 0}">
          </div>
          <div class="col-span-2 sm:col-span-1 flex items-end">
            <span class="text-[10px] text-slate-400 font-mono">ID: ${escapeHtml(item.id)}</span>
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Detalle / Observación en el presupuesto</label>
          <input type="text" class="base-edit-obs w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-700" value="${escapeHtml(item.observations || '')}">
        </div>
      </div>
    `).join('');
  }

  function closeModal() {
    modal.classList.add('hidden');
  }

  btnOpen.addEventListener('click', () => {
    renderEditorRows();
    modal.classList.remove('hidden');
  });

  btnClose?.addEventListener('click', closeModal);
  btnCancel?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  btnSave?.addEventListener('click', () => {
    const current = window.ServiciosData?.getBaseItems?.() || [];
    const updated = current.map(item => {
      const row = listEl.querySelector(`[data-edit-base-id="${item.id}"]`);
      if (!row) return item;
      return {
        ...item,
        name: row.querySelector('.base-edit-name')?.value?.trim() || item.name,
        shortLabel: row.querySelector('.base-edit-short')?.value?.trim() || item.shortLabel,
        price: Math.max(0, Number(row.querySelector('.base-edit-price')?.value) || 0),
        priceUsd: Math.max(0, Number(row.querySelector('.base-edit-price-usd')?.value) || 0),
        observations: row.querySelector('.base-edit-obs')?.value?.trim() || ''
      };
    });
    window.ServiciosData.saveBaseItems(updated);
    renderBaseItemsChips();
    closeModal();
    showToast('Precios base actualizados correctamente', 'success');
  });

  btnReset?.addEventListener('click', () => {
    if (!confirm('¿Restaurar los precios base sugeridos?')) return;
    window.ServiciosData.resetBaseItems();
    renderEditorRows();
    renderBaseItemsChips();
    showToast('Precios base restaurados', 'info');
  });
}
