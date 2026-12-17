/* ==========================================================================
   Brava | Workwear — Catálogo corporativo
   Navegación por diapositivas (escritorio) o scroll (móvil) con GSAP.
   ========================================================================== */
(() => {
  'use strict';

  const { gsap, Observer, ScrollTrigger, SplitText } = window;
  if (!gsap) { document.body.classList.remove('is-loading'); document.querySelector('.loader')?.remove(); return; }
  gsap.registerPlugin(Observer, ScrollTrigger, SplitText);

  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const deckMQ = matchMedia('(min-width: 1101px) and (min-height: 620px)');
  const isDeck = deckMQ.matches;
  html.classList.toggle('is-deck', isDeck);
  if (fine && !reduce) html.classList.add('has-cursor');

  // Cambiar entre modo deck y modo scroll requiere otro layout: recargamos conservando el hash.
  let mqTimer;
  deckMQ.addEventListener('change', () => { clearTimeout(mqTimer); mqTimer = setTimeout(() => location.reload(), 200); });

  const slides = $$('.slide');
  const N = slides.length;
  const DUR = reduce ? 0.01 : 1.15;
  let current = 0;
  let animating = false;
  let lastNavEnd = 0;
  let menuOpen = false;
  const reveals = [];
  const splits = [];
  const scrollAnims = [];

  /* ---------------------------------------------------------------- imágenes */
  const hydrate = (slide) => {
    if (!slide) return;
    $$('img[data-src]', slide).forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
  };
  const hydrateAround = (i) => { for (let k = i - 1; k <= i + 2; k++) hydrate(slides[k]); };

  /* ---------------------------------------------------------------- índice inicial */
  const indexFromHash = () => {
    const id = decodeURIComponent(location.hash.replace('#', ''));
    const i = slides.findIndex((s) => s.id === id);
    return i < 0 ? 0 : i;
  };
  current = indexFromHash();

  if (isDeck) {
    slides.forEach((s) => s.insertAdjacentHTML('beforeend', '<div class="slide__shade"></div>'));
    slides[current].classList.add('is-active');
    hydrateAround(current);
  } else {
    slides.forEach(hydrate);
  }

  /* ---------------------------------------------------------------- reveals */
  // Animación de entrada de un elemento [data-a]
  function revealEl(el) {
    const type = el.dataset.a;
    const tl = gsap.timeline();
    if (type === 'lines') {
      const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
      splits.push(split);
      tl.from(split.lines, { yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.09 });
    } else if (type === 'fade') {
      tl.from(el, { y: 34, autoAlpha: 0, duration: 1.1, ease: 'expo.out' });
    } else if (type === 'clip') {
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' });
      const img = $('img', el);
      if (img && !el.classList.contains('cover__stage')) tl.fromTo(img, { scale: 1.35 }, { scale: 1.08, duration: 2.1, ease: 'expo.out' }, 0);
    } else if (type === 'pop') {
      tl.from(el, { y: 50, scale: 0.92, autoAlpha: 0, duration: 1.4, ease: 'expo.out' });
    } else if (type === 'stagger') {
      tl.from(el.children, { y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.06 });
    }
    return tl;
  }

  function extras(slide, tl) {
    $$('[data-count]', slide).forEach((el) => {
      tl.from(el, { textContent: 0, duration: 1.6, ease: 'power2.out', snap: { textContent: 1 } }, 0.5);
    });
    const dots = $$('.matrix .dot', slide);
    if (dots.length) tl.from(dots, { scale: 0, duration: 0.6, ease: 'back.out(3)', stagger: 0.018 }, 0.6);
    const big = $('.product__bignum', slide);
    if (big) tl.from(big, { yPercent: 12, autoAlpha: 0, duration: 1.8, ease: 'expo.out' }, 0.1);
    const marks = $$('.howto__mark', slide);
    if (marks.length) tl.from(marks, { scale: 0, duration: 0.6, ease: 'back.out(3)', stagger: 0.1 }, 0.8);
  }

  function buildReveal(slide) {
    const tl = gsap.timeline({ paused: true });
    if (isDeck) {
      let t = 0.05;
      $$('[data-a]', slide).forEach((el) => {
        tl.add(revealEl(el), el.dataset.a === 'clip' ? Math.max(0, t - 0.1) : t);
        t += 0.09;
      });
      extras(slide, tl);
    } else {
      // Modo scroll: cada elemento se anima al entrar en pantalla
      $$('[data-a]', slide).forEach((el) => {
        const anim = revealEl(el).pause();
        ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => anim.play() });
        tl.add(() => {}, 0);
        scrollAnims.push(anim);
      });
      const ex = gsap.timeline({ paused: true });
      extras(slide, ex);
      ScrollTrigger.create({ trigger: slide, start: 'top 70%', once: true, onEnter: () => ex.play() });
      scrollAnims.push(ex);
    }
    return tl;
  }

  function buildAllReveals() {
    reveals.forEach((tl) => tl && tl.revert());
    splits.forEach((s) => s.revert());
    splits.length = 0;
    slides.forEach((s, i) => { reveals[i] = buildReveal(s); });
  }

  /* ---------------------------------------------------------------- HUD */
  const counterNow = $('.counter__now');
  const counterFill = $('.counter__track i');
  const sectionText = $('.hud__section-text');
  const dotBtns = $$('.dots button');
  const prevBtn = $('.arrow--prev');
  const nextBtn = $('.arrow--next');
  const menuLinks = $$('.menu__list a');

  function updateHud(i, animate = true) {
    const label = slides[i].dataset.label;
    const num = String(i + 1).padStart(2, '0');
    if (animate && !reduce) {
      gsap.timeline()
        .to([counterNow, sectionText], { yPercent: -110, duration: 0.35, ease: 'power3.in' })
        .add(() => { counterNow.textContent = num; sectionText.textContent = label; })
        .fromTo([counterNow, sectionText], { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out' });
    } else {
      counterNow.textContent = num; sectionText.textContent = label;
    }
    gsap.to(counterFill, { scaleX: (i + 1) / N, duration: animate ? 1.1 : 0, ease: 'expo.inOut' });
    dotBtns.forEach((b, k) => b.classList.toggle('is-active', k === i));
    menuLinks.forEach((a, k) => a.classList.toggle('is-active', k === i));
    if (prevBtn) prevBtn.disabled = i === 0;
    if (nextBtn) nextBtn.disabled = i === N - 1;
    if (isDeck) html.dataset.theme = slides[i].dataset.theme;
  }

  /* ---------------------------------------------------------------- navegación */
  function goTo(i, opts = {}) {
    i = Math.max(0, Math.min(N - 1, i));
    if (!isDeck) {
      const target = slides[i];
      const y = target.getBoundingClientRect().top + window.scrollY - (i === 0 ? 0 : 0);
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#' + target.id);
      return;
    }
    if (i === current || animating) return;
    const dir = i > current ? 1 : -1;
    const prev = current;
    const from = slides[prev];
    const to = slides[i];
    const fromInner = $('.slide__inner', from);
    const toInner = $('.slide__inner', to);
    const shade = $('.slide__shade', from);
    hydrateAround(i);
    animating = true;
    current = i;
    onLeave(prev);
    to.classList.add('is-entering');
    updateHud(i);
    history.replaceState(null, '', '#' + to.id);

    const tl = gsap.timeline({
      defaults: { duration: DUR, ease: 'expo.inOut' },
      onComplete() {
        from.classList.remove('is-active');
        to.classList.remove('is-entering');
        to.classList.add('is-active');
        gsap.set([from, to, fromInner, toInner, shade], { clearProps: 'all' });
        reveals[prev].pause(0);
        if (fromInner) fromInner.scrollTop = 0;
        animating = false;
        lastNavEnd = performance.now();
        onEnter(i);
      },
    });
    tl.fromTo(to, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0)
      .fromTo(toInner, { yPercent: dir * 14 }, { yPercent: 0 }, 0)
      .to(fromInner, { yPercent: -dir * 8, scale: 0.97, transformOrigin: '50% 50%' }, 0)
      .to(shade, { opacity: 0.55 }, 0)
      .add(() => reveals[i].restart(), reduce ? 0 : DUR * 0.45);
  }
  const next = () => goTo(current + 1);
  const prev = () => goTo(current - 1);

  function onEnter(i) {
    const s = slides[i];
    if (s.id === 'inicio') coverPlay(); else coverPause();
  }
  function onLeave() { /* espacio para pausar media por diapositiva */ }

  // Rueda / touch con soporte para diapositivas que desbordan (pantallas bajas)
  function tryNav(dir) {
    if (!isDeck || menuOpen || $('.lightbox[open]')) return;
    const inner = $('.slide__inner', slides[current]);
    if (inner && inner.scrollHeight > inner.clientHeight + 4) {
      const atEnd = inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 2;
      const atStart = inner.scrollTop <= 1;
      if ((dir > 0 && !atEnd) || (dir < 0 && !atStart)) {
        gsap.to(inner, { scrollTop: inner.scrollTop + dir * inner.clientHeight * 0.5, duration: 0.6, ease: 'power3.out', overwrite: true });
        return;
      }
    }
    if (animating || performance.now() - lastNavEnd < 320) return;
    dir > 0 ? next() : prev();
  }

  if (isDeck) {
    Observer.create({
      target: window, type: 'wheel,touch', wheelSpeed: -1, tolerance: 14, preventDefault: true,
      onDown: () => tryNav(-1), onUp: () => tryNav(1),
    });
    window.addEventListener('keydown', (e) => {
      if (menuOpen || $('.lightbox[open]')) return;
      if (e.target.closest('input, textarea, select')) return;
      const k = e.key;
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(k)) { e.preventDefault(); tryNav(1); }
      else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); tryNav(-1); }
      else if (k === 'Home') { e.preventDefault(); goTo(0); }
      else if (k === 'End') { e.preventDefault(); goTo(N - 1); }
    });
    prevBtn?.addEventListener('click', prev);
    nextBtn?.addEventListener('click', next);
    window.addEventListener('hashchange', () => { const i = indexFromHash(); if (i !== current) goTo(i); });
  }

  // Cualquier elemento con data-goto navega
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-goto]');
    if (!el) return;
    e.preventDefault();
    const i = parseInt(el.dataset.goto, 10);
    if (menuOpen) { closeMenu(() => goTo(i)); } else { goTo(i); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('tr[data-goto]')) { e.preventDefault(); goTo(parseInt(e.target.dataset.goto, 10)); }
  });

  /* ---------------------------------------------------------------- portada */
  const cover = $('#inicio');
  const photos = $$('.cover__photo', cover);
  const coverNow = $('.cover__counter-now', cover);
  const coverBar = $('.cover__counter-bar i', cover);
  let ci = 0;
  let coverTween = null;
  function coverCycle() {
    if (photos.length < 2) return;
    const old = photos[ci];
    ci = (ci + 1) % photos.length;
    const nu = photos[ci];
    photos.forEach((p) => { if (p !== old && p !== nu) gsap.set(p, { zIndex: 0 }); });
    gsap.set(old, { zIndex: 1 });
    gsap.set(nu, { zIndex: 2 });
    gsap.fromTo(nu, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduce ? 0.01 : 1.4, ease: 'expo.inOut' });
    gsap.fromTo($('img', nu), { scale: 1.3 }, { scale: 1.06, duration: 2.2, ease: 'expo.out' });
    gsap.to($('img', old), { scale: 1.16, duration: 1.4, ease: 'expo.inOut' });
    coverNow.textContent = String(ci + 1).padStart(2, '0');
    coverTimer();
  }
  function coverTimer() {
    coverTween?.kill();
    coverTween = gsap.fromTo(coverBar, { scaleX: 0 }, { scaleX: 1, duration: 4.2, ease: 'none', onComplete: coverCycle });
  }
  const coverPlay = () => { if (!coverTween) coverTimer(); else coverTween.resume(); };
  const coverPause = () => coverTween?.pause();

  if (!reduce) {
    gsap.to('.cover__diamond', { rotate: 360, duration: 120, ease: 'none', repeat: -1 });
  }

  /* ---------------------------------------------------------------- visor de prenda */
  function placePill(container, btn, pillSel) {
    const pill = $(pillSel, container);
    if (!pill || !btn) return;
    pill.style.width = btn.offsetWidth + 'px';
    pill.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
  }

  $$('.viewer').forEach((viewer) => {
    const seg = $('.seg', viewer);
    const tabs = $$('button', seg);
    const imgs = $$('.viewer__img', viewer);
    const stage = $('.viewer__stage', viewer);
    const order = tabs.map((b) => b.dataset.view);
    let active = 'frente';
    stage.dataset.cursor = 'Girar';

    const show = (view) => {
      if (view === active) return;
      const dir = order.indexOf(view) > order.indexOf(active) ? 1 : -1;
      const out = imgs.find((im) => im.dataset.view === active);
      const inn = imgs.find((im) => im.dataset.view === view);
      active = view;
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === view)));
      placePill(seg, tabs.find((b) => b.dataset.view === view), '.seg__pill');
      gsap.to(out, { autoAlpha: 0, xPercent: -14 * dir, rotateY: -24 * dir, scale: 0.94, duration: 0.7, ease: 'power3.inOut', onComplete: () => out.classList.remove('is-active') });
      inn.classList.add('is-active');
      gsap.fromTo(inn, { autoAlpha: 0, xPercent: 14 * dir, rotateY: 24 * dir, scale: 0.94 }, { autoAlpha: 1, xPercent: 0, rotateY: 0, scale: 1, duration: 1, ease: 'expo.out', delay: 0.15 });
    };
    const step = (d) => show(order[(order.indexOf(active) + d + order.length) % order.length]);

    tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
    seg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); step(e.key === 'ArrowRight' ? 1 : -1); tabs[order.indexOf(active)].focus(); }
    });

    // Arrastrar o tocar el escenario para girar la prenda
    let x0 = null;
    stage.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 30) step(dx < 0 ? 1 : -1); else step(1);
    });

    // Inclinación 3D con el mouse
    if (fine && !reduce) {
      const rx = gsap.quickTo(stage, 'rotationX', { duration: 0.8, ease: 'power3.out' });
      const ry = gsap.quickTo(stage, 'rotationY', { duration: 0.8, ease: 'power3.out' });
      gsap.set(stage, { transformPerspective: 1200 });
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 14);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      stage.addEventListener('pointerleave', () => { rx(0); ry(0); });
    }
  });

  /* ---------------------------------------------------------------- tallas en producto */
  $$('.product__info').forEach((info) => {
    const tip = $('.sizes__tip', info);
    const sizeBtns = $$('.size', info);
    const say = (b) => {
      const h = b.dataset.h; const d = b.dataset.d;
      tip.textContent = `Talla ${b.textContent} · Pecho: Hombre ${h} cm` + (d ? ` · Dama ${d} cm` : ' · Dama: no aplica');
    };
    sizeBtns.forEach((b) => {
      b.addEventListener('mouseenter', () => say(b));
      b.addEventListener('focus', () => say(b));
      b.addEventListener('click', () => { sizeBtns.forEach((x) => x.classList.toggle('is-on', x === b && !x.classList.contains('is-on'))); say(b); });
    });
    $('.sizes', info)?.addEventListener('mouseleave', () => {
      const on = sizeBtns.find((x) => x.classList.contains('is-on'));
      if (on) say(on); else tip.innerHTML = '&nbsp;';
    });
  });

  /* ---------------------------------------------------------------- lightbox */
  const lb = $('.lightbox');
  if (lb) {
    const lbImg = $('img', lb); const lbCap = $('figcaption', lb); const lbFig = $('figure', lb);
    document.addEventListener('click', (e) => {
      const d = e.target.closest('[data-lightbox]');
      if (!d) return;
      lbImg.src = d.dataset.lightbox; lbImg.alt = d.dataset.caption || ''; lbCap.textContent = d.dataset.caption || '';
      lb.showModal();
      gsap.fromTo(lbFig, { scale: 0.88, autoAlpha: 0, y: 30 }, { scale: 1, autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' });
    });
    const close = () => gsap.to(lbFig, { scale: 0.94, autoAlpha: 0, duration: 0.3, ease: 'power2.in', onComplete: () => lb.close() });
    $('.lightbox__close', lb).addEventListener('click', close);
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    lb.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  }

  /* ---------------------------------------------------------------- guía de selección */
  const uses = $$('.use');
  const rows = $$('.matrix tbody tr');
  uses.forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    uses.forEach((x) => x.setAttribute('aria-pressed', String(x === b && on)));
    rows.forEach((r) => {
      const match = r.dataset.use === b.dataset.use;
      r.classList.toggle('is-dim', on && !match);
      r.classList.toggle('is-hi', on && match);
    });
    if (on) gsap.fromTo(rows.filter((r) => r.dataset.use === b.dataset.use), { x: -10 }, { x: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
  }));

  /* ---------------------------------------------------------------- guía de tallas */
  const guide = $('#guia-de-tallas');
  if (guide) {
    const tables = $('.sizetables', guide);
    const toggle = $('.toggle', guide);
    const tBtns = $$('button', toggle);
    tBtns.forEach((b) => b.addEventListener('click', () => {
      tables.dataset.who = b.dataset.who;
      tBtns.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      placePill(toggle, b, '.toggle__pill');
      gsap.from($$('.sizetable', tables).filter((t) => getComputedStyle(t).display !== 'none'), { y: 20, autoAlpha: 0, duration: 0.6, ease: 'expo.out' });
    }));
    const setCol = (col) => {
      $$('.sz', guide).forEach((t) => $$('tr', t).forEach((tr) => [...tr.children].forEach((c, k) => c.classList.toggle('is-col', col > 0 && k === col))));
      $$('.howto__mark', guide).forEach((m) => m.classList.toggle('is-on', +m.dataset.step === col));
      $$('.steps li', guide).forEach((li) => li.classList.toggle('is-on', +li.dataset.step === col));
    };
    $$('.sz', guide).forEach((t) => {
      t.addEventListener('mouseover', (e) => { const c = e.target.closest('td, th'); if (c) { const k = [...c.parentNode.children].indexOf(c); setCol(k); } });
      t.addEventListener('mouseleave', () => setCol(0));
    });
    $$('.steps li, .howto__mark', guide).forEach((el) => {
      el.addEventListener('mouseenter', () => setCol(+el.dataset.step));
      el.addEventListener('mouseleave', () => setCol(0));
    });
  }

  /* ---------------------------------------------------------------- menú */
  const menu = $('#menu');
  const burger = $('.burger');
  const menuBg = $('.menu__bg', menu);
  const menuItems = $$('.menu__list li a', menu);
  const menuSide = $('.menu__side', menu);
  const preview = $('.menu__preview img', menu);
  let menuTl = null;

  function openMenu() {
    menuOpen = true;
    html.classList.add('menu-open');
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    $('.burger__txt', burger).textContent = 'Cerrar';
    menuTl?.kill();
    menuTl = gsap.timeline()
      .to(menuBg, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduce ? 0.01 : 0.9, ease: 'expo.inOut' })
      .fromTo(menuItems, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.025 }, 0.35)
      .fromTo(menuSide, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.5);
    setTimeout(() => menuItems[current]?.focus({ preventScroll: true }), 400);
  }
  function closeMenu(cb) {
    menuTl?.kill();
    burger.setAttribute('aria-expanded', 'false');
    $('.burger__txt', burger).textContent = 'Menú';
    html.classList.remove('menu-open');
    menuTl = gsap.timeline({
      onComplete() { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true'); menuOpen = false; if (typeof cb === 'function') cb(); },
    })
      .to([menuSide, ...menuItems], { autoAlpha: 0, duration: 0.25, ease: 'power2.in' })
      .to(menuBg, { clipPath: 'inset(0% 0% 100% 0%)', duration: reduce ? 0.01 : 0.7, ease: 'expo.inOut' }, 0.1)
      .set([menuSide, ...menuItems], { autoAlpha: 1 });
  }
  burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) closeMenu(); });
  menuItems.forEach((a) => a.addEventListener('mouseenter', () => {
    const src = a.dataset.preview;
    if (!src || preview.getAttribute('src') === src) return;
    gsap.to(preview, { autoAlpha: 0, scale: 0.94, duration: 0.2, onComplete: () => { preview.src = src; gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'expo.out' }); } });
  }));

  /* ---------------------------------------------------------------- cursor y magnéticos */
  if (fine && !reduce) {
    const cur = $('.cursor');
    const dot = $('.cursor__dot', cur);
    const ring = $('.cursor__ring', cur);
    const label = $('em', ring);
    const dx = gsap.quickTo(dot, 'x', { duration: 0.15, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.15, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });
    gsap.set(cur, { autoAlpha: 0 });
    let seen = false;
    window.addEventListener('pointermove', (e) => {
      if (!seen) { seen = true; gsap.set([dot, ring], { x: e.clientX, y: e.clientY }); gsap.to(cur, { autoAlpha: 1, duration: 0.3 }); }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    });
    document.addEventListener('mouseover', (e) => {
      const c = e.target.closest('[data-cursor]');
      const l = e.target.closest('a, button, [role="tab"], tr[data-goto]');
      cur.classList.toggle('is-hover', !!c);
      cur.classList.toggle('is-link', !c && !!l);
      label.textContent = c ? c.dataset.cursor : '';
    });
    document.addEventListener('mouseleave', () => gsap.to(cur, { autoAlpha: 0, duration: 0.3 }));
    document.addEventListener('mouseenter', () => gsap.to(cur, { autoAlpha: 1, duration: 0.3 }));

    $$('.magnetic').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.28);
        my((e.clientY - r.top - r.height / 2) * 0.38);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });

    // Parallax suave en fotografías de la diapositiva activa
    if (isDeck) {
      window.addEventListener('pointermove', (e) => {
        if (animating) return;
        const nx = e.clientX / innerWidth - 0.5; const ny = e.clientY / innerHeight - 0.5;
        $$('.product__photo img, .manifesto__media img, .tech__media img', slides[current]).forEach((img) => {
          gsap.to(img, { x: nx * -18, y: ny * -14, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
        });
        const big = $('.product__bignum', slides[current]);
        if (big) gsap.to(big, { x: nx * 30, y: ny * 20, duration: 1.4, ease: 'power3.out', overwrite: 'auto' });
      });
    }
  }

  /* ---------------------------------------------------------------- pills (posición) */
  function placeAllPills() {
    $$('.seg').forEach((seg) => placePill(seg, $('[aria-selected="true"]', seg), '.seg__pill'));
    $$('.toggle').forEach((t) => placePill(t, $('[aria-selected="true"]', t), '.toggle__pill'));
  }

  /* ---------------------------------------------------------------- arranque */
  const loader = $('.loader');
  const pctEl = $('.loader__pct', loader);
  const barEl = $('.loader__bar i', loader);
  const diamondEl = $('.loader__diamond', loader);
  gsap.to(diamondEl, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduce ? 0.01 : 1.2, ease: 'expo.inOut' });

  const critical = $$('img', slides[current]).filter((i) => i.getAttribute('src')).concat($$('.cover__photo img'));
  const uniq = [...new Set(critical)];
  let loaded = 0;
  const prog = { v: 0 };
  const setProg = () => {
    const target = uniq.length ? loaded / uniq.length : 1;
    gsap.to(prog, { v: target, duration: 0.6, ease: 'power2.out', onUpdate: () => { pctEl.textContent = String(Math.round(prog.v * 100)).padStart(2, '0'); gsap.set(barEl, { scaleX: prog.v }); } });
  };
  const imgPromises = uniq.map((img) => new Promise((res) => {
    const done = () => { loaded++; setProg(); res(); };
    if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
  }));
  const timeout = new Promise((r) => setTimeout(r, 6000));
  const minTime = new Promise((r) => setTimeout(r, reduce ? 0 : 1300));
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();

  Promise.all([Promise.race([Promise.all([...imgPromises, fonts]), timeout]), minTime]).then(start);

  function start() {
    buildAllReveals();
    placeAllPills();
    updateHud(current, false);

    if (!isDeck) {
      slides.forEach((s, i) => {
        ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (self) => { if (self.isActive) { menuLinks.forEach((a, k) => a.classList.toggle('is-active', k === i)); } } });
      });
      if (current > 0) slides[current].scrollIntoView();
    }

    gsap.timeline({
      onComplete() { loader.remove(); document.body.classList.remove('is-loading'); },
    })
      .to(pctEl, { autoAlpha: 0, duration: 0.3 })
      .to([diamondEl, '.loader__bar'], { autoAlpha: 0, y: -20, duration: 0.5, ease: 'power3.in' }, 0)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: reduce ? 0.01 : 1.1, ease: 'expo.inOut' }, 0.3)
      .add(() => {
        if (isDeck) { reveals[current].restart(); onEnter(current); }
        else { coverPlay(); }
      }, 0.75);
  }

  // Re-dividir líneas al cambiar tamaño (el texto puede reacomodarse)
  let rT;
  let lastW = innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      placeAllPills();
      if (Math.abs(innerWidth - lastW) < 2) return;
      lastW = innerWidth;
      if (!isDeck) return;
      buildAllReveals();
      reveals[current].progress(1);
    }, 250);
  });
})();
