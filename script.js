/* Mira K site. Reads the catalog in data/works.js and draws every page from it. */
(function () {
  'use strict';
  var SITE = window.SITE || {}, WORKS = window.WORKS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function dims(w) { return w.size.w + ' \u00d7 ' + w.size.h + ' in'; }
  function workUrl(w) { return 'work.html?id=' + encodeURIComponent(w.id); }

  function lum(hex) {
    var n = parseInt(hex.slice(1), 16);
    var c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  /* Buttons and tinted panels take the deepest / middle pigment of the painting in view,
     as long as white text stays readable (WCAG 4.5:1) on --deep. */
  function inkPage(w) {
    var sorted = ((w && w.pigments) || []).slice().sort(function (a, b) { return lum(a.hex) - lum(b.hex); });
    var p = sorted[0];
    if (p && 1.05 / (lum(p.hex) + 0.05) >= 4.5) document.documentElement.style.setProperty('--deep', p.hex);
    if (sorted.length) document.documentElement.style.setProperty('--mid', sorted[Math.floor(sorted.length / 2)].hex);
  }
  /* "Loading the palette": brush each group of swatches in when it scrolls into view. */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.35 }) : null;
  function watch() {
    Array.prototype.forEach.call(document.querySelectorAll('.swatches:not(.in), .chips:not(.in)'), function (el) { if (io) io.observe(el); else el.classList.add('in'); });
  }

  function minPrint(w) { return w.prints && w.prints.length ? Math.min.apply(null, w.prints.map(function (p) { return p.price; })) : null; }
  function isAvailable(w) { return !!(w.original && !w.original.sold); }
  function priceLines(w) {
    var out = [], mp = minPrint(w);
    if (w.original) out.push(w.original.sold ? '<span class="sold">Original sold</span>' : 'Original ' + money(w.original.price));
    if (mp !== null) out.push('Prints from ' + money(mp));
    return out.join('<br>');
  }
  function img(w, cls, eager) {
    var f = w.photo || { w: w.size.w * 50, h: w.size.h * 50 };
    var extra = (w.frame === 'cutout' ? ' is-cutout' : '');
    return '<img class="painting ' + (cls || '') + extra + '" src="' + esc(w.image) + '" alt="' + esc(w.alt) + '" width="' + f.w + '" height="' + f.h + '"' + (eager === true ? ' fetchpriority="high"' : eager === 'now' ? '' : ' loading="lazy" decoding="async"') + '>';
  }
  /* the picture's shape inside the real size, so a photo of a different shape is never stretched */
  function fit(w) {
    if (!w.photo) return w.size;
    var k = Math.min(w.size.w / w.photo.w, w.size.h / w.photo.h);
    return { w: w.photo.w * k, h: w.photo.h * k };
  }
  function swatches(w) {
    return '<ul class="swatches" aria-label="Paint colors used in ' + esc(w.title) + '">' + (w.pigments || []).map(function (p, i) {
      return '<li class="swatch" style="--c:' + esc(p.hex) + ';--i:' + i + '"><span class="swatch-stroke"><span class="swatch-paint"></span></span><span class="swatch-name">' + esc(p.name) + '</span></li>';
    }).join('') + '</ul>';
  }
  function chips(w) {
    return '<span class="chips" aria-hidden="true">' + (w.pigments || []).map(function (p, i) { return '<span style="--c:' + esc(p.hex) + ';--i:' + i + '"></span>'; }).join('') + '</span>';
  }
  function card(w, eager) {
    return '<a class="card" href="' + workUrl(w) + '">' + img(w, '', eager) + chips(w) +
      '<span class="card-title">' + esc(w.title) + '</span>' +
      '<span class="card-meta">' + esc(w.medium) + ', ' + dims(w) + '</span>' +
      '<span class="card-price">' + priceLines(w) + '</span></a>';
  }
  /* With a Stripe link the button goes to checkout. Without one it opens the contact form with the piece filled in. */
  function buyButton(w, what, price, link, short) {
    var label = (link ? 'Buy ' : 'Ask to buy ') + (short || what) + ' for ' + money(price);
    var href = link || 'contact.html?piece=' + encodeURIComponent(w.id) + '&want=' + encodeURIComponent(what);
    return '<a class="button" href="' + esc(href) + '">' + esc(label) + '</a>';
  }
  /* every painting page offers a commission; it is the main button when nothing else is for sale */
  function commissionRow(w, quiet) {
    return '<div class="buy-row"><h2>Commission a painting</h2><p class="buy-note">' + esc(SITE.commissionNote || '') + '</p>' +
      '<a class="button' + (quiet ? ' button--quiet' : '') + '" href="commission.html?piece=' + encodeURIComponent(w.id) + '">Commission a painting</a></div>';
  }

  /* shared chrome */
  Array.prototype.forEach.call(document.querySelectorAll('[data-artist]'), function (el) { if (SITE.artist) el.textContent = SITE.artist; });
  var ig = $('[data-instagram]'); if (ig && SITE.instagram) { ig.href = SITE.instagram; ig.hidden = false; }
  var yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();

  /* paintings page */
  var all = $('#all-works');
  if (all) {
    var subject = 'All', onlyAvailable = false, empty = $('#no-works');
    var draw = function () {
      var list = WORKS.filter(function (w) { return (subject === 'All' || w.subject === subject) && (!onlyAvailable || isAvailable(w)); });
      all.innerHTML = list.map(function (x) { return card(x); }).join('');
      empty.hidden = list.length > 0;
      watch();
    };
    var set = function (s) {
      subject = s;
      Array.prototype.forEach.call(document.querySelectorAll('.filter'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === s)); });
      draw();
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.filter'); if (b) set(b.dataset.filter);
      if (e.target.closest('#show-all')) { onlyAvailable = false; $('#only-available').checked = false; set('All'); }
    });
    if (!WORKS.some(isAvailable)) $('#only-available').closest('label').style.display = 'none';
    $('#only-available').addEventListener('change', function (e) { onlyAvailable = e.target.checked; draw(); });
    draw();
  }

  /* one painting */
  var workEl = $('#work');
  if (workEl) {
    var id = new URLSearchParams(location.search).get('id');
    var w = WORKS.filter(function (x) { return x.id === id; })[0];
    if (!w) {
      workEl.innerHTML = '<div class="empty"><h1>That painting is not here</h1><p class="muted" style="margin-top:1rem">The link may be old, or the piece was taken down.</p><a class="button" href="paintings.html">See all paintings</a></div>';
      workEl.classList.remove('work');
    } else {
      inkPage(w);
      document.title = w.title + ' | ' + (SITE.artist || 'Paintings');
      var md = $('meta[name="description"]'); if (md) md.content = w.title + ', ' + w.medium + ', ' + dims(w) + '. ' + w.alt;
      var buy = '';
      var hasLink = !!((w.original && w.original.link) || (w.prints || []).some(function (p) { return p.link; }));
      if (w.original) {
        buy += '<div class="buy-row"><h2>The original</h2>' + (w.original.sold
          ? '<p class="sold">Sold. This one has gone to its new home.</p>'
          : '<p class="buy-note">' + esc(SITE.originalNote || 'One of a kind.') + '</p>' + buyButton(w, 'the original', w.original.price, w.original.link)) + '</div>';
      }
      if (w.prints && w.prints.length) {
        buy += '<div class="buy-row"><h2>Prints</h2>' + (SITE.printsBlurb ? '<p class="buy-note">' + esc(SITE.printsBlurb) + '</p>' : '') + '<label class="visually-hidden" for="print-size">Print material and size</label><select id="print-size">' +
          w.prints.map(function (p, i) {
            var prev = i ? w.prints[i - 1].paper : null, next = (w.prints[i + 1] || {}).paper;
            return (p.paper && p.paper !== prev ? '<optgroup label="' + esc(p.paper) + '">' : '') +
              '<option value="' + i + '">' + esc((p.paper ? p.paper + ', ' : '') + p.size.replace(/ x /g, ' \u00d7 ')) + ', ' + money(p.price) + '</option>' +
              (p.paper && p.paper !== next ? '</optgroup>' : '');
          }).join('') +
          '</select><span id="print-buy"></span>' + (w.printNote ? '<p class="buy-note">' + esc(w.printNote) + '</p>' : '') + '</div>';
      }
      buy += commissionRow(w, isAvailable(w) || (w.prints || []).length > 0);

      /* scale drawing: units are inches, the sofa is 84 in wide */
      var pic = fit(w), px = 70 - pic.w / 2, py = 54 - pic.h;
      var frameRect = (w.frame === 'cutout' || w.frame === 'self') ? '' : '<rect x="' + (px - 0.8) + '" y="' + (py - 0.8) + '" width="' + (pic.w + 1.6) + '" height="' + (pic.h + 1.6) + '" fill="#1B1A19" filter="url(#scale-shadow)"/>';
      var scale = py < 4 ? '' : '<figure class="scale"><svg viewBox="0 0 140 100" role="img" aria-label="' + esc(w.title) + ' drawn to scale above a seven foot sofa">' +
        '<defs><filter id="scale-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-opacity="0.28"/></filter></defs>' +
        '<line x1="0" y1="96" x2="140" y2="96" stroke="currentColor" stroke-width=".4" opacity=".6"/>' +
        '<g fill="none" stroke="currentColor" stroke-width=".55" opacity=".78"><rect x="28" y="64" width="84" height="18" rx="1.5"/><rect x="24" y="72" width="8" height="22" rx="1.5"/><rect x="108" y="72" width="8" height="22" rx="1.5"/><rect x="32" y="80" width="76" height="12" rx="1"/><line x1="70" y1="80" x2="70" y2="92"/><line x1="34" y1="92" x2="34" y2="96"/><line x1="106" y1="92" x2="106" y2="96"/></g>' +
        frameRect +
        '<image href="' + esc(w.image) + '" x="' + px + '" y="' + py + '" width="' + pic.w + '" height="' + pic.h + '" preserveAspectRatio="none"' + (frameRect ? '' : ' filter="url(#scale-shadow)"') + '/>' +
        '</svg><figcaption>The original (' + dims(w) + ') to scale, above a 7 foot sofa.</figcaption></figure>';

      var inGallery = (SITE.rooms || []).indexOf(w.subject) !== -1;
      var galleryLink = inGallery
        ? '<a class="work-text-action" href="index.html#work=' + encodeURIComponent(w.id) + '">View in 3D room</a>'
        : '';

      workEl.innerHTML = '<div class="work-figure">' +
        '<button type="button" class="work-zoom-trigger" id="open-lightbox" aria-label="View ' + esc(w.title) + ' full screen">' + img(w, '', true) + '</button>' +
        '<div class="work-figure-bar"><div class="work-figure-actions"><button type="button" class="work-text-action" id="open-lightbox-btn">Inspect close up</button>' + galleryLink + '</div></div>' +
        '<h2>Mixed from</h2>' + swatches(w) + '</div><div class="work-info">' +
        '<div><h1>' + esc(w.title) + '</h1><p class="muted">' + esc(w.medium) + ', ' + dims(w) + ', ' + esc(w.year) + '</p></div>' +
        '<div class="buy">' + buy + '<p class="buy-note">' + (hasLink ? 'Secure checkout by Stripe. ' : '') + '<a href="policies.html">Shipping and returns</a></p></div>' +
        (w.story ? '<p>' + esc(w.story) + '</p>' : '') + scale + '</div>';

      /* Close-up inspection lightbox */
      var lb = document.createElement('div');
      lb.className = 'lightbox';
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', w.title + ' close-up view');
      lb.innerHTML = '<div class="lightbox-head"><div><span class="lightbox-title">' + esc(w.title) + '</span><span class="lightbox-meta">' + esc(w.medium) + ', ' + dims(w) + '</span></div>' +
        '<button type="button" class="lightbox-close">Close</button></div>' +
        '<div class="lightbox-stage"><img src="' + esc(w.image) + '" alt="' + esc(w.alt) + '"></div>' +
        '<div class="lightbox-chips" aria-hidden="true">' + (w.pigments || []).map(function (p) { return '<span style="--c:' + esc(p.hex) + '"></span>'; }).join('') + '</div>';
      document.body.appendChild(lb);

      var closeBtn = lb.querySelector('.lightbox-close');
      var lastFocus = null;
      var openLb = function () { lastFocus = document.activeElement; lb.hidden = false; document.body.style.overflow = 'hidden'; closeBtn.focus(); };
      var closeLb = function () { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
      $('#open-lightbox').addEventListener('click', openLb);
      $('#open-lightbox-btn').addEventListener('click', openLb);
      closeBtn.addEventListener('click', closeLb);
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lightbox-stage')) closeLb(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

      var sel = $('#print-size');
      if (sel) {
        var drawPrint = function () { var p = w.prints[+sel.value]; $('#print-buy').innerHTML = buyButton(w, 'the ' + p.size.replace(/ x /g, ' \u00d7 ') + ' print' + (p.paper ? ' on ' + p.paper.charAt(0).toLowerCase() + p.paper.slice(1) : ''), p.price, p.link, 'this print'); };
        sel.addEventListener('change', drawPrint); drawPrint();
      }
      var more = $('#more');
      if (more) more.innerHTML = WORKS.filter(function (x) { return x.id !== w.id; }).slice(0, 3).map(function (x) { return card(x, 'now'); }).join('');
    }
  }

  /* sample sales copy comes from the catalog file so it gets reviewed with everything else */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (el) { var t = SITE[el.getAttribute('data-copy')]; if (t) el.textContent = t; });

  /* contact form */
  var form = $('#contact-form');
  if (form) {
    var q = new URLSearchParams(location.search), piece = WORKS.filter(function (x) { return x.id === q.get('piece'); })[0];
    if (piece) {
      inkPage(piece);
      var want = q.get('want') || 'a piece';
      if (form.elements.kind) {
        form.elements.message.value = 'Hi, I saw "' + piece.title + '" and would like to commission a painting of my own.\n\n';
      } else if (/original/.test(want) && piece.original && piece.original.sold) {
        form.elements.message.value = 'Hi, I see the original of "' + piece.title + '" has sold. I would like to ask about prints or similar paintings.';
        $('#contact-lead').textContent = 'The original of this painting has sold. Ask about prints or similar work below.';
      } else {
        form.elements.message.value = 'Hi, I would like to buy ' + want + ' of "' + piece.title + '."\n\nMy shipping city and state: ';
        $('#contact-lead').textContent = 'Send this note and you will get a reply with payment and shipping details.';
      }
    }
    var status = $('#form-status');
    var fail = function (name, msg) {
      var el = form.elements[name], err = $('#' + name + '-error');
      el.setAttribute('aria-invalid', msg ? 'true' : 'false'); err.textContent = msg || ''; err.hidden = !msg;
      return !msg;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim(), email = form.elements.email.value.trim(), message = form.elements.message.value.trim();
      var kind = form.elements.kind, body = { name: name, email: email, message: message, _subject: kind ? 'Commission request from the website' : 'Message from the website' };
      if (kind) { body.painting = kind.value; body.size = form.elements.size.value.trim() || 'Not sure yet'; }
      var ok = [fail('name', name ? '' : 'Enter your name.'),
        fail('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter an email address like name@example.com.'),
        fail('message', message ? '' : 'Write a short message.')].every(Boolean);
      status.className = 'form-status';
      if (!ok) { status.textContent = ''; var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      if (form.elements.website.value) return; /* spam trap */
      if (!SITE.email) { status.className = 'form-status is-error'; status.textContent = 'Messages cannot be sent from this page yet. Please check back soon.'; return; }
      var btn = $('button', form), label = btn.textContent; btn.disabled = true; btn.textContent = 'Sending';
      var mail = '<a href="mailto:' + esc(SITE.email) + '">' + esc(SITE.email) + '</a>';
      status.textContent = '';
      var slow = setTimeout(function () { status.innerHTML = 'This is taking longer than usual. Please keep this page open. If it does not finish, email ' + mail + '.'; }, 10000);
      fetch('https://formsubmit.co/ajax/' + encodeURIComponent(SITE.email), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body)
      }).then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        /* FormSubmit answers 200 even when it refuses a message, so read its own success flag */
        .then(function (d) { if (String(d.success) !== 'true') throw new Error(); form.reset(); status.textContent = 'Message sent. You will get a reply by email.'; })
        .catch(function () { status.className = 'form-status is-error'; status.innerHTML = 'The message did not send. Please try again, or email ' + mail + '.'; })
        .then(function () { clearTimeout(slow); btn.disabled = false; btn.textContent = label; });
    });
  }
  watch();
})();
