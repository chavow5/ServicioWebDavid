/**
 * Numeración mensual correlativa (MM-100, MM-101, ...) y fechas locales (+14 días)
 * - Formato corto: MM-100 (ej. 12-100, 12-101; al cambiar de mes arranca en 01-100)
 * - Guarda el último número por tipo de comprobante y mes (YYYY-MM) en localStorage
 *   y lo sincroniza con Firebase Firestore (colección `counters`) cuando hay sesión activa.
 */
(function () {
  const COUNTER_PREFIX = 'doc_monthly_counter_v1_';
  const START_SEQ = 100;

  function getLocalTodayYmd() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysToYmd(ymd, days) {
    const clean = String(ymd || '').trim();
    let base;
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      const parts = clean.split('-').map(Number);
      base = new Date(parts[0], parts[1] - 1, parts[2]);
    } else {
      const now = new Date();
      base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }
    base.setDate(base.getDate() + (Number(days) || 0));
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getMonthContext(dateYmd) {
    const clean = /^\d{4}-\d{2}-\d{2}$/.test(String(dateYmd || '').trim())
      ? String(dateYmd).trim()
      : getLocalTodayYmd();
    const [year, month] = clean.split('-');
    return {
      monthKey: `${year}-${month}`,
      monthPrefix: month
    };
  }

  function formatMonthlyNumber(monthPrefix, seq) {
    const safeSeq = Math.max(START_SEQ, Math.trunc(Number(seq) || START_SEQ));
    return `${monthPrefix}-${String(safeSeq).padStart(3, '0')}`;
  }

  function parseMonthlyNumber(numStr, expectedMonthPrefix) {
    const match = String(numStr || '').trim().match(/^(\d{2})-(\d{3,4})$/);
    if (!match) return null;
    if (expectedMonthPrefix && match[1] !== expectedMonthPrefix) return null;
    const seq = parseInt(match[2], 10);
    return Number.isFinite(seq) && seq >= START_SEQ ? seq : null;
  }

  function storageKey(docType, monthKey) {
    return `${COUNTER_PREFIX}${docType}_${monthKey}`;
  }

  function readLocalCounter(docType, monthKey) {
    try {
      const raw = localStorage.getItem(storageKey(docType, monthKey));
      if (!raw) return START_SEQ - 1;
      const parsed = JSON.parse(raw);
      const seq = Math.trunc(Number(parsed?.lastSeq));
      return Number.isFinite(seq) && seq >= START_SEQ - 1 ? seq : START_SEQ - 1;
    } catch {
      return START_SEQ - 1;
    }
  }

  function writeLocalCounter(docType, monthKey, lastSeq, lastNumber) {
    try {
      const prev = readLocalCounter(docType, monthKey);
      const next = Math.max(prev, Math.trunc(Number(lastSeq) || START_SEQ - 1));
      localStorage.setItem(
        storageKey(docType, monthKey),
        JSON.stringify({ lastSeq: next, lastNumber: lastNumber || '' })
      );
      return next;
    } catch {
      return lastSeq;
    }
  }

  function getLocalLastSeq(docType, dateYmd, historyNumbers = []) {
    const { monthKey, monthPrefix } = getMonthContext(dateYmd);
    let maxSeq = readLocalCounter(docType, monthKey);
    if (Array.isArray(historyNumbers)) {
      historyNumbers.forEach((n) => {
        const parsed = parseMonthlyNumber(n, monthPrefix);
        if (parsed !== null && parsed > maxSeq) {
          maxSeq = parsed;
        }
      });
    }
    return maxSeq;
  }

  function getNextNumber(docType, dateYmd, historyNumbers = []) {
    const { monthPrefix } = getMonthContext(dateYmd);
    const lastSeq = getLocalLastSeq(docType, dateYmd, historyNumbers);
    return formatMonthlyNumber(monthPrefix, Math.max(START_SEQ, lastSeq + 1));
  }

  function ensureCurrentMonthNumber(docType, currentNum, dateYmd, historyNumbers = []) {
    const { monthPrefix } = getMonthContext(dateYmd);
    const parsed = parseMonthlyNumber(currentNum, monthPrefix);
    if (parsed !== null) {
      return formatMonthlyNumber(monthPrefix, parsed);
    }
    return getNextNumber(docType, dateYmd, historyNumbers);
  }

  function commitUsedNumber(docType, numStr, dateYmd) {
    const { monthKey, monthPrefix } = getMonthContext(dateYmd);
    const seq = parseMonthlyNumber(numStr, monthPrefix);
    if (seq === null) return null;
    const formatted = formatMonthlyNumber(monthPrefix, seq);
    writeLocalCounter(docType, monthKey, seq, formatted);

    if (window.FirebaseService?.isAuthorized?.() && window.FirebaseService?.saveDocumentCounter) {
      window.FirebaseService
        .saveDocumentCounter(docType, monthKey, seq, formatted)
        .catch((err) => console.warn('No se pudo sincronizar el contador en Firebase:', err?.message || err));
    }
    return { monthKey, seq, formatted };
  }

  function applyCloudCounter(docType, monthKey, cloudLastSeq, cloudLastNumber) {
    const seq = Math.trunc(Number(cloudLastSeq));
    if (!Number.isFinite(seq) || seq < START_SEQ) return;
    writeLocalCounter(docType, monthKey, seq, cloudLastNumber || '');
  }

  window.DocNumbering = {
    START_SEQ,
    getLocalTodayYmd,
    addDaysToYmd,
    getMonthContext,
    formatMonthlyNumber,
    parseMonthlyNumber,
    getLocalLastSeq,
    getNextNumber,
    ensureCurrentMonthNumber,
    commitUsedNumber,
    applyCloudCounter
  };
})();
