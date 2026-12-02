/**
 * Módulo de Proyectos Realizados / Portfolio Web (Firebase Firestore)
 * Adaptado a móvil y conectado con Clientes, Contratos y Recibos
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
  computePaymentStatus,
  subscribeProjects,
  createProject,
  updateProject,
  deleteProject,
  subscribeClients
} from './firebase-service.js';

let projectsList = [];
let clientsList = [];
let activeCategory = 'todos';
let activeStatus = 'todos';
let searchTerm = '';

let unsubProjects = null;
let unsubClients = null;

const CATEGORY_META = {
  'landing-page': { label: 'Landing Page', icon: '🚀' },
  'catalogo-digital': { label: 'Catálogo Digital', icon: '📖' },
  'ecommerce-whatsapp': { label: 'Ecommerce WhatsApp', icon: '🛒' },
  'ecommerce-tiendanube': { label: 'Tienda Nube', icon: '☁️' },
  'software-personalizado': { label: 'Software / App', icon: '💻' },
  'excel-formulas': { label: 'Excel / Automatiz.', icon: '📊' },
  otro: { label: 'Proyecto Web', icon: '✨' }
};

const STATUS_META = {
  en_produccion: { label: 'En Producción', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  mantenimiento: { label: 'Mantenimiento', cls: 'bg-sky-100 text-sky-800 border-sky-300' },
  en_desarrollo: { label: 'En Desarrollo', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
  pausado: { label: 'Pausado', cls: 'bg-slate-100 text-slate-600 border-slate-300' }
};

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
    const fabEl = document.getElementById('btn-fab-new-project');
    const gateMsg = document.getElementById('auth-gate-message');
    const signInBtnText = document.getElementById('btn-google-signin-text');

    loadingEl?.classList.add('hidden');
    cleanupListeners();

    if (!user) {
      gateEl?.classList.remove('hidden');
      appEl?.classList.add('hidden');
      fabEl?.classList.add('hidden');
      if (gateMsg) {
        gateMsg.textContent = 'Iniciá sesión con tu cuenta de Google para cargar tus páginas web terminadas, compartir links desde tu celular y vincularlas con tus clientes.';
      }
      if (signInBtnText) signInBtnText.textContent = 'Iniciar sesión con Google';
      return;
    }

    if (!isAuthorized) {
      gateEl?.classList.remove('hidden');
      appEl?.classList.add('hidden');
      fabEl?.classList.add('hidden');
      if (gateMsg) {
        gateMsg.textContent = 'La cuenta con la que iniciaste sesión no tiene permiso para acceder a este panel privado.';
      }
      if (signInBtnText) signInBtnText.textContent = 'Cambiar a cuenta autorizada';
      return;
    }

    gateEl?.classList.add('hidden');
    appEl?.classList.remove('hidden');
    fabEl?.classList.remove('hidden');
    startRealtimeSync();
  });
}

function cleanupListeners() {
  if (unsubProjects) { unsubProjects(); unsubProjects = null; }
  if (unsubClients) { unsubClients(); unsubClients = null; }
}

function startRealtimeSync() {
  unsubProjects = subscribeProjects(
    (list) => {
      projectsList = list;
      renderAll();
    },
    (err) => showToast('Error cargando proyectos: ' + (err.message || err.code), 'error')
  );

  unsubClients = subscribeClients(
    (list) => {
      clientsList = list;
      populateClientsDropdown();
      renderProjectsGrid();
    },
    () => {}
  );
}

// ===============================================================
// Renderizado
// ===============================================================

function renderAll() {
  renderKpis();
  renderProjectsGrid();
}

function renderKpis() {
  const total = projectsList.length;
  const live = projectsList.filter((p) => p.status === 'en_produccion' || p.status === 'mantenimiento').length;
  const hosting = projectsList.filter((p) => p.hasHostingSsl).length;

  const recurringByCurrency = {};
  projectsList
    .filter((p) => p.status !== 'pausado' && Number(p.monthlyFee) > 0)
    .forEach((p) => {
      const cur = p.currency || '$';
      recurringByCurrency[cur] = (recurringByCurrency[cur] || 0) + Number(p.monthlyFee);
    });

  const recurringText = Object.keys(recurringByCurrency).length
    ? Object.entries(recurringByCurrency).map(([cur, val]) => formatMoney(val, cur)).join(' + ')
    : '$ 0';

  setText('kpi-total-projects', total);
  setText('kpi-live-projects', live);
  setText('kpi-hosting-projects', hosting);
  setText('kpi-recurring-income', recurringText);
}

function populateClientsDropdown() {
  const select = document.getElementById('p-client-id');
  if (!select) return;
  const currentVal = select.value;
  select.innerHTML = `<option value="">— Sin cliente / Proyecto propio —</option>` +
    clientsList.map((c) => `<option value="${escapeAttr(c.id)}">${escapeHtml(c.name)}${c.business ? ' (' + escapeHtml(c.business) + ')' : ''}</option>`).join('');
  if (currentVal && clientsList.some((c) => c.id === currentVal)) {
    select.value = currentVal;
  }
}

function getFilteredProjects() {
  const q = searchTerm.trim().toLowerCase();
  return projectsList.filter((p) => {
    if (activeCategory !== 'todos' && p.category !== activeCategory) return false;
    if (activeStatus !== 'todos' && p.status !== activeStatus) return false;
    if (!q) return true;
    const hay = [
      p.name, p.websiteUrl, p.clientName, p.technologies, p.description,
      CATEGORY_META[p.category]?.label || ''
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

function renderProjectsGrid() {
  const grid = document.getElementById('projects-grid');
  const emptyEl = document.getElementById('projects-empty');
  if (!grid || !emptyEl) return;

  const filtered = getFilteredProjects();
  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  grid.innerHTML = filtered.map((p) => buildProjectCardHtml(p)).join('');
}

function extractHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function buildProjectCardHtml(p) {
  const cat = CATEGORY_META[p.category] || CATEGORY_META.otro;
  const st = STATUS_META[p.status] || STATUS_META.en_produccion;
  const host = extractHostname(p.websiteUrl);
  const faviconUrl = `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`;

  const linkedClient = p.clientId ? clientsList.find((c) => c.id === p.clientId) : null;
  const clientPaymentBadge = linkedClient
    ? (() => {
        const ps = computePaymentStatus(linkedClient);
        return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${ps.badgeClass}">${escapeHtml(ps.label)}</span>`;
      })()
    : '';

  const previewHeader = p.imageUrl
    ? `
      <a href="${escapeAttr(p.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="block relative h-36 bg-slate-900 overflow-hidden group">
        <img src="${escapeAttr(p.imageUrl)}" alt="${escapeAttr(p.name)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" loading="lazy">
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"></div>
        <div class="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
          <span class="text-[11px] font-mono bg-slate-950/75 backdrop-blur px-2 py-0.5 rounded-md truncate border border-white/15">${escapeHtml(host)}</span>
          <span class="text-xs font-bold bg-cyan-600 px-2 py-0.5 rounded-md flex-shrink-0">Abrir ↗</span>
        </div>
      </a>
    `
    : `
      <a href="${escapeAttr(p.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="block bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 p-3.5 group">
        <!-- Mini Browser Bar -->
        <div class="flex items-center gap-2 bg-slate-950/70 rounded-lg px-2.5 py-1.5 border border-slate-700/80">
          <div class="flex items-center gap-1 flex-shrink-0">
            <span class="w-2 h-2 rounded-full bg-red-400/80"></span>
            <span class="w-2 h-2 rounded-full bg-amber-400/80"></span>
            <span class="w-2 h-2 rounded-full bg-emerald-400/80"></span>
          </div>
          <span class="text-[11px] font-mono text-cyan-200 truncate flex-1">${escapeHtml(host)}</span>
          <span class="text-[11px] text-cyan-400 font-bold group-hover:translate-x-0.5 transition">↗</span>
        </div>
        <div class="flex items-center gap-3 mt-3">
          <div class="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center overflow-hidden flex-shrink-0">
            <img src="${escapeAttr(faviconUrl)}" alt="" class="w-7 h-7 object-contain" onerror="this.style.display='none';this.nextElementSibling.style.display='block';">
            <span class="text-xl hidden">${cat.icon}</span>
          </div>
          <div class="min-w-0">
            <p class="text-xs font-semibold text-cyan-300">${cat.icon} ${escapeHtml(cat.label)}</p>
            <p class="text-sm font-extrabold text-white truncate leading-tight">${escapeHtml(p.name)}</p>
          </div>
        </div>
      </a>
    `;

  const techPills = (p.technologies || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5)
    .map((t) => `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">${escapeHtml(t)}</span>`)
    .join('');

  const contractLink = `contrato.html?projectId=${encodeURIComponent(p.id)}${p.clientId ? '&clientId=' + encodeURIComponent(p.clientId) : ''}`;
  const receiptLink = p.clientId
    ? `recibo.html?clientId=${encodeURIComponent(p.clientId)}${p.monthlyFee > 0 ? '&amount=' + encodeURIComponent(p.monthlyFee) + '&currency=' + encodeURIComponent(p.currency || '$') : ''}`
    : `recibo.html`;

  return `
    <article class="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between overflow-hidden hover:shadow-md transition">
      <div>
        ${previewHeader}
        <div class="p-4 space-y-3">
          <!-- Title & Status -->
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 class="text-base font-extrabold text-slate-900 leading-snug">${escapeHtml(p.name)}</h3>
              <a href="${escapeAttr(p.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-mono text-cyan-700 hover:underline break-all block mt-0.5">
                ${escapeHtml(p.websiteUrl)}
              </a>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold border whitespace-nowrap flex-shrink-0 ${st.cls}">
              ${escapeHtml(st.label)}
            </span>
          </div>

          <!-- Client & Monthly Fee Row -->
          <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80 space-y-1.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-500 font-medium truncate">
                👤 ${p.clientName ? `<strong class="text-slate-800">${escapeHtml(p.clientName)}</strong>` : 'Proyecto propio'}
              </span>
              ${clientPaymentBadge}
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-200/70">
              <span class="font-mono font-bold text-slate-800">
                ${p.monthlyFee > 0 ? `Abono: ${formatMoney(p.monthlyFee, p.currency || '$')}/mes` : 'Sin abono mensual'}
              </span>
              <div class="flex items-center gap-1.5">
                ${p.hasHostingSsl ? `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">🔒 SSL</span>` : ''}
                ${p.deliveryDate ? `<span class="text-slate-500 font-mono">📅 ${formatDateAR(p.deliveryDate)}</span>` : ''}
              </div>
            </div>
          </div>

          ${p.description ? `<p class="text-xs text-slate-600 leading-relaxed line-clamp-3">${escapeHtml(p.description)}</p>` : ''}
          ${techPills ? `<div class="flex flex-wrap gap-1">${techPills}</div>` : ''}
        </div>
      </div>

      <!-- Footer Actions (Thumb-friendly for Mobile) -->
      <div class="px-3.5 py-3 bg-slate-50 border-t border-slate-200/80 space-y-2">
        <div class="grid grid-cols-2 gap-2">
          <a href="${escapeAttr(p.websiteUrl)}" target="_blank" rel="noopener noreferrer"
            class="min-h-[40px] px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-[0.98] text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 transition">
            <span>🌐</span><span>Abrir Web</span>
          </a>
          <button type="button" data-action="copy-url" data-id="${escapeAttr(p.id)}"
            class="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition">
            <span>📋</span><span>Copiar Link</span>
          </button>
        </div>

        <div class="grid grid-cols-4 gap-1 text-[11px]">
          <button type="button" data-action="share" data-id="${escapeAttr(p.id)}" class="py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 font-semibold transition">
            Compartir
          </button>
          <a href="${escapeAttr(contractLink)}" class="py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 font-semibold text-center transition">
            Contrato
          </a>
          <a href="${escapeAttr(receiptLink)}" class="py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 font-semibold text-center transition">
            Recibo
          </a>
          <button type="button" data-action="edit" data-id="${escapeAttr(p.id)}" class="py-1.5 rounded-lg bg-white hover:bg-cyan-50 text-cyan-800 border border-slate-200 font-bold transition">
            Editar
          </button>
        </div>
      </div>
    </article>
  `;
}

// ===============================================================
// Eventos
// ===============================================================

function setupUIEvents() {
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

  ['btn-new-project-top', 'btn-fab-new-project', 'btn-empty-new-project'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', () => openProjectModal(null));
  });

  ['btn-close-project-modal', 'btn-cancel-project'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', () => closeModal('modal-project'));
  });
  document.getElementById('modal-project')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-project') closeModal('modal-project');
  });

  // Sync client name & monthly fee when picking a client from dropdown
  document.getElementById('p-client-id')?.addEventListener('change', (e) => {
    const cid = e.target.value;
    const c = clientsList.find((x) => x.id === cid);
    if (c) {
      setVal('p-client-name', c.business ? `${c.name} (${c.business})` : c.name);
      if (Number(val('p-monthly-fee')) === 0 && c.installmentAmount > 0) {
        setVal('p-monthly-fee', c.installmentAmount);
        setVal('p-currency', c.currency || '$');
      }
    }
  });

  // Submit project form
  document.getElementById('form-project')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-project');
    const id = val('project-id');
    const selectedClientId = val('p-client-id');
    const linkedClient = clientsList.find((c) => c.id === selectedClientId);

    const payload = {
      name: val('p-name'),
      websiteUrl: val('p-url'),
      clientId: linkedClient ? linkedClient.id : '',
      clientName: val('p-client-name') || (linkedClient ? linkedClient.name : ''),
      category: val('p-category'),
      status: val('p-status'),
      deliveryDate: val('p-delivery-date'),
      currency: val('p-currency'),
      monthlyFee: Number(val('p-monthly-fee')) || 0,
      hasHostingSsl: Boolean(document.getElementById('p-hosting-ssl')?.checked),
      technologies: val('p-technologies'),
      imageUrl: val('p-image-url'),
      description: val('p-description')
    };

    try {
      if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
      if (id) {
        await updateProject(id, payload);
        showToast('Proyecto actualizado en Firebase', 'success');
      } else {
        await createProject(payload);
        showToast('Proyecto guardado en Firebase', 'success');
      }
      closeModal('modal-project');
    } catch (err) {
      showToast(err?.message || 'Error al guardar proyecto', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Guardar Proyecto'; }
    }
  });

  // Delete project
  document.getElementById('btn-delete-project')?.addEventListener('click', async () => {
    const id = val('project-id');
    if (!id || !confirm('¿Eliminar este proyecto de Firebase?')) return;
    try {
      await deleteProject(id);
      closeModal('modal-project');
      showToast('Proyecto eliminado', 'info');
    } catch (err) {
      showToast(err?.message || 'No se pudo eliminar el proyecto', 'error');
    }
  });

  // Search & filters
  document.getElementById('input-search')?.addEventListener('input', (e) => {
    searchTerm = e.target.value || '';
    renderProjectsGrid();
  });

  document.getElementById('select-status-filter')?.addEventListener('change', (e) => {
    activeStatus = e.target.value || 'todos';
    renderProjectsGrid();
  });

  document.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat || 'todos';
      document.querySelectorAll('.cat-pill').forEach((b) => {
        const match = b.dataset.cat === activeCategory;
        b.classList.toggle('bg-slate-900', match);
        b.classList.toggle('text-white', match);
        b.classList.toggle('font-bold', match);
        b.classList.toggle('bg-slate-100', !match);
        b.classList.toggle('text-slate-700', !match);
        b.classList.toggle('font-semibold', !match);
      });
      renderProjectsGrid();
    });
  });

  // Delegated card actions
  document.getElementById('projects-grid')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    const project = projectsList.find((p) => p.id === id);
    if (!project) return;

    if (action === 'edit') {
      openProjectModal(project);
    } else if (action === 'copy-url') {
      try {
        await navigator.clipboard.writeText(project.websiteUrl);
        showToast('Link copiado al portapapeles', 'success');
      } catch {
        prompt('Copiá el enlace:', project.websiteUrl);
      }
    } else if (action === 'share') {
      const shareText = `Te comparto este proyecto web desarrollado por David Ramirez: ${project.name} - ${project.websiteUrl}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: project.name, text: shareText, url: project.websiteUrl });
          return;
        } catch {
          // User cancelled or fallback to WhatsApp
        }
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
    }
  });
}

function openProjectModal(project) {
  const modal = document.getElementById('modal-project');
  const titleEl = document.getElementById('modal-project-title');
  const deleteBtn = document.getElementById('btn-delete-project');

  populateClientsDropdown();

  if (project) {
    setVal('project-id', project.id);
    setVal('p-name', project.name);
    setVal('p-url', project.websiteUrl);
    setVal('p-client-id', clientsList.some((c) => c.id === project.clientId) ? project.clientId : '');
    setVal('p-client-name', project.clientName);
    setVal('p-category', project.category || 'otro');
    setVal('p-status', project.status || 'en_produccion');
    setVal('p-delivery-date', project.deliveryDate || '');
    setVal('p-currency', project.currency || '$');
    setVal('p-monthly-fee', project.monthlyFee || 0);
    const sslCheck = document.getElementById('p-hosting-ssl');
    if (sslCheck) sslCheck.checked = Boolean(project.hasHostingSsl);
    setVal('p-technologies', project.technologies || '');
    setVal('p-image-url', project.imageUrl || '');
    setVal('p-description', project.description || '');
    if (titleEl) titleEl.textContent = `Editar: ${project.name}`;
    deleteBtn?.classList.remove('hidden');
  } else {
    document.getElementById('form-project')?.reset();
    setVal('project-id', '');
    setVal('p-category', 'landing-page');
    setVal('p-status', 'en_produccion');
    setVal('p-delivery-date', getTodayYmd());
    setVal('p-currency', '$');
    setVal('p-monthly-fee', '0');
    const sslCheck = document.getElementById('p-hosting-ssl');
    if (sslCheck) sslCheck.checked = true;
    if (titleEl) titleEl.textContent = 'Nuevo Proyecto Web';
    deleteBtn?.classList.add('hidden');
  }

  modal?.classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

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
