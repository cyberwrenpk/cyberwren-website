/* CyberWren — Trainings and Solutions: site behaviour (no build step) */
(function () {
  'use strict';

  document.getElementById('year').textContent = new Date().getFullYear();

  /* Mobile nav */
  var burger = document.getElementById('burger');
  var navLinks = document.getElementById('navLinks');
  burger.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  navLinks.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      navLinks.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Open menu');
    }
  });

  /* Course filters */
  var filterBtns = document.querySelectorAll('#courses .filters button');
  var courses = document.querySelectorAll('#courseGrid .course');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      var f = btn.getAttribute('data-filter');
      courses.forEach(function (c) {
        c.hidden = !(f === 'all' || c.getAttribute('data-cat') === f);
      });
    });
  });



  /* Loading screen: W logo splash on first load and every page switch */
  var loader = document.getElementById('loader');
  var loaderTimer = null;
  function hideLoader(){ if(loader) loader.classList.add('done'); }
  function showLoader(){
    if(!loader) return;
    var inner = loader.querySelector('.loader-inner');
    loader.classList.remove('done');
    if(inner){ var clone = inner.cloneNode(true); inner.parentNode.replaceChild(clone, inner); }
    clearTimeout(loaderTimer);
    loaderTimer = setTimeout(hideLoader, 820);
  }
  loaderTimer = setTimeout(hideLoader, 820);

  /* Downloads library: category tabs + search */
  var dlBtns = document.querySelectorAll('[data-dl-filter]');
  var dlItems = document.querySelectorAll('#dlList .dl');
  var dlSearch = document.getElementById('dlSearch');
  var dlCount = document.getElementById('dlCount');
  var dlEmpty = document.getElementById('dlEmpty');
  var dlFilter = 'all';
  function applyDlFilter(){
    var q = dlSearch ? dlSearch.value.trim().toLowerCase() : '';
    var shown = 0;

/* Hide portal screen siblings when certificate-only */
(function(){var r=document.getElementById('verifyResult');if(!r)return;var hidden=[];function apply(){var on=document.body.classList.contains('cert-only');hidden.forEach(function(el){el.style.display='';});hidden=[];if(!on)return;var node=r;while(node&&node!==document.body){var p=node.parentElement;if(!p)break;Array.prototype.forEach.call(p.children,function(s){if(s!==node){s.style.display='none';hidden.push(s);}});node=p;}}new MutationObserver(apply).observe(document.body,{attributes:true,attributeFilter:['class']});apply();})();

/* Certificate-only view after successful verification */
(function () {
  var result = document.getElementById('verifyResult');
  if (!result) return;
  function showCertOnly() {
    if (!/Certificate verified/.test(result.textContent)) return;
    var kids = result.children;
    if (kids.length >= 3) kids[kids.length - 1].classList.add('cert-print-area');
    document.body.classList.add('cert-only');
    window.scrollTo(0, 0);
    if (!result.querySelector('.cert-actions')) {
      var actions = document.createElement('div');
      actions.className = 'cert-actions';
      var back = document.createElement('button');
      back.type = 'button'; back.className = 'cert-back-btn'; back.textContent = 'Back to Verification Portal';
      back.addEventListener('click', function () {
        document.body.classList.remove('cert-only');
        result.innerHTML = '';
        var input = document.getElementById('verifyInput');
        if (input) input.value = '';
        try { var u = new URL(location.href); u.searchParams.delete('cert'); u.hash = '/verify'; history.replaceState(null, '', u.pathname + u.search + '#/verify'); } catch (e) { location.hash = '/verify'; }
        window.scrollTo(0, 0);
        if (input) input.focus();
      });
      var printBtn = document.createElement('button');
      printBtn.type = 'button'; printBtn.className = 'cert-print-btn'; printBtn.textContent = 'Print Certificate';
      printBtn.addEventListener('click', function () { window.print(); });
      actions.appendChild(back); actions.appendChild(printBtn);
      result.appendChild(actions);
    }
  }
  new MutationObserver(showCertOnly).observe(result, { childList: true, subtree: true });
  showCertOnly();
})();
    dlItems.forEach(function(item){
      var okCat = dlFilter==='all' || item.getAttribute('data-dl-cat')===dlFilter;
      var okSearch = !q || item.textContent.toLowerCase().indexOf(q)!==-1;
      item.hidden = !(okCat && okSearch);
      if(!item.hidden) shown++;
    });
    if(dlCount) dlCount.textContent = shown + (shown===1?' download':' downloads') + ' shown';
    if(dlEmpty) dlEmpty.hidden = shown!==0;
  }
  dlBtns.forEach(function(btn){
    btn.addEventListener('click', function(){
      dlBtns.forEach(function(b){ b.setAttribute('aria-pressed','false'); });
      btn.setAttribute('aria-pressed','true');
      dlFilter = btn.getAttribute('data-dl-filter');
      applyDlFilter();
    });
  });
  if(dlSearch) dlSearch.addEventListener('input', applyDlFilter);
  applyDlFilter();

  /* Separate pages: nav buttons open their own page (hash routing, back button works) */
  var pageTitles = {
    home: 'CyberWren — Trainings and Solutions',
    about: 'Mutahhir Ul Hassan — Founder & CEO, CyberWren | About',
    courses: 'Courses — CyberWren',
    services: 'Services — CyberWren Solutions',
    downloads: 'Downloads — CyberWren',
    verify: 'Certificate Verification Portal — CyberWren',
    team: 'Team — CyberWren'
  };
  function showPage() {
    var route = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    if (!pageTitles[route]) route = 'home';
    document.querySelectorAll('.page').forEach(function (pg) {
      pg.classList.toggle('active', pg.getAttribute('data-page') === route);
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      var isCurrent = a.getAttribute('href') === '#/' + route;
      a.classList.toggle('active', isCurrent);
      if (isCurrent) { a.setAttribute('aria-current', 'page'); }
      else { a.removeAttribute('aria-current'); }
    });
    document.title = pageTitles[route];
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function(){ showLoader(); showPage(); });
  showPage();

  /* Portfolio (About page) in-page buttons scroll within the portfolio */
  document.querySelectorAll('[data-pf-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var target = document.getElementById(a.getAttribute('data-pf-scroll'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* Certificate verification — live Netlify backend.
     The form calls the Netlify Function /.netlify/functions/verify-certificate,
     which checks the certificate number or CNIC against the PostgreSQL
     database (DATABASE_URL environment variable on Netlify) and returns
     only the matching certificate. Student records and CNIC numbers are
     never in this browser file.
     The portal shows only the input + Verify button (no preview). When a
     record matches, the result renders the certificate in the approved
     CyberWren design with that student's name, course, certificate
     number, issue date and a QR code encoding the verify URL.
     If the backend is not configured yet, the portal says so honestly —
     it never claims a certificate is verified without the database. */
  var VERIFY_ENDPOINT = '/.netlify/functions/verify-certificate';
  var SITE_BASE = 'https://www.cyberwren.com';

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Gold seal: CYBERWREN circular text (top and bottom, readable),
     stars left/right, W logo and VERIFIED in the centre. */
  function sealSvg() {
    return '<svg class="cert-seal" viewBox="0 0 240 240" role="img" aria-label="CyberWren verified seal">' +
      '<defs>' +
      '<path id="sealTop" d="M120,120 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0"/>' +
      '<path id="sealBottom" d="M32,120 a88,88 0 0,0 176,0"/>' +
      '</defs>' +
      '<circle cx="120" cy="120" r="116" fill="#f2b705"/>' +
      '<circle cx="120" cy="120" r="116" fill="none" stroke="#c98f04" stroke-width="3" stroke-dasharray="4 5"/>' +
      '<circle cx="120" cy="120" r="104" fill="none" stroke="#06254f" stroke-width="2.5"/>' +
      '<circle cx="120" cy="120" r="66" fill="none" stroke="#06254f" stroke-width="2.5"/>' +
      '<text font-family="Archivo,sans-serif" font-weight="800" font-size="21" letter-spacing="6" fill="#06254f">' +
      '<textPath href="#sealTop" startOffset="25%" text-anchor="middle">CYBERWREN</textPath></text>' +
      '<text font-family="Archivo,sans-serif" font-weight="800" font-size="21" letter-spacing="6" fill="#06254f">' +
      '<textPath href="#sealBottom" startOffset="50%" text-anchor="middle">CYBERWREN</textPath></text>' +
      '<text x="34" y="129" font-size="24" fill="#06254f" text-anchor="middle">★</text>' +
      '<text x="206" y="129" font-size="24" fill="#06254f" text-anchor="middle">★</text>' +
      '<image href="assets/logo-icon.png" x="78" y="72" width="84" height="62"/>' +
      '<text x="120" y="162" font-family="Archivo,sans-serif" font-weight="800" font-size="19" letter-spacing="2" fill="#06254f" text-anchor="middle">VERIFIED</text>' +
      '</svg>';
  }

  /* The approved certificate design, populated with the student's record.
     record.qr_svg / record.verify_url come from the Netlify Function. */
  function certificateHtml(record, certNo) {
    var verifyUrl = record.verify_url || (SITE_BASE + '/#/verify?cert=' + encodeURIComponent(certNo));
    return '<div class="cert" role="img" aria-label="CyberWren Certificate of Completion issued to ' +
      escHtml(record.student) + ' for ' + escHtml(record.course) + ', certificate number ' + escHtml(certNo) + '">' +
      '<svg class="cert-decor" viewBox="0 0 1800 1273" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0,0 L252,0 C332,320 432,560 402,850 C377,1080 302,1200 237,1273 L0,1273 Z" fill="#06254f"/>' +
      '<path d="M252,0 C332,320 432,560 402,850 C377,1080 302,1200 237,1273 L283,1273 C348,1200 423,1080 448,850 C478,560 378,320 298,0 Z" fill="#f2b705"/>' +
      '<path d="M1800,0 L1800,1273 L1742,1273 C1768,900 1774,400 1758,0 Z" fill="#06254f"/>' +
      '<path d="M-60,645 C240,645 415,480 432,295" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="5"/>' +
      '<g fill="none" stroke="#f2b705">' +
      '<circle cx="1175" cy="-60" r="395" stroke-opacity="0.35" stroke-width="4"/>' +
      '<circle cx="1175" cy="-60" r="438" stroke-opacity="0.55" stroke-width="5"/>' +
      '<circle cx="1175" cy="-60" r="482" stroke-opacity="0.8" stroke-width="6"/>' +
      '<circle cx="1175" cy="-60" r="526" stroke-opacity="0.45" stroke-width="4"/>' +
      '</g>' +
      '<rect x="30" y="30" width="1740" height="1213" rx="20" fill="none" stroke="#f2b705" stroke-width="3"/>' +
      '<rect x="50" y="50" width="1700" height="1173" rx="16" fill="none" stroke="#f2b705" stroke-width="2"/>' +
      '</svg>' +
      '<div class="cert-inner">' +
      '<img class="cert-logo" src="assets/logo-icon.png" alt="">' +
      '<p class="cert-brand">Cyber<span>Wren</span></p>' +
      '<p class="cert-title">CERTIFICATE</p>' +
      '<p class="cert-subtitle">OF COMPLETION</p>' +
      '<div class="cert-rule" aria-hidden="true"></div>' +
      '<p class="cert-presented">This certificate is proudly presented to</p>' +
      '<p class="cert-name">' + escHtml(record.student) + '</p>' +
      '<div class="cert-name-rule" aria-hidden="true"></div>' +
      '<p class="cert-for">for successfully completing the professional course</p>' +
      '<p class="cert-course">' + escHtml(record.course) + '</p>' +
      '<p class="cert-institute">' + escHtml(record.institute_name || 'CyberWren • Cybersecurity & IT Training Institute') + '</p>' +
      '<div class="cert-bottom">' +
      sealSvg() +
      '<div>' +
      '<div class="cert-meta">' +
      '<div><span>Certificate No.</span><strong>' + escHtml(certNo) + '</strong></div>' +
      '<div><span>Date of Issue</span><strong>' + escHtml(record.issued) + '</strong></div>' +
      '</div>' +
      '<div class="cert-sign"><strong>' + escHtml(record.issuer_name || 'Mutahhir Ul Hassan') + '</strong><span>' + escHtml(record.issuer_title || 'Founder & CEO, CyberWren') + '</span></div>' +
      '<p class="cert-verify-line">Verify online at www.cyberwren.com</p>' +
      '</div>' +
      '<a class="cert-qr" href="' + escHtml(verifyUrl) + '" aria-label="Scan to verify certificate ' + escHtml(certNo) + '">' +
      (record.qr_svg ? record.qr_svg + '<span>Scan to Verify</span>' : '<span>Verify online</span><span>' + escHtml(certNo) + '</span>') + '</a>' +
      '</div>' +
      '</div></div>';
  }

  function showVerifyMessage(kind, headingText, bodyText) {
    var box = document.getElementById('verifyResult');
    box.innerHTML = '';
    box.className = 'verify-result show ' + kind;
    var heading = document.createElement('h3');
    heading.textContent = headingText;
    var text = document.createElement('p');
    text.textContent = bodyText;
    box.appendChild(heading);
    box.appendChild(text);
    return box;
  }

  function runVerification(rawId) {
    var id = String(rawId || '').trim().toUpperCase();
    if (!id) return;
    showVerifyMessage('not-found', 'Checking…', 'Checking the CyberWren certificate database for "' + id + '".');
    fetch(VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: id })
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        return { status: res.status, data: data };
      });
    }).then(function (result) {
      var data = result.data;
      if (result.status === 200 && data && data.found && data.certificate) {
        var cert = data.certificate;
        if (cert.status === 'revoked') {
          showVerifyMessage('not-found', 'Certificate revoked',
            cert.certificate_number + ' was issued by CyberWren Trainings to ' + cert.student +
            ' for ' + cert.course + ', but this certificate has been revoked and is no longer valid. ' +
            'Please contact CyberWren on WhatsApp (0325 5848138) for details.');
          return;
        }
        var box = showVerifyMessage('found', '✓ Certificate verified',
          cert.certificate_number + ' was issued by CyberWren Trainings to ' + cert.student +
          ' for ' + cert.course + ' on ' + cert.issued + '.');
        var holder = document.createElement('div');
        holder.innerHTML = certificateHtml(cert, cert.certificate_number);
        box.appendChild(holder.firstChild);
      } else if (result.status === 404 && data && data.found === false) {
        showVerifyMessage('not-found', 'No matching certificate found',
          'We could not find a CyberWren certificate for "' + id + '". Please check the CNIC or certificate number exactly as printed, or contact CyberWren on WhatsApp (0325 5848138) to confirm.');
      } else {
        /* Backend not configured / function unavailable: say so honestly. */
        showVerifyMessage('not-found', 'Verification service not connected yet',
          'Online certificate verification is not connected yet, so we cannot confirm "' + id + '" here right now. ' +
          'Please contact CyberWren on WhatsApp (0325 5848138) to verify this certificate.');
      }
    }).catch(function () {
      showVerifyMessage('not-found', 'Verification service not connected yet',
        'Online certificate verification is not connected yet, so we cannot confirm "' + id + '" here right now. ' +
        'Please contact CyberWren on WhatsApp (0325 5848138) to verify this certificate.');
    });
  }

  document.getElementById('verifyForm').addEventListener('submit', function (e) {
    e.preventDefault();
    runVerification(document.getElementById('certId').value);
  });

  /* Scan-to-Verify link: #/verify?cert=CW-2026-0001 opens the portal
     with that certificate number filled in and checked. */
  function checkScanLink() {
    var m = window.location.hash.match(/[?&]cert=([^&]+)/);
    if (!m) return;
    var certNo = decodeURIComponent(m[1]);
    document.getElementById('certId').value = certNo;
    runVerification(certNo);
  }
  window.addEventListener('hashchange', checkScanLink);
  checkScanLink();

  /* Advertisement slider (home): auto-slides left, arrows + dots,
     pauses on hover / focus / touch, swipe on mobile.
     To change ad pictures later, replace assets/ad-1.jpg, ad-2.jpg,
     ad-3.jpg (see the comment in index.html). */
  (function adSlider() {
    var slider = document.getElementById('adSlider');
    var track = document.getElementById('adTrack');
    if (!slider || !track) return;
    var slides = track.children;
    var dotsBox = document.getElementById('adDots');
    var index = 0, timer = null;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dots = [];
    for (var i = 0; i < slides.length; i++) {
      (function (n) {
        var d = document.createElement('button');
        d.type = 'button';
        d.setAttribute('role', 'tab');
        d.setAttribute('aria-label', 'Show advertisement ' + (n + 1) + ' of ' + slides.length);
        d.addEventListener('click', function () { go(n); restart(); });
        dotsBox.appendChild(d);
        dots.push(d);
      })(i);
    }
    function go(n) {
      index = (n + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + (index * 100) + '%)';
      for (var j = 0; j < slides.length; j++) {
        slides[j].setAttribute('aria-hidden', j === index ? 'false' : 'true');
        var link = slides[j].querySelector('a');
        if (link) link.tabIndex = j === index ? 0 : -1;
        dots[j].setAttribute('aria-selected', j === index ? 'true' : 'false');
      }
    }
    function play() {
      if (reduced || timer) return;
      timer = setInterval(function () { go(index + 1); }, 4500);
    }
    function pause() { clearInterval(timer); timer = null; }
    function restart() { pause(); play(); }
    document.getElementById('adPrev').addEventListener('click', function () { go(index - 1); restart(); });
    document.getElementById('adNext').addEventListener('click', function () { go(index + 1); restart(); });
    slider.addEventListener('mouseenter', pause);
    slider.addEventListener('mouseleave', play);
    slider.addEventListener('focusin', pause);
    slider.addEventListener('focusout', play);
    /* Swipe (touch / pointer drag) */
    var startX = null;
    slider.addEventListener('pointerdown', function (e) { startX = e.clientX; pause(); }, { passive: true });
    slider.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
      play();
    }, { passive: true });
    slider.addEventListener('pointercancel', function () { startX = null; play(); }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause(); else play();
    });
    go(0);
    play();
  })();

  /* Front hero only: one soft gold glow follows the cursor gently.
     It eases toward the pointer (never snaps), fades in on entry and
     out on leave. Off for reduced-motion and touch-only use. */
  (function heroGlow() {
    var hero = document.getElementById('hero');
    var glow = document.getElementById('heroGlow');
    if (!hero || !glow) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var targetX = 0, targetY = 0, x = 0, y = 0, raf = null, placed = false;
    function frame() {
      x += (targetX - x) * 0.055;
      y += (targetY - y) * 0.055;
      glow.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      if (Math.abs(targetX - x) > 0.4 || Math.abs(targetY - y) > 0.4) {
        raf = window.requestAnimationFrame(frame);
      } else { raf = null; }
    }
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      targetX = e.clientX - r.left;
      targetY = e.clientY - r.top;
      if (!placed) { x = targetX; y = targetY; placed = true; }
      hero.classList.add('has-pointer');
      if (!raf) raf = window.requestAnimationFrame(frame);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      hero.classList.remove('has-pointer');
      placed = false;
    });
  })();
})();

document.addEventListener('click',function(e){if(e.target.classList&&e.target.classList.contains('cert-back-btn')){document.querySelectorAll('#verifyForm input').forEach(function(i){i.value='';});}});


/* Signature image on certificate */
(function(){var r=document.getElementById('verifyResult');if(!r)return;function add(){var cert=r.querySelector('.cert');if(!cert||cert.querySelector('.cert-signature'))return;var names=cert.querySelectorAll('*');for(var i=0;i<names.length;i++){if(names[i].children.length===0&&names[i].textContent.trim()==='Mutahhir Ul Hassan'){var img=document.createElement('img');img.src='assets/signature.png';img.alt='Signature';img.className='cert-signature';names[i].parentElement.insertBefore(img,names[i]);break;}}}new MutationObserver(add).observe(r,{childList:true,subtree:true});add();})();

;(function(){var t=document.getElementById('verifyResult');if(!t)return;function fix(){var s=t.querySelector('.cert-signature');if(!s)return;var n=[...t.querySelectorAll('*')].filter(e=>e.children.length===0&&e.textContent.trim()==='Mutahhir Ul Hassan');if(n.length>1&&s.nextElementSibling!==n[n.length-1])n[n.length-1].parentNode.insertBefore(s,n[n.length-1]);}new MutationObserver(()=>setTimeout(fix,50)).observe(t,{childList:true,subtree:true});})();
