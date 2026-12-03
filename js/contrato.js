/**
 * Contrato de Servicios Web - David Ramirez
 * Generador de Contrato de Servicios Web para Freelance
 * Formato y cláusulas según requerimientos específicos
 */

// Storage Keys
const STORAGE_KEYS = {
  ISSUER: 'budget_issuer_profile_v1',
  CONTRACTS_HISTORY: 'budget_history_contracts_v1',
  PIN: 'budget_security_pin_v1',
  CURRENT_CONTRACT: 'budget_current_contract_draft_v1',
  LAST_CLIENT: 'budget_last_client_v1'
};

// Default Issuer Profile (El Desarrollador - David Ramirez)
const DEFAULT_ISSUER = {
  trade: 'CHAVO',
  name: 'David Ramirez',
  subtitle: 'Web Developer',
  phone: '+54 9 3804 201334',
  web: 'https://davidramirezweb.vercel.app/',
  location: 'La Rioja, Argentina',
  city: 'La Rioja',
  dni: '43416310',
  alias: 'chavow5.bna',
  bank: 'Banco Nacion Argentina',
  logo: 'assets/logo.png',
  invertLogo: true
};

function getContractTodayLocal() {
  if (window.DocNumbering) return window.DocNumbering.getLocalTodayYmd();
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getInitialContractNumber(dateYmd) {
  const histNums = getSavedContracts().map(c => c.number);
  if (window.DocNumbering) {
    return window.DocNumbering.getNextNumber('contrato', dateYmd || getContractTodayLocal(), histNums);
  }
  const m = String(new Date().getMonth() + 1).padStart(2, '0');
  return `${m}-100`;
}

// Default Contract Template
const DEFAULT_CONTRACT = {
  id: 'contract_' + Date.now(),
  number: getInitialContractNumber(),
  date: getContractTodayLocal(),
  city: 'La Rioja',
  currency: '$',
  projectUrl: 'Sitio Web Comercial',
  monthlyFee: 45000,
  priceDetail: '',
  payDay: 10,
  alias: 'chavow5.bna',
  priceNoticeDays: 15,
  gracePeriod: '1 mes',
  cancelDays: 30,
  buyoutMonths: 3,
  includeSignatures: true,
  signatureMode: 'both', // 'dev' (solo emisor/desarrollador) | 'both' (ambos)
  client: {
    name: '',
    dni: '',
    phone: '',
    email: '',
    city: ''
  },
  pageMargins: 'compact', // 14mm sup/inf, 18mm lat para garantizar 1 sola hoja A4
  fontSize: '10pt',
  lineHeight: '1.32',
  status: 'Vigente'
};

// Quick Presets matching David Ramirez's Services Catalog
const CONTRACT_PRESETS = {
  'landing-page': {
    projectUrl: 'Landing Page Comercial',
    monthlyFee: 35000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'catalogo-digital': {
    projectUrl: 'Catálogo Digital Web Interactivo',
    monthlyFee: 45000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'ecommerce-whatsapp': {
    projectUrl: 'Ecommerce con Pedidos por WhatsApp',
    monthlyFee: 50000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'ecommerce-tiendanube': {
    projectUrl: 'Tienda Nube Administrada • Mantenimiento y Soporte',
    monthlyFee: 40000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'software-personalizado': {
    projectUrl: 'Software Personalizado / Aplicación Web',
    monthlyFee: 75000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'excel-formulas': {
    projectUrl: 'Planilla Excel Personalizada con Fórmulas y Automatización',
    monthlyFee: 40000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 1
  },
  'hosting-ssl': {
    projectUrl: 'Hosting Cloud Administrado y Certificado SSL Oficial (20 USD)',
    monthlyFee: 20,
    currency: 'USD $',
    payDay: 5,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 15,
    buyoutMonths: 1
  },
  // Legacy aliases
  'mantenimiento': {
    projectUrl: 'Sitio Web Comercial • Desarrollo y Mantenimiento Web',
    monthlyFee: 45000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'mantenimiento-horas': {
    projectUrl: 'Plataforma Web Integral • Mantenimiento y Nuevas Funciones',
    monthlyFee: 85000,
    currency: '$',
    payDay: 10,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'abono-usd': {
    projectUrl: 'Web Application & Cloud Retainer',
    monthlyFee: 150,
    currency: 'USD $',
    payDay: 5,
    priceNoticeDays: 30,
    gracePeriod: '1 mes',
    cancelDays: 30,
    buyoutMonths: 3
  },
  'hosting': {
    projectUrl: 'Hosting Cloud Administrado y Certificado SSL (20 USD)',
    monthlyFee: 20,
    currency: 'USD $',
    payDay: 5,
    priceNoticeDays: 15,
    gracePeriod: '1 mes',
    cancelDays: 15,
    buyoutMonths: 1
  }
};

// App State
let issuerState = { ...DEFAULT_ISSUER };
let contractState = { ...DEFAULT_CONTRACT };
let isHistoryUnlocked = false;

// -------------------------------------------------------------
// Initialization
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  loadSavedIssuer();
  loadSavedContract();
  setupEventListeners();

  // URL param preloading from servicios.html
  const urlParams = new URLSearchParams(window.location.search);
  const sParam = urlParams.get('service');
  if (sParam && CONTRACT_PRESETS[sParam]) {
    applyContractPreset(sParam);
  }

  renderContract();
  updateHistoryBadge();
  switchMobileTab('editor');
  setTimeout(updatePreviewScale, 100);
});

// Load Issuer Profile (Shared with Presupuestos)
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
      if (issuerState.city === 'Buenos Aires' || issuerState.city?.includes('Capital') || !issuerState.city) issuerState.city = DEFAULT_ISSUER.city;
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

// Load Contract Draft or Default
function loadSavedContract() {
  const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_CONTRACT);
  if (saved) {
    try {
      contractState = { ...DEFAULT_CONTRACT, ...JSON.parse(saved) };
      if (contractState.client?.name === 'Castillo, Daniel') {
        contractState.client = { name: '', dni: '', phone: '', email: '', city: '' };
      }
      if (contractState.alias === 'chavo651' || contractState.alias === 'david.dev.mp') {
        contractState.alias = DEFAULT_CONTRACT.alias;
      }
      if (contractState.city === 'Buenos Aires' || contractState.city?.includes('Capital')) {
        contractState.city = DEFAULT_CONTRACT.city;
      }
    } catch (e) {
      console.error('Error loading contract draft:', e);
    }
  } else {
    // If there's an active client from Presupuestos, prefill it only if not dummy
    const lastClient = localStorage.getItem(STORAGE_KEYS.LAST_CLIENT);
    if (lastClient) {
      try {
        const clientObj = JSON.parse(lastClient);
        if (clientObj.name !== 'Castillo, Daniel') {
          contractState.client = { ...contractState.client, ...clientObj };
        }
      } catch (e) {
        // silent
      }
    }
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
  setVal('input-client-name', contractState.client?.name || '');
  setVal('input-client-dni', contractState.client?.dni || '');
  setVal('input-client-phone', contractState.client?.phone || '');
  setVal('input-client-email', contractState.client?.email || '');
  setVal('input-client-city', contractState.client?.city || '');

  // Asegurar fecha de hoy y formato mensual corto MM-100 / MM-101
  const todayLocal = getContractTodayLocal();
  if (!contractState._loadedFromHistory) {
    contractState.date = todayLocal;
    if (window.DocNumbering) {
      const histNums = getSavedContracts().map(c => c.number);
      contractState.number = window.DocNumbering.ensureCurrentMonthNumber(
        'contrato',
        contractState.number,
        contractState.date,
        histNums
      );
    }
  }

  // Migrar defaults viejos de projectUrl y plazo de falta de pago a los nuevos textos limpios
  if (contractState.projectUrl && contractState.projectUrl.includes('https://davidramirezweb.vercel.app/')) {
    contractState.projectUrl = contractState.projectUrl.replace(/\s*•\s*https:\/\/davidramirezweb\.vercel\.app\/?/gi, '').trim() || 'Sitio Web Comercial';
  }
  if (!contractState.gracePeriod) {
    contractState.gracePeriod = '1 mes';
  }

  // Populate contract inputs
  setVal('input-contract-number', contractState.number || getInitialContractNumber(contractState.date));
  setVal('input-contract-date', contractState.date || todayLocal);
  setVal('input-project-url', contractState.projectUrl || '');
  setVal('select-contract-currency', contractState.currency || '$');
  setVal('input-monthly-fee', contractState.monthlyFee || 0);
  setVal('input-price-detail', contractState.priceDetail || '');
  setVal('input-pay-day', contractState.payDay || 10);
  setVal('input-price-notice-days', contractState.priceNoticeDays || 15);
  setVal('input-grace-period', contractState.gracePeriod || '1 mes');
  setVal('input-cancel-days', contractState.cancelDays || 30);
  setVal('input-buyout-months', contractState.buyoutMonths || 3);
  setVal('select-contract-margins', contractState.pageMargins || 'standard');
  setVal('select-contract-font-size', contractState.fontSize || '11pt');
  setVal('select-contract-line-height', contractState.lineHeight || '1.35');

  setChecked('check-contract-signatures', contractState.includeSignatures !== false);
  if (!contractState._sigModeExplicit && contractState.signatureMode === 'dev') {
    contractState.signatureMode = 'both';
  }
  const sigMode = contractState.signatureMode || 'both';
  const radioSig = document.querySelector(`input[name="radio-contract-sig"][value="${sigMode}"]`);
  if (radioSig) radioSig.checked = true;
  const boxSigMode = document.getElementById('box-contract-sig-mode');
  if (boxSigMode) {
    if (contractState.includeSignatures !== false) boxSigMode.classList.remove('hidden');
    else boxSigMode.classList.add('hidden');
  }
}

// -------------------------------------------------------------
// Formatters
// -------------------------------------------------------------
function formatCurrency(amount, symbol = '$') {
  const num = Math.round(Number(amount) || 0);
  const intPart = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cleanSymbol = String(symbol || '').replace(/\$/g, '').trim();
  return cleanSymbol ? `${cleanSymbol} ${intPart}` : intPart;
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-');
  return `${d}/${m}/${y}`;
}

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function formatDateFull(isoStr) {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-');
  const monthName = MONTHS_ES[parseInt(m, 10) - 1] || m;
  return `${parseInt(d, 10)} de ${monthName} de ${y}`;
}

function getContractDocumentTitle() {
  const rawClient = (contractState.client?.name || '').trim();
  const cleanClient = rawClient.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleanClient
    ? `Contrato de Servicio Web David - ${cleanClient}`
    : 'Contrato de Servicio Web David';
}

// -------------------------------------------------------------
// Rendering
// -------------------------------------------------------------
function renderContract() {
  document.title = getContractDocumentTitle();
  const currency = contractState.currency || '$';
  const setElText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  };

  // Header Box
  setElText('contract-view-issuer-trade', issuerState.trade);
  setElText('contract-view-issuer-name', issuerState.name);
  setElText('contract-view-issuer-subtitle', issuerState.subtitle);
  setElText('contract-view-issuer-location', (issuerState.location || '').toUpperCase());
  setElText('contract-view-issuer-phone', 'TEL: ' + issuerState.phone);
  setElText('contract-view-issuer-web', issuerState.web);

  // Logo Preview
  const logoEl = document.getElementById('contract-view-issuer-logo');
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

  // Contract Number & Dates
  setElText('contract-view-number', contractState.number || getInitialContractNumber(contractState.date));
  setElText('contract-view-date-short', formatDate(contractState.date));

  // Intro Paragraph: "En [ciudad], a [fecha], entre [Tu nombre], DNI/CUIT [] y [Nombre del cliente], DNI/CUIT []"
  const devCity = issuerState.city || contractState.city || 'La Rioja';
  setElText('contract-view-city', devCity);
  setElText('contract-view-date-full', formatDateFull(contractState.date));
  setElText('contract-view-dev-name', issuerState.name || 'David Ramirez');
  setElText('contract-view-dev-dni', issuerState.dni || '43416310');

  const clientName = contractState.client?.name ? contractState.client.name.toUpperCase() : '______________________';
  const clientDni = (contractState.client?.dni || '').trim() || '____________';
  const clientPhone = (contractState.client?.phone || '').trim() || '____________';
  setElText('contract-view-client-name', clientName);
  setElText('contract-view-client-dni', clientDni);
  setElText('contract-view-client-phone', clientPhone);

  // Clause 1: Servicio
  setElText('contract-view-project', contractState.projectUrl || 'Sitio Web Comercial');

  // Clause 2: Precio (permite monto mensual o texto libre acordado en presupuesto/mensaje)
  const customPriceText = (contractState.priceDetail || '').trim();
  const resolvedPriceText = customPriceText
    ? customPriceText
    : (Number(contractState.monthlyFee) > 0
      ? `${formatCurrency(contractState.monthlyFee, currency)} por mes (acordado en presupuesto o mensaje)`
      : 'lo acordado en presupuesto o por mensaje');
  setElText('contract-view-price-detail', resolvedPriceText);
  setElText('contract-view-pay-day', contractState.payDay || '10');
  const aliasVal = issuerState.alias || contractState.alias || 'chavow5.bna';
  setElText('contract-view-alias', aliasVal);
  setElText('contract-view-price-notice', contractState.priceNoticeDays || '15');

  // Clause 3: Falta de pago
  setElText('contract-view-grace-period', (contractState.gracePeriod || '1 mes').trim());

  // Clause 4: Baja
  setElText('contract-view-cancel-days', contractState.cancelDays || '30');

  // Clause 5: Propiedad y Traspaso
  const months = contractState.buyoutMonths || 3;
  setElText('contract-view-buyout', `${months} cuotas mensuales del servicio`);

  // Signatures Box & Closing Text
  const sigBox = document.getElementById('contract-view-signatures-box');
  const sigWrap = document.getElementById('contract-view-signatures-wrap');
  const sigDevCol = document.getElementById('contract-view-sig-dev-col');
  const sigClientCol = document.getElementById('contract-view-sig-client-col');
  const closingEl = document.getElementById('contract-view-closing');

  const sigMode = contractState.signatureMode || 'both';

  if (sigBox) {
    if (contractState.includeSignatures) {
      sigBox.classList.remove('hidden');
      setElText('contract-view-sig-dev-name', (issuerState.name || 'DAVID RAMIREZ').toUpperCase());
      setElText('contract-view-sig-dev-dni', issuerState.dni || '43416310');

      if (sigMode === 'both') {
        if (sigWrap) sigWrap.className = 'grid grid-cols-2 gap-16';
        if (sigDevCol) sigDevCol.className = 'w-full text-center font-sans';
        if (sigClientCol) {
          sigClientCol.classList.remove('hidden');
          sigClientCol.className = 'w-full text-center font-sans';
          setElText('contract-view-sig-client-name', clientName.toUpperCase());
          setElText('contract-view-sig-client-dni', clientDni);
          setElText('contract-view-sig-client-phone', clientPhone);
        }
        if (closingEl) closingEl.textContent = 'Firman dos ejemplares.';
      } else {
        // Solo Emisor / Desarrollador
        if (sigWrap) sigWrap.className = 'flex justify-end';
        if (sigDevCol) sigDevCol.className = 'w-72 text-center font-sans';
        if (sigClientCol) sigClientCol.classList.add('hidden');
        if (closingEl) closingEl.textContent = 'Firma en conformidad el desarrollador.';
      }
    } else {
      sigBox.classList.add('hidden');
    }
  }

  // Update mobile bottom bar total
  const mobileBarTotal = document.getElementById('mobile-bar-total');
  if (mobileBarTotal) {
    mobileBarTotal.textContent = formatCurrency(contractState.monthlyFee, currency);
  }

  // Apply Page Setup (A4 1-page compact fit: 14mm/18mm margins, Arial 10pt, line-height 1.32)
  const printArea = document.getElementById('print-area');
  const marginCss = '14mm 18mm 14mm 18mm';
  const fontSize = '10pt';
  const lineHeight = '1.32';

  if (printArea) {
    printArea.style.fontFamily = 'Arial, Helvetica, sans-serif';
    printArea.style.padding = marginCss;

    const bodyElements = printArea.querySelectorAll('.contract-body-text, .contract-clause, #contract-view-intro, #contract-view-closing');
    bodyElements.forEach(el => {
      el.style.fontFamily = 'Arial, Helvetica, sans-serif';
      el.style.fontSize = fontSize;
      el.style.lineHeight = lineHeight;
    });

    const printStyle = document.getElementById('style-contract-print-page');
    if (printStyle) {
      printStyle.textContent = `@media print {
        @page { size: A4 portrait; margin: 0; }
        html, body { height: auto !important; min-height: 0 !important; display: block !important; overflow: visible !important; }
        main, main > div { display: block !important; width: 100% !important; margin: 0 !important; padding: 0 !important; }
        .a4-sheet.contract-a4-sheet { padding: ${marginCss} !important; margin: 0 !important; width: 100% !important; min-height: 270mm !important; height: auto !important; box-sizing: border-box !important; break-inside: avoid !important; page-break-inside: avoid !important; }
      }`;
    }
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
      tabEditor.className = 'flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-sm transition text-center flex items-center justify-center gap-1.5';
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
      tabPreview.className = 'flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-sm transition text-center flex items-center justify-center gap-1.5';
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
      btnFit.className = 'px-2 py-1 rounded text-[11px] font-bold bg-indigo-100 text-indigo-700 transition';
    }
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition';
    }
  } else if (previewZoomMode === '100') {
    previewZoomLevel = 1.0;
    if (btn100) {
      btn100.className = 'px-2 py-1 rounded text-[11px] font-bold bg-indigo-100 text-indigo-700 transition';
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
  if (btnMobileSaveShortcut) btnMobileSaveShortcut.addEventListener('click', saveCurrentContract);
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
        renderContract();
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
      renderContract();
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
      renderContract();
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
  const selCurrency = document.getElementById('select-contract-currency');
  if (selCurrency) {
    selCurrency.addEventListener('change', (e) => {
      contractState.currency = e.target.value;
      renderContract();
    });
  }

  // Client Inputs
  ['input-client-name', 'input-client-dni', 'input-client-phone', 'input-client-email', 'input-client-city'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const key = id.replace('input-client-', '');
      contractState.client[key] = el.value;
      localStorage.setItem(STORAGE_KEYS.LAST_CLIENT, JSON.stringify(contractState.client));
      renderContract();
    });
  });

  // Contract Terms Inputs
  const contractInputs = [
    { id: 'input-contract-number', key: 'number' },
    { id: 'input-contract-date', key: 'date' },
    { id: 'input-project-url', key: 'projectUrl' },
    { id: 'input-monthly-fee', key: 'monthlyFee', isNum: true },
    { id: 'input-price-detail', key: 'priceDetail' },
    { id: 'input-pay-day', key: 'payDay', isNum: true },
    { id: 'input-price-notice-days', key: 'priceNoticeDays', isNum: true },
    { id: 'input-grace-period', key: 'gracePeriod' },
    { id: 'input-cancel-days', key: 'cancelDays', isNum: true },
    { id: 'input-buyout-months', key: 'buyoutMonths', isNum: true }
  ];

  contractInputs.forEach(({ id, key, isNum }) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        contractState[key] = isNum ? (Number(el.value) || 0) : el.value;
        renderContract();
      });
    }
  });

  // Quick Price Detail Chips (Presupuesto/Mensaje vs Monto Mensual)
  const btnPriceByQuote = document.getElementById('btn-price-by-quote');
  if (btnPriceByQuote) {
    btnPriceByQuote.addEventListener('click', () => {
      const text = 'lo acordado en presupuesto o por mensaje';
      contractState.priceDetail = text;
      const el = document.getElementById('input-price-detail');
      if (el) el.value = text;
      renderContract();
      autoSaveDraft();
    });
  }

  const btnPriceByFee = document.getElementById('btn-price-by-fee');
  if (btnPriceByFee) {
    btnPriceByFee.addEventListener('click', () => {
      contractState.priceDetail = '';
      const el = document.getElementById('input-price-detail');
      if (el) el.value = '';
      renderContract();
      autoSaveDraft();
    });
  }

  // Checkbox signatures & Mode Toggle
  const checkSig = document.getElementById('check-contract-signatures');
  const boxSigMode = document.getElementById('box-contract-sig-mode');
  if (checkSig) {
    checkSig.addEventListener('change', (e) => {
      contractState.includeSignatures = e.target.checked;
      if (boxSigMode) {
        if (e.target.checked) boxSigMode.classList.remove('hidden');
        else boxSigMode.classList.add('hidden');
      }
      renderContract();
      autoSaveDraft();
    });
  }

  // Radio signature mode (dev vs both)
  document.querySelectorAll('input[name="radio-contract-sig"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      contractState.signatureMode = e.target.value;
      contractState._sigModeExplicit = true;
      renderContract();
      autoSaveDraft();
    });
  });

  // Page Setup Controls (A4, Margins, Arial Size, Line-Height)
  const selMargins = document.getElementById('select-contract-margins');
  if (selMargins) {
    selMargins.addEventListener('change', (e) => {
      contractState.pageMargins = e.target.value;
      renderContract();
    });
  }

  const selFontSize = document.getElementById('select-contract-font-size');
  if (selFontSize) {
    selFontSize.addEventListener('change', (e) => {
      contractState.fontSize = e.target.value;
      renderContract();
    });
  }

  const selLineHeight = document.getElementById('select-contract-line-height');
  if (selLineHeight) {
    selLineHeight.addEventListener('change', (e) => {
      contractState.lineHeight = e.target.value;
      renderContract();
    });
  }

  // Presets
  window.applyContractPreset = function(presetKey) {
    const preset = CONTRACT_PRESETS[presetKey];
    if (!preset) return;

    contractState.projectUrl = preset.projectUrl;
    contractState.monthlyFee = preset.monthlyFee;
    contractState.currency = preset.currency;
    contractState.payDay = preset.payDay;
    contractState.priceNoticeDays = preset.priceNoticeDays;
    contractState.gracePeriod = preset.gracePeriod || '1 mes';
    contractState.cancelDays = preset.cancelDays;
    contractState.buyoutMonths = preset.buyoutMonths;

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    setVal('input-project-url', preset.projectUrl);
    setVal('input-monthly-fee', preset.monthlyFee);
    setVal('select-contract-currency', preset.currency);
    setVal('input-pay-day', preset.payDay);
    setVal('input-price-notice-days', preset.priceNoticeDays);
    setVal('input-grace-period', contractState.gracePeriod);
    setVal('input-cancel-days', preset.cancelDays);
    setVal('input-buyout-months', preset.buyoutMonths);

    renderContract();
    showToast('Plantilla aplicada al contrato', 'success');
  };

  document.querySelectorAll('.btn-preset-contract').forEach(btn => {
    btn.addEventListener('click', () => {
      applyContractPreset(btn.dataset.preset);
    });
  });

  // Action Buttons
  const btnPrintMain = document.getElementById('btn-print-main');
  const btnPrintSec = document.getElementById('btn-print-secondary');
  if (btnPrintMain) btnPrintMain.addEventListener('click', triggerPrint);
  if (btnPrintSec) btnPrintSec.addEventListener('click', triggerPrint);
  window.addEventListener('beforeprint', () => {
    document.title = getContractDocumentTitle();
  });

  const btnNewContract = document.getElementById('btn-new-contract');
  if (btnNewContract) btnNewContract.addEventListener('click', createNewContract);

  const btnSaveContract = document.getElementById('btn-save-contract');
  if (btnSaveContract) btnSaveContract.addEventListener('click', saveCurrentContract);

  // History & PIN Modal
  setupHistoryModal();
}

// -------------------------------------------------------------
// Print Action
// -------------------------------------------------------------
function triggerPrint() {
  document.title = getContractDocumentTitle();
  window.print();
}

// -------------------------------------------------------------
// New Contract Handler
// -------------------------------------------------------------
function createNewContract() {
  if (confirm('¿Deseas iniciar un nuevo contrato de servicios web? Se generará un nuevo número correlativo.')) {
    const todayLocal = getContractTodayLocal();
    if (window.DocNumbering && contractState.number) {
      window.DocNumbering.commitUsedNumber('contrato', contractState.number, contractState.date || todayLocal);
    }
    const histNums = getSavedContracts().map(c => c.number);
    if (contractState.number) histNums.push(contractState.number);
    const nextNum = window.DocNumbering
      ? window.DocNumbering.getNextNumber('contrato', todayLocal, histNums)
      : getInitialContractNumber(todayLocal);

    contractState = {
      ...DEFAULT_CONTRACT,
      id: 'contract_' + Date.now(),
      number: nextNum,
      date: todayLocal,
      _loadedFromHistory: false,
      client: {
        name: '',
        dni: '',
        phone: '',
        email: '',
        city: ''
      }
    };

    autoSaveDraft();
    loadSavedContract();
    renderContract();
    showToast('Nuevo contrato iniciado con Nº ' + nextNum, 'success');
  }
}

// -------------------------------------------------------------
// History & PIN Protection System
// -------------------------------------------------------------
function getSavedContracts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CONTRACTS_HISTORY) || '[]');
  } catch (e) {
    return [];
  }
}

function saveContractsList(list) {
  localStorage.setItem(STORAGE_KEYS.CONTRACTS_HISTORY, JSON.stringify(list));
  updateHistoryBadge();
}

function updateHistoryBadge() {
  const list = getSavedContracts();
  const badge = document.getElementById('badge-history-count');
  if (badge) badge.textContent = list.length;
}

function getStoredPin() {
  return localStorage.getItem(STORAGE_KEYS.PIN) || '1234';
}

function saveCurrentContract() {
  const list = getSavedContracts();
  const existingIdx = list.findIndex(item => item.id === contractState.id || item.number === contractState.number);

  const contractRecord = {
    ...contractState,
    savedAt: new Date().toISOString(),
    totalCalculated: contractState.monthlyFee
  };

  if (existingIdx >= 0) {
    list[existingIdx] = contractRecord;
    showToast(`Contrato ${contractState.number} actualizado`, 'success');
  } else {
    list.unshift(contractRecord);
    showToast(`Contrato ${contractState.number} guardado en el historial`, 'success');
  }

  saveContractsList(list);
  if (window.DocNumbering && contractState.number) {
    window.DocNumbering.commitUsedNumber('contrato', contractState.number, contractState.date);
  }
  if (isHistoryUnlocked) renderHistoryList();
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

  const contracts = getSavedContracts();
  container.innerHTML = '';

  const q = filterQuery.toLowerCase().trim();
  const filtered = contracts.filter(item => {
    const clientName = (item.client?.name || '').toLowerCase();
    const num = (item.number || '').toLowerCase();
    const proj = (item.projectUrl || '').toLowerCase();
    return !q || clientName.includes(q) || num.includes(q) || proj.includes(q);
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="py-8 text-center text-slate-400">
        <p class="text-xs">No hay contratos guardados ${q ? 'que coincidan con la búsqueda' : 'aún'}.</p>
      </div>
    `;
    return;
  }

  filtered.forEach(contract => {
    const div = document.createElement('div');
    div.className = 'w-full';

    let statusBadge = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (contract.status === 'Pausado') statusBadge = 'bg-amber-100 text-amber-800 border-amber-300';
    if (contract.status === 'Finalizado') statusBadge = 'bg-blue-100 text-blue-800 border-blue-300';
    if (contract.status === 'Cancelado') statusBadge = 'bg-rose-100 text-rose-800 border-rose-300';

    const clientTitle = escapeHtml(contract.client?.name || 'Cliente');
    const projTitle = escapeHtml(contract.projectUrl || 'Proyecto Web');
    const displayTotal = formatCurrency(contract.monthlyFee || contract.totalCalculated || 0, contract.currency || '$');

    div.innerHTML = `
      <div class="w-full flex flex-col sm:flex-row sm:items-center justify-between p-3 hover:bg-slate-50 transition rounded-xl gap-2 border sm:border-0 border-slate-100 mb-1.5 sm:mb-0">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">CONTRATO</span>
            <span class="font-mono font-bold text-xs text-slate-900">${contract.number}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold border ${statusBadge}">${contract.status || 'Vigente'}</span>
            <span class="text-[10px] text-slate-400 font-mono">${formatDate(contract.date)}</span>
          </div>
          <p class="text-xs font-semibold text-slate-700 truncate mt-0.5">${clientTitle} • <span class="text-slate-500 font-normal">${projTitle}</span></p>
          <p class="text-[11px] font-bold text-slate-900 font-mono mt-0.5">
            ${displayTotal} / mes
          </p>
        </div>
        <div class="flex items-center gap-2 justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 flex-shrink-0">
          <select class="history-status-select text-[11px] border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium" data-id="${contract.id}">
            <option value="Vigente" ${contract.status === 'Vigente' ? 'selected' : ''}>Vigente</option>
            <option value="Pausado" ${contract.status === 'Pausado' ? 'selected' : ''}>Pausado</option>
            <option value="Finalizado" ${contract.status === 'Finalizado' ? 'selected' : ''}>Finalizado</option>
            <option value="Cancelado" ${contract.status === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
          </select>

          <button type="button" class="btn-load-history px-3 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition" data-id="${contract.id}">
            Cargar
          </button>

          <button type="button" class="btn-delete-history p-1.5 text-slate-400 hover:text-rose-600 transition rounded-lg hover:bg-rose-50" data-id="${contract.id}" title="Eliminar">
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
      const contractId = btn.dataset.id;
      const allContracts = getSavedContracts();
      const target = allContracts.find(c => c.id === contractId);
      if (target) {
        contractState = JSON.parse(JSON.stringify(target));
        contractState._loadedFromHistory = true;
        autoSaveDraft();
        loadSavedContract();
        renderContract();
        document.getElementById('modal-history').classList.add('hidden');
        showToast(`Contrato ${target.number} cargado en el editor`, 'success');
      }
    });
  });

  container.querySelectorAll('.history-status-select').forEach(sel => {
    sel.addEventListener('change', (e) => {
      const contractId = sel.dataset.id;
      const allContracts = getSavedContracts();
      const target = allContracts.find(c => c.id === contractId);
      if (target) {
        target.status = e.target.value;
        saveContractsList(allContracts);
        renderHistoryList(document.getElementById('input-search-history')?.value || '');
        showToast('Estado actualizado a ' + target.status, 'info');
      }
    });
  });

  container.querySelectorAll('.btn-delete-history').forEach(btn => {
    btn.addEventListener('click', () => {
      const contractId = btn.dataset.id;
      if (confirm('¿Seguro que deseas eliminar este contrato del historial?')) {
        let allContracts = getSavedContracts();
        allContracts = allContracts.filter(c => c.id !== contractId);
        saveContractsList(allContracts);
        renderHistoryList(document.getElementById('input-search-history')?.value || '');
        showToast('Contrato eliminado del historial', 'info');
      }
    });
  });
}

// -------------------------------------------------------------
// Autosave Draft
// -------------------------------------------------------------
function autoSaveDraft() {
  localStorage.setItem(STORAGE_KEYS.CURRENT_CONTRACT, JSON.stringify(contractState));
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
