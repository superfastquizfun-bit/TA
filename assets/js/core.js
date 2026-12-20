/* ==========================================================================
   DKSFQ Tech — core behaviour, loaded on every page (≈6 KB)
   Header, mobile menu, products dropdown, active nav, scroll reveal, year.
   Page-specific behaviour lives in its own file (home.js, work.js, …).
   ========================================================================== */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header elevation on scroll ---------- */
  function updateScrollUI() {
    const header = document.getElementById('mainHeader');
    if (header) {
      header.classList.toggle('header-scrolled', window.scrollY > 8);
    }
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });

  /* ---------- mobile menu ---------- */
  function initMobileMenu() {
    const btn = document.getElementById('mobileMenuBtn');
    const menu = document.getElementById('mobileMenu');
    if (!btn || !menu) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });

    menu.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        menu.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- products dropdown ---------- */
  function initProductsMenu() {
    const btn = document.getElementById('productsMenuBtn');
    const panel = document.getElementById('productsDropdown');
    if (!btn || !panel) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = panel.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
    });

    document.addEventListener('click', () => {
      panel.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        panel.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- active nav state (no JS routing, real URLs) ---------- */
  function markActiveNav() {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    document.querySelectorAll('[data-nav]').forEach((link) => {
      const section = link.getAttribute('data-nav');
      const map = {
        services: ['/services'],
        work: ['/work'],
        about: ['/about'],
        process: ['/process'],
        contact: ['/contact'],
      };
      const prefixes = map[section] || [];
      const active = prefixes.some((p) => path === p || path.startsWith(p + '/'));
      if (active) {
        link.setAttribute('aria-current', 'page');
        link.classList.add('text-cyan-300');
      }
    });
  }

  /* ---------- scroll reveal ---------- */
  function initScrollReveal() {
    const targets = document.querySelectorAll('.reveal-on-scroll, .reveal-card');
    if (!targets.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) observer.observe(el);
    });
  }

  /* ---------- footer year ---------- */
  function stampYear() {
    const y = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach((el) => {
      el.textContent = y;
    });
  }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.applyContactLinks === 'function') window.applyContactLinks();
    initMobileMenu();
    initProductsMenu();
    markActiveNav();
    initScrollReveal();
    stampYear();
    updateScrollUI();
    if (window.lucide) window.lucide.createIcons();
  });

  window.initScrollReveal = initScrollReveal;
})();
