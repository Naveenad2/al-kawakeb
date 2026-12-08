/* ==========================================================================
   AL KAWAKEB — site behaviour
   Vanilla JS, no dependencies. Everything degrades gracefully:
   without JS (or if anything fails) the content is fully visible.
   ========================================================================== */
(function () {
  'use strict';
  window.__akReady = true;

  var d = document, w = window, html = d.documentElement;
  var CFG = w.AK_CONFIG || {};
  var AR = w.AK_I18N_AR || {};
  var page = (d.body && d.body.getAttribute('data-page')) || '';

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function raf(fn) { return w.requestAnimationFrame(fn); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mq(q) { return w.matchMedia ? w.matchMedia(q) : { matches: false, addEventListener: function () {} }; }
  function onMQ(m, fn) { if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }

  var reduced = mq('(prefers-reduced-motion: reduce)').matches;
  var fineMQ = mq('(hover: hover) and (pointer: fine)');
  var desktopMQ = mq('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
  var pinMQ = mq('(hover: hover) and (pointer: fine) and (min-width: 1024px) and (min-height: 700px)');
  var failsafe = html.classList.contains('failsafe');
  var isTouch = !fineMQ.matches;
  var lastScrollTime = 0;

  /* ======================================================================
     1. DYNAMIC STRINGS (English). Arabic lives in i18n-ar.js
     ====================================================================== */
  var EN = {
    'st.p-white': 'P White',
    'st.cheema-pink': 'Cheema Pink',
    'st.crystal-yellow': 'Crystal Yellow',
    'st.black-marquino': 'Black Marquino',
    'st.black-galaxy': 'Black Galaxy',
    'st.absolute-black': 'Black Absolute',
    'st.carara-white': 'Carara White',
    'st.arabescato-white': 'Arabescato White',
    'st.calacatta-gold': 'Calacatta Gold',
    'st.star-white': 'Star White',
    'st.flower-white': 'Flower White',
    'st.pure-white': 'Pure White',
    'st.crystal-blue': 'Crystal Blue',
    'st.white-galaxy': 'White Galaxy',
    'st.blue-star': 'Blue Star',
    'st.grey-quartz': 'Grey Quartz',
    'st.beige-quartz': 'Beige Quartz',
    'st.black-white': 'Black & White',
    'type.granite': 'Granite', 'type.porcelain': 'Porcelain', 'type.quartz': 'Artificial Quartz', 'type.marble': 'Marble',
    'origin.india': 'India',

    'sd.p-white.tone': 'White with grey and black specks',
    'sd.p-white.fin': 'Polished · Leathered · Flamed',
    'sd.p-white.best': 'Countertops · Floors · Stairs',
    'sd.p-white.desc': 'A bright salt-and-pepper granite — crisp white with grey and black grains. Hard-wearing and easy to live with.',
    'sd.cheema-pink.tone': 'Rosy pink with grey and black grains',
    'sd.cheema-pink.fin': 'Polished · Flamed',
    'sd.cheema-pink.best': 'Floors · Stairs · Countertops',
    'sd.cheema-pink.desc': 'A warm pink granite with an even grain — a popular choice for floors, steps and outdoor areas.',
    'sd.crystal-yellow.tone': 'Golden yellow with black crystals',
    'sd.crystal-yellow.fin': 'Polished · Flamed',
    'sd.crystal-yellow.best': 'Countertops · Floors · Cladding',
    'sd.crystal-yellow.desc': 'Sunny golden-yellow granite with bold black crystals that bring warmth to any space.',
    'sd.black-marquino.tone': 'Black with silver-white waves',
    'sd.black-marquino.fin': 'Polished · Leathered',
    'sd.black-marquino.best': 'Countertops · Vanities · Feature walls',
    'sd.black-marquino.desc': 'Deep black granite swept with flowing silver-white streaks — dramatic when book-matched.',
    'sd.black-galaxy.tone': 'Black with golden flecks',
    'sd.black-galaxy.fin': 'Polished · Leathered · Honed',
    'sd.black-galaxy.best': 'Countertops · Vanities · Floors',
    'sd.black-galaxy.desc': 'Bronze-gold flecks scattered through deep black. Dramatic in kitchens and striking under light.',
    'sd.absolute-black.tone': 'Pure, deep black',
    'sd.absolute-black.fin': 'Polished · Honed · Leathered',
    'sd.absolute-black.best': 'Countertops · Vanities · Cladding',
    'sd.absolute-black.desc': 'A near-uniform black that reads like ink — the most minimal granite there is.',
    'sd.carara-white.tone': 'White with soft grey veins',
    'sd.carara-white.fin': 'Glossy',
    'sd.carara-white.best': 'Countertops · Vanities · Walls',
    'sd.carara-white.desc': 'Large-format porcelain with soft grey Carrara-style veining. 80 × 240 cm, 15 mm thick, glossy finish.',
    'sd.arabescato-white.tone': 'White with bold grey veins',
    'sd.arabescato-white.fin': 'Glossy',
    'sd.arabescato-white.best': 'Islands · Feature walls · Vanities',
    'sd.arabescato-white.desc': 'Porcelain slab with bold, graphic grey veining in the Arabescato style. 320 × 160 cm.',
    'sd.calacatta-gold.tone': 'White with golden veins',
    'sd.calacatta-gold.fin': 'Glossy',
    'sd.calacatta-gold.best': 'Islands · Vanities · Feature walls',
    'sd.calacatta-gold.desc': 'Warm white porcelain with sweeping gold and taupe veins — the look of Calacatta marble with the easy care of porcelain.',
    'sd.star-white.tone': 'White with mirror flecks',
    'sd.star-white.fin': 'Polished',
    'sd.star-white.best': 'Countertops · Islands · Vanities',
    'sd.star-white.desc': 'Bright white quartz with tiny mirror flecks that sparkle in the light. Non-porous and easy to clean.',
    'sd.flower-white.tone': 'Warm white with fine grey veins',
    'sd.flower-white.fin': 'Polished',
    'sd.flower-white.best': 'Countertops · Vanities · Tables',
    'sd.flower-white.desc': 'Warm white quartz with a network of fine grey veins — a marble look that needs no sealing.',
    'sd.pure-white.tone': 'Solid, clean white',
    'sd.pure-white.fin': 'Polished',
    'sd.pure-white.best': 'Countertops · Islands · Vanities',
    'sd.pure-white.desc': 'A clean, solid white with no pattern — the minimal choice for modern kitchens.',

    'sd.crystal-blue.tone': 'Blue-grey with black crystals',
    'sd.crystal-blue.fin': 'Polished',
    'sd.crystal-blue.best': 'Countertops · Floors · Stairs',
    'sd.crystal-blue.desc': 'Dense blue-grey crystals set in deep black — a cool, distinctive granite for kitchens, floors and steps.',
    'sd.white-galaxy.tone': 'Soft white with fine crystal specks',
    'sd.white-galaxy.fin': 'Polished',
    'sd.white-galaxy.best': 'Countertops · Vanities · Islands',
    'sd.white-galaxy.desc': 'A soft white quartz full of fine crystal specks — calm, bright and forgiving in everyday use.',
    'sd.blue-star.tone': 'Light, with blue-grey veins',
    'sd.blue-star.fin': 'Polished',
    'sd.blue-star.best': 'Countertops · Islands · Feature walls',
    'sd.blue-star.desc': 'Light quartz with blue-grey veins winding between smooth, open areas.',
    'sd.grey-quartz.tone': 'Grey with white and dark swirls',
    'sd.grey-quartz.fin': 'Polished',
    'sd.grey-quartz.best': 'Countertops · Islands · Reception desks',
    'sd.grey-quartz.desc': 'Smoky grey quartz swirled with white and charcoal — plenty of movement, and easy to keep clean.',
    'sd.beige-quartz.tone': 'Warm beige with cream swirls',
    'sd.beige-quartz.fin': 'Polished',
    'sd.beige-quartz.best': 'Countertops · Vanities · Tables',
    'sd.beige-quartz.desc': 'Warm beige quartz with cream and golden swirls — welcoming in kitchens, bathrooms and majlis.',
    'sd.black-white.tone': 'Black with white veins',
    'sd.black-white.fin': 'Polished',
    'sd.black-white.best': 'Islands · Vanities · Feature walls',
    'sd.black-white.desc': 'Deep black quartz broken by bright white veins — a bold look for islands and feature walls.',

    'msg.default': 'Hello Al Kawakeb, I would like to ask about your stones.',
    'msg.stone': 'Hello Al Kawakeb, I would like to ask about {stone}.',
    'notice.copied': 'Message copied — paste it into our Instagram chat.',
    'nav.menu': 'Menu', 'nav.close': 'Close',
    'lang.toAr': 'العربية — Switch to Arabic', 'lang.toEn': 'English — Switch to English',
    'hours.open': 'Open now', 'hours.closed': 'Closed now',
    'days': 'Sun,Mon,Tue,Wed,Thu,Fri,Sat',
    'form.send.wa': 'Send on WhatsApp', 'form.send.ig': 'Send via Instagram',
    'form.note.wa': 'Opens WhatsApp with your message ready to send.',
    'form.note.ig': 'We’ll copy your message and open our Instagram chat — just paste and send.',
    'form.err.name': 'Please add your name.',
    'form.err.phone': 'Please add a phone number we can reach you on.',
    'form.msg.head': 'Hello Al Kawakeb, I have an enquiry.',
    'form.msg.name': 'Name', 'form.msg.phone': 'Phone', 'form.msg.project': 'Project',
    'form.msg.stone': 'Stone', 'form.msg.size': 'Size', 'form.msg.notes': 'Notes',
    'lb.of': '/'
  };

  var lang = html.lang === 'ar' ? 'ar' : 'en';
  var domEN = {};

  function t(key) {
    if (lang === 'ar' && AR[key] != null) return AR[key];
    if (EN[key] != null) return EN[key];
    if (domEN[key] != null) return domEN[key];
    return key;
  }

  /* ======================================================================
     2. I18N — English is the HTML itself, Arabic comes from the dictionary
     ====================================================================== */
  var i18nEls = [], attrEls = [], titleEN = d.title;

  function captureI18n() {
    i18nEls = $$('[data-i18n],[data-i18n-html]');
    i18nEls.forEach(function (el) {
      var isHtml = el.hasAttribute('data-i18n-html');
      var key = el.getAttribute(isHtml ? 'data-i18n-html' : 'data-i18n');
      el._k = key; el._h = isHtml;
      el._en = isHtml ? el.innerHTML : el.textContent;
      if (domEN[key] == null) domEN[key] = el._en;
    });
    attrEls = $$('[data-i18n-attr]');
    attrEls.forEach(function (el) {
      el._attrs = el.getAttribute('data-i18n-attr').split(';').map(function (pair) {
        var p = pair.split(':');
        return { name: p[0].trim(), key: p[1].trim(), en: el.getAttribute(p[0].trim()) || '' };
      });
    });
  }

  function applyLang(l) {
    lang = l;
    html.lang = l;
    html.dir = l === 'ar' ? 'rtl' : 'ltr';
    i18nEls.forEach(function (el) {
      var v = l === 'ar' ? AR[el._k] : el._en;
      if (v == null) v = el._en;
      if (el._h) el.innerHTML = v; else el.textContent = v;
    });
    attrEls.forEach(function (el) {
      el._attrs.forEach(function (a) {
        var v = l === 'ar' && AR[a.key] != null ? AR[a.key] : a.en;
        el.setAttribute(a.name, v);
      });
    });
    var tk = 'meta.' + page + '.title';
    d.title = l === 'ar' && AR[tk] ? AR[tk] : titleEN;
    $$('.lang-opt').forEach(function (o) { o.classList.toggle('is-active', o.getAttribute('data-lang') === l); });
    $$('[data-lang-toggle]').forEach(function (b) { b.setAttribute('aria-label', l === 'ar' ? t('lang.toEn') : t('lang.toAr')); });
    try { localStorage.setItem('ak-lang', l); } catch (e) {}
    $$('[data-split]').forEach(splitWords);
    $$('[data-highlight]').forEach(prepHighlight);
    d.dispatchEvent(new CustomEvent('ak:lang', { detail: { lang: l } }));
  }

  function loadArabicFonts() {
    if (!d.fonts || !d.fonts.load) return Promise.resolve();
    var s = 'الكواكب للرخام';
    var p = Promise.all([
      d.fonts.load('800 40px "Noto Kufi Arabic"', s),
      d.fonts.load('400 16px "IBM Plex Sans Arabic"', s),
      d.fonts.load('600 16px "IBM Plex Sans Arabic"', s),
      d.fonts.load('700 40px "Amiri"', s)
    ]).catch(function () {});
    return Promise.race([p, wait(1600)]);
  }

  var switching = false;
  function switchLang(target) {
    if (switching || target === lang) return;
    switching = true;
    closeMenu();
    var anchor = findAnchor();
    var visibleSplits = $$('[data-split].is-in').filter(inViewport);
    html.classList.toggle('lang-to-ar', target === 'ar');
    void html.offsetWidth;
    html.classList.add('lang-cover');
    var fontP = target === 'ar' ? loadArabicFonts() : Promise.resolve();
    Promise.all([wait(reduced ? 0 : 600), fontP]).then(function () {
      visibleSplits.forEach(function (el) { el.classList.remove('is-in'); });
      applyLang(target);
      restoreAnchor(anchor);
      raf(function () {
        html.classList.remove('lang-cover');
        html.classList.add('lang-uncover');
        setTimeout(function () { visibleSplits.forEach(function (el) { el.classList.add('is-in'); }); }, 120);
        setTimeout(function () {
          html.classList.remove('lang-uncover', 'lang-to-ar');
          switching = false;
          onScroll();
        }, reduced ? 0 : 720);
      });
    });
  }

  function inViewport(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < w.innerHeight;
  }
  function findAnchor() {
    var secs = $$('[data-anchor]'), hh = 80;
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.bottom > hh) return { el: secs[i], top: r.top };
    }
    return null;
  }
  function restoreAnchor(a) {
    if (!a || w.scrollY < 4) return;
    var r = a.el.getBoundingClientRect();
    w.scrollTo(0, w.scrollY + (r.top - a.top));
  }

  /* ======================================================================
     3. TEXT SPLITTING — words only (Arabic letters must stay joined)
     ====================================================================== */
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          if (!n.nodeValue.trim()) return;
          var frag = d.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            var o = d.createElement('span'); o.className = 'w';
            var inner = d.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
            o.appendChild(inner); frag.appendChild(o);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('w')) {
          walk(n);
        }
      });
    })(el);
  }

  function prepHighlight(el) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          if (!n.nodeValue.trim()) return;
          var frag = d.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            var s = d.createElement('span'); s.className = 'hw'; s.textContent = part; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('hw')) walk(n);
      });
    })(el);
    el._words = $$('.hw', el);
    el._n = -1;
    if (reduced || failsafe) el._words.forEach(function (s) { s.classList.add('on'); });
  }

  /* ======================================================================
     4. REVEALS
     ====================================================================== */
  var io = null;
  function observeReveals() {
    var els = $$('.reveal, .reveal-fade, .reveal-img, .reveal-line, [data-split], .edge, [data-footer-word]');
    if (!('IntersectionObserver' in w) || failsafe) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.01 });
    els.forEach(function (el) {
      if (el.hasAttribute('data-hero-split') || el.classList.contains('is-in')) return;
      io.observe(el);
    });
  }

  function splitFooterWord() {
    var el = $('[data-footer-word]');
    if (!el) return;
    var txt = el.textContent;
    el.textContent = '';
    for (var i = 0; i < txt.length; i++) {
      var s = d.createElement('span');
      s.textContent = txt[i] === ' ' ? ' ' : txt[i];
      s.style.setProperty('--i', i);
      el.appendChild(s);
    }
  }

  /* ======================================================================
     5. CONFIG-DRIVEN CONTACT LINKS
     ====================================================================== */
  function waLink(text) { return 'https://wa.me/' + String(CFG.whatsapp).replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function igDM() { return 'https://ig.me/m/' + (CFG.instagram || ''); }
  // Opens an external link in a new tab. window.open(..., 'noopener') always returns null,
  // so the opener is cleared by hand and the current tab is only used if the popup was blocked.
  function openExternal(url, ready) {
    var win = null;
    try { win = w.open(url, '_blank'); } catch (e) { win = null; }
    if (win) { try { win.opener = null; } catch (e) {} return; }
    (ready || Promise.resolve()).then(function () { location.href = url; });
  }
  function stoneMessage(key) {
    if (!key) return t('msg.default');
    var s = STONES.filter(function (x) { return x.key === key; })[0];
    return t('msg.stone').replace('{stone}', t('st.' + key) + (s ? ' (' + t('type.' + s.type) + ')' : ''));
  }

  function applyConfig() {
    $$('[data-cta]').forEach(function (a) {
      var type = a.getAttribute('data-cta');
      if (type === 'message') a.href = CFG.whatsapp ? waLink(stoneMessage(a.getAttribute('data-msg-stone'))) : igDM();
      else if (type === 'directions' && CFG.mapsUrl) a.href = CFG.mapsUrl;
      else if (type === 'instagram' && CFG.instagram) a.href = 'https://www.instagram.com/' + CFG.instagram + '/';
      else if (type === 'threads' && CFG.threads) a.href = 'https://www.threads.com/@' + CFG.threads;
      else if (type === 'whatsapp') { if (CFG.whatsapp) a.href = waLink(t('msg.default')); }
      else if (type === 'call') { var ph = CFG[a.getAttribute('data-cfg') || 'phone']; if (ph) { a.href = 'tel:' + ph.replace(/[^+\d]/g, ''); a.hidden = false; } else a.hidden = true; }
      else if (type === 'email') { var em = CFG[a.getAttribute('data-cfg') || 'email']; if (em) a.href = 'mailto:' + em; }
    });
    $$('[data-show-if]').forEach(function (el) { el.hidden = !CFG[el.getAttribute('data-show-if')]; });
    $$('[data-config-text]').forEach(function (el) { el.textContent = CFG[el.getAttribute('data-config-text')] || ''; });
    renderHours();
  }

  // Message buttons that fall back to Instagram copy a ready-made message first.
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cta="message"][data-msg-stone]');
    if (!a || CFG.whatsapp) return;
    copyText(stoneMessage(a.getAttribute('data-msg-stone'))).then(function (ok) { if (ok) notice(t('notice.copied')); });
  });

  function copyText(text) {
    if (navigator.clipboard && w.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = d.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      var ok = d.execCommand('copy');
      d.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  var noticeTimer = 0;
  function notice(msg) {
    var n = $('[data-notice]');
    if (!n) return;
    n.textContent = msg;
    n.classList.add('is-on');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(function () { n.classList.remove('is-on'); }, 4200);
  }

  /* opening hours (only when configured) */
  function bahrainNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bahrain', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      var dayIdx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      return { day: dayIdx, mins: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10), hh: o.hour, mm: o.minute };
    } catch (e) {
      var n = new Date(Date.now() + (n0() + 180) * 60000);
      return { day: n.getUTCDay(), mins: n.getUTCHours() * 60 + n.getUTCMinutes(), hh: pad(n.getUTCHours()), mm: pad(n.getUTCMinutes()) };
    }
  }
  function n0() { return new Date().getTimezoneOffset(); }
  function pad(v) { return (v < 10 ? '0' : '') + v; }
  function toMin(s) { var p = String(s).split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1] || 0, 10); }

  function renderHours() {
    var els = $$('[data-config-hours]');
    var H = CFG.hours;
    if (!H || !H.length) { els.forEach(function (el) { el.hidden = true; }); $$('[data-hours-row]').forEach(function (el) { el.hidden = true; }); return; }
    var names = t('days').split(',');
    // Times are wrapped in an isolated LTR span so "08:00–20:00" never flips in Arabic.
    var lines = H.map(function (r) {
      var days = r.days.slice();
      var label = days.length > 2 ? names[days[0]] + ' – ' + names[days[days.length - 1]] : days.map(function (x) { return names[x]; }).join(lang === 'ar' ? '، ' : ', ');
      return label + ' <span class="ltr">' + r.open + '–' + r.close + '</span>';
    });
    var now = bahrainNow(), open = H.some(function (r) {
      if (r.days.indexOf(now.day) < 0) return false;
      var a = toMin(r.open), b = toMin(r.close);
      return b > a ? now.mins >= a && now.mins < b : now.mins >= a || now.mins < b;
    });
    els.forEach(function (el) {
      el.hidden = false;
      el.innerHTML = (open ? t('hours.open') : t('hours.closed')) + ' · ' + lines.join(' · ');
    });
    $$('[data-hours-row]').forEach(function (el) { el.hidden = false; });
    $$('[data-hours-list]').forEach(function (el) { el.innerHTML = lines.map(function (l) { return '<span style="display:block">' + l + '</span>'; }).join(''); });
  }

  /* ======================================================================
     6. HEADER, MENU, SCROLL ENGINE
     ====================================================================== */
  var header = $('[data-header]');
  var lastY = w.scrollY, scrollHandlers = [], ticking = false;

  function onScroll() {
    lastScrollTime = performance.now();
    if (!ticking) { ticking = true; raf(tick); }
  }
  function tick() {
    ticking = false;
    var y = w.scrollY;
    for (var i = 0; i < scrollHandlers.length; i++) scrollHandlers[i](y);
  }
  w.addEventListener('scroll', onScroll, { passive: true });

  scrollHandlers.push(function (y) {
    if (!header) return;
    header.classList.toggle('is-scrolled', y > 24);
    if (html.classList.contains('menu-open')) return;
    var dy = y - lastY;
    if (y < 140) { header.classList.remove('is-hidden'); lastY = y; }
    else if (dy > 10) { header.classList.add('is-hidden'); lastY = y; }
    else if (dy < -10) { header.classList.remove('is-hidden'); lastY = y; }
  });
  d.addEventListener('focusin', function (e) { if (header && header.contains(e.target)) header.classList.remove('is-hidden'); });

  var menuBtn = $('[data-menu-toggle]'), menu = $('[data-menu]');
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    html.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    var label = $('.menu-label', menuBtn);
    if (label) label.textContent = open ? t('nav.close') : t('nav.menu');
    if (open) { header.classList.remove('is-hidden'); var first = $('a', menu); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400); }
  }
  function closeMenu() { if (html.classList.contains('menu-open')) setMenu(false); }
  if (menuBtn) menuBtn.addEventListener('click', function (e) {
    if (menu) menu.classList.toggle('by-pointer', e.detail > 0); // no focus ring after a tap or click
    setMenu(!html.classList.contains('menu-open'));
  });
  if (menu) $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(); }); });
  d.addEventListener('keydown', function (e) { if (menu) menu.classList.remove('by-pointer'); if (e.key === 'Escape') closeMenu(); });
  onMQ(mq('(min-width: 1024px)'), function (m) { if (m.matches) closeMenu(); });

  $$('[data-lang-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { switchLang(lang === 'ar' ? 'en' : 'ar'); });
  });

  // smooth in-page anchors
  $$('[data-scroll-to]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id && id.charAt(0) === '#' ? $(id) : null;
      if (!target) return;
      e.preventDefault();
      var y = target.getBoundingClientRect().top + w.scrollY - 10;
      w.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
  $$('[data-to-top]').forEach(function (b) { b.addEventListener('click', function () { w.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }); });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* manifesto highlight */
  scrollHandlers.push(function () {
    var vh = w.innerHeight;
    $$('[data-highlight]').forEach(function (el) {
      if (!el._words || reduced || failsafe) return;
      var r = el.getBoundingClientRect();
      if (r.top > vh || r.bottom < 0) {
        if (r.bottom < 0 && el._n !== el._words.length) { el._words.forEach(function (s) { s.classList.add('on'); }); el._n = el._words.length; }
        return;
      }
      var p = clamp((vh * 0.86 - r.top) / (r.height * 0.85 + vh * 0.3), 0, 1);
      var n = Math.round(p * el._words.length);
      if (n === el._n) return;
      var lo = Math.min(n, el._n < 0 ? 0 : el._n), hi = Math.max(n, el._n < 0 ? el._words.length : el._n);
      for (var i = lo; i < hi; i++) el._words[i].classList.toggle('on', i < n);
      el._n = n;
    });
  });

  /* ======================================================================
     7. PRELOADER + ENTRANCE
     ====================================================================== */
  function runPreloader(done) {
    var pl = $('[data-preloader]');
    if (!pl || !html.classList.contains('is-preloading')) { if (pl) pl.remove(); done(); return; }
    try { sessionStorage.setItem('ak-seen', '1'); } catch (e) {}
    var start = performance.now();
    var loaded = new Promise(function (r) { if (d.readyState === 'complete') r(); else w.addEventListener('load', r, { once: true }); });
    var fonts = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
    Promise.race([Promise.all([loaded, fonts]), wait(3600)]).then(function () {
      var left = Math.max(0, 2050 - (performance.now() - start));
      setTimeout(function () {
        html.classList.add('pl-out');
        setTimeout(done, 380);
        setTimeout(function () { html.classList.remove('is-preloading', 'pl-out'); pl.remove(); }, 1250);
      }, left);
    });
  }

  function enter() {
    html.classList.add('is-ready');
    $$('[data-hero-split]').forEach(function (el, i) {
      el.style.setProperty('--d', '.15s');
      el.classList.add('is-in');
    });
    observeReveals();
    d.dispatchEvent(new CustomEvent('ak:entered'));
  }

  /* ======================================================================
     8. HERO — living stone slab
     ====================================================================== */
  function initSlab() {
    var slab = $('[data-slab]');
    if (!slab) return;
    var frame = $('.slab-frame', slab), canvas = $('.slab-canvas', slab), img = $('.slab-fallback', slab);
    var nameEl = $('[data-slab-name]'), infoEl = $('[data-slab-info]');
    var sw = $('.slab-switch'), btns = $$('.ss-btn', sw);
    var current = 0, auto = !reduced, R = null, st = null;

    try {
      if (w.AKStone && w.AKStone.supported()) {
        R = new w.AKStone.StoneRenderer(canvas, { stone: btns[0].getAttribute('data-stone'), scale: 1, gloss: 1, vignette: 0.55, live: true, dprMax: isTouch ? 1.25 : 1.75 });
        st = R.state;
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); R = null; slab.classList.remove('gl-ready'); }, false);
      }
    } catch (err) { R = null; }
    if (!R && canvas) canvas.remove();

    var visible = true, rafId = 0, last = 0, t0 = performance.now(), trans = null, pointerOn = false;

    function draw() { if (!R) return; R.resize(); R.render(); if (!slab.classList.contains('gl-ready')) slab.classList.add('gl-ready'); }

    function loop(now) {
      rafId = 0;
      if (!R || !visible || d.hidden) return;
      rafId = raf(loop);
      var busy = !!trans || pointerOn;
      if (!busy && now - last < (isTouch ? 50 : 33)) return;
      if (isTouch && !trans && now - lastScrollTime < 240) return;
      last = now;
      var tt = (now - t0) / 1000;
      st.time = tt;
      if (!pointerOn) {
        st.lightTarget[0] = 0.5 + 0.3 * Math.sin(tt * 0.33);
        st.lightTarget[1] = 0.56 + 0.24 * Math.sin(tt * 0.26 + 1.2);
        st.lightITarget = isTouch ? 0.8 : 0.5;
      }
      st.light[0] = lerp(st.light[0], st.lightTarget[0], 0.08);
      st.light[1] = lerp(st.light[1], st.lightTarget[1], 0.08);
      st.lightI = lerp(st.lightI, st.lightITarget, 0.06);
      if (trans) {
        var p = (now - trans.start) / trans.dur;
        if (p >= 1) { st.a = st.b; st.mix = 0; trans = null; }
        else st.mix = easeInOut(p);
      }
      draw();
    }
    function start() {
      if (!R) return;
      if (reduced) { draw(); return; }
      if (!rafId) rafId = raf(loop);
    }

    function meta(i) {
      var b = btns[i], key = b.getAttribute('data-stone');
      if (nameEl) nameEl.textContent = t('st.' + key);
      if (infoEl) infoEl.textContent = t('type.' + b.getAttribute('data-type')) + ' · ' + t('sd.' + key + '.tone');
    }

    function select(i, user) {
      if (user) { auto = false; sw.classList.add('is-manual'); }
      if (i === current) return;
      current = i;
      btns.forEach(function (b, j) { b.classList.toggle('is-active', j === i); b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      var bar = $('.ss-bar i', btns[i]);
      if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      var key = btns[i].getAttribute('data-stone');
      meta(i);
      if (img) img.src = 'assets/img/stones/' + key + '-sm.jpg';
      if (R) {
        if (reduced) { st.a = w.AKStone.STONE_INDEX[key]; st.mix = 0; draw(); return; }
        if (trans) st.a = st.b;
        st.b = w.AKStone.STONE_INDEX[key];
        st.mix = 0.0001;
        trans = { start: performance.now(), dur: 1500 };
        start();
      }
    }

    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { select(i, true); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, rtl = html.dir === 'rtl';
        if (k === 'ArrowRight' || k === 'ArrowLeft') {
          e.preventDefault();
          var dirn = (k === 'ArrowRight') !== rtl ? 1 : -1;
          var n = (i + dirn + btns.length) % btns.length;
          btns[n].focus(); select(n, true);
        }
      });
      var bar = $('.ss-bar i', b);
      if (bar) bar.addEventListener('animationend', function () {
        if (auto && b.classList.contains('is-active')) select((i + 1) % btns.length, false);
      });
    });

    // light + tilt follow the mouse
    frame.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = frame.getBoundingClientRect();
      var x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
      pointerOn = true;
      if (st) { st.lightTarget[0] = x; st.lightTarget[1] = 1 - y; st.lightITarget = 1; }
      if (!reduced) {
        slab.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
        slab.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
      }
      start();
    });
    frame.addEventListener('pointerleave', function () {
      pointerOn = false;
      slab.style.setProperty('--rx', '0deg'); slab.style.setProperty('--ry', '0deg');
    });

    if ('IntersectionObserver' in w) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        sw.classList.toggle('is-paused', !visible);
        if (visible) start();
      }, { threshold: 0.02 }).observe(slab);
    }
    d.addEventListener('visibilitychange', function () { if (!d.hidden) start(); });
    if (w.ResizeObserver && R) new ResizeObserver(function () { if (reduced) draw(); }).observe(frame);
    d.addEventListener('ak:lang', function () { meta(current); });
    if (reduced) sw.classList.add('is-manual');
    meta(0);
    start();
  }

  /* ======================================================================
     9. MARQUEE
     ====================================================================== */
  function initMarquee() {
    $$('[data-marquee]').forEach(function (m) {
      var track = $('.marquee-track', m), group = $('.marquee-group', m), cloned = false;
      function clone() {
        cloned = true;
        $$('.marquee-group.clone', track).forEach(function (c) { c.remove(); });
        var c = group.cloneNode(true);
        c.classList.add('clone');
        $$('[data-i18n]', c).forEach(function (el) { el.removeAttribute('data-i18n'); });
        track.appendChild(c);
      }
      // Cloned photos download at once, so photo strips are only cloned when they are close to view.
      if (m.classList.contains('reel') && 'IntersectionObserver' in w) {
        var near = new IntersectionObserver(function (en) {
          if (en.some(function (x) { return x.isIntersecting; })) { near.disconnect(); clone(); }
        }, { rootMargin: '700px 0px' });
        near.observe(m);
      } else clone();
      d.addEventListener('ak:lang', function () { if (cloned) clone(); });
      if ('IntersectionObserver' in w) new IntersectionObserver(function (en) { m.classList.toggle('is-paused', !en[0].isIntersecting); }).observe(m);
    });
  }

  /* ======================================================================
     10. APPLICATIONS — floating preview (desktop)
     ====================================================================== */
  function initApps() {
    var list = $('[data-app-list]'), fl = $('[data-app-float]');
    if (!list || !fl) return;
    var imgs = $$('img', fl), inner = $('.app-float-inner', fl);
    var x = 0, y = 0, tx = 0, ty = 0, rafId = 0, on = false, cur = -1;
    function loop() {
      rafId = 0;
      x = lerp(x, tx, 0.15); y = lerp(y, ty, 0.15);
      var rot = clamp((tx - x) * 0.05, -9, 9);
      fl.style.transform = 'translate3d(' + (x - fl.offsetWidth / 2).toFixed(1) + 'px,' + (y - fl.offsetHeight / 2).toFixed(1) + 'px,0)';
      inner.style.setProperty('--rot', rot.toFixed(2) + 'deg');
      if (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) rafId = raf(loop);
    }
    function show(i) {
      if (!on) { x = tx; y = ty; fl.classList.add('is-on'); on = true; }
      if (i === cur) return;
      imgs.forEach(function (im, j) { im.classList.toggle('was-active', j === cur); im.classList.toggle('is-active', j === i); });
      cur = i;
    }
    list.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !desktopMQ.matches || reduced) return;
      tx = e.clientX; ty = e.clientY;
      if (!rafId) rafId = raf(loop);
    });
    $$('.app-link', list).forEach(function (a) {
      a.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !desktopMQ.matches || reduced) return;
        tx = e.clientX; ty = e.clientY;
        show(parseInt(a.getAttribute('data-app-img'), 10) || 0);
        if (!rafId) rafId = raf(loop);
      });
    });
    list.addEventListener('pointerleave', function () { fl.classList.remove('is-on'); on = false; });
    w.addEventListener('scroll', function () { if (on) { fl.classList.remove('is-on'); on = false; cur = -1; imgs.forEach(function (im) { im.classList.remove('is-active', 'was-active'); }); } }, { passive: true });
  }

  /* ======================================================================
     11. BLACK GALAXY — moving light window (compositor-only transforms)
     ====================================================================== */
  function initGalaxy() {
    var sec = $('[data-galaxy]');
    if (!sec) return;
    var win = $('[data-g-window]', sec), wimg = win && $('img', win), gl = $('[data-glints]', sec);
    if (gl && !reduced) {
      var n = isTouch ? 14 : 28;
      for (var i = 0; i < n; i++) {
        var g = d.createElement('i');
        g.className = 'glint';
        g.style.left = (Math.random() * 100).toFixed(2) + '%';
        g.style.top = (Math.random() * 100).toFixed(2) + '%';
        g.style.setProperty('--gd', (Math.random() * 4.2).toFixed(2) + 's');
        g.style.animationDuration = (3.4 + Math.random() * 2.4).toFixed(2) + 's';
        gl.appendChild(g);
      }
    }
    if (!win || !wimg || reduced) { if (win) win.style.display = 'none'; return; }

    var W = 0, H = 0, R = 0, x = 0, y = 0, tx = 0, ty = 0, rafId = 0, visible = false, pointer = false;
    function size() {
      var r = sec.getBoundingClientRect();
      W = r.width; H = r.height; R = win.offsetWidth / 2;
      wimg.style.width = W + 'px'; wimg.style.height = H + 'px';
      if (!x) { x = tx = W * 0.62; y = ty = H * 0.4; }
    }
    function frame(now) {
      rafId = 0;
      if (!visible) return;
      rafId = raf(frame);
      if (isTouch && now - lastScrollTime < 240) return;
      if (!pointer) {
        var s = now / 1000;
        tx = W * (0.5 + 0.34 * Math.sin(s * 0.42));
        ty = H * (0.42 + 0.26 * Math.sin(s * 0.57 + 1.1));
      }
      x = lerp(x, tx, pointer ? 0.12 : 0.05); y = lerp(y, ty, pointer ? 0.12 : 0.05);
      win.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      wimg.style.transform = 'translate3d(' + (R - x).toFixed(1) + 'px,' + (R - y).toFixed(1) + 'px,0)';
    }
    sec.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = sec.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top; pointer = true;
    });
    sec.addEventListener('pointerleave', function () { pointer = false; });
    size();
    w.addEventListener('resize', size);
    if ('IntersectionObserver' in w) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) { size(); if (!rafId) rafId = raf(frame); }
      }).observe(sec);
    } else { visible = true; rafId = raf(frame); }
  }

  /* ======================================================================
     12. PROCESS — horizontal on desktop, native swipe on touch
     ====================================================================== */
  function initProcess() {
    var sec = $('[data-process]');
    if (!sec) return;
    var pin = $('[data-pin]', sec), track = $('[data-track]', sec), bar = $('[data-progress]', sec);
    var active = false, maxX = 0;
    function measure() {
      var should = pinMQ.matches && !reduced;
      if (should !== active) {
        active = should;
        sec.classList.toggle('is-pinned', active);
        track.style.transform = '';
        pin.style.height = '';
      }
      if (active) {
        maxX = Math.max(0, track.scrollWidth - w.innerWidth);
        pin.style.height = (w.innerHeight + maxX) + 'px';
      }
      update();
    }
    function update() {
      if (active) {
        var r = pin.getBoundingClientRect();
        var total = r.height - w.innerHeight;
        var p = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
        var sign = html.dir === 'rtl' ? -1 : 1;
        track.style.transform = 'translate3d(' + (-p * maxX * sign).toFixed(1) + 'px,0,0)';
        if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
    }
    track.addEventListener('scroll', function () {
      if (active || !bar) return;
      var max = track.scrollWidth - track.clientWidth;
      var p = max > 0 ? Math.abs(track.scrollLeft) / max : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }, { passive: true });
    scrollHandlers.push(update);
    w.addEventListener('resize', measure);
    onMQ(pinMQ, measure);
    d.addEventListener('ak:lang', function () { track.scrollLeft = 0; measure(); });
    w.addEventListener('load', measure);
    measure();
  }

  /* ======================================================================
     13. CURSOR + MAGNETIC
     ====================================================================== */
  function initCursor() {
    var c = $('.cursor');
    if (!c || !fineMQ.matches || reduced) return;
    html.classList.add('has-cursor');
    var dot = $('.cursor-dot', c), ring = $('.cursor-ring', c);
    var x = -100, y = -100, rx = -100, ry = -100, rafId = 0;
    c.classList.add('is-hidden'); // stays hidden until the mouse first moves
    function loop() {
      rafId = 0;
      rx = lerp(rx, x, 0.2); ry = lerp(ry, y, 0.2);
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      if (Math.abs(x - rx) > 0.2 || Math.abs(y - ry) > 0.2) rafId = raf(loop);
    }
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      c.classList.remove('is-hidden');
      if (!rafId) rafId = raf(loop);
    }, { passive: true });
    html.addEventListener('mouseleave', function () { c.classList.add('is-hidden'); });
    d.addEventListener('pointerover', function (e) {
      var tg = e.target;
      if (!tg.closest) return;
      var view = tg.closest('[data-cursor="view"]');
      var link = tg.closest('a, button, [role="tab"], summary, label, select');
      c.classList.toggle('is-view', !!view);
      c.classList.toggle('is-link', !view && !!link);
    });
  }

  function initMagnetic() {
    if (!fineMQ.matches || reduced) return;
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect();
        var mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate3d(' + (mx * 0.16).toFixed(1) + 'px,' + (my * 0.26).toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  function initOrbit() {
    var o = $('[data-orbit]');
    if (!o || !('IntersectionObserver' in w)) return;
    new IntersectionObserver(function (en) { o.classList.toggle('is-paused', !en[0].isIntersecting); }).observe(o);
  }

  /* ======================================================================
     14. STONES PAGE
     ====================================================================== */
  var STONES = [
    { key: 'p-white', type: 'granite' },
    { key: 'cheema-pink', type: 'granite' },
    { key: 'crystal-yellow', type: 'granite' },
    { key: 'crystal-blue', type: 'granite' },
    { key: 'black-marquino', type: 'granite' },
    { key: 'black-galaxy', type: 'granite' },
    { key: 'absolute-black', type: 'granite' },
    { key: 'carara-white', type: 'porcelain' },
    { key: 'arabescato-white', type: 'porcelain' },
    { key: 'calacatta-gold', type: 'porcelain' },
    { key: 'flower-white', type: 'quartz' },
    { key: 'pure-white', type: 'quartz' },
    { key: 'star-white', type: 'quartz' },
    { key: 'white-galaxy', type: 'quartz' },
    { key: 'blue-star', type: 'quartz' },
    { key: 'grey-quartz', type: 'quartz' },
    { key: 'beige-quartz', type: 'quartz' },
    { key: 'black-white', type: 'quartz' }
  ];

  function initFilters(scope, itemSel, attr, onChange) {
    var chips = $$('[data-filter]', scope);
    if (!chips.length) return null;
    var items = $$(itemSel);
    function set(f, instant) {
      chips.forEach(function (c) { var a = c.getAttribute('data-filter') === f; c.classList.toggle('is-active', a); c.setAttribute('aria-pressed', a ? 'true' : 'false'); });
      items.forEach(function (it) {
        var show = f === 'all' || it.getAttribute(attr) === f;
        if (show) {
          if (it.hidden) { it.hidden = false; it.classList.add('is-out'); void it.offsetWidth; }
          it.classList.remove('is-out');
        } else if (!it.hidden) {
          if (instant || reduced) { it.hidden = true; it.classList.add('is-out'); }
          else { it.classList.add('is-out'); setTimeout(function () { if (it.classList.contains('is-out')) it.hidden = true; }, 320); }
        }
      });
      if (onChange) onChange(f);
      setTimeout(onScroll, 360);
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { set(c.getAttribute('data-filter')); }); });
    return set;
  }

  function initStones() {
    var grid = $('[data-stones]');
    if (!grid) return;
    // Quartz lives in its own section, so whole sections step aside as you filter.
    var natural = $('[data-natural]'), quartz = $('[data-quartz]');
    initFilters(d, '.stone-card, .stones-group', 'data-type', function (f) {
      if (natural) natural.hidden = f === 'quartz';
      if (quartz) quartz.hidden = f !== 'all' && f !== 'quartz';
    });

    var dlg = $('[data-stone-dialog]');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var vis = $('[data-sv-visual]', dlg), im = $('[data-sv-img]', dlg), loupe = $('[data-loupe]', dlg);
    var idx = 0;

    function fill(i) {
      idx = (i + STONES.length) % STONES.length;
      var s = STONES[idx];
      im.src = 'assets/img/slabs/' + s.key + '.jpg';
      im.alt = t('st.' + s.key);
      loupe.style.backgroundImage = 'url(assets/img/slabs/' + s.key + '.jpg)';
      $('[data-sv-eyebrow]', dlg).textContent = t('type.' + s.type);
      $('[data-sv-num]', dlg).textContent = (idx < 9 ? '0' : '') + (idx + 1) + ' / ' + STONES.length;
      $('[data-sv-name]', dlg).textContent = t('st.' + s.key);
      $('[data-sv-desc]', dlg).textContent = t('sd.' + s.key + '.desc');
      $('[data-sv-tone]', dlg).textContent = t('sd.' + s.key + '.tone');
      $('[data-sv-fin]', dlg).textContent = t('sd.' + s.key + '.fin');
      $('[data-sv-best]', dlg).textContent = t('sd.' + s.key + '.best');
      var cta = $('[data-sv-cta]', dlg);
      cta.setAttribute('data-msg-stone', s.key);
      cta.href = CFG.whatsapp ? waLink(stoneMessage(s.key)) : igDM();
      vis.classList.remove('is-zoom');
    }
    function open(i) {
      fill(i);
      dlg.showModal();
      html.classList.add('dialog-open');
    }
    dlg.addEventListener('close', function () { html.classList.remove('dialog-open'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    $$('[data-dlg-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    $('[data-sv-prev]', dlg).addEventListener('click', function () { fill(idx - 1); });
    $('[data-sv-next]', dlg).addEventListener('click', function () { fill(idx + 1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var fwd = (e.key === 'ArrowRight') !== (html.dir === 'rtl');
      fill(idx + (fwd ? 1 : -1));
    });
    $$('.stone-open').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.closest('.stone-card').getAttribute('data-stone');
        for (var i = 0; i < STONES.length; i++) if (STONES[i].key === key) { open(i); break; }
      });
    });

    // loupe (mouse) / tap-to-zoom (touch)
    var Z = 2.6;
    vis.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = vis.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var iw = im.naturalWidth || 1200, ih = im.naturalHeight || 1680;
      var scale = Math.max(r.width / iw, r.height / ih);
      var dw = iw * scale, dh = ih * scale, ox = (r.width - dw) / 2, oy = (r.height - dh) / 2;
      loupe.style.backgroundSize = (dw * Z) + 'px ' + (dh * Z) + 'px';
      loupe.style.backgroundPosition = (-(x - ox) * Z + 110) + 'px ' + (-(y - oy) * Z + 110) + 'px';
      loupe.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      vis.classList.add('is-loupe');
    });
    vis.addEventListener('pointerleave', function () { vis.classList.remove('is-loupe'); });
    vis.addEventListener('click', function (e) {
      if (fineMQ.matches) return;
      var r = vis.getBoundingClientRect();
      vis.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100) + '%');
      vis.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100) + '%');
      vis.classList.toggle('is-zoom');
    });
    d.addEventListener('ak:lang', function () { if (dlg.open) fill(idx); });
  }

  function initFinishLab() {
    var lab = $('[data-lab]');
    if (!lab) return;
    var sw = $('[data-lab-swatch]', lab), opts = $$('[data-finish-opt]', lab), order = ['polished', 'honed', 'leathered', 'flamed'];
    var auto = !reduced, timer = 0, inView = false;
    function set(f, user) {
      sw.setAttribute('data-finish', f);
      opts.forEach(function (o) { var a = o.getAttribute('data-finish-opt') === f; o.classList.toggle('is-active', a); o.setAttribute('aria-pressed', a ? 'true' : 'false'); });
      if (user) { auto = false; clearInterval(timer); }
    }
    opts.forEach(function (o) { o.addEventListener('click', function () { set(o.getAttribute('data-finish-opt'), true); }); });
    sw.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = sw.getBoundingClientRect();
      sw.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      sw.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
    function cycle() {
      clearInterval(timer);
      if (!auto || !inView) return;
      timer = setInterval(function () {
        var cur = order.indexOf(sw.getAttribute('data-finish'));
        set(order[(cur + 1) % order.length], false);
      }, 3200);
    }
    if ('IntersectionObserver' in w) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; cycle(); }, { threshold: 0.35 }).observe(sw);
  }

  /* ======================================================================
     15. GALLERY PAGE
     ====================================================================== */
  function initGallery() {
    var wrap = $('[data-gallery]');
    if (!wrap) return;
    var all = $$('.m-item', wrap), chips = $$('[data-filter]'), cats = {};
    all.forEach(function (it) {
      cats[it.getAttribute('data-cat')] = true;
      var im = $('img', it);
      it._ratio = im ? (parseFloat(im.getAttribute('height')) || 1) / (parseFloat(im.getAttribute('width')) || 1) : 1;
    });
    var colsMQ = mq('(min-width: 1024px)'), cols = 0, current = 'all';

    // Distribute visible items into columns, shortest column first (estimated
    // from each image's aspect ratio — no layout reads, so no jank).
    function layout(force) {
      var n = colsMQ.matches ? 3 : 2;
      if (n === cols && !force) return;
      cols = n;
      var colEls = [], heights = [];
      for (var i = 0; i < n; i++) { var c = d.createElement('div'); c.className = 'm-col'; colEls.push(c); heights.push(0); }
      all.forEach(function (it) {
        if (it.hidden) { colEls[n - 1].appendChild(it); return; }
        var k = 0;
        for (var j = 1; j < n; j++) if (heights[j] < heights[k] - 0.02) k = j;
        colEls[k].appendChild(it);
        heights[k] += it._ratio + 0.12;
      });
      wrap.textContent = '';
      colEls.forEach(function (c) { wrap.appendChild(c); });
      wrap.classList.add('is-masonry');
    }

    function setFilter(f, instant) {
      if (!cats[f] && f !== 'all') f = 'all';
      current = f;
      chips.forEach(function (c) { var a = c.getAttribute('data-filter') === f; c.classList.toggle('is-active', a); c.setAttribute('aria-pressed', a ? 'true' : 'false'); });
      function apply() {
        all.forEach(function (it) { it.hidden = !(f === 'all' || it.getAttribute('data-cat') === f); });
        layout(true);
      }
      if (instant || reduced) { apply(); onScroll(); return; }
      wrap.classList.add('is-switching');
      setTimeout(function () {
        apply();
        raf(function () { wrap.classList.remove('is-switching'); onScroll(); });
      }, 300);
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-filter');
        if (f === current) return;
        setFilter(f);
        if (history.replaceState) history.replaceState(null, '', f === 'all' ? location.pathname : '#' + f);
      });
    });
    var hash = (location.hash || '').replace('#', '');
    setFilter(cats[hash] ? hash : 'all', true);
    onMQ(colsMQ, function () { layout(); });

    var dlg = $('[data-lightbox]');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var img = $('[data-lb-img]', dlg), cap = $('[data-lb-cap]', dlg), cat = $('[data-lb-cat]', dlg), count = $('[data-lb-count]', dlg);
    var list = [], idx = 0;

    function visibleItems() { return all.filter(function (el) { return !el.hidden; }); }
    function show(i, dirn) {
      idx = (i + list.length) % list.length;
      var it = list[idx], src = it.getAttribute('data-full'), title = $('.m-title', it);
      img.style.setProperty('--sx', dirn || 1);
      img.classList.add('is-swap');
      var pre = new Image();
      pre.onload = pre.onerror = function () {
        img.src = src;
        img.alt = title ? title.textContent : '';
        raf(function () { img.classList.remove('is-swap'); });
      };
      pre.src = src;
      cap.textContent = $('.m-title', it) ? $('.m-title', it).textContent : '';
      cat.textContent = $('.m-cat', it) ? $('.m-cat', it).textContent : '';
      count.textContent = pad(idx + 1) + ' / ' + pad(list.length);
      var nx = list[(idx + 1) % list.length]; if (nx) { var p2 = new Image(); p2.src = nx.getAttribute('data-full'); }
    }
    function open(el) {
      list = visibleItems();
      var i = list.indexOf(el);
      dlg.showModal();
      html.classList.add('dialog-open');
      show(i < 0 ? 0 : i, 1);
    }
    all.forEach(function (el) { el.addEventListener('click', function () { open(el); }); });
    d.addEventListener('ak:lang', function () { if (dlg.open) show(idx, 1); });
    dlg.addEventListener('close', function () { html.classList.remove('dialog-open'); });
    $$('[data-dlg-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    function step(n) { show(idx + n, n * (html.dir === 'rtl' ? -1 : 1)); }
    $('[data-lb-prev]', dlg).addEventListener('click', function () { step(-1); });
    $('[data-lb-next]', dlg).addEventListener('click', function () { step(1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var fwd = (e.key === 'ArrowRight') !== (html.dir === 'rtl');
      step(fwd ? 1 : -1);
    });
    var stage = $('.lb-stage', dlg), sx = 0, sy = 0, down = false;
    stage.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', function (e) {
      if (!down) return; down = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        var fwd = (dx < 0) !== (html.dir === 'rtl');
        step(fwd ? 1 : -1);
      } else if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && e.target === stage) dlg.close();
    });
    stage.addEventListener('pointercancel', function () { down = false; });
  }

  /* ======================================================================
     16. CONTACT PAGE
     ====================================================================== */
  function initContact() {
    var clock = $('[data-clock]');
    if (clock) {
      var tickClock = function () { var n = bahrainNow(); clock.textContent = n.hh + ':' + n.mm; };
      tickClock(); setInterval(tickClock, 15000);
    }
    var map = $('[data-map]');
    if (map) {
      var frame = $('iframe', map);
      var setSrc = function () {
        var src = 'https://maps.google.com/maps?q=' + CFG.lat + ',' + CFG.lng + '&z=15&hl=' + (lang === 'ar' ? 'ar' : 'en') + '&output=embed';
        if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
      };
      setSrc();
      d.addEventListener('ak:lang', setSrc);
      var veil = $('.map-veil', map);
      if (veil) {
        veil.addEventListener('click', function () { map.classList.add('is-active'); });
        map.addEventListener('mouseleave', function () { map.classList.remove('is-active'); });
        if ('IntersectionObserver' in w) new IntersectionObserver(function (en) { if (!en[0].isIntersecting) map.classList.remove('is-active'); }).observe(map);
      }
    }
    var form = $('[data-enquiry]');
    if (!form) return;
    var btnLabel = $('[data-send-label]', form), note = $('[data-send-note]', form);
    function labels() {
      if (btnLabel) btnLabel.textContent = CFG.whatsapp ? t('form.send.wa') : t('form.send.ig');
      if (note) note.textContent = CFG.whatsapp ? t('form.note.wa') : t('form.note.ig');
    }
    labels();
    d.addEventListener('ak:lang', labels);
    function fieldErr(name, msg) {
      var f = form.elements[name], wrap = f && f.closest('.field'), err = wrap && $('.err', wrap);
      if (!wrap) return;
      wrap.classList.toggle('has-error', !!msg);
      if (err) err.textContent = msg || '';
      f.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var el = form.elements;
      var name = el.name.value.trim(), phone = el.phone.value.trim();
      var ok = true;
      fieldErr('name', name ? '' : t('form.err.name')); if (!name) ok = false;
      var digits = phone.replace(/\D/g, '');
      fieldErr('phone', digits.length >= 7 ? '' : t('form.err.phone')); if (digits.length < 7) ok = false;
      if (!ok) { var bad = $('.has-error input', form); if (bad) bad.focus(); return; }
      var sel = function (s) { return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ''; };
      var group = function (s) { var g = s.options[s.selectedIndex] && s.options[s.selectedIndex].parentNode; return g && g.label ? ' (' + g.label + ')' : ''; };
      var lines = [t('form.msg.head'), '', t('form.msg.name') + ': ' + name, t('form.msg.phone') + ': ' + phone, t('form.msg.project') + ': ' + sel(el.project), t('form.msg.stone') + ': ' + sel(el.stone) + group(el.stone)];
      if (el.size.value.trim()) lines.push(t('form.msg.size') + ': ' + el.size.value.trim());
      if (el.message.value.trim()) lines.push('', t('form.msg.notes') + ': ' + el.message.value.trim());
      var text = lines.join('\n');
      if (CFG.whatsapp) { openExternal(waLink(text)); return; }
      // Copy first, while the click still counts as a user gesture; then open the DM.
      var copied = copyText(text).then(function (ok) { if (ok) notice(t('notice.copied')); }, function () {});
      openExternal(igDM(), copied);
    });
    ['name', 'phone'].forEach(function (n) { if (form.elements[n]) form.elements[n].addEventListener('input', function () { fieldErr(n, ''); }); });
  }

  /* ======================================================================
     17. BOOT
     ====================================================================== */
  function boot() {
    captureI18n();
    if (lang === 'ar') {
      applyLang('ar');
      loadArabicFonts().then(function () { html.classList.remove('i18n-pending'); onScroll(); });
    } else {
      $$('[data-split]').forEach(splitWords);
      $$('[data-highlight]').forEach(prepHighlight);
      $$('.lang-opt').forEach(function (o) { o.classList.toggle('is-active', o.getAttribute('data-lang') === 'en'); });
    }
    splitFooterWord();
    applyConfig();
    d.addEventListener('ak:lang', function () { applyConfig(); var l = $('.menu-label'); if (l) l.textContent = html.classList.contains('menu-open') ? t('nav.close') : t('nav.menu'); });

    initMarquee();
    initSlab();
    initApps();
    initGalaxy();
    initProcess();
    initCursor();
    initMagnetic();
    initOrbit();
    initStones();
    initFinishLab();
    initGallery();
    initContact();

    if (failsafe) { html.classList.add('is-ready'); observeReveals(); }
    else runPreloader(function () { raf(function () { raf(enter); }); });

    w.addEventListener('resize', onScroll);
    w.addEventListener('load', onScroll);
    onScroll();
  }

  // Back/forward cache: make sure no overlay is left covering the page.
  w.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    html.classList.remove('lang-cover', 'lang-uncover', 'lang-to-ar', 'menu-open', 'dialog-open', 'is-preloading', 'pl-out');
    html.classList.add('is-ready');
    var pl = $('[data-preloader]'); if (pl) pl.remove();
  });

  try { boot(); }
  catch (err) {
    // Never leave content hidden because of an error.
    html.classList.remove('js', 'is-preloading', 'i18n-pending');
    html.classList.add('no-js', 'is-ready');
    if (w.console) console.error(err);
  }
})();
