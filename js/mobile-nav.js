/**
 * Menú Hamburguesa Responsive para Móvil y Tablet (< lg)
 */
(function () {
  function initMobileNav() {
    const btn = document.getElementById('btn-mobile-menu');
    const drawer = document.getElementById('mobile-nav-drawer');
    if (!btn || !drawer) return;

    const iconOpen = btn.querySelector('[data-menu-icon="open"]');
    const iconClose = btn.querySelector('[data-menu-icon="close"]');

    function setOpen(isOpen) {
      drawer.classList.toggle('hidden', !isOpen);
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (iconOpen) iconOpen.classList.toggle('hidden', isOpen);
      if (iconClose) iconClose.classList.toggle('hidden', !isOpen);
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isCurrentlyHidden = drawer.classList.contains('hidden');
      setOpen(isCurrentlyHidden);
    });

    drawer.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('click', (e) => {
      if (drawer.classList.contains('hidden')) return;
      if (!drawer.contains(e.target) && !btn.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
        setOpen(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && !drawer.classList.contains('hidden')) {
        setOpen(false);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileNav);
  } else {
    initMobileNav();
  }
})();
