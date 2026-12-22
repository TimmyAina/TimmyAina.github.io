/* ══════════════════════════════════════════════════════════════════
   TIMMY AINA — PORTFOLIO 2026 · main.js
   Vanilla JavaScript. No dependencies, no build step.
   Modules: preloader · cursor · reveal · counters · tabs ·
            clock · scroll dock · nav · fit-display · tilt
   ══════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine   = window.matchMedia('(hover: hover) and (pointer: fine)');
  let reduceMotion = mqReduce.matches;

  /* ─────────────────────────── REVEALS ─────────────────────────── */
  let revealsStarted = false;

  function startReveals() {
    if (revealsStarted) return;
    revealsStarted = true;

    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(el => el.classList.add('in'));
      initCounters();
      return;
    }

    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          obs.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

    items.forEach(el => io.observe(el));
    initCounters();
  }

  /* ────────────────────────── 1 · PRELOADER ────────────────────── */
  const intro = $('#intro');

  function finishIntro(instant = false) {
    if (!intro || intro.classList.contains('done')) {
      document.body.classList.remove('is-loading');
      startReveals();
      return;
    }
    intro.classList.add('done');
    document.body.classList.remove('is-loading');
    if (instant) {
      intro.style.display = 'none';
    } else {
      setTimeout(() => { intro.style.display = 'none'; }, 950);
    }
    startReveals();
  }

  function runIntro() {
    if (!intro) { document.body.classList.remove('is-loading'); startReveals(); return; }
    if (reduceMotion) { finishIntro(true); return; }

    const canvas = $('#intro-canvas');
    if (!canvas) { finishIntro(true); return; }

    const ctx = canvas.getContext('2d');
    const pctEl = $('#intro-pct');
    const skipBtn = $('#intro-skip');
    const palette = ['#38bdf8', '#f472b6', '#fb923c', '#facc15', '#a78bfa', '#34d399', '#f87171', '#22d3ee'];
    const arrows = [];
    let w = 0, h = 0, dpr = 1, raf = 0, done = false;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    /* Scatter — clusters left and right of centre, like the reference intro */
    const count = w < 640 ? 22 : 40;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const clusterX = w / 2 + side * (w * 0.15 + Math.random() * w * 0.2);
      const clusterY = h / 2 + (Math.random() - 0.5) * h * 0.55;
      arrows.push({
        x: clusterX + (Math.random() - 0.5) * 170,
        y: clusterY + (Math.random() - 0.5) * 170,
        size: 10 + Math.random() * 13,
        rot: (Math.random() - 0.5) * 1.7,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        color: palette[(Math.random() * palette.length) | 0],
        phase: Math.random() * Math.PI * 2
      });
    }

    function drawArrow(a, t) {
      const bob = Math.sin(t / 850 + a.phase) * 5;
      ctx.save();
      ctx.translate(a.x, a.y + bob);
      ctx.rotate(a.rot + Math.sin(t / 1400 + a.phase) * 0.14);
      const k = a.size / 24;
      ctx.scale(k, k);
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.moveTo(4, 2);
      ctx.lineTo(20.5, 12.4);
      ctx.lineTo(13.2, 13.6);
      ctx.lineTo(16.6, 20.2);
      ctx.lineTo(12.8, 22);
      ctx.lineTo(9.6, 15.4);
      ctx.lineTo(4, 19.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const DURATION = 1700;
    const start = performance.now();

    function frame(t) {
      if (done) return;
      const pct = Math.min(100, Math.round(((t - start) / DURATION) * 100));
      if (pctEl) pctEl.textContent = pct + '%';

      ctx.clearRect(0, 0, w, h);
      const k = pct / 100;
      for (const a of arrows) {
        a.x += a.vx * (1 - k) + (w / 2 - a.x) * 0.0005 * k;
        a.y += a.vy * (1 - k) + (h / 2 - a.y) * 0.0005 * k;
        drawArrow(a, t);
      }

      if (pct < 100) {
        raf = requestAnimationFrame(frame);
      } else {
        setTimeout(() => finishIntro(), 180);
      }
    }
    raf = requestAnimationFrame(frame);

    const skip = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      finishIntro();
    };

    if (skipBtn) skipBtn.addEventListener('click', skip);
    /* Hard safety net — never trap a visitor behind the intro */
    setTimeout(() => { if (!intro.classList.contains('done')) skip(); }, 4200);

    mqReduce.addEventListener?.('change', e => {
      if (e.matches) { reduceMotion = true; skip(); }
    });
  }

  /* ─────────────────────── 2 · CUSTOM CURSOR ───────────────────── */
  function initCursor() {
    if (!mqFine.matches) return;

    const dot = $('#cursor-dot');
    const ring = $('#cursor-ring');
    const trail = $('#cursor-trail');
    if (!dot || !ring || !trail) return;

    const tctx = trail.getContext('2d');
    let cw = window.innerWidth, ch = window.innerHeight, cdpr = 1;

    function resize() {
      cdpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      trail.width = Math.round(cw * cdpr);
      trail.height = Math.round(ch * cdpr);
      tctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    document.body.classList.add('cursor-on');
    dot.style.opacity = '0';
    ring.style.opacity = '0';

    let mx = cw / 2, my = ch / 2, rx = mx, ry = my, shown = false;
    const pts = [];

    window.addEventListener('mousemove', e => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      if (!shown) { shown = true; dot.style.opacity = '1'; ring.style.opacity = '1'; }
      if (!reduceMotion) {
        pts.push({ x: mx, y: my, t: performance.now(), c: Math.random() < 0.25 ? '#38bdf8' : '#ffffff' });
        if (pts.length > 70) pts.shift();
      }
    }, { passive: true });

    function loop(t) {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;

      tctx.clearRect(0, 0, cw, ch);
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i], age = t - p.t;
        if (age > 430) { pts.splice(i, 1); continue; }
        const a = 1 - age / 430;
        tctx.globalAlpha = a * 0.75;
        tctx.fillStyle = p.c;
        tctx.beginPath();
        tctx.arc(p.x + Math.sin(i * 1.3 + age * 0.02) * age * 0.02, p.y, 1.7 * a + 0.4, 0, Math.PI * 2);
        tctx.fill();
      }
      tctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    const HOVER = 'a, button, [role="tab"], .card, .chip';
    document.addEventListener('mouseover', e => { if (e.target.closest?.(HOVER)) ring.classList.add('is-hover'); });
    document.addEventListener('mouseout',  e => { if (e.target.closest?.(HOVER)) ring.classList.remove('is-hover'); });
    document.addEventListener('mousedown', () => ring.classList.add('is-down'));
    document.addEventListener('mouseup',   () => ring.classList.remove('is-down'));
  }

  /* ───────────────────────── 3 · COUNTERS ──────────────────────── */
  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length) return;

    const run = el => {
      const target = parseInt(el.dataset.count, 10) || 0;
      const pad = parseInt(el.dataset.pad, 10) || 0;
      if (reduceMotion) { el.textContent = String(target).padStart(pad, '0'); return; }
      const t0 = performance.now(), dur = 1200;
      const step = t => {
        const k = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = String(Math.round(target * e)).padStart(pad, '0');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }

    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (en.isIntersecting) { run(en.target); obs.unobserve(en.target); }
      });
    }, { threshold: 0.6 });

    els.forEach(el => io.observe(el));
  }

  /* ─────────────────────────── 4 · TABS ────────────────────────── */
  function initTabs() {
    const tablist = $('.arch-tabs');
    if (!tablist) return;
    const tabs = $$('.arch-tab', tablist);
    if (!tabs.length) return;

    const activate = tab => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', e => {
        let j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) {
          e.preventDefault();
          activate(tabs[j]);
          tabs[j].focus();
        }
      });
    });

    activate(tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0]);
  }

  /* ─────────────────────────── 5 · CLOCK ───────────────────────── */
  function initClock() {
    const el = $('#dock-clock');
    if (!el) return;
    let fmt = null;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      });
    } catch (_) { /* fall back to local time */ }
    const paint = () => {
      const now = new Date();
      el.textContent = fmt ? fmt.format(now) : now.toTimeString().slice(0, 5);
    };
    paint();
    setInterval(paint, 15000);
  }

  /* ─────────────────────── 6 · SCROLL DOCK + NAV ───────────────── */
  function initScroll() {
    const progress = $('#scroll-progress');
    const nav = $('#nav');
    const links = $$('#nav-links a');
    const sections = ['about', 'flagships', 'matrix', 'contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    let ticking = false;
    function update() {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;
      if (progress) progress.style.width = (p * 100).toFixed(2) + '%';
      if (nav) nav.classList.toggle('is-scrolled', doc.scrollTop > 20);
    }
    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    if ('IntersectionObserver' in window && sections.length) {
      const map = new Map();
      links.forEach(a => map.set(a.getAttribute('href'), a));
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            links.forEach(a => a.classList.remove('active'));
            const a = map.get('#' + en.target.id);
            if (a) a.classList.add('active');
          }
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      sections.forEach(s => io.observe(s));
    }
  }

  /* ────────────────────────── 7 · MOBILE NAV ───────────────────── */
  function initNav() {
    const burger = $('#nav-burger');
    const links = $('#nav-links');
    if (!burger || !links) return;

    const setOpen = open => {
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    burger.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
    links.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', e => {
      if (!document.body.classList.contains('nav-open')) return;
      if (!e.target.closest('#nav-links') && !e.target.closest('#nav-burger')) setOpen(false);
    });
  }

  /* ─────────────────────── 8 · FIT DISPLAY WORD ────────────────── */
  function initFit() {
    const display = $('.display');
    const span = display?.querySelector('span');
    if (!display || !span) return;

    let raf = 0;
    function fit() {
      raf = 0;
      const avail = display.clientWidth;
      if (!avail) return;
      span.style.fontSize = '100px';
      const natural = span.getBoundingClientRect().width;
      if (!natural) return;
      const size = Math.min((100 * avail) / natural, 470);
      span.style.fontSize = size.toFixed(2) + 'px';
      /* self-check: if the viewport changed mid-measure, re-fit on the next frame */
      const now = display.clientWidth;
      const expected = Math.min(now, (natural * 470) / 100);
      if (Math.abs(span.getBoundingClientRect().width - expected) > 4) {
        requestAnimationFrame(fit);
      }
    }
    const schedule = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        fit();
        requestAnimationFrame(fit);   /* settle pass after any transient resize width */
      });
    };

    fit();
    if (document.fonts?.ready) document.fonts.ready.then(schedule);
    window.addEventListener('resize', schedule);
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(display);
  }

  /* ──────────────────────── 9 · PORTRAIT TILT ──────────────────── */
  function initTilt() {
    const card = $('#portrait-card');
    if (!card || !mqFine.matches || reduceMotion) return;
    const zone = card.closest('.hero-portrait') || card;

    zone.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform =
        `perspective(900px) rotateY(${(px * 8).toFixed(2)}deg) rotateX(${(-py * 8).toFixed(2)}deg)`;
    });
    zone.addEventListener('mouseleave', () => { card.style.transform = ''; });
  }

  /* ────────────────────────────── BOOT ─────────────────────────── */
  function boot() {
    initFit();
    initNav();
    initScroll();
    initClock();
    initTabs();
    initCursor();
    initTilt();
    runIntro();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
