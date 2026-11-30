(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav: solid on scroll, active section */
  var nav = document.querySelector('[data-nav]');
  var onScroll = function () {
    nav.classList.toggle('is-solid', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__links a'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { secObs.observe(s); });
  }

  /* mobile menu */
  var toggle = document.querySelector('[data-toggle]');
  var menu = document.querySelector('[data-menu]');
  var setMenu = function (open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    nav.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', function () { setMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });

  /* reveal on scroll, staggered by group */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var groups = new Map();
    revealEls.forEach(function (el) {
      var p = el.parentElement;
      var i = groups.get(p) || 0;
      el.style.setProperty('--d', Math.min(i * 0.09, 0.45) + 's');
      groups.set(p, i + 1);
    });
    var rObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); rObs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { rObs.observe(el); });
  }

  /* parallax + method progress */
  var par = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var steps = document.querySelector('[data-steps]');
  var fill = document.querySelector('[data-fill]');
  var stepEls = steps ? Array.prototype.slice.call(steps.querySelectorAll('.step')) : [];
  var ticking = false;
  var frame = function () {
    ticking = false;
    var vh = window.innerHeight;
    if (!reduce) {
      par.forEach(function (el) {
        var host = el.parentElement.getBoundingClientRect();
        if (host.bottom < 0 || host.top > vh) return;
        var center = host.top + host.height / 2 - vh / 2;
        el.style.transform = 'translate3d(0,' + (center * -0.12).toFixed(1) + 'px,0)';
      });
    }
    if (steps && fill) {
      var r = steps.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height * 0.9)));
      fill.style.setProperty('--p', p.toFixed(3));
      stepEls.forEach(function (s, i) { s.classList.toggle('is-lit', p >= i / stepEls.length + 0.02); });
    }
  };
  var request = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  frame();

  /* duo diagram draw-in */
  var duo = document.querySelector('.duo');
  if (duo && 'IntersectionObserver' in window) {
    var dObs = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { duo.classList.add('is-in'); dObs.disconnect(); }
    }, { threshold: 0.35 });
    dObs.observe(duo);
  } else if (duo) { duo.classList.add('is-in'); }

  /* magnetic buttons (fine pointers only) */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var b = btn.getBoundingClientRect();
        btn.style.setProperty('--bx', ((e.clientX - b.left - b.width / 2) * 0.22).toFixed(1) + 'px');
        btn.style.setProperty('--by', ((e.clientY - b.top - b.height / 2) * 0.3).toFixed(1) + 'px');
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.setProperty('--bx', '0px');
        btn.style.setProperty('--by', '0px');
      });
    });
  }

  /* enquiry form: compose an email */
  var form = document.querySelector('[data-form]');
  var status = document.querySelector('[data-status]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
        f.closest('.field').classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      if (!ok) {
        status.textContent = 'Please add your name, a valid email and a short note.';
        status.classList.add('is-error');
        return;
      }
      status.classList.remove('is-error');
      var d = new FormData(form);
      var subject = 'Enquiry: ' + d.get('interest') + (d.get('organisation') ? ' (' + d.get('organisation') + ')' : '');
      var body = d.get('message') + '\n\n' + d.get('name') + (d.get('organisation') ? '\n' + d.get('organisation') : '') + '\n' + d.get('email');
      window.location.href = 'mailto:hello@naturalintelligence.sg?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.textContent = 'Your email app should now open with the message ready to send.';
    });
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.field');
      if (f) f.classList.remove('is-invalid');
    });
  }

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
