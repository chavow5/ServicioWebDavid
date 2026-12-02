/**
 * Servicio Central de Firebase (Auth + Cloud Firestore)
 * Proyecto: servicioweb-david | Base de datos: servicioweb-db (southamerica-east1)
 * Acceso exclusivo para la cuenta administradora verificada: davidramirezw5@gmail.com
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// Configuración oficial del proyecto Web Firebase (servicioweb-david)
const FIREBASE_CONFIG = {
  projectId: 'servicioweb-david',
  appId: '1:308819900935:web:eaee649ac45228583888a2',
  storageBucket: 'servicioweb-david.firebasestorage.app',
  apiKey: 'AIzaSyDp2XkFxo1JLvz8zRIimJutGpe6qzfwIDI',
  authDomain: 'servicioweb-david.firebaseapp.com',
  messagingSenderId: '308819900935'
};

const DATABASE_ID = 'servicioweb-db';
const ADMIN_EMAIL = 'davidramirezw5@gmail.com';

const ALLOWED_CURRENCIES = ['$', 'USD $', '€'];
const ALLOWED_CLIENT_STATUSES = ['activo', 'potencial', 'moroso', 'inactivo'];
const ALLOWED_BILLING_TYPES = ['abono_mensual', 'cuotas_presupuesto', 'pago_unico', 'sin_plan'];
const ALLOWED_PAYMENT_METHODS = [
  'Transferencia Bancaria',
  'Mercado Pago',
  'Efectivo',
  'Tarjeta',
  'USDT / Cripto',
  'Otro'
];
const ALLOWED_PROJECT_CATEGORIES = [
  'landing-page',
  'catalogo-digital',
  'ecommerce-whatsapp',
  'ecommerce-tiendanube',
  'software-personalizado',
  'excel-formulas',
  'otro'
];
const ALLOWED_PROJECT_STATUSES = ['en_produccion', 'en_desarrollo', 'mantenimiento', 'pausado'];

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

// Inicialización de Firebase
const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app, DATABASE_ID);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Estado de autenticación reactivo
let currentUser = null;
let authReady = false;
let lastAuthError = '';
const authListeners = new Set();

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/unauthorized-domain') {
    const host = window.location.hostname || 'este dominio';
    return `El dominio "${host}" todavía no está autorizado en Firebase Authentication (Authentication → Settings → Authorized domains).`;
  }
  if (code === 'auth/unauthorized-email') {
    return 'La cuenta de Google seleccionada no tiene permiso de acceso a este panel privado.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return '';
  }
  if (code === 'auth/network-request-failed') {
    return 'Sin conexión a internet para verificar Google. Revisá tu red e intentá de nuevo.';
  }
  return err?.message || 'No se pudo iniciar sesión con Google.';
}

// Capturar resultado si volvió de signInWithRedirect en celular
getRedirectResult(auth).catch((err) => {
  console.warn('Error al completar login redirect:', err?.code || err);
  const msg = formatAuthError(err);
  if (msg) {
    lastAuthError = msg;
    refreshGlobalAuthGate();
  }
});

function isAuthorizedUser(user) {
  return Boolean(
    user &&
    user.email &&
    user.email.toLowerCase() === ADMIN_EMAIL &&
    user.emailVerified !== false
  );
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  authReady = true;
  const authorized = isAuthorizedUser(user);
  if (authorized) lastAuthError = '';
  const state = { user, isAuthorized: authorized, authReady: true };
  authListeners.forEach((cb) => {
    try {
      cb(state);
    } catch (e) {
      console.error('Error en listener de auth:', e);
    }
  });
  window.dispatchEvent(new CustomEvent('firebase-auth-changed', { detail: state }));
  refreshMountedAuthButtons();
  refreshGlobalAuthGate();
});

function onAuthReady(callback) {
  authListeners.add(callback);
  if (authReady) {
    callback({
      user: currentUser,
      isAuthorized: isAuthorizedUser(currentUser),
      authReady: true
    });
  }
  return () => authListeners.delete(callback);
}

async function signInWithGoogle() {
  lastAuthError = '';
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (!isAuthorizedUser(result.user)) {
      const err = Object.assign(
        new Error('Esta cuenta no tiene permiso de acceso. Iniciá sesión con la cuenta autorizada.'),
        { code: 'auth/unauthorized-email' }
      );
      lastAuthError = formatAuthError(err);
      refreshGlobalAuthGate();
      throw err;
    }
    return result.user;
  } catch (err) {
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    const msg = formatAuthError(err);
    if (msg) {
      lastAuthError = msg;
      refreshGlobalAuthGate();
    }
    throw err;
  }
}

async function logout() {
  await signOut(auth);
}

function requireAuthorizedUid() {
  if (!currentUser || !isAuthorizedUser(currentUser)) {
    throw new Error('Debés iniciar sesión con la cuenta autorizada para acceder a la base de datos.');
  }
  return currentUser.uid;
}

// ===============================================================
// Helpers de Formato, Fechas y Cronograma de Cuotas
// ===============================================================

function getTodayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeYmd(val) {
  const str = String(val || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : '';
}

function formatDateAR(ymd) {
  const clean = sanitizeYmd(ymd);
  if (!clean) return 'Sin registrar';
  const [y, m, d] = clean.split('-');
  return `${d}/${m}/${y}`;
}

function formatMoney(amount, currency = '$') {
  const num = Number(amount) || 0;
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2
  }).format(num);
  return `${currency} ${formatted}`;
}

function daysDiffFromToday(ymd) {
  const clean = sanitizeYmd(ymd);
  if (!clean) return null;
  const [y, m, d] = clean.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function computeNextDueDate(baseYmd, dueDay = 10) {
  const clampedDay = Math.max(1, Math.min(31, Math.trunc(Number(dueDay) || 10)));
  let year;
  let month; // 0-based
  const clean = sanitizeYmd(baseYmd);
  if (clean) {
    const parts = clean.split('-').map(Number);
    year = parts[0];
    month = parts[1]; // advancing +1 month (parts[1] is 1-based, so as 0-based it's already next month)
  } else {
    const now = new Date();
    year = now.getFullYear();
    month = now.getMonth() + 1;
  }
  if (month > 11) {
    year += Math.floor(month / 12);
    month = month % 12;
  }
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  const day = Math.min(clampedDay, lastDayOfMonth);
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function computeInitialDueDate(dueDay = 10) {
  const clampedDay = Math.max(1, Math.min(31, Math.trunc(Number(dueDay) || 10)));
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  const day = Math.min(clampedDay, lastDayOfMonth);
  const candidate = new Date(year, month, day);
  const today = new Date(year, month, now.getDate());
  if (candidate < today) {
    return computeNextDueDate(getTodayYmd(), clampedDay);
  }
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function monthLabelFromYmd(ymd) {
  const clean = sanitizeYmd(ymd);
  if (!clean) return '';
  const [y, m] = clean.split('-').map(Number);
  return `${MONTHS_ES[(m - 1) % 12]} ${y}`;
}

function computeNextInstallmentLabel(client, paidCount, nextDueYmd) {
  const billingType = client.billingType || 'abono_mensual';
  const totalInst = Math.trunc(Number(client.totalInstallments) || 0);
  const paid = Math.trunc(Number(paidCount) || 0);

  if (billingType === 'sin_plan') return 'Sin plan de cobro';
  if (billingType === 'pago_unico') {
    return paid >= 1 ? 'Pagado completo' : 'Pago único / Saldo pendiente';
  }
  if (billingType === 'cuotas_presupuesto') {
    if (totalInst > 0) {
      if (paid >= totalInst) return `Pagado completo (${totalInst}/${totalInst})`;
      return `Cuota ${paid + 1} de ${totalInst}`;
    }
    return `Cuota ${paid + 1}`;
  }
  // abono_mensual
  const mes = monthLabelFromYmd(nextDueYmd || computeInitialDueDate(client.dueDay));
  return mes ? `Abono ${mes}` : `Abono Mensual #${paid + 1}`;
}

function computePaymentStatus(client) {
  const billingType = client.billingType || 'sin_plan';
  const totalInst = Math.trunc(Number(client.totalInstallments) || 0);
  const paidInst = Math.trunc(Number(client.paidInstallments) || 0);

  if (billingType === 'sin_plan') {
    return {
      code: 'sin_plan',
      label: 'Sin plan',
      detail: 'Sin vencimiento activo',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      priority: 4
    };
  }

  if (
    (billingType === 'cuotas_presupuesto' && totalInst > 0 && paidInst >= totalInst) ||
    (billingType === 'pago_unico' && paidInst >= 1)
  ) {
    return {
      code: 'pagado',
      label: 'Pagado',
      detail: 'Presupuesto saldado 100%',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      priority: 3
    };
  }

  const diff = daysDiffFromToday(client.nextDueDate);
  if (diff === null) {
    return {
      code: 'pendiente',
      label: 'Sin fecha',
      detail: 'Definir fecha de vencimiento',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      priority: 2
    };
  }

  if (diff < 0) {
    const overdueDays = Math.abs(diff);
    return {
      code: 'vencido',
      label: overdueDays === 1 ? 'Venció ayer' : `Vencido (${overdueDays}d)`,
      detail: `Debía pagar el ${formatDateAR(client.nextDueDate)}`,
      badgeClass: 'bg-red-100 text-red-800 border-red-300',
      priority: 0
    };
  }

  if (diff === 0) {
    return {
      code: 'por_vencer',
      label: 'Vence HOY',
      detail: `Vence hoy (${formatDateAR(client.nextDueDate)})`,
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      priority: 1
    };
  }

  if (diff <= 5) {
    return {
      code: 'por_vencer',
      label: `Vence en ${diff}d`,
      detail: `Próximo vencimiento: ${formatDateAR(client.nextDueDate)}`,
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      priority: 1
    };
  }

  return {
    code: 'al_dia',
    label: 'Al día',
    detail: `Próximo cobro: ${formatDateAR(client.nextDueDate)}`,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    priority: 2
  };
}

function normalizeUrl(rawUrl, allowEmpty = false) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    if (allowEmpty) return '';
    throw new Error('Ingresá la URL de la página web (ej. https://sitio.com).');
  }
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(withProto)) {
    throw new Error('La URL ingresada no parece válida. Usá un formato como https://ejemplo.com');
  }
  return withProto.slice(0, 300);
}

function clampString(val, maxLen) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function clampNumber(val, min = 0, max = 1000000000) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function clampInt(val, min = 0, max = 1200) {
  const n = Math.trunc(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function normalizeEmail(val) {
  const clean = clampString(val, 120);
  if (!clean) return '';
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(clean)) {
    throw new Error('El correo electrónico del cliente no tiene un formato válido.');
  }
  return clean;
}

// ===============================================================
// Normalizadores de Schema (100% alineados a firestore.rules)
// ===============================================================

function buildClientPayload(input, ownerUid, isCreate = true) {
  const name = clampString(input.name, 120);
  if (!name) throw new Error('El nombre del cliente es obligatorio.');

  const status = ALLOWED_CLIENT_STATUSES.includes(input.status) ? input.status : 'activo';
  const billingType = ALLOWED_BILLING_TYPES.includes(input.billingType) ? input.billingType : 'abono_mensual';
  const currency = ALLOWED_CURRENCIES.includes(input.currency) ? input.currency : '$';
  const dueDay = clampInt(input.dueDay || 10, 1, 31);
  const totalInstallments = billingType === 'cuotas_presupuesto'
    ? clampInt(input.totalInstallments || 2, 0, 120)
    : (billingType === 'pago_unico' ? 1 : 0);
  const paidInstallments = clampInt(input.paidInstallments || 0, 0, 1200);
  const lastPaymentDate = sanitizeYmd(input.lastPaymentDate);
  let nextDueDate = sanitizeYmd(input.nextDueDate);

  const isFullyPaid =
    (billingType === 'cuotas_presupuesto' && totalInstallments > 0 && paidInstallments >= totalInstallments) ||
    (billingType === 'pago_unico' && paidInstallments >= 1);

  if (billingType !== 'sin_plan' && !isFullyPaid && !nextDueDate) {
    nextDueDate = lastPaymentDate ? computeNextDueDate(lastPaymentDate, dueDay) : computeInitialDueDate(dueDay);
  }
  if (billingType === 'sin_plan' || isFullyPaid) {
    nextDueDate = '';
  }

  const nextInstallmentLabel = clampString(
    input.nextInstallmentLabel || computeNextInstallmentLabel(
      { billingType, totalInstallments, dueDay },
      paidInstallments,
      nextDueDate
    ),
    120
  );

  const payload = {
    name,
    business: clampString(input.business, 120),
    dni: clampString(input.dni, 40),
    phone: clampString(input.phone, 40),
    email: normalizeEmail(input.email),
    address: clampString(input.address, 200),
    city: clampString(input.city, 100),
    status,
    billingType,
    planName: clampString(input.planName, 140),
    currency,
    quotedTotal: clampNumber(input.quotedTotal, 0),
    installmentAmount: clampNumber(input.installmentAmount, 0),
    totalInstallments,
    paidInstallments,
    dueDay,
    lastPaymentDate,
    lastPaymentAmount: clampNumber(input.lastPaymentAmount, 0),
    nextDueDate,
    nextInstallmentLabel,
    quoteRef: clampString(input.quoteRef, 80),
    notes: clampString(input.notes, 1500),
    updatedAt: serverTimestamp()
  };

  if (isCreate) {
    payload.ownerUid = ownerUid;
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildPaymentPayload(input, ownerUid) {
  const clientId = clampString(input.clientId, 100);
  const clientName = clampString(input.clientName, 120);
  const amount = clampNumber(input.amount, 0);
  if (!clientId || !clientName) throw new Error('Seleccioná un cliente válido para registrar el pago.');
  if (amount <= 0) throw new Error('El monto pagado debe ser mayor a 0.');

  const paymentDate = sanitizeYmd(input.paymentDate) || getTodayYmd();
  const currency = ALLOWED_CURRENCIES.includes(input.currency) ? input.currency : '$';
  const method = ALLOWED_PAYMENT_METHODS.includes(input.method) ? input.method : 'Transferencia Bancaria';
  const installmentLabel = clampString(input.installmentLabel || 'Pago de servicio', 120);

  return {
    clientId,
    clientName,
    amount,
    currency,
    paymentDate,
    installmentNumber: clampInt(input.installmentNumber || 0, 0, 1200),
    installmentLabel,
    method,
    receiptNumber: clampString(input.receiptNumber, 60),
    notes: clampString(input.notes, 500),
    ownerUid,
    createdAt: serverTimestamp()
  };
}

function buildProjectPayload(input, ownerUid, isCreate = true) {
  const name = clampString(input.name, 140);
  if (!name) throw new Error('El nombre del proyecto es obligatorio.');
  const websiteUrl = normalizeUrl(input.websiteUrl, false);
  const imageUrl = normalizeUrl(input.imageUrl, true).slice(0, 400);
  const category = ALLOWED_PROJECT_CATEGORIES.includes(input.category) ? input.category : 'otro';
  const status = ALLOWED_PROJECT_STATUSES.includes(input.status) ? input.status : 'en_produccion';
  const currency = ALLOWED_CURRENCIES.includes(input.currency) ? input.currency : '$';

  const payload = {
    name,
    websiteUrl,
    clientId: clampString(input.clientId, 100),
    clientName: clampString(input.clientName, 120),
    category,
    status,
    deliveryDate: sanitizeYmd(input.deliveryDate),
    monthlyFee: clampNumber(input.monthlyFee, 0),
    currency,
    hasHostingSsl: Boolean(input.hasHostingSsl),
    imageUrl,
    technologies: clampString(input.technologies, 200),
    description: clampString(input.description, 1500),
    updatedAt: serverTimestamp()
  };

  if (isCreate) {
    payload.ownerUid = ownerUid;
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

// ===============================================================
// CRUD Firestore: Clientes, Pagos y Proyectos
// ===============================================================

function subscribeClients(onData, onError) {
  const uid = requireAuthorizedUid();
  const q = query(
    collection(db, 'clients'),
    where('ownerUid', '==', uid),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(list);
    },
    (err) => {
      console.error('Error escuchando clients:', err);
      if (onError) onError(err);
    }
  );
}

async function fetchClients() {
  const uid = requireAuthorizedUid();
  const q = query(
    collection(db, 'clients'),
    where('ownerUid', '==', uid),
    orderBy('updatedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function getClientById(clientId) {
  requireAuthorizedUid();
  const snap = await getDoc(doc(db, 'clients', clientId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

async function createClient(input) {
  const uid = requireAuthorizedUid();
  const payload = buildClientPayload(input, uid, true);
  const ref = await addDoc(collection(db, 'clients'), payload);
  return ref.id;
}

async function updateClient(clientId, input) {
  const uid = requireAuthorizedUid();
  const payload = buildClientPayload(input, uid, false);
  await updateDoc(doc(db, 'clients', clientId), payload);
}

async function deleteClient(clientId) {
  const uid = requireAuthorizedUid();
  // Desvincular proyectos asociados para mantener integridad referencial
  const projQuery = query(
    collection(db, 'projects'),
    where('ownerUid', '==', uid)
  );
  const projSnap = await getDocs(projQuery);
  const batch = writeBatch(db);
  projSnap.docs.forEach((pDoc) => {
    if (pDoc.data().clientId === clientId) {
      batch.update(pDoc.ref, { clientId: '', updatedAt: serverTimestamp() });
    }
  });
  batch.delete(doc(db, 'clients', clientId));
  await batch.commit();
}

async function upsertClientFromQuote(options) {
  const uid = requireAuthorizedUid();
  const {
    client = {},
    quoteNumber = '',
    currency = '$',
    totalAmount = 0,
    installmentAmount = 0,
    billingType = 'cuotas_presupuesto',
    totalInstallments = 2,
    planName = '',
    dueDay = 10
  } = options;

  const clientName = clampString(client.name, 120);
  if (!clientName) {
    throw new Error('Completá el nombre del cliente antes de guardar en Firebase.');
  }

  const existingClients = await fetchClients();
  const normalizedTargetName = clientName.toLowerCase();
  const normalizedTargetEmail = clampString(client.email, 120).toLowerCase();

  const match = existingClients.find((c) => {
    if (normalizedTargetEmail && c.email && c.email.toLowerCase() === normalizedTargetEmail) {
      return true;
    }
    return c.name && c.name.toLowerCase() === normalizedTargetName;
  });

  const resolvedInstallment = installmentAmount > 0
    ? installmentAmount
    : (billingType === 'cuotas_presupuesto' && totalInstallments > 0
      ? Math.round(totalAmount / totalInstallments)
      : totalAmount);

  if (match) {
    const merged = {
      ...match,
      name: clientName,
      phone: client.phone || match.phone || '',
      email: client.email || match.email || '',
      address: client.address || match.address || '',
      city: client.city || match.city || '',
      dni: client.dni || match.dni || '',
      billingType,
      planName: planName || match.planName || `Presupuesto ${quoteNumber}`,
      currency: ALLOWED_CURRENCIES.includes(currency) ? currency : (match.currency || '$'),
      quotedTotal: totalAmount > 0 ? totalAmount : (match.quotedTotal || 0),
      installmentAmount: resolvedInstallment > 0 ? resolvedInstallment : (match.installmentAmount || 0),
      totalInstallments: billingType === 'cuotas_presupuesto' ? totalInstallments : (billingType === 'pago_unico' ? 1 : 0),
      dueDay: match.dueDay || dueDay,
      quoteRef: quoteNumber || match.quoteRef || '',
      nextInstallmentLabel: ''
    };
    await updateClient(match.id, merged);
    return { id: match.id, created: false, name: clientName };
  }

  const nextDueDate = computeInitialDueDate(dueDay);
  const newId = await createClient({
    name: clientName,
    business: '',
    dni: client.dni || '',
    phone: client.phone || '',
    email: client.email || '',
    address: client.address || '',
    city: client.city || '',
    status: 'activo',
    billingType,
    planName: planName || `Presupuesto ${quoteNumber}`,
    currency: ALLOWED_CURRENCIES.includes(currency) ? currency : '$',
    quotedTotal: totalAmount,
    installmentAmount: resolvedInstallment,
    totalInstallments,
    paidInstallments: 0,
    dueDay,
    lastPaymentDate: '',
    lastPaymentAmount: 0,
    nextDueDate,
    nextInstallmentLabel: '',
    quoteRef: quoteNumber,
    notes: ''
  });
  return { id: newId, created: true, name: clientName };
}

function subscribePayments(onData, onError) {
  const uid = requireAuthorizedUid();
  const q = query(
    collection(db, 'payments'),
    where('ownerUid', '==', uid),
    orderBy('paymentDate', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(list);
    },
    (err) => {
      console.error('Error escuchando payments:', err);
      if (onError) onError(err);
    }
  );
}

async function recordPayment(clientObj, paymentInput) {
  const uid = requireAuthorizedUid();
  const freshClient = clientObj?.id ? (await getClientById(clientObj.id)) || clientObj : null;
  if (!freshClient || !freshClient.id) {
    throw new Error('Cliente no encontrado en Firebase.');
  }

  const nextPaidCount = clampInt((freshClient.paidInstallments || 0) + 1, 0, 1200);
  const paymentDate = sanitizeYmd(paymentInput.paymentDate) || getTodayYmd();
  const installmentNumber = paymentInput.installmentNumber !== undefined && paymentInput.installmentNumber !== ''
    ? clampInt(paymentInput.installmentNumber, 0, 1200)
    : nextPaidCount;

  const paymentPayload = buildPaymentPayload(
    {
      clientId: freshClient.id,
      clientName: freshClient.name,
      amount: paymentInput.amount,
      currency: paymentInput.currency || freshClient.currency || '$',
      paymentDate,
      installmentNumber,
      installmentLabel: paymentInput.installmentLabel || freshClient.nextInstallmentLabel || `Cuota ${installmentNumber}`,
      method: paymentInput.method || 'Transferencia Bancaria',
      receiptNumber: paymentInput.receiptNumber || '',
      notes: paymentInput.notes || ''
    },
    uid
  );

  const paymentRef = await addDoc(collection(db, 'payments'), paymentPayload);

  // Calcular próxima cuota y próximo vencimiento en la ficha del cliente
  const billingType = freshClient.billingType || 'abono_mensual';
  const totalInst = Math.trunc(Number(freshClient.totalInstallments) || 0);
  const isNowFullyPaid =
    (billingType === 'cuotas_presupuesto' && totalInst > 0 && nextPaidCount >= totalInst) ||
    (billingType === 'pago_unico' && nextPaidCount >= 1);

  let nextDueDate = '';
  if (billingType !== 'sin_plan' && !isNowFullyPaid) {
    if (paymentInput.customNextDueDate && sanitizeYmd(paymentInput.customNextDueDate)) {
      nextDueDate = sanitizeYmd(paymentInput.customNextDueDate);
    } else {
      const baseDate = freshClient.nextDueDate && freshClient.nextDueDate >= paymentDate
        ? freshClient.nextDueDate
        : paymentDate;
      nextDueDate = computeNextDueDate(baseDate, freshClient.dueDay || 10);
    }
  }

  const nextInstallmentLabel = computeNextInstallmentLabel(freshClient, nextPaidCount, nextDueDate);

  const updatedClientData = {
    ...freshClient,
    status: freshClient.status === 'moroso' ? 'activo' : freshClient.status,
    paidInstallments: nextPaidCount,
    lastPaymentDate: paymentDate,
    lastPaymentAmount: paymentPayload.amount,
    nextDueDate,
    nextInstallmentLabel
  };

  await updateClient(freshClient.id, updatedClientData);

  return {
    paymentId: paymentRef.id,
    paidInstallments: nextPaidCount,
    nextDueDate,
    nextInstallmentLabel
  };
}

async function deletePayment(paymentId) {
  requireAuthorizedUid();
  await deleteDoc(doc(db, 'payments', paymentId));
}

function subscribeProjects(onData, onError) {
  const uid = requireAuthorizedUid();
  const q = query(
    collection(db, 'projects'),
    where('ownerUid', '==', uid),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(list);
    },
    (err) => {
      console.error('Error escuchando projects:', err);
      if (onError) onError(err);
    }
  );
}

async function fetchProjects() {
  const uid = requireAuthorizedUid();
  const q = query(
    collection(db, 'projects'),
    where('ownerUid', '==', uid),
    orderBy('updatedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function getProjectById(projectId) {
  requireAuthorizedUid();
  const snap = await getDoc(doc(db, 'projects', projectId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

async function createProject(input) {
  const uid = requireAuthorizedUid();
  const payload = buildProjectPayload(input, uid, true);
  const ref = await addDoc(collection(db, 'projects'), payload);
  return ref.id;
}

async function updateProject(projectId, input) {
  const uid = requireAuthorizedUid();
  const payload = buildProjectPayload(input, uid, false);
  await updateDoc(doc(db, 'projects', projectId), payload);
}

async function deleteProject(projectId) {
  requireAuthorizedUid();
  await deleteDoc(doc(db, 'projects', projectId));
}

// ===============================================================
// Contadores Mensuales de Comprobantes en Firestore (counters)
// ===============================================================

const ALLOWED_COUNTER_TYPES = ['presupuesto', 'contrato', 'recibo'];

function buildCounterDocId(uid, docType, monthKey) {
  return `${uid}_${docType}_${monthKey}`;
}

async function getDocumentCounter(docType, monthKey) {
  const uid = requireAuthorizedUid();
  if (!ALLOWED_COUNTER_TYPES.includes(docType) || !/^\d{4}-\d{2}$/.test(monthKey)) {
    return null;
  }
  const ref = doc(db, 'counters', buildCounterDocId(uid, docType, monthKey));
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

async function saveDocumentCounter(docType, monthKey, seqNumber, formattedNumber) {
  const uid = requireAuthorizedUid();
  if (!ALLOWED_COUNTER_TYPES.includes(docType) || !/^\d{4}-\d{2}$/.test(monthKey)) {
    throw new Error('Tipo de comprobante o mes inválido para el contador.');
  }
  const seq = clampInt(seqNumber, 99, 9999);
  const lastNumber = clampString(formattedNumber || `${monthKey.slice(5)}-${String(seq).padStart(3, '0')}`, 20);
  const ref = doc(db, 'counters', buildCounterDocId(uid, docType, monthKey));
  const existing = await getDoc(ref);

  if (!existing.exists()) {
    await setDoc(ref, {
      docType,
      monthKey,
      lastSeq: seq,
      lastNumber,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { lastSeq: seq, lastNumber };
  }

  const prevSeq = Number(existing.data()?.lastSeq) || 99;
  if (seq <= prevSeq) {
    return { lastSeq: prevSeq, lastNumber: existing.data()?.lastNumber || lastNumber };
  }

  await updateDoc(ref, {
    lastSeq: seq,
    lastNumber,
    updatedAt: serverTimestamp()
  });
  return { lastSeq: seq, lastNumber };
}

// ===============================================================
// Pantalla Global de Inicio de Sesión con Google
// ===============================================================

let globalAuthGateMounted = false;

function mountGlobalAuthGate() {
  if (globalAuthGateMounted) {
    refreshGlobalAuthGate();
    return;
  }
  // Si la página ya tiene su propio #auth-gate (clientes.html / proyectos.html), no duplicar
  if (document.getElementById('auth-gate')) return;

  globalAuthGateMounted = true;
  const overlay = document.createElement('div');
  overlay.id = 'global-auth-gate';
  overlay.className = 'fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 no-print';
  document.body.appendChild(overlay);
  refreshGlobalAuthGate();
}

function refreshGlobalAuthGate() {
  if (!globalAuthGateMounted) return;
  const overlay = document.getElementById('global-auth-gate');
  if (!overlay) return;

  if (!authReady) {
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-7 max-w-sm w-full text-center space-y-3 shadow-2xl">
        <div class="w-10 h-10 mx-auto rounded-full border-4 border-sky-500/30 border-t-sky-400 animate-spin"></div>
        <p class="text-sm font-semibold text-slate-200">Verificando sesión con Google...</p>
      </div>
    `;
    return;
  }

  if (currentUser && isAuthorizedUser(currentUser)) {
    overlay.classList.add('hidden');
    return;
  }

  overlay.classList.remove('hidden');
  const isWrongAccount = Boolean(currentUser && !isAuthorizedUser(currentUser));
  const msgHtml = isWrongAccount
    ? 'La cuenta seleccionada no tiene acceso a este panel privado. Probá con otra cuenta de Google.'
    : 'Iniciá sesión con tu cuenta de Google para acceder a Presupuestos, Contratos, Recibos, Clientes y Proyectos.';

  overlay.innerHTML = `
    <div class="bg-slate-900 border border-slate-700/80 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl animate-fade-in">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center p-2.5">
        <img src="assets/logo.png" alt="CHAVO" class="max-h-11 max-w-full object-contain">
      </div>
      <div class="space-y-1.5">
        <h2 class="text-xl font-extrabold text-white tracking-tight">ServicioWeb David</h2>
        <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${msgHtml}</p>
      </div>
      <button type="button" id="btn-global-google-login"
        class="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-900 text-sm font-extrabold shadow-lg transition">
        <svg class="w-5 h-5" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
          <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
          <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
          <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
        </svg>
        <span>${isWrongAccount ? 'Cambiar cuenta de Google' : 'Iniciar sesión con Google'}</span>
      </button>
      <p id="global-auth-error" class="${lastAuthError ? '' : 'hidden'} text-xs text-rose-400 font-medium bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">${lastAuthError}</p>
      <p class="text-[11px] text-slate-500">Acceso protegido con Firebase Authentication</p>
    </div>
  `;

  const loginBtn = overlay.querySelector('#btn-global-google-login');
  if (loginBtn) {
    loginBtn.addEventListener('click', async () => {
      try {
        loginBtn.disabled = true;
        lastAuthError = '';
        if (isWrongAccount) {
          await logout();
        }
        await signInWithGoogle();
      } catch (err) {
        const msg = formatAuthError(err);
        if (msg) {
          lastAuthError = msg;
          refreshGlobalAuthGate();
        }
      } finally {
        const currentBtn = document.querySelector('#btn-global-google-login');
        if (currentBtn) currentBtn.disabled = false;
      }
    });
  }
}

// ===============================================================
// Widget Reutilizable de Sesión Firebase en el Header
// ===============================================================

const mountedAuthContainers = new Set();

function mountAuthHeaderButton(containerId) {
  if (!containerId) return;
  mountedAuthContainers.add(containerId);
  renderAuthButtonIn(containerId);
}

function refreshMountedAuthButtons() {
  mountedAuthContainers.forEach((id) => renderAuthButtonIn(id));
}

function renderAuthButtonIn(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!authReady) {
    container.innerHTML = `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
        <span class="w-2 h-2 rounded-full bg-slate-500 animate-pulse"></span>
        <span class="hidden sm:inline">Conectando...</span>
      </span>
    `;
    return;
  }

  if (currentUser && isAuthorizedUser(currentUser)) {
    const avatar = currentUser.photoURL
      ? `<img src="${currentUser.photoURL}" alt="" class="w-4 h-4 rounded-full object-cover" referrerpolicy="no-referrer">`
      : `<span class="w-2 h-2 rounded-full bg-emerald-400"></span>`;
    container.innerHTML = `
      <button type="button" data-action="firebase-logout"
        class="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30 transition"
        title="Conectado como ${currentUser.email} (Clic para cerrar sesión)">
        ${avatar}
        <span class="hidden sm:inline">Nube OK</span>
      </button>
    `;
    const btn = container.querySelector('[data-action="firebase-logout"]');
    if (btn) {
      btn.addEventListener('click', async () => {
        if (confirm(`¿Cerrar sesión de Firebase (${currentUser.email})?`)) {
          await logout();
        }
      });
    }
    return;
  }

  if (currentUser && !isAuthorizedUser(currentUser)) {
    container.innerHTML = `
      <button type="button" data-action="firebase-switch"
        class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 transition"
        title="Cuenta sin acceso. Cambiar cuenta de Google">
        <span>⚠️</span>
        <span class="hidden sm:inline">Cambiar cuenta</span>
      </button>
    `;
    const btn = container.querySelector('[data-action="firebase-switch"]');
    if (btn) {
      btn.addEventListener('click', async () => {
        await logout();
        await signInWithGoogle().catch((e) => alert(e.message));
      });
    }
    return;
  }

  container.innerHTML = `
    <button type="button" data-action="firebase-login"
      class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40 transition"
      title="Conectar con Google para usar Firebase">
      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.545 10.239v3.821h5.445c-.712 2.315-2.647 3.972-5.445 3.972a6.033 6.033 0 110-12.064c1.498 0 2.866.549 3.921 1.453l2.814-2.814A9.969 9.969 0 0012.545 2C7.021 2 2.543 6.477 2.543 12s4.478 10 10.002 10c8.396 0 10.249-7.85 9.426-11.748l-9.426-.013z"/>
      </svg>
      <span class="hidden sm:inline">Conectar</span>
    </button>
  `;
  const btn = container.querySelector('[data-action="firebase-login"]');
  if (btn) {
    btn.addEventListener('click', async () => {
      try {
        await signInWithGoogle();
      } catch (e) {
        if (e?.code !== 'auth/popup-closed-by-user') {
          alert(e?.message || 'No se pudo iniciar sesión con Google.');
        }
      }
    });
  }
}

// Exponer API tanto por ES modules como en window.FirebaseService para scripts clásicos
const FirebaseService = {
  ADMIN_EMAIL,
  DATABASE_ID,
  ALLOWED_CURRENCIES,
  ALLOWED_CLIENT_STATUSES,
  ALLOWED_BILLING_TYPES,
  ALLOWED_PAYMENT_METHODS,
  ALLOWED_PROJECT_CATEGORIES,
  ALLOWED_PROJECT_STATUSES,
  app,
  auth,
  db,
  getCurrentUser: () => currentUser,
  isAuthorized: () => isAuthorizedUser(currentUser),
  isAuthReady: () => authReady,
  onAuthReady,
  signInWithGoogle,
  logout,
  mountAuthHeaderButton,
  mountGlobalAuthGate,
  // Format & Schedule helpers
  getTodayYmd,
  sanitizeYmd,
  formatDateAR,
  formatMoney,
  daysDiffFromToday,
  computeNextDueDate,
  computeInitialDueDate,
  computeNextInstallmentLabel,
  computePaymentStatus,
  normalizeUrl,
  // Firestore CRUD
  subscribeClients,
  fetchClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
  upsertClientFromQuote,
  subscribePayments,
  recordPayment,
  deletePayment,
  subscribeProjects,
  fetchProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getDocumentCounter,
  saveDocumentCounter
};

window.FirebaseService = FirebaseService;
window.dispatchEvent(new CustomEvent('firebase-service-ready', { detail: FirebaseService }));

export default FirebaseService;
export {
  ADMIN_EMAIL,
  DATABASE_ID,
  app,
  auth,
  db,
  onAuthReady,
  signInWithGoogle,
  logout,
  mountAuthHeaderButton,
  mountGlobalAuthGate,
  getTodayYmd,
  sanitizeYmd,
  formatDateAR,
  formatMoney,
  daysDiffFromToday,
  computeNextDueDate,
  computeInitialDueDate,
  computeNextInstallmentLabel,
  computePaymentStatus,
  normalizeUrl,
  subscribeClients,
  fetchClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
  upsertClientFromQuote,
  subscribePayments,
  recordPayment,
  deletePayment,
  subscribeProjects,
  fetchProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getDocumentCounter,
  saveDocumentCounter
};
