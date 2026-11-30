/* =========================================================================
   PORTFOLIO — JavaScript (vanilla, sans dépendance)
   1. Thème clair / sombre
   2. Menu mobile + lien actif
   3. Apparitions au défilement, horloge, compteurs
   4. Projets : filtres (catégorie + technologie), diaporamas, aperçu au survol
   5. Stack : nombre de projets par technologie
   6. Modale projet, galerie, visionneuse, pop-up « code privé »
   7. Contact : copie de l'adresse, formulaire → messagerie
   8. Divers : retour en haut, année
   ========================================================================= */
(function () {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js'); // active les animations d'apparition (sans JS, tout reste visible)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.prototype.slice.call((ctx || document).querySelectorAll(sel));

  /* 1. THÈME ------------------------------------------------------------- */
  const themeMeta = $('meta[name="theme-color"]');
  function syncThemeColor() {
    if (themeMeta) themeMeta.content = root.getAttribute('data-theme') === 'dark' ? '#11100e' : '#f3efe6';
  }
  syncThemeColor();
  $('#themeToggle').addEventListener('click', function () {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* navigation privée */ }
    syncThemeColor();
  });

  /* 2. MENU MOBILE + LIEN ACTIF ----------------------------------------- */
  const burger = $('#burger');
  const nav = $('#nav');
  function closeNav() { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', function () {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeNav); });

  const navLinks = $$('.nav__link');
  const navObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(function (l) { const s = $(l.getAttribute('href')); if (s) navObserver.observe(s); });

  /* 3. APPARITIONS, HORLOGE ---------------------------------------------- */
  const reveals = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    const revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { revealObserver.observe(el); });
    // Filet de sécurité : rien ne doit rester caché (impression, capture d'écran, onglet en arrière-plan)
    window.addEventListener('beforeprint', function () { reveals.forEach(function (el) { el.classList.add('is-visible'); }); });
  }

  const clock = $('#clock');
  const clockFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  function tickClock() { clock.textContent = clockFmt.format(new Date()); clock.dateTime = new Date().toISOString(); }
  tickClock();
  setInterval(tickClock, 15000);

  /* 4. PROJETS ------------------------------------------------------------ */
  const projects = $$('.project');
  const tagsOf = function (p) {
    return (p.dataset.tags || '').split(',').map(function (t) { return t.trim().toLowerCase(); }).filter(Boolean);
  };
  const matches = function (p, match) {
    const tags = tagsOf(p);
    return match.split('|').some(function (m) { return tags.indexOf(m.trim().toLowerCase()) !== -1; });
  };
  $('#projectCount').textContent = projects.length;

  const filterBtns = $$('.filter');
  const techFilterBtn = $('#techFilter');
  const techFilterName = $('#techFilterName');
  const shownLabel = $('#projectsShown');
  const state = { cat: 'all', tech: null, techLabel: '' };

  // Nombre de projets par catégorie, affiché en exposant sur les boutons
  filterBtns.forEach(function (btn) {
    const cat = btn.dataset.filter;
    const n = projects.filter(function (p) { return cat === 'all' || p.dataset.cat === cat; }).length;
    $('sup', btn).textContent = n;
  });

  function applyFilters() {
    let shown = 0;
    projects.forEach(function (p) {
      const ok = (state.cat === 'all' || p.dataset.cat === state.cat) && (!state.tech || matches(p, state.tech));
      p.hidden = !ok;
      if (ok) shown++;
    });
    filterBtns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.filter === state.cat); });
    techFilterBtn.classList.toggle('is-visible', !!state.tech);
    techFilterName.textContent = state.techLabel;
    shownLabel.textContent = shown + ' / ' + projects.length + ' projets';
    // Titre « Index » masqué s'il n'y a plus de ligne visible
    const anyRow = $$('.row').some(function (r) { return !r.hidden; });
    $('.index-head').style.display = anyRow ? '' : 'none';
  }
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { state.cat = btn.dataset.filter; applyFilters(); });
  });
  techFilterBtn.addEventListener('click', function () { state.tech = null; state.techLabel = ''; applyFilters(); });
  applyFilters();

  // Diaporama automatique des grands formats (uniquement quand ils sont visibles)
  $$('.feature .project__thumb').forEach(function (thumb) {
    const shots = $$('.shot', thumb);
    if (shots.length < 2 || reduceMotion) return;
    let i = 0, timer = null;
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !timer) {
          timer = setInterval(function () {
            shots[i].style.opacity = '0';
            i = (i + 1) % shots.length;
            shots[i].style.opacity = '1';
          }, 2800);
        } else if (!entry.isIntersecting && timer) {
          clearInterval(timer); timer = null;
        }
      });
    });
    io.observe(thumb);
  });

  // Aperçu qui suit le curseur sur l'index (souris uniquement)
  const peek = $('#peek');
  const peekImg = $('#peekImg');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = null;
    const W = 340, H = 212;
    function loop() {
      x += (tx - x) * (reduceMotion ? 1 : 0.18);
      y += (ty - y) * (reduceMotion ? 1 : 0.18);
      peek.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) raf = requestAnimationFrame(loop); else raf = null;
    }
    function target(e) {
      // Placé à droite du curseur, ou à gauche s'il n'y a pas la place
      tx = e.clientX + 28 + W > window.innerWidth ? e.clientX - W - 28 : e.clientX + 28;
      ty = Math.min(Math.max(e.clientY - H / 2, 12), window.innerHeight - H - 12);
      if (!raf) raf = requestAnimationFrame(loop);
    }
    $$('.row').forEach(function (row) {
      const first = $('.project__thumb .shot', row);
      row.addEventListener('mouseenter', function (e) {
        if (!first) return;
        peekImg.src = first.getAttribute('src');
        x = tx = e.clientX + 28; y = ty = e.clientY - H / 2;
        target(e);
        peek.classList.add('is-visible');
      });
      row.addEventListener('mousemove', target);
      row.addEventListener('mouseleave', function () { peek.classList.remove('is-visible'); });
    });
  }

  /* 5. STACK : nombre de projets par technologie -------------------------- */
  $$('.chip').forEach(function (chip) {
    const match = chip.dataset.match;
    const n = projects.filter(function (p) { return matches(p, match); }).length;
    const badge = document.createElement('span');
    badge.className = 'chip__count';
    badge.textContent = n;
    chip.appendChild(badge);
    const label = chip.firstChild.textContent.trim();
    if (n === 0) {
      chip.classList.add('is-zero');
      chip.title = 'Utilisé en dehors des projets présentés ici';
      chip.setAttribute('aria-disabled', 'true');
      return;
    }
    chip.title = n + ' projet' + (n > 1 ? 's' : '') + ' — cliquer pour les afficher';
    chip.setAttribute('aria-label', label + ' : ' + n + ' projet' + (n > 1 ? 's' : '') + '. Afficher ces projets');
    chip.addEventListener('click', function () {
      state.tech = match; state.techLabel = label; state.cat = 'all';
      applyFilters();
      $('#projets').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* 6. MODALE, GALERIE, VISIONNEUSE ---------------------------------------- */
  // --- Visionneuse plein écran
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxCounter = $('#lightboxCounter');
  let lbItems = [], lbIndex = 0;
  function showLightboxAt(i) {
    if (!lbItems.length) return;
    lbIndex = (i + lbItems.length) % lbItems.length;
    lightboxImg.src = lbItems[lbIndex].full;
    lightboxImg.alt = lbItems[lbIndex].alt || '';
    lightboxCounter.textContent = (lbIndex + 1) + ' / ' + lbItems.length;
  }
  function openLightbox(items, index) { lbItems = items; showLightboxAt(index); lightbox.classList.add('is-open'); }
  function closeLightbox() { lightbox.classList.remove('is-open'); lightboxImg.src = ''; }
  $('#lightboxPrev').addEventListener('click', function (e) { e.stopPropagation(); showLightboxAt(lbIndex - 1); });
  $('#lightboxNext').addEventListener('click', function (e) { e.stopPropagation(); showLightboxAt(lbIndex + 1); });
  $('#lightboxClose').addEventListener('click', function (e) { e.stopPropagation(); closeLightbox(); });

  let touchX = null, touchY = null;
  lightbox.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    touchX = touchY = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); showLightboxAt(lbIndex + (dx < 0 ? 1 : -1)); }
  }, { passive: false });
  let dragX = null, dragged = false;
  lightbox.addEventListener('mousedown', function (e) { dragX = e.clientX; dragged = false; });
  lightbox.addEventListener('mousemove', function (e) { if (dragX !== null && Math.abs(e.clientX - dragX) > 45) dragged = true; });
  lightbox.addEventListener('mouseup', function (e) {
    if (dragX === null) return;
    const dx = e.clientX - dragX; dragX = null;
    if (dragged && Math.abs(dx) > 45) { showLightboxAt(lbIndex + (dx < 0 ? 1 : -1)); dragged = false; return; }
    if (e.target.closest('.lightbox__nav, .lightbox__close')) return;
    if (e.target !== lightboxImg) closeLightbox();
  });

  // --- Pop-up « code source privé »
  const privateModal = $('#privateModal');
  function openPrivateModal(name) {
    $('#privateProject').textContent = name || 'ce projet';
    privateModal.classList.add('is-open');
    privateModal.setAttribute('aria-hidden', 'false');
    $('[data-close].btn', privateModal).focus();
  }
  function closePrivateModal() { privateModal.classList.remove('is-open'); privateModal.setAttribute('aria-hidden', 'true'); }
  $$('[data-close]', privateModal).forEach(function (el) { el.addEventListener('click', closePrivateModal); });

  // --- Modale projet
  const modal = $('#modal');
  const modalGallery = $('#modalGallery');
  const modalTrack = $('#modalTrack');
  const modalDots = $('#modalDots');
  const modalHint = $('#modalHint');
  const modalLink = $('#modalLink');
  const modalRepo = $('#modalRepo');
  let lastFocused = null;

  function openModal(card) {
    lastFocused = document.activeElement;
    peek.classList.remove('is-visible');
    const items = $$('.project__thumb img', card).map(function (img) {
      return { full: img.dataset.full || img.getAttribute('src'), alt: img.alt || '' };
    });
    modalTrack.innerHTML = '';
    modalDots.innerHTML = '';
    items.forEach(function (item, index) {
      const img = document.createElement('img');
      img.src = item.full; img.alt = item.alt; img.loading = 'lazy';
      img.addEventListener('click', function () { openLightbox(items, index); });
      modalTrack.appendChild(img);
      const dot = document.createElement('span');
      if (index === 0) dot.className = 'is-active';
      modalDots.appendChild(dot);
    });
    modalTrack.scrollLeft = 0;
    modalGallery.classList.toggle('is-empty', items.length === 0);
    const multi = items.length > 1;
    modalHint.textContent = multi ? items.length + ' captures · glissez ou cliquez pour agrandir' : 'Cliquez pour agrandir';
    modalDots.style.display = multi ? '' : 'none';
    $('#modalPrev').style.display = multi ? '' : 'none';
    $('#modalNext').style.display = multi ? '' : 'none';

    $('#modalTitle').textContent = card.dataset.title || '';
    $('#modalMeta').textContent = ($('.project__meta', card) || {}).textContent || '';
    $('#modalContext').textContent = card.dataset.context || '';
    $('#modalRole').textContent = card.dataset.role || '';
    $('#modalSolution').textContent = card.dataset.solution || '';
    $('#modalResult').textContent = card.dataset.result || '';
    const tagsBox = $('#modalTags');
    tagsBox.innerHTML = '';
    (card.dataset.tags || '').split(',').filter(Boolean).forEach(function (t) {
      const s = document.createElement('span'); s.className = 'tag'; s.textContent = t.trim(); tagsBox.appendChild(s);
    });

    const link = card.dataset.link || '';
    const hasLink = link !== '' && link !== '#';
    modalLink.href = hasLink ? link : '#';
    modalLink.style.display = hasLink ? '' : 'none';
    const repo = card.dataset.repo || '';
    const isPrivate = !repo || repo === '#' || card.dataset.private === '1';
    modalRepo.textContent = isPrivate ? 'Code source (privé)' : 'Code source';
    modalRepo.dataset.private = isPrivate ? '1' : '0';
    modalRepo.dataset.project = card.dataset.title || '';
    modalRepo.href = isPrivate ? '#' : repo;
    // Le dépôt et le projet pointent souvent au même endroit : un seul bouton suffit
    if (!isPrivate && hasLink && repo === link) modalLink.style.display = 'none';

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('.modal__close', modal).focus();
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }
  projects.forEach(function (card) { card.addEventListener('click', function () { openModal(card); }); });
  $$('[data-close]', modal).forEach(function (el) { el.addEventListener('click', closeModal); });
  modal.addEventListener('click', function (e) {
    const a = e.target.closest('a[data-private="1"]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    openPrivateModal(a.dataset.project || '');
  }, true);

  // Galerie de la modale : flèches, points, glisser à la souris
  function currentIndex() { return Math.round(modalTrack.scrollLeft / (modalTrack.clientWidth || 1)); }
  function syncDots() { const i = currentIndex(); $$('span', modalDots).forEach(function (d, k) { d.classList.toggle('is-active', k === i); }); }
  function trackStep(dir) {
    const n = $$('img', modalTrack).length;
    const i = Math.max(0, Math.min(n - 1, currentIndex() + dir));
    modalTrack.scrollTo({ left: i * modalTrack.clientWidth, behavior: 'auto' });
    syncDots();
  }
  $('#modalPrev').addEventListener('click', function (e) { e.stopPropagation(); trackStep(-1); });
  $('#modalNext').addEventListener('click', function (e) { e.stopPropagation(); trackStep(1); });
  modalTrack.addEventListener('scroll', syncDots, { passive: true });
  let tDown = false, tStartX = 0, tStartScroll = 0, tMoved = false;
  modalTrack.addEventListener('mousedown', function (e) { tDown = true; tMoved = false; tStartX = e.clientX; tStartScroll = modalTrack.scrollLeft; modalTrack.classList.add('is-dragging'); });
  window.addEventListener('mousemove', function (e) {
    if (!tDown) return;
    const dx = e.clientX - tStartX;
    if (Math.abs(dx) > 5) tMoved = true;
    modalTrack.scrollLeft = tStartScroll - dx;
  });
  window.addEventListener('mouseup', function () {
    if (!tDown) return;
    tDown = false; modalTrack.classList.remove('is-dragging');
    if (tMoved) modalTrack.scrollTo({ left: currentIndex() * modalTrack.clientWidth });
  });
  modalTrack.addEventListener('click', function (e) { if (tMoved) { e.stopPropagation(); e.preventDefault(); tMoved = false; } }, true);

  // Clavier
  document.addEventListener('keydown', function (e) {
    if (lightbox.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') showLightboxAt(lbIndex + 1);
      if (e.key === 'ArrowLeft') showLightboxAt(lbIndex - 1);
      if (e.key === 'Escape') closeLightbox();
      return;
    }
    if (e.key !== 'Escape') return;
    if (privateModal.classList.contains('is-open')) { closePrivateModal(); return; }
    if (modal.classList.contains('is-open')) closeModal();
  });

  /* 7. CONTACT ------------------------------------------------------------ */
  const EMAIL = 'muhamedamin.ltifi@gmail.com';
  const copyBtn = $('#copyMail');
  copyBtn.addEventListener('click', function () {
    const done = function () {
      copyBtn.textContent = 'Adresse copiée ✓';
      copyBtn.classList.add('is-done');
      setTimeout(function () { copyBtn.textContent = 'Copier l’adresse'; copyBtn.classList.remove('is-done'); }, 2200);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(EMAIL).then(done, function () { window.location.href = 'mailto:' + EMAIL; });
    } else {
      window.location.href = 'mailto:' + EMAIL;
    }
  });

  // Aucun serveur : le formulaire prépare un e-mail dans la messagerie du visiteur.
  const form = $('#contactForm');
  function setError(input, bad) { input.closest('.field').classList.toggle('has-error', bad); return !bad; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const name = $('#name'), subject = $('#subject'), message = $('#message');
    const ok = [setError(name, name.value.trim().length < 2), setError(message, message.value.trim().length < 20)].every(Boolean);
    if (!ok) { $('.has-error input, .has-error textarea', form).focus(); return; }
    const subj = subject.value.trim() || 'Contact depuis le portfolio';
    const body = message.value.trim() + '\n\n— ' + name.value.trim();
    const a = document.createElement('a');
    a.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    a.className = 'mailto-out';
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  $$('input, textarea', form).forEach(function (el) {
    el.addEventListener('input', function () { el.closest('.field').classList.remove('has-error'); });
  });

  /* 8. DIVERS ------------------------------------------------------------- */
  const toTop = $('#toTop');
  window.addEventListener('scroll', function () { toTop.classList.toggle('is-visible', window.scrollY > 700); }, { passive: true });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
  $('#year').textContent = new Date().getFullYear();
})();
