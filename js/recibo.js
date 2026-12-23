/**
 * Recibos de Pago y Servicios Web - David Ramirez
 * Multi-page modular web application component
 */

// Storage keys (shared across modules)
const STORAGE_KEYS = {
  ISSUER: 'budget_issuer_profile_v1',
  PIN: 'budget_security_pin_v1',
  LAST_CLIENT: 'budget_last_client_v1',
  CURRENT_RECEIPT: 'receipt_current_draft_v1',
  RECEIPTS_HISTORY: 'receipts_history_v1'
};


// Default Issuer Profile
const DEFAULT_ISSUER = {
  trade: 'CHAVO',
  name: 'David Ramirez',
  subtitle: 'Web Developer',
  phone: '+54 9 3804 201334',
  location: 'La Rioja, Argentina',
  city: 'La Rioja',
  web: 'https://davidramirezweb.vercel.app/',
  dni: '43416310',
  alias: 'chavow5.bna',
  bank: 'Banco Nacion Argentina',
  logo: 'assets/logo.png',
  invertLogo: true
};

function getReceiptTodayLocal() {
  if (window.DocNumbering) return window.DocNumbering.getLocalTodayYmd();
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getInitialReceiptNumber(dateYmd) {
  const histNums = getSavedReceipts().map(r => r.number);
  if (window.DocNumbering) {
    return window.DocNumbering.getNextNumber('recibo', dateYmd || getReceiptTodayLocal(), histNums);
  }
  const m = String(new Date().getMonth() + 1).padStart(2, '0');
  return `${m}-100`;
}

const DEFAULT_PAID_NOTE = 'Servicio de hosting y mantenimiento web al día sin deudas pendientes.';
const DEFAULT_PENDING_NOTE = 'Comprobante con pago pendiente. Por favor enviar comprobante una vez realizada la transferencia.';

// Default Receipt Template
const DEFAULT_RECEIPT = {
  id: 'rec_' + Date.now(),
  number: getInitialReceiptNumber(),
  date: getReceiptTodayLocal(),
  currency: '$',
  items: [
    {
      id: 1,
      concept: 'Abono Mensual de Mantenimiento y Hosting Web',
      conceptSub: 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
      period: 'Mes en curso',
      quantity: 1,
      unitPrice: 50000
    }
  ],
  concept: 'Abono Mensual de Mantenimiento y Hosting Web',
  conceptSub: 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
  period: 'Mes en curso',
  monthsCount: 1,
  monthlyAmount: 50000,
  applyDiscount: false,
  discountVal: 0,
  discountReason: 'Bonificación especial',
  paymentMethod: 'Transferencia Bancaria',
  transactionRef: '',
  notes: DEFAULT_PAID_NOTE,
  includeWords: true,
  includeStamp: true,
  includeSignatures: true,
  client: {
    name: '',
    dni: '',
    phone: '',
    email: '',
    city: ''
  },
  status: 'Cobrado',
  paidAmount: 0,
  dueDate: ''
};

// Quick Service Presets matching David Ramirez's Services Catalog
const RECEIPT_PRESETS = {
  'abono-mensual': {
    concept: 'Abono Mensual de Mantenimiento y Hosting Web',
    conceptSub: 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 50000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'subida-proyecto': {
    concept: 'Subida de Proyecto / Puesta en Marcha (Setup Inicial)',
    conceptSub: 'Diseño, maquetación, configuración cloud, certificado SSL y carga inicial.',
    period: 'Pago Único Inicial',
    monthsCount: 1,
    monthlyAmount: 150000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'trimestre': {
    concept: 'Abono Trimestral de Mantenimiento y Servidores (3 Meses)',
    conceptSub: 'Pago anticipado de trimestre completo con bonificación especial.',
    period: 'Próximos 3 meses',
    monthsCount: 3,
    monthlyAmount: 50000,
    currency: '$',
    applyDiscount: true,
    discountVal: 15000,
    discountReason: 'Bonificación por pago trimestral anticipado'
  },
  'hosting-ssl': {
    concept: 'Hosting Cloud Administrado y Certificado SSL Oficial (20 USD)',
    conceptSub: 'Alojamiento cloud de alta disponibilidad y certificado de seguridad HTTPS.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 20,
    currency: 'USD $',
    applyDiscount: false,
    discountVal: 0
  },
  'tiendanube-setup': {
    serviceId: 'ecommerce-tiendanube',
    priceField: 'setupPrice',
    concept: 'Configuración y Puesta en Marcha: Ecommerce Tienda Nube',
    conceptSub: 'Diseño visual, medios de pago, envíos, carga inicial de catálogo y dominio propio.',
    period: 'Pago Único Inicial',
    monthsCount: 1,
    monthlyAmount: 130000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'ecommerce-tiendanube': {
    serviceId: 'ecommerce-tiendanube',
    priceField: 'monthlyPrice',
    concept: 'Mantención Mensual: Ecommerce Tienda Nube',
    conceptSub: 'Soporte técnico, actualización de banners, promos y ajustes operativos. Plan Tienda Nube aparte.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 40000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'catalogo-digital': {
    serviceId: 'catalogo-digital',
    priceField: 'monthlyPrice',
    concept: 'Abono Mensual: Catálogo Digital Interactivo',
    conceptSub: 'Hosting cloud, certificado SSL, actualizaciones y soporte técnico.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 45000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'ecommerce-whatsapp': {
    serviceId: 'ecommerce-whatsapp',
    priceField: 'monthlyPrice',
    concept: 'Abono Mensual: Ecommerce con Pedidos por WhatsApp',
    conceptSub: 'Hosting cloud, certificado SSL, mantenimiento y soporte técnico.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 50000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'landing-page': {
    serviceId: 'landing-page',
    priceField: 'monthlyPrice',
    concept: 'Abono Mensual: Landing Page Comercial',
    conceptSub: 'Hosting cloud, certificado SSL y soporte técnico continuo.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 35000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'software-personalizado': {
    serviceId: 'software-personalizado',
    priceField: 'monthlyPrice',
    concept: 'Abono Mensual: Software Personalizado / Aplicación Web',
    conceptSub: 'Infraestructura cloud, base de datos y soporte técnico prioritario.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 75000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'excel-formulas': {
    serviceId: 'excel-formulas',
    priceField: 'setupPrice',
    concept: 'Planilla Excel Personalizada con Fórmulas',
    conceptSub: 'Diseño a medida, automatización de fórmulas y cálculos, entrega de archivo digital listo para usar.',
    period: 'Pago Único',
    monthsCount: 1,
    monthlyAmount: 40000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  // Legacy aliases
  'mantenimiento': {
    concept: 'Abono Mensual de Mantenimiento y Hosting Web',
    conceptSub: 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 50000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  },
  'hosting': {
    concept: 'Hosting Cloud Administrado y Certificado SSL Oficial (20 USD)',
    conceptSub: 'Alojamiento cloud de alta disponibilidad y certificado de seguridad HTTPS.',
    period: 'Mes en curso',
    monthsCount: 1,
    monthlyAmount: 20,
    currency: 'USD $',
    applyDiscount: false,
    discountVal: 0
  },
  'desarrollo': {
    concept: 'Desarrollo y Publicación de Sitio Web Comercial',
    conceptSub: 'Desarrollo web a medida, responsive, optimización SEO y puesta en producción.',
    period: 'Pago Único',
    monthsCount: 1,
    monthlyAmount: 250000,
    currency: '$',
    applyDiscount: false,
    discountVal: 0
  }
};

// App State
let issuerState = { ...DEFAULT_ISSUER };
let receiptState = { ...DEFAULT_RECEIPT };
let isHistoryUnlocked = false;

// -------------------------------------------------------------
// Initialization
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  loadSavedIssuer();
  loadSavedReceipt();
  setupEventListeners();

  // URL param preloading from servicios.html or Presupuestos Express handoff (con respaldo sessionStorage)
  const urlParams = new URLSearchParams(window.location.search);
  let handoff = null;
  try {
    const rawHandoff = sessionStorage.getItem('david_express_handoff_v1');
    if (rawHandoff) {
      const parsed = JSON.parse(rawHandoff);
      if (parsed && parsed.target === 'recibo.html' && (Date.now() - (parsed.ts || 0)) < 30000) {
        handoff = parsed;
      }
      sessionStorage.removeItem('david_express_handoff_v1');
    }
  } catch (e) {}

  const sParam = urlParams.get('service') || handoff?.service || '';
  const setupParam = urlParams.get('setup') ?? (handoff?.setup !== undefined && handoff?.setup !== '' ? String(handoff.setup) : null);
  const monthlyParam = urlParams.get('monthly') ?? (handoff?.monthly !== undefined && handoff?.monthly !== '' ? String(handoff.monthly) : null);
  const currParam = urlParams.get('currency') || handoff?.currency || '';
  const clientParam = urlParams.get('client') || handoff?.client || '';

  if (currParam && ['$', 'USD $', '€'].includes(currParam)) {
    receiptState.currency = currParam;
    const selCurr = document.getElementById('select-receipt-currency');
    if (selCurr) selCurr.value = currParam;
  }

  if (clientParam && clientParam.trim()) {
    receiptState.client = { ...(receiptState.client || {}), name: clientParam.trim() };
    const elClient = document.getElementById('input-client-name');
    if (elClient) elClient.value = clientParam.trim();
  }

  const hasCustomHandoffAmounts = (setupParam !== null && setupParam !== '') || (monthlyParam !== null && monthlyParam !== '');
  if (hasCustomHandoffAmounts) {
    const isTN = sParam === 'ecommerce-tiendanube';
    const srv = sParam && window.ServiciosData?.getById ? window.ServiciosData.getById(sParam) : null;
    const setupAmt = Math.max(0, Number(setupParam) || 0);
    const monthlyAmt = Math.max(0, Number(monthlyParam) || 0);
    const items = [];
    const now = Date.now();
    if (setupAmt > 0) {
      items.push({
        id: now,
        concept: isTN
          ? 'Configuración y Puesta en Marcha: Ecommerce Tienda Nube'
          : `Subida de Proyecto${srv ? ': ' + srv.name : ''}`,
        conceptSub: isTN
          ? 'Diseño visual, medios de pago, envíos, carga inicial y dominio propio.'
          : (srv?.shortDesc || 'Diseño, configuración y puesta en marcha inicial.'),
        period: 'Pago Único Inicial',
        quantity: 1,
        unitPrice: setupAmt
      });
    }
    if (monthlyAmt > 0) {
      items.push({
        id: now + 1,
        concept: isTN
          ? 'Mantención Mensual: Ecommerce Tienda Nube'
          : `Abono Mensual${srv ? ': ' + srv.name : ' de Mantenimiento Web'}`,
        conceptSub: isTN
          ? 'Soporte técnico, actualización de banners, promos y ajustes. Plan Tienda Nube aparte.'
          : (srv?.hostingText || 'Hosting cloud, certificado SSL y soporte técnico.'),
        period: 'Mes en curso',
        quantity: 1,
        unitPrice: monthlyAmt
      });
    }
    if (items.length > 0) {
      receiptState.items = items;
      renderReceiptItemsEditor();
    }
  } else if (sParam && RECEIPT_PRESETS[sParam]) {
    applyReceiptPreset(sParam);
  }
  const statusParam = (urlParams.get('status') || '').toLowerCase();
  if (statusParam === 'falta_pago' || statusParam === 'falta-pago' || statusParam === 'pendiente') {
    setReceiptPaymentStatus('Falta pago', { silent: true });
  }

  renderReceipt();
  updateHistoryBadge();
  switchMobileTab('editor');
  setTimeout(updatePreviewScale, 100);
});

// Load Issuer Profile (Shared with Presupuestos & Contratos)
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
  setVal('input-dev-dni', issuerState.dni || '43416310');
  setVal('input-issuer-phone', issuerState.phone);
  setVal('input-dev-city', issuerState.city || 'La Rioja, Argentina');
  setVal('input-dev-alias', issuerState.alias || 'chavow5.bna');
  setVal('input-issuer-web', issuerState.web);

  const checkInvert = document.getElementById('check-invert-logo');
  if (checkInvert) checkInvert.checked = !!issuerState.invertLogo;
}

// Load Current Receipt Draft
function loadSavedReceipt() {
  const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_RECEIPT);
  if (saved) {
    try {
      receiptState = { ...DEFAULT_RECEIPT, ...JSON.parse(saved) };
      if (receiptState.client?.name === 'Castillo, Daniel') {
        receiptState.client = { name: '', dni: '', phone: '', email: '', city: '' };
      }
      if (receiptState.alias === 'chavo651' || receiptState.alias === 'david.dev.mp') {
        receiptState.alias = DEFAULT_RECEIPT.alias;
      }
    } catch (e) {
      console.error('Error loading receipt draft:', e);
    }
  } else {
    // If there's an active client from other modules, prefill it only if not dummy
    const lastClient = localStorage.getItem(STORAGE_KEYS.LAST_CLIENT);
    if (lastClient) {
      try {
        const clientObj = JSON.parse(lastClient);
        if (clientObj.name !== 'Castillo, Daniel') {
          receiptState.client = { ...receiptState.client, ...clientObj };
        }
      } catch (e) {}
    }
  }

  // Backwards compatibility migration: Convert single flat concept to items array if missing
  if (!Array.isArray(receiptState.items) || receiptState.items.length === 0) {
    receiptState.items = [
      {
        id: Date.now(),
        concept: receiptState.concept || 'Abono Mensual de Mantenimiento y Hosting Web',
        conceptSub: receiptState.conceptSub || 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
        period: receiptState.period || 'Mes en curso',
        quantity: Math.max(1, parseInt(receiptState.monthsCount, 10) || 1),
        unitPrice: Number(receiptState.monthlyAmount) || 50000
      }
    ];
  }

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  const setChecked = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.checked = !!val;
  };

  // Populate client inputs
  setVal('input-client-name', receiptState.client?.name || '');
  setVal('input-client-dni', receiptState.client?.dni || '');
  setVal('input-client-phone', receiptState.client?.phone || '');
  setVal('input-client-email', receiptState.client?.email || '');
  setVal('input-client-city', receiptState.client?.city || '');

  // Asegurar fecha de hoy y formato mensual corto MM-100 / MM-101
  const todayLocal = getReceiptTodayLocal();
  if (!receiptState._loadedFromHistory) {
    receiptState.date = todayLocal;
    if (window.DocNumbering) {
      const histNums = getSavedReceipts().map(r => r.number);
      receiptState.number = window.DocNumbering.ensureCurrentMonthNumber(
        'recibo',
        receiptState.number,
        receiptState.date,
        histNums
      );
    }
  }

  // Populate receipt header inputs
  setVal('input-receipt-number', receiptState.number || getInitialReceiptNumber(receiptState.date));
  setVal('input-receipt-date', receiptState.date || todayLocal);
  setVal('select-receipt-currency', receiptState.currency || '$');

  // Populate dynamic items editor
  renderReceiptItemsEditor();

  // Discount (Monto directo)
  setChecked('check-apply-discount', !!receiptState.applyDiscount);
  setVal('input-discount-val', receiptState.discountVal || 0);
  setVal('input-discount-reason', receiptState.discountReason || '');
  updateDiscountCurrencySymbol();

  // Payment status (Cobrado vs Falta pago)
  if (!receiptState.status) receiptState.status = 'Cobrado';
  setVal('input-paid-amount', receiptState.paidAmount || 0);
  setVal('input-receipt-due-date', receiptState.dueDate || '');
  syncPaymentStatusUI();

  // Payment method
  setVal('select-payment-method', receiptState.paymentMethod || 'Transferencia Bancaria');
  setVal('input-transaction-ref', receiptState.transactionRef || '');
  setVal('input-receipt-notes', receiptState.notes || '');

  // Formatting options
  setChecked('check-include-words-total', receiptState.includeWords !== false);
  setChecked('check-include-paid-stamp', receiptState.includeStamp !== false);
  setChecked('check-include-signatures', receiptState.includeSignatures !== false);

  // Toggle discount box visibility in editor
  const boxDiscount = document.getElementById('box-discount-inputs');
  if (boxDiscount) {
    if (receiptState.applyDiscount) {
      boxDiscount.classList.remove('hidden');
    } else {
      boxDiscount.classList.add('hidden');
    }
  }
}

function updateDiscountCurrencySymbol() {
  const curr = receiptState.currency || '$';
  const symEl = document.getElementById('symbol-discount-currency');
  if (symEl) symEl.textContent = curr;
  const paidSymEl = document.getElementById('symbol-paid-currency');
  if (paidSymEl) paidSymEl.textContent = curr;
}

function syncPaymentStatusUI() {
  const isPending = receiptState.status === 'Falta pago';
  const btnCobrado = document.getElementById('btn-status-cobrado');
  const btnFaltaPago = document.getElementById('btn-status-falta-pago');
  const boxPending = document.getElementById('box-pending-payment-inputs');
  const dateLabel = document.getElementById('label-receipt-date');

  if (btnCobrado) {
    btnCobrado.setAttribute('aria-pressed', String(!isPending));
    btnCobrado.className = !isPending
      ? 'px-3 py-1 rounded-md text-xs font-bold transition bg-emerald-600 text-white shadow-sm'
      : 'px-3 py-1 rounded-md text-xs font-semibold transition text-slate-600 hover:text-slate-900';
  }
  if (btnFaltaPago) {
    btnFaltaPago.setAttribute('aria-pressed', String(isPending));
    btnFaltaPago.className = isPending
      ? 'px-3 py-1 rounded-md text-xs font-bold transition bg-rose-600 text-white shadow-sm'
      : 'px-3 py-1 rounded-md text-xs font-semibold transition text-slate-600 hover:text-slate-900';
  }
  if (boxPending) {
    boxPending.classList.toggle('hidden', !isPending);
  }
  if (dateLabel) {
    dateLabel.textContent = isPending ? 'Fecha de Emisión' : 'Fecha de Cobro';
  }
}

function setReceiptPaymentStatus(newStatus, { silent = false } = {}) {
  const normalized = newStatus === 'Falta pago' ? 'Falta pago' : 'Cobrado';
  receiptState.status = normalized;

  const notesInput = document.getElementById('input-receipt-notes');
  if (normalized === 'Falta pago' && (!receiptState.notes || receiptState.notes.trim() === DEFAULT_PAID_NOTE)) {
    receiptState.notes = DEFAULT_PENDING_NOTE;
    if (notesInput) notesInput.value = receiptState.notes;
  } else if (normalized === 'Cobrado' && receiptState.notes && receiptState.notes.trim() === DEFAULT_PENDING_NOTE) {
    receiptState.notes = DEFAULT_PAID_NOTE;
    if (notesInput) notesInput.value = receiptState.notes;
  }

  syncPaymentStatusUI();
  renderReceipt();
  if (!silent) {
    showToast(
      normalized === 'Falta pago' ? 'Recibo marcado como "Falta Pago"' : 'Recibo marcado como "Cobrado"',
      normalized === 'Falta pago' ? 'info' : 'success'
    );
  }
}

// -------------------------------------------------------------
// Formatters & Number to Words Converter (Spanish)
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

// Convert numbers to text in Spanish
function numeroALetras(amount, currency = '$') {
  const enteros = Math.floor(Math.abs(Number(amount) || 0));
  const decimales = Math.round((Math.abs(Number(amount) || 0) - enteros) * 100);
  const decStr = decimales < 10 ? '0' + decimales : '' + decimales;

  let unitName = 'pesos';
  if (currency.includes('USD')) unitName = 'dólares';
  else if (currency.includes('€')) unitName = 'euros';

  if (enteros === 0) return `Cero ${unitName} con ${decStr}/100`;

  function Unidades(num) {
    switch (num) {
      case 1: return 'un';
      case 2: return 'dos';
      case 3: return 'tres';
      case 4: return 'cuatro';
      case 5: return 'cinco';
      case 6: return 'seis';
      case 7: return 'siete';
      case 8: return 'ocho';
      case 9: return 'nueve';
    }
    return '';
  }

  function DecenasY(strSin, numUnidades) {
    if (numUnidades > 0) return strSin + ' y ' + Unidades(numUnidades);
    return strSin;
  }

  function Decenas(num) {
    const decena = Math.floor(num / 10);
    const unidad = num - (decena * 10);
    switch (decena) {
      case 1:
        switch (unidad) {
          case 0: return 'diez';
          case 1: return 'once';
          case 2: return 'doce';
          case 3: return 'trece';
          case 4: return 'catorce';
          case 5: return 'quince';
          default: return 'dieci' + Unidades(unidad);
        }
      case 2:
        switch (unidad) {
          case 0: return 'veinte';
          default: return 'veinti' + Unidades(unidad);
        }
      case 3: return DecenasY('treinta', unidad);
      case 4: return DecenasY('cuarenta', unidad);
      case 5: return DecenasY('cincuenta', unidad);
      case 6: return DecenasY('sesenta', unidad);
      case 7: return DecenasY('setenta', unidad);
      case 8: return DecenasY('ochenta', unidad);
      case 9: return DecenasY('noventa', unidad);
      case 0: return Unidades(unidad);
    }
    return '';
  }

  function Centenas(num) {
    const centenas = Math.floor(num / 100);
    const decenas = num - (centenas * 100);
    switch (centenas) {
      case 1:
        if (decenas > 0) return 'ciento ' + Decenas(decenas);
        return 'cien';
      case 2: return 'doscientos ' + Decenas(decenas);
      case 3: return 'trescientos ' + Decenas(decenas);
      case 4: return 'cuatrocientos ' + Decenas(decenas);
      case 5: return 'quinientos ' + Decenas(decenas);
      case 6: return 'seiscientos ' + Decenas(decenas);
      case 7: return 'setecientos ' + Decenas(decenas);
      case 8: return 'ochocientos ' + Decenas(decenas);
      case 9: return 'novecientos ' + Decenas(decenas);
    }
    return Decenas(decenas);
  }

  function Seccion(num, divisor, strSingular, strPlural) {
    const cientos = Math.floor(num / divisor);
    const resto = num - (cientos * divisor);
    let letras = '';
    if (cientos > 0) {
      if (cientos > 1) letras = Centenas(cientos) + ' ' + strPlural;
      else letras = strSingular;
    }
    if (resto > 0) letras += '';
    return { letras, resto };
  }

  function Miles(num) {
    const divisor = 1000;
    const cientos = Math.floor(num / divisor);
    const resto = num - (cientos * divisor);
    let strMiles = Seccion(num, divisor, 'un mil', 'mil');
    let strCentenas = Centenas(resto);
    if (strMiles.letras === '') return strCentenas;
    return (strMiles.letras + ' ' + strCentenas).trim();
  }

  function Millones(num) {
    const divisor = 1000000;
    const cientos = Math.floor(num / divisor);
    const resto = num - (cientos * divisor);
    let strMillones = Seccion(num, divisor, 'un millón', 'millones');
    let strMiles = Miles(resto);
    if (strMillones.letras === '') return strMiles;
    return (strMillones.letras + ' ' + strMiles).trim();
  }

  let resultado = Millones(enteros);
  resultado = resultado.charAt(0).toUpperCase() + resultado.slice(1);
  return `${resultado} ${unitName} con ${decStr}/100`;
}

// HTML Escaping Helpers
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// -------------------------------------------------------------
// Dynamic Receipt Items Editor (Multi-item form)
// -------------------------------------------------------------
function renderReceiptItemsEditor() {
  const container = document.getElementById('receipt-items-editor-container');
  if (!container) return;

  if (!Array.isArray(receiptState.items) || receiptState.items.length === 0) {
    receiptState.items = [
      {
        id: Date.now(),
        concept: 'Abono Mensual de Mantenimiento y Hosting Web',
        conceptSub: 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
        period: 'Mes en curso',
        quantity: 1,
        unitPrice: 50000
      }
    ];
  }

  const isUsd = (receiptState.currency === 'USD $');
  const stepSmall = isUsd ? 5 : 5000;
  const stepBig = isUsd ? 10 : 10000;
  const labelSmall = isUsd ? '5' : '5k';
  const labelBig = isUsd ? '10' : '10k';
  const quickVals = isUsd ? [20, 30, 50, 100] : [30000, 40000, 50000, 100000, 130000];
  const fmtChip = (v) => window.ServiciosData?.formatShortPrice ? window.ServiciosData.formatShortPrice(v, isUsd) : `$${v}`;

  container.innerHTML = receiptState.items.map((item, index) => {
    const isOnlyOne = receiptState.items.length === 1;
    const itemSubtotal = (Math.max(1, parseFloat(item.quantity) || 1)) * (Number(item.unitPrice) || 0);

    return `
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 relative transition hover:border-slate-300 item-editor-card" data-item-id="${item.id}">
        <div class="flex items-center justify-between pb-1 border-b border-slate-200/70">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px]">${index + 1}</span>
            <span class="text-xs font-bold text-slate-800">Concepto / Servicio #${index + 1}</span>
          </div>
          ${!isOnlyOne ? `
            <button type="button" class="btn-remove-receipt-item text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded-lg transition" data-item-id="${item.id}" title="Eliminar este concepto">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          ` : `
            <span class="text-[10px] text-slate-400 italic">Ítem principal</span>
          `}
        </div>

        <div>
          <label class="block text-[11px] font-medium text-slate-600 mb-0.5">Descripción / Concepto Principal</label>
          <input type="text" class="item-input-concept w-full text-xs px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-800" data-item-id="${item.id}" value="${escapeHtmlAttr(item.concept || '')}" placeholder="Ej. Abono Mensual / Subida de Proyecto">
        </div>

        <div>
          <label class="block text-[11px] font-medium text-slate-600 mb-0.5">Detalle / Subtítulo (Opcional)</label>
          <input type="text" class="item-input-concept-sub w-full text-xs px-2.5 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-600" data-item-id="${item.id}" value="${escapeHtmlAttr(item.conceptSub || '')}" placeholder="Ej. Incluye soporte técnico, banners y actualizaciones...">
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
          <div>
            <label class="block text-[11px] font-medium text-slate-600 mb-0.5">Período / Detalle</label>
            <input type="text" class="item-input-period w-full text-xs px-2 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500" data-item-id="${item.id}" value="${escapeHtmlAttr(item.period || '')}" placeholder="Ej. Diciembre 2026">
          </div>
          <div>
            <label class="block text-[11px] font-medium text-slate-600 mb-0.5">Cantidad</label>
            <input type="number" min="1" step="1" class="item-input-qty w-full text-xs px-2 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono font-bold text-center" data-item-id="${item.id}" value="${item.quantity || 1}">
          </div>
          <div>
            <label class="block text-[11px] font-medium text-slate-600 mb-0.5">Monto (${receiptState.currency || '$'}) <span class="text-slate-400 font-normal">ej. 40k</span></label>
            <input type="text" inputmode="decimal" class="item-input-price quick-price-input w-full text-xs px-2 py-1.5 border border-slate-300 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono font-bold text-right" data-item-id="${item.id}" value="${Number(item.unitPrice) || 0}">
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-1.5">
          <div class="flex flex-wrap items-center gap-1">
            ${quickVals.map(v => `
              <button type="button" class="btn-receipt-price-set quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border ${(Number(item.unitPrice) || 0) === v ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'}" data-item-id="${item.id}" data-val="${v}">${fmtChip(v)}</button>
            `).join('')}
          </div>
          <div class="flex items-center gap-1">
            <button type="button" class="btn-receipt-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-600" data-item-id="${item.id}" data-delta="${-stepBig}">-${labelBig}</button>
            <button type="button" class="btn-receipt-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-600" data-item-id="${item.id}" data-delta="${-stepSmall}">-${labelSmall}</button>
            <button type="button" class="btn-receipt-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-emerald-50 hover:text-emerald-700 text-slate-700" data-item-id="${item.id}" data-delta="${stepSmall}">+${labelSmall}</button>
            <button type="button" class="btn-receipt-price-step quick-chip-btn px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 bg-white hover:bg-emerald-50 hover:text-emerald-700 text-slate-700" data-item-id="${item.id}" data-delta="${stepBig}">+${labelBig}</button>
          </div>
        </div>

        <div class="flex justify-between items-center pt-1 text-[11px] text-slate-500 border-t border-slate-200">
          <span>Subtotal de este ítem:</span>
          <span class="item-subtotal-display font-mono font-bold text-slate-800">${formatCurrency(itemSubtotal, receiptState.currency || '$')}</span>
        </div>
      </div>
    `;
  }).join('');

  attachReceiptItemsListeners();
}

function attachReceiptItemsListeners() {
  const container = document.getElementById('receipt-items-editor-container');
  if (!container) return;

  // Concepts
  container.querySelectorAll('.item-input-concept').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = e.target.dataset.itemId;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (item) {
        item.concept = e.target.value;
        renderReceipt();
      }
    });
  });

  // Concept Subs
  container.querySelectorAll('.item-input-concept-sub').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = e.target.dataset.itemId;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (item) {
        item.conceptSub = e.target.value;
        renderReceipt();
      }
    });
  });

  // Periods
  container.querySelectorAll('.item-input-period').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = e.target.dataset.itemId;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (item) {
        item.period = e.target.value;
        renderReceipt();
      }
    });
  });

  // Quantities
  container.querySelectorAll('.item-input-qty').forEach(input => {
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', (e) => {
      const id = e.target.dataset.itemId;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (item) {
        item.quantity = Math.max(1, parseFloat(e.target.value) || 1);
        renderReceipt();
        const card = container.querySelector(`.item-editor-card[data-item-id="${id}"]`);
        if (card) {
          const subEl = card.querySelector('.item-subtotal-display');
          if (subEl) subEl.textContent = formatCurrency((item.quantity * (Number(item.unitPrice) || 0)), receiptState.currency || '$');
        }
      }
    });
  });

  // Unit Prices (supports "40k" shorthand + auto-select)
  container.querySelectorAll('.item-input-price').forEach(input => {
    input.addEventListener('focus', () => input.select());
    const syncPrice = (normalize) => {
      const id = input.dataset.itemId;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (!item) return;
      const raw = input.value.trim();
      const parsed = window.ServiciosData?.parseQuickPrice
        ? window.ServiciosData.parseQuickPrice(raw)
        : (Number(raw) || 0);
      item.unitPrice = parsed;
      if (normalize || /^\d+([.,]\d+)?k$/i.test(raw)) {
        input.value = String(parsed);
      }
      renderReceipt();
      const card = container.querySelector(`.item-editor-card[data-item-id="${id}"]`);
      if (card) {
        const subEl = card.querySelector('.item-subtotal-display');
        if (subEl) subEl.textContent = formatCurrency(((Math.max(1, parseFloat(item.quantity) || 1)) * item.unitPrice), receiptState.currency || '$');
      }
    };
    input.addEventListener('input', () => syncPrice(false));
    input.addEventListener('blur', () => syncPrice(true));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        syncPrice(true);
        input.blur();
      }
    });
  });

  // Quick Price Steps (-10k, -5k, +5k, +10k)
  container.querySelectorAll('.btn-receipt-price-step').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.itemId;
      const delta = Number(btn.dataset.delta) || 0;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (!item) return;
      item.unitPrice = Math.max(0, (Number(item.unitPrice) || 0) + delta);
      renderReceiptItemsEditor();
      renderReceipt();
    });
  });

  // Quick Price Preset Pills ($30k, $40k, etc.)
  container.querySelectorAll('.btn-receipt-price-set').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.itemId;
      const val = Number(btn.dataset.val) || 0;
      const item = receiptState.items.find(it => String(it.id) === String(id));
      if (!item) return;
      item.unitPrice = val;
      renderReceiptItemsEditor();
      renderReceipt();
    });
  });

  // Remove Buttons
  container.querySelectorAll('.btn-remove-receipt-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.itemId;
      if (receiptState.items.length <= 1) {
        showToast('El recibo debe tener al menos un concepto', 'info');
        return;
      }
      receiptState.items = receiptState.items.filter(it => String(it.id) !== String(id));
      renderReceiptItemsEditor();
      renderReceipt();
      showToast('Concepto eliminado del recibo', 'info');
    });
  });
}

// -------------------------------------------------------------
// Rendering Live Preview
// -------------------------------------------------------------
function renderReceipt() {
  const currency = receiptState.currency || '$';
  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text !== undefined && text !== null ? text : '';
  };

  // Header Box
  setElText('receipt-view-issuer-trade', issuerState.trade);
  setElText('receipt-view-issuer-name', issuerState.name);
  setElText('receipt-view-issuer-location', (issuerState.location || '').toUpperCase());
  setElText('receipt-view-issuer-phone', 'TEL: ' + (issuerState.phone || '-'));
  setElText('receipt-view-issuer-dni', 'CUIT/DNI: ' + (issuerState.dni || '-'));
  setElText('receipt-view-issuer-web', issuerState.web || '');

  // Logo Preview
  const logoEl = document.getElementById('receipt-view-issuer-logo');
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

  // Receipt Number, Date & Due Date
  setElText('receipt-view-number', receiptState.number || getInitialReceiptNumber(receiptState.date));
  setElText('receipt-view-date', formatDate(receiptState.date));

  const isPending = receiptState.status === 'Falta pago';

  const dueDateRow = document.getElementById('receipt-view-due-date-row');
  if (dueDateRow) {
    if (isPending && receiptState.dueDate) {
      dueDateRow.classList.remove('hidden');
      setElText('receipt-view-due-date', formatDate(receiptState.dueDate));
    } else {
      dueDateRow.classList.add('hidden');
    }
  }

  // Stamp Badge
  const stampEl = document.getElementById('receipt-view-stamp');
  if (stampEl) {
    if (receiptState.includeStamp) {
      stampEl.classList.remove('hidden');
    } else {
      stampEl.classList.add('hidden');
    }
  }

  // Client Information
  const clientName = receiptState.client?.name ? receiptState.client.name.toUpperCase() : '______________________';
  const clientDni = receiptState.client?.dni || '-';
  const clientCity = receiptState.client?.city || '-';
  const clientPhone = receiptState.client?.phone || '-';
  const clientEmail = receiptState.client?.email || '-';

  setElText('receipt-view-client-name', clientName);
  setElText('receipt-view-client-dni', clientDni);
  setElText('receipt-view-client-city', clientCity);
  setElText('receipt-view-client-phone', clientPhone);
  setElText('receipt-view-client-email', clientEmail);

  // Render Dynamic Items Rows in Preview Table
  const tbody = document.getElementById('receipt-view-items-tbody');
  let subtotal = 0;

  if (tbody) {
    if (!receiptState.items || receiptState.items.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="p-4 text-center text-slate-400 italic">No hay conceptos cargados en este recibo.</td>
        </tr>
      `;
    } else {
      tbody.innerHTML = receiptState.items.map(item => {
        const qty = Math.max(1, parseFloat(item.quantity) || 1);
        const price = Number(item.unitPrice) || 0;
        const rowSub = qty * price;
        subtotal += rowSub;

        return `
          <tr>
            <td class="p-3 border-r border-black align-top">
              <p class="font-bold text-black text-xs leading-snug">${escapeHtml(item.concept || 'Servicio Web')}</p>
              ${item.conceptSub ? `<p class="text-[10.5px] text-slate-600 mt-0.5 leading-tight">${escapeHtml(item.conceptSub)}</p>` : ''}
            </td>
            <td class="p-3 border-r border-black align-top font-medium text-slate-800">
              ${escapeHtml(item.period || '-')}
            </td>
            <td class="p-3 border-r border-black text-center align-top font-mono font-bold text-slate-900">
              ${qty} ${qty === 1 ? 'mes/ud.' : 'meses/uds.'}
            </td>
            <td class="p-3 border-r border-black text-right align-top font-mono text-slate-900">
              ${formatCurrency(price, currency)}
            </td>
            <td class="p-3 text-right align-top font-mono font-bold text-black">
              ${formatCurrency(rowSub, currency)}
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // Update Totals and Counters
  const countText = `${(receiptState.items || []).length} ${(receiptState.items || []).length === 1 ? 'ítem' : 'ítems'}`;
  setElText('field-subtotal-display', formatCurrency(subtotal, currency));
  setElText('receipt-view-total-items-count', countText);
  setElText('receipt-view-total-months', countText);
  setElText('receipt-view-subtotal', formatCurrency(subtotal, currency));

  // ---------------------------------------------------------
  // DISCOUNT CALCULATION & VISIBILITY RULE (DIRECT MONETARY AMOUNT)
  // "y descuento que sea visible o no si en ese caso es 0 que no se vea"
  // "quiero que si aplico el desceutno sea en monto por ejemplo de tanta plata, si sale 110 que se descuenta 10 usd"
  // ---------------------------------------------------------
  updateDiscountCurrencySymbol();

  let discountAmount = 0;
  const rawDiscountVal = Number(receiptState.discountVal) || 0;

  if (receiptState.applyDiscount && rawDiscountVal > 0) {
    // Direct monetary amount subtracted from subtotal (e.g. 110 - 10 = 100)
    discountAmount = Math.min(subtotal, Math.max(0, rawDiscountVal));
  }

  const discountRow = document.getElementById('receipt-view-discount-row');
  const discountBadge = document.getElementById('receipt-view-discount-badge');
  const discountAmountEl = document.getElementById('receipt-view-discount-amount');

  if (discountRow) {
    // If discount is 0 or disabled, hide completely from the receipt
    if (discountAmount > 0 && receiptState.applyDiscount) {
      discountRow.classList.remove('hidden');
      discountRow.style.display = 'flex';
      if (discountBadge) {
        discountBadge.textContent = receiptState.discountReason
          ? `(${receiptState.discountReason})`
          : '';
      }
      if (discountAmountEl) {
        discountAmountEl.textContent = `- ${formatCurrency(discountAmount, currency)}`;
      }
    } else {
      discountRow.classList.add('hidden');
      discountRow.style.display = 'none';
    }
  }

  // Final Totals & Payment Status Breakdown
  const netTotal = Math.max(0, subtotal - discountAmount);
  const rawPaidAmt = isPending ? Math.max(0, Number(receiptState.paidAmount) || 0) : netTotal;
  const paidAmt = isPending ? Math.min(netTotal, rawPaidAmt) : netTotal;
  const pendingBalance = isPending ? Math.max(0, netTotal - paidAmt) : 0;
  const isPartial = isPending && paidAmt > 0;

  // Header Title, Subtitle & Stamp Badge according to status
  const stampBadge = document.getElementById('receipt-view-stamp-badge');
  if (!isPending) {
    setElText('receipt-view-doc-title', 'RECIBO DE PAGO');
    setElText('receipt-view-doc-subtitle', 'COMPROBANTE DE COBRO');
    setElText('receipt-view-client-label', 'Recibí(mos) de:');
    if (stampBadge) {
      stampBadge.className = 'inline-block px-2.5 py-0.5 rounded text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border-2 border-emerald-600';
      stampBadge.textContent = '✓ COBRADO / PAGADO';
    }
  } else if (isPartial) {
    setElText('receipt-view-doc-title', 'RECIBO DE PAGO PARCIAL');
    setElText('receipt-view-doc-subtitle', 'COMPROBANTE CON SALDO PENDIENTE');
    setElText('receipt-view-client-label', 'Recibí(mos) de:');
    if (stampBadge) {
      stampBadge.className = 'inline-block px-2.5 py-0.5 rounded text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border-2 border-amber-600';
      stampBadge.textContent = '⚠ PAGO PARCIAL • FALTA SALDO';
    }
  } else {
    setElText('receipt-view-doc-title', 'RECIBO — FALTA PAGO');
    setElText('receipt-view-doc-subtitle', 'COMPROBANTE PENDIENTE DE PAGO');
    setElText('receipt-view-client-label', 'Cliente / Destinatario:');
    if (stampBadge) {
      stampBadge.className = 'inline-block px-2.5 py-0.5 rounded text-[11px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border-2 border-rose-600';
      stampBadge.textContent = '⏳ FALTA PAGO / PENDIENTE';
    }
  }

  // Partial payment rows (Total del Servicio + Abonado / Seña)
  const totalServiceRow = document.getElementById('receipt-view-total-service-row');
  const paidRow = document.getElementById('receipt-view-paid-row');
  const totalRow = document.getElementById('receipt-view-total-row');
  const totalLabelEl = document.getElementById('receipt-view-total-label');

  if (totalServiceRow) {
    if (isPartial) {
      totalServiceRow.classList.remove('hidden');
      totalServiceRow.style.display = 'flex';
      setElText('receipt-view-total-service', formatCurrency(netTotal, currency));
    } else {
      totalServiceRow.classList.add('hidden');
      totalServiceRow.style.display = 'none';
    }
  }

  if (paidRow) {
    if (isPartial) {
      paidRow.classList.remove('hidden');
      paidRow.style.display = 'flex';
      setElText('receipt-view-paid-amount', `- ${formatCurrency(paidAmt, currency)}`);
    } else {
      paidRow.classList.add('hidden');
      paidRow.style.display = 'none';
    }
  }

  const displayFinalAmount = isPending ? pendingBalance : netTotal;
  setElText('receipt-view-total', formatCurrency(displayFinalAmount, currency));

  if (totalRow && totalLabelEl) {
    if (!isPending) {
      totalRow.className = 'flex justify-between p-2.5 bg-black text-white text-sm font-black';
      totalLabelEl.textContent = 'TOTAL PAGADO:';
    } else if (isPartial) {
      totalRow.className = pendingBalance > 0
        ? 'flex justify-between p-2.5 bg-rose-700 text-white text-sm font-black'
        : 'flex justify-between p-2.5 bg-black text-white text-sm font-black';
      totalLabelEl.textContent = 'SALDO PENDIENTE:';
    } else {
      totalRow.className = 'flex justify-between p-2.5 bg-rose-700 text-white text-sm font-black';
      totalLabelEl.textContent = 'FALTA PAGAR:';
    }
  }

  // Words Total ("Son: ..." / "Falta abonar: ...")
  const wordsBox = document.getElementById('receipt-view-words-box');
  if (wordsBox) {
    if (receiptState.includeWords) {
      wordsBox.classList.remove('hidden');
      setElText(
        'receipt-view-words-prefix',
        !isPending ? 'Son:' : (isPartial ? 'Saldo pendiente:' : 'Falta abonar:')
      );
      setElText('receipt-view-words', numeroALetras(displayFinalAmount, currency));
    } else {
      wordsBox.classList.add('hidden');
    }
  }

  // Payment Method, Status Label & Alias
  setElText('receipt-view-payment-method', receiptState.paymentMethod || 'Transferencia Bancaria');
  setElText(
    'receipt-view-transaction-ref',
    receiptState.transactionRef || (isPending ? (isPartial ? 'Pago parcial' : 'Pendiente') : '-')
  );

  const paymentHeadingEl = document.getElementById('receipt-view-payment-heading');
  const paymentDotEl = document.getElementById('receipt-view-payment-dot');
  const statusLabelEl = document.getElementById('receipt-view-status-label');

  if (paymentHeadingEl) {
    paymentHeadingEl.textContent = !isPending
      ? 'Forma de Pago:'
      : (isPartial ? 'Forma de Pago / Medio Habilitado:' : 'Medio de Pago Habilitado:');
  }
  if (paymentDotEl) {
    paymentDotEl.className = !isPending
      ? 'inline-block w-2 h-2 rounded-full bg-emerald-500'
      : (isPartial ? 'inline-block w-2 h-2 rounded-full bg-amber-500' : 'inline-block w-2 h-2 rounded-full bg-rose-500');
  }
  if (statusLabelEl) {
    if (!isPending) {
      statusLabelEl.className = 'text-[10px] text-emerald-700 font-bold uppercase';
      statusLabelEl.textContent = 'Estado: Cancelado / Al Día';
    } else if (isPartial) {
      statusLabelEl.className = 'text-[10px] text-amber-700 font-bold uppercase';
      statusLabelEl.textContent = 'Estado: Pago Parcial • Falta Saldo';
    } else {
      statusLabelEl.className = 'text-[10px] text-rose-700 font-bold uppercase';
      statusLabelEl.textContent = 'Estado: Falta Pago (Pendiente)';
    }
  }
  
  const aliasVal = issuerState.alias || 'chavow5.bna';
  const bankVal = issuerState.bank || 'Banco Nacion Argentina';
  setElText('receipt-view-alias', aliasVal);
  setElText('receipt-view-bank', bankVal);

  const aliasBox = document.getElementById('receipt-view-alias-box');
  if (aliasBox) {
    if (receiptState.paymentMethod?.toLowerCase().includes('efectivo')) {
      aliasBox.classList.add('hidden');
    } else {
      aliasBox.classList.remove('hidden');
    }
  }

  // Notes Box
  const notesBox = document.getElementById('receipt-view-notes-box');
  const notesText = document.getElementById('receipt-view-notes');
  if (notesBox && notesText) {
    if (receiptState.notes && receiptState.notes.trim()) {
      notesBox.classList.remove('hidden');
      notesText.textContent = receiptState.notes;
    } else {
      notesBox.classList.add('hidden');
    }
  }

  // Signatures Box (Solo Emisor)
  const sigBox = document.getElementById('receipt-view-signatures-box');
  if (sigBox) {
    if (receiptState.includeSignatures) {
      sigBox.classList.remove('hidden');
      setElText('receipt-view-sig-dev-name', (issuerState.name || 'DAVID RAMIREZ').toUpperCase());
      setElText('receipt-view-sig-dev-dni', issuerState.dni || '43416310');
      setElText(
        'receipt-view-sig-role',
        !isPending
          ? 'FIRMA DEL EMISOR / RECIBÍ CONFORME'
          : (isPartial ? 'FIRMA DEL EMISOR / RECIBÍ PAGO PARCIAL' : 'FIRMA DEL EMISOR (PENDIENTE DE COBRO)')
      );
    } else {
      sigBox.classList.add('hidden');
    }
  }

  // Update mobile bottom bar total
  const mobileBarLabel = document.getElementById('mobile-bar-label');
  const mobileBarTotal = document.getElementById('mobile-bar-total');
  if (mobileBarLabel) {
    mobileBarLabel.textContent = !isPending
      ? 'Total Pagado'
      : (isPartial ? 'Saldo Pendiente' : 'Falta Pagar');
  }
  if (mobileBarTotal) {
    mobileBarTotal.textContent = formatCurrency(displayFinalAmount, currency);
    mobileBarTotal.className = isPending
      ? 'text-sm font-black font-mono text-rose-600'
      : 'text-sm font-black font-mono text-emerald-700';
  }

  autoSaveDraft();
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
      tabEditor.className = 'flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm transition text-center flex items-center justify-center gap-1.5';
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
      tabPreview.className = 'flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm transition text-center flex items-center justify-center gap-1.5';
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
      btnFit.className = 'px-2 py-1 rounded text-[11px] font-bold bg-emerald-100 text-emerald-700 transition';
    }
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
  } else if (previewZoomMode === '100') {
    previewZoomLevel = 1.0;
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-bold bg-emerald-100 text-emerald-700 transition';
    }
    if (btnFit) {
      btnFit.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
  }

  scaler.style.transform = `scale(${previewZoomLevel})`;

  const scaledHeight = sheetHeight * previewZoomLevel;
  scaler.style.height = `${scaledHeight}px`;

  if (previewZoomLevel < 1.0) {
    const scaledWidth = sheetWidth * previewZoomLevel;
    scaler.style.width = `${scaledWidth}px`;
    wrapper.classList.remove('overflow-x-auto');
    scaler.style.transformOrigin = 'top center';
  } else if (previewZoomLevel > 1.0) {
    const scaledWidth = sheetWidth * previewZoomLevel;
    scaler.style.width = `${scaledWidth}px`;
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
  // Mobile Tab Switching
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
  if (btnMobileSaveShortcut) btnMobileSaveShortcut.addEventListener('click', saveCurrentReceipt);
  if (btnPrintMobileView) btnPrintMobileView.addEventListener('click', triggerPrint);

  // Zoom & Scale Controls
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

  // Toggle Issuer Section
  const toggleIssuer = document.getElementById('toggle-issuer-section');
  const issuerContent = document.getElementById('issuer-content');
  const issuerArrow = document.getElementById('issuer-arrow');
  if (toggleIssuer && issuerContent) {
    toggleIssuer.addEventListener('click', () => {
      issuerContent.classList.toggle('hidden');
      if (issuerArrow) {
        issuerArrow.classList.toggle('rotate-180');
      }
    });
  }

  // Logo file upload
  const inputLogo = document.getElementById('input-logo-file');
  if (inputLogo) {
    inputLogo.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          issuerState.logo = evt.target.result;
          renderReceipt();
          showToast('Logo cargado correctamente', 'success');
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Checkbox Invert Logo
  const checkInvert = document.getElementById('check-invert-logo');
  if (checkInvert) {
    checkInvert.addEventListener('change', (e) => {
      issuerState.invertLogo = e.target.checked;
      renderReceipt();
    });
  }

  // Issuer Inputs Live Update
  ['input-issuer-trade', 'input-issuer-name', 'input-dev-dni', 'input-issuer-phone', 'input-dev-city', 'input-dev-alias', 'input-issuer-web'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      issuerState.trade = document.getElementById('input-issuer-trade')?.value || '';
      issuerState.name = document.getElementById('input-issuer-name')?.value || '';
      issuerState.dni = document.getElementById('input-dev-dni')?.value || '';
      issuerState.phone = document.getElementById('input-issuer-phone')?.value || '';
      issuerState.city = document.getElementById('input-dev-city')?.value || '';
      issuerState.alias = document.getElementById('input-dev-alias')?.value || '';
      issuerState.web = document.getElementById('input-issuer-web')?.value || '';
      renderReceipt();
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
  const selCurrency = document.getElementById('select-receipt-currency');
  if (selCurrency) {
    selCurrency.addEventListener('change', (e) => {
      receiptState.currency = e.target.value;
      renderReceipt();
    });
  }

  // Client Inputs
  ['input-client-name', 'input-client-dni', 'input-client-phone', 'input-client-email', 'input-client-city'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const key = id.replace('input-client-', '');
      receiptState.client[key] = el.value;
      localStorage.setItem(STORAGE_KEYS.LAST_CLIENT, JSON.stringify(receiptState.client));
      renderReceipt();
    });
  });

  // Add Receipt Item Button
  const btnAddItem = document.getElementById('btn-add-receipt-item');
  if (btnAddItem) {
    btnAddItem.addEventListener('click', () => {
      if (!Array.isArray(receiptState.items)) receiptState.items = [];
      receiptState.items.push({
        id: Date.now(),
        concept: 'Servicio Web Adicional',
        conceptSub: '',
        period: 'Mes en curso',
        quantity: 1,
        unitPrice: 0
      });
      renderReceiptItemsEditor();
      renderReceipt();
      showToast('Nuevo concepto agregado al recibo', 'success');

      // Scroll smoothly into view
      const container = document.getElementById('receipt-items-editor-container');
      if (container && container.lastElementChild) {
        container.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // Receipt Global Inputs
  const receiptInputs = [
    { id: 'input-receipt-number', key: 'number' },
    { id: 'input-receipt-date', key: 'date' },
    { id: 'input-receipt-due-date', key: 'dueDate' },
    { id: 'input-paid-amount', key: 'paidAmount', isNum: true },
    { id: 'input-discount-val', key: 'discountVal', isNum: true },
    { id: 'input-discount-reason', key: 'discountReason' },
    { id: 'input-transaction-ref', key: 'transactionRef' },
    { id: 'input-receipt-notes', key: 'notes' }
  ];

  // Payment Status Toggle Buttons (Cobrado vs Falta pago)
  const btnCobrado = document.getElementById('btn-status-cobrado');
  const btnFaltaPago = document.getElementById('btn-status-falta-pago');
  if (btnCobrado) btnCobrado.addEventListener('click', () => setReceiptPaymentStatus('Cobrado'));
  if (btnFaltaPago) btnFaltaPago.addEventListener('click', () => setReceiptPaymentStatus('Falta pago'));

  receiptInputs.forEach(({ id, key, isNum }) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        receiptState[key] = isNum ? (Number(el.value) || 0) : el.value;
        renderReceipt();
      });
    }
  });

  // Payment Method Select
  const selPayMethod = document.getElementById('select-payment-method');
  if (selPayMethod) {
    selPayMethod.addEventListener('change', (e) => {
      receiptState.paymentMethod = e.target.value;
      renderReceipt();
    });
  }

  // Discount Toggle
  const checkDiscount = document.getElementById('check-apply-discount');
  const boxDiscount = document.getElementById('box-discount-inputs');

  if (checkDiscount) {
    checkDiscount.addEventListener('change', (e) => {
      receiptState.applyDiscount = e.target.checked;
      if (boxDiscount) {
        if (e.target.checked) boxDiscount.classList.remove('hidden');
        else boxDiscount.classList.add('hidden');
      }
      renderReceipt();
      autoSaveDraft();
    });
  }

  // Formatting Options Checkboxes
  const checkWords = document.getElementById('check-include-words-total');
  if (checkWords) {
    checkWords.addEventListener('change', (e) => {
      receiptState.includeWords = e.target.checked;
      renderReceipt();
    });
  }

  const checkStamp = document.getElementById('check-include-paid-stamp');
  if (checkStamp) {
    checkStamp.addEventListener('change', (e) => {
      receiptState.includeStamp = e.target.checked;
      renderReceipt();
    });
  }

  const checkSig = document.getElementById('check-include-signatures');
  if (checkSig) {
    checkSig.addEventListener('change', (e) => {
      receiptState.includeSignatures = e.target.checked;
      renderReceipt();
    });
  }

  // Presets (Intelligent append or replace)
  window.applyReceiptPreset = function(presetKey) {
    const preset = RECEIPT_PRESETS[presetKey];
    if (!preset) return;

    if (!Array.isArray(receiptState.items)) {
      receiptState.items = [];
    }

    const liveSrv = preset.serviceId && window.ServiciosData?.getById
      ? window.ServiciosData.getById(preset.serviceId)
      : null;
    const isCurrUsd = (receiptState.currency === 'USD $') && presetKey !== 'hosting-ssl';
    let resolvedAmount = preset.monthlyAmount || 0;
    if (liveSrv && preset.priceField) {
      const field = isCurrUsd ? `${preset.priceField}Usd` : preset.priceField;
      if (Number(liveSrv[field]) > 0) resolvedAmount = Number(liveSrv[field]);
    }

    const newItem = {
      id: Date.now(),
      concept: preset.concept,
      conceptSub: preset.conceptSub,
      period: preset.period,
      quantity: preset.monthsCount || 1,
      unitPrice: resolvedAmount
    };

    // If there is only 1 item and its description is default or empty, replace it; otherwise append
    const isFirstEmptyOrDefault = receiptState.items.length === 1 && (
      !receiptState.items[0].concept || 
      receiptState.items[0].concept === 'Abono Mensual de Mantenimiento y Hosting Web' ||
      receiptState.items[0].concept === 'Servicio Web Adicional' ||
      receiptState.items[0].unitPrice === 0 ||
      receiptState.items[0].unitPrice === 50000
    );

    if (isFirstEmptyOrDefault) {
      receiptState.items = [newItem];
    } else {
      receiptState.items.push(newItem);
    }

    // Set currency if specified by preset (e.g. Hosting 20 USD)
    if (preset.currency && (presetKey === 'hosting-ssl' || receiptState.items.length === 1)) {
      receiptState.currency = preset.currency;
      const selCurr = document.getElementById('select-receipt-currency');
      if (selCurr) selCurr.value = preset.currency;
    }

    if (preset.applyDiscount) {
      receiptState.applyDiscount = true;
      receiptState.discountVal = preset.discountVal || 0;
      if (preset.discountReason) receiptState.discountReason = preset.discountReason;

      const checkDisc = document.getElementById('check-apply-discount');
      if (checkDisc) checkDisc.checked = true;
      const boxDisc = document.getElementById('box-discount-inputs');
      if (boxDisc) boxDisc.classList.remove('hidden');
      const inputDiscVal = document.getElementById('input-discount-val');
      if (inputDiscVal) inputDiscVal.value = receiptState.discountVal;
      const inputDiscReason = document.getElementById('input-discount-reason');
      if (inputDiscReason) inputDiscReason.value = receiptState.discountReason || '';
    }

    updateDiscountCurrencySymbol();
    renderReceiptItemsEditor();
    renderReceipt();
    showToast(`Concepto "${preset.concept}" agregado al recibo`, 'success');
  };

  document.querySelectorAll('.btn-preset-receipt').forEach(btn => {
    btn.addEventListener('click', () => {
      applyReceiptPreset(btn.dataset.preset);
    });
  });

  // Top Buttons
  const btnNew = document.getElementById('btn-new-receipt');
  if (btnNew) btnNew.addEventListener('click', createNewReceipt);

  const btnSave = document.getElementById('btn-save-receipt');
  if (btnSave) btnSave.addEventListener('click', saveCurrentReceipt);

  const btnPrint = document.getElementById('btn-print');
  if (btnPrint) btnPrint.addEventListener('click', triggerPrint);

  const btnPrintSec = document.getElementById('btn-print-secondary');
  if (btnPrintSec) btnPrintSec.addEventListener('click', triggerPrint);

  // History Modal
  const btnOpenHistory = document.getElementById('btn-open-history');
  if (btnOpenHistory) btnOpenHistory.addEventListener('click', openHistoryModal);

  const btnCloseHistory = document.getElementById('btn-close-history');
  if (btnCloseHistory) btnCloseHistory.addEventListener('click', closeHistoryModal);

  const btnUnlock = document.getElementById('btn-unlock-history');
  if (btnUnlock) btnUnlock.addEventListener('click', unlockHistoryWithPin);

  const inputPin = document.getElementById('input-security-pin');
  if (inputPin) {
    inputPin.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') unlockHistoryWithPin();
    });
  }

  const btnClearHistory = document.getElementById('btn-clear-history');
  if (btnClearHistory) {
    btnClearHistory.addEventListener('click', () => {
      if (confirm('¿Seguro que deseás vaciar todo el historial de recibos? Esta acción no se puede deshacer.')) {
        localStorage.removeItem(STORAGE_KEYS.RECEIPTS_HISTORY);
        renderHistoryList();
        updateHistoryBadge();
        showToast('Historial de recibos vaciado', 'info');
      }
    });
  }
}

// -------------------------------------------------------------
// Actions & History Management
// -------------------------------------------------------------
function autoSaveDraft() {
  localStorage.setItem(STORAGE_KEYS.CURRENT_RECEIPT, JSON.stringify(receiptState));
}

function createNewReceipt() {
  if (confirm('¿Deseás crear un nuevo recibo en blanco? Se generará un nuevo número correlativo.')) {
    const todayLocal = getReceiptTodayLocal();
    if (window.DocNumbering && receiptState.number) {
      window.DocNumbering.commitUsedNumber('recibo', receiptState.number, receiptState.date || todayLocal);
    }
    const nextNum = getNextReceiptNumber(todayLocal);
    receiptState = {
      ...DEFAULT_RECEIPT,
      id: 'rec_' + Date.now(),
      number: nextNum,
      date: todayLocal,
      _loadedFromHistory: false,
      client: { ...receiptState.client },
      items: [
        {
          id: Date.now(),
          concept: 'Abono Mensual de Mantenimiento y Hosting Web',
          conceptSub: 'Incluye hosting cloud, certificado SSL (20 USD), mantenimiento y soporte técnico.',
          period: 'Mes en curso',
          quantity: 1,
          unitPrice: 50000
        }
      ]
    };
    autoSaveDraft();
    loadSavedReceipt();
    renderReceipt();
    showToast(`Nuevo recibo ${nextNum} iniciado`, 'success');
  }
}

function getNextReceiptNumber(dateYmd) {
  const histNums = getSavedReceipts().map(r => r.number);
  if (receiptState?.number) histNums.push(receiptState.number);
  if (window.DocNumbering) {
    return window.DocNumbering.getNextNumber('recibo', dateYmd || getReceiptTodayLocal(), histNums);
  }
  const m = String(new Date().getMonth() + 1).padStart(2, '0');
  return `${m}-100`;
}

function getSavedReceipts() {
  const data = localStorage.getItem(STORAGE_KEYS.RECEIPTS_HISTORY);
  if (!data) return [];
  try {
    return JSON.parse(data) || [];
  } catch (e) {
    return [];
  }
}

function saveCurrentReceipt() {
  const history = getSavedReceipts();
  const existingIdx = history.findIndex(r => r.id === receiptState.id || r.number === receiptState.number);

  const toSave = {
    ...receiptState,
    savedAt: new Date().toISOString(),
    totalCalculated: calculateTotal(receiptState)
  };

  if (existingIdx >= 0) {
    history[existingIdx] = toSave;
    showToast(`Recibo ${receiptState.number} actualizado en el historial`, 'success');
  } else {
    history.unshift(toSave);
    showToast(`Recibo ${receiptState.number} guardado en el historial`, 'success');
  }

  localStorage.setItem(STORAGE_KEYS.RECEIPTS_HISTORY, JSON.stringify(history));
  if (window.DocNumbering && receiptState.number) {
    window.DocNumbering.commitUsedNumber('recibo', receiptState.number, receiptState.date);
  }
  updateHistoryBadge();
  if (isHistoryUnlocked) renderHistoryList();
}

function calculateTotal(state) {
  let subtotal = 0;
  if (Array.isArray(state.items) && state.items.length > 0) {
    subtotal = state.items.reduce((sum, it) => {
      const qty = Math.max(1, parseFloat(it.quantity) || 1);
      const price = Number(it.unitPrice) || 0;
      return sum + (qty * price);
    }, 0);
  } else {
    const months = Math.max(1, parseInt(state.monthsCount, 10) || 1);
    subtotal = months * (Number(state.monthlyAmount) || 0);
  }
  let discount = 0;
  if (state.applyDiscount && Number(state.discountVal) > 0) {
    discount = Math.min(subtotal, Math.max(0, Number(state.discountVal) || 0));
  }
  return Math.max(0, subtotal - discount);
}

function updateHistoryBadge() {
  const history = getSavedReceipts();
  const badge = document.getElementById('history-badge');
  if (badge) {
    badge.textContent = history.length;
  }
}

function openHistoryModal() {
  const modal = document.getElementById('modal-history');
  if (!modal) return;
  modal.classList.remove('hidden');

  const pinContainer = document.getElementById('history-pin-container');
  const listContainer = document.getElementById('history-list-container');
  const pinInput = document.getElementById('input-security-pin');

  if (isHistoryUnlocked) {
    if (pinContainer) pinContainer.classList.add('hidden');
    if (listContainer) listContainer.classList.remove('hidden');
    renderHistoryList();
  } else {
    if (pinContainer) pinContainer.classList.remove('hidden');
    if (listContainer) listContainer.classList.add('hidden');
    if (pinInput) {
      pinInput.value = '';
      setTimeout(() => pinInput.focus(), 100);
    }
  }
}

function closeHistoryModal() {
  const modal = document.getElementById('modal-history');
  if (modal) modal.classList.add('hidden');
}

function unlockHistoryWithPin() {
  const pinInput = document.getElementById('input-security-pin');
  const errorMsg = document.getElementById('pin-error-msg');
  const savedPin = localStorage.getItem(STORAGE_KEYS.PIN) || '1234';

  if (pinInput && pinInput.value.trim() === savedPin) {
    isHistoryUnlocked = true;
    if (errorMsg) errorMsg.classList.add('hidden');
    const pinContainer = document.getElementById('history-pin-container');
    const listContainer = document.getElementById('history-list-container');
    if (pinContainer) pinContainer.classList.add('hidden');
    if (listContainer) listContainer.classList.remove('hidden');
    renderHistoryList();
    showToast('Historial desbloqueado correctamente', 'success');
  } else {
    if (errorMsg) errorMsg.classList.remove('hidden');
    if (pinInput) {
      pinInput.value = '';
      pinInput.focus();
    }
  }
}

function renderHistoryList() {
  const history = getSavedReceipts();
  const listEl = document.getElementById('history-items-list');
  const countLabel = document.getElementById('history-count-label');

  if (countLabel) countLabel.textContent = `${history.length} recibos guardados`;
  if (!listEl) return;

  if (history.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-10 text-slate-400">
        <svg class="w-10 h-10 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"/></svg>
        <p class="text-xs font-semibold">No hay recibos guardados aún.</p>
        <p class="text-[11px] text-slate-500 mt-0.5">Emití y guardá tu primer comprobante de cobro.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = history.map(item => {
    const total = calculateTotal(item);
    const curr = item.currency || '$';
    const isPending = item.status === 'Falta pago';
    const paidAmt = isPending ? Math.min(total, Math.max(0, Number(item.paidAmount) || 0)) : total;
    const pendingAmt = isPending ? Math.max(0, total - paidAmt) : 0;
    const hasItems = Array.isArray(item.items) && item.items.length > 0;
    const firstItem = hasItems ? item.items[0] : { concept: item.concept, period: item.period };
    const itemsCount = hasItems ? item.items.length : 1;
    const itemsDesc = itemsCount > 1
      ? `${escapeHtml(firstItem.concept || 'Servicio')} <span class="text-emerald-700 font-semibold">(+${itemsCount - 1} concepto${itemsCount > 2 ? 's' : ''})</span>`
      : `${escapeHtml(firstItem.concept || 'Servicio')} • <span class="font-semibold">${escapeHtml(firstItem.period || 'Período')}</span>`;

    const statusBadgeHtml = isPending
      ? (paidAmt > 0
          ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">⚠ Falta saldo</span>`
          : `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">⏳ Falta pago</span>`)
      : `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-200">✓ Cobrado</span>`;

    const amountDisplay = isPending
      ? `<div class="text-right leading-tight">
           <span class="font-mono font-black text-sm text-rose-700">${formatCurrency(pendingAmt, curr)}</span>
           <p class="text-[10px] text-slate-400 font-mono">${paidAmt > 0 ? `de ${formatCurrency(total, curr)}` : 'Pendiente'}</p>
         </div>`
      : `<span class="font-mono font-black text-sm text-black">${formatCurrency(total, curr)}</span>`;

    return `
      <div class="bg-white border ${isPending ? 'border-rose-200 hover:border-rose-300' : 'border-slate-200 hover:border-emerald-300'} rounded-xl p-3 flex items-center justify-between gap-3 shadow-sm transition">
        <div class="min-w-0 flex-1">
          <div class="flex items-center flex-wrap gap-1.5">
            <span class="font-mono font-bold text-xs text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">${escapeHtml(item.number || 'REC')}</span>
            <span class="text-xs font-bold text-slate-800 truncate">${escapeHtml(item.client?.name || 'Cliente sin nombre')}</span>
            ${statusBadgeHtml}
            <span class="text-[10px] text-slate-400 font-mono">${formatDate(item.date)}</span>
          </div>
          <p class="text-[11px] text-slate-600 truncate mt-0.5">
            ${itemsDesc}
          </p>
        </div>
        <div class="flex items-center gap-3 flex-shrink-0">
          ${amountDisplay}
          <div class="flex items-center gap-1">
            <button type="button" class="btn-load-receipt p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition" data-id="${escapeHtmlAttr(item.id)}" title="Cargar este recibo en el editor">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            </button>
            <button type="button" class="btn-delete-receipt p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" data-id="${escapeHtmlAttr(item.id)}" title="Eliminar recibo">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Bind Load / Delete
  listEl.querySelectorAll('.btn-load-receipt').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const found = history.find(r => r.id === id);
      if (found) {
        receiptState = JSON.parse(JSON.stringify(found));
        receiptState._loadedFromHistory = true;
        autoSaveDraft();
        loadSavedReceipt();
        renderReceipt();
        closeHistoryModal();
        showToast(`Recibo ${found.number} cargado en el editor`, 'info');
      }
    });
  });

  listEl.querySelectorAll('.btn-delete-receipt').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (confirm('¿Eliminar este recibo del historial?')) {
        const updated = history.filter(r => r.id !== id);
        localStorage.setItem(STORAGE_KEYS.RECEIPTS_HISTORY, JSON.stringify(updated));
        renderHistoryList();
        updateHistoryBadge();
        showToast('Recibo eliminado', 'info');
      }
    });
  });
}

function triggerPrint() {
  window.print();
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const colors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-slate-900 text-white'
  };

  toast.className = `${colors[type] || colors.info} px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 pointer-events-auto transform transition-all duration-200 translate-y-2 opacity-0`;
  toast.innerHTML = `
    <span>${message}</span>
  `;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 250);
  }, 2800);
}
