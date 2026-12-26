/* Portrait certificate card Download/Save/Print: renders exactly the
   displayed .cw-portrait card (verified banner, photo, name, course,
   number, date, masked CNIC, badges, watermark) as a portrait PNG.
   Loaded BEFORE cert-download.js and intercepts only the portrait
   buttons in the capture phase, so Course/Lab downloads are unchanged. */
(function () {
  function loadImg(src) {
    return new Promise(function (res, rej) {
      var i = new Image();
      i.onload = function () { res(i); };
      i.onerror = rej;
      i.src = src;
    });
  }
  function toDataUrl(src) {
    if (!src || src.indexOf('data:') === 0) return Promise.resolve(src);
    return fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res) {
        var fr = new FileReader();
        fr.onload = function () { res(fr.result); };
        fr.readAsDataURL(b);
      });
    }).catch(function () { return src; });
  }
  function textOf(el, sel) {
    var n = el.querySelector(sel);
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function wrap(ctx, text, x, y, maxW, lineH) {
    var words = String(text || '').split(' '), line = '', yy = y;
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); yy += lineH; line = w; }
      else line = t;
    });
    if (line) { ctx.fillText(line, x, yy); yy += lineH; }
    return yy;
  }
  function fit(ctx, text, maxW, size, weight, family) {
    var s = size;
    do { ctx.font = weight + ' ' + s + 'px ' + family; s -= 2; }
    while (ctx.measureText(text).width > maxW && s > 18);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  async function renderPortraitCard(el) {
    var W = 1200, H = 1420;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    roundRect(ctx, 4, 4, W - 8, H - 8, 36);
    ctx.fillStyle = '#fdfaf2'; ctx.fill();
    ctx.save(); roundRect(ctx, 4, 4, W - 8, H - 8, 36); ctx.clip();
    try {
      var wm = await loadImg('assets/logo-icon.png');
      ctx.globalAlpha = 0.06;
      ctx.drawImage(wm, W / 2 - 260, H / 2 - 260, 520, 520);
      ctx.globalAlpha = 1;
    } catch (e) {}
    roundRect(ctx, 56, 52, W - 112, 92, 20);
    ctx.fillStyle = '#07306b'; ctx.fill();
    ctx.fillStyle = '#ffffff';
    var banner = textOf(el, '.cw-verified-banner') || 'Verified Certificate';
    fit(ctx, banner, W - 180, 42, '700', 'Arial, sans-serif');
    ctx.fillText(banner, W / 2, 100);
    ctx.fillStyle = '#06254f';
    var heading = textOf(el, 'h3') || 'CERTIFICATE OF COMPLETION';
    fit(ctx, heading, W - 160, 46, '800', 'Arial, sans-serif');
    ctx.fillText(heading, W / 2, 205);
    var photo = el.querySelector('img.cw-portrait-photo');
    var cy = 390, r = 125;
    ctx.save();
    ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#07306b'; ctx.fillRect(W / 2 - r, cy - r, r * 2, r * 2);
    var drew = false;
    if (photo && photo.getAttribute('src')) {
      try {
        var im = await loadImg(await toDataUrl(photo.getAttribute('src')));
        var sc = Math.max((r * 2) / im.naturalWidth, (r * 2) / im.naturalHeight);
        var dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
        ctx.drawImage(im, W / 2 - dw / 2, cy - dh / 2, dw, dh);
        drew = true;
      } catch (e) {}
    }
    if (!drew) {
      ctx.fillStyle = '#ffffff'; ctx.font = '700 110px Arial, sans-serif';
      ctx.fillText((textOf(el, 'h4') || 'C').charAt(0).toUpperCase(), W / 2, cy + 4);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 9; ctx.stroke();
    var y = 585;
    ctx.fillStyle = '#000000';
    var name = textOf(el, 'h4');
    fit(ctx, name, W - 160, 66, '700', 'Georgia, serif');
    ctx.fillText(name, W / 2, y); y += 78;
    ctx.fillStyle = '#07306b'; ctx.font = '700 42px Arial, sans-serif';
    y = wrap(ctx, textOf(el, '.cw-portrait-course'), W / 2, y, W - 200, 52) + 26;
    ctx.fillStyle = '#4d5a73'; ctx.font = '400 37px Arial, sans-serif';
    el.querySelectorAll('.cw-portrait-meta > *').forEach(function (n) {
      var t = n.textContent.replace(/\s+/g, ' ').trim();
      if (t) { fit(ctx, t, W - 180, 37, '400', 'Arial, sans-serif'); ctx.fillText(t, W / 2, y); y += 56; }
    });
    y += 34;
    ctx.fillStyle = '#06254f'; ctx.font = '700 37px Arial, sans-serif';
    var badges = [];
    el.querySelectorAll('.cw-portrait-badges > *').forEach(function (n) {
      var t = n.textContent.replace(/\s+/g, ' ').trim();
      if (t) badges.push(t);
    });
    if (badges.length) y = wrap(ctx, badges.join('    '), W / 2, y, W - 180, 52) + 20;
    ctx.fillStyle = '#96690a';
    var foot = textOf(el, '.cw-portrait-foot');
    if (foot) { fit(ctx, foot, W - 180, 38, '700', 'Arial, sans-serif'); ctx.fillText(foot, W / 2, H - 86); }
    ctx.restore();
    roundRect(ctx, 4, 4, W - 8, H - 8, 36);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 5; ctx.stroke();
    return canvas;
  }
  document.addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn || (btn.id !== 'cwPortraitSave' && btn.id !== 'cwPortraitPrint')) return;
    var el = document.querySelector('.cw-portrait');
    if (!el) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var isPrint = btn.id === 'cwPortraitPrint';
    var win = isPrint ? window.open('', '_blank') : null;
    if (win) win.document.write('Preparing certificate card...');
    var old = btn.textContent;
    btn.textContent = 'Preparing...';
    try {
      var canvas = await renderPortraitCard(el);
      var m = el.textContent.match(/CW-\d{4}-\d+/);
      var fname = 'cyberwren-certificate-card' + (m ? '-' + m[0] : '') + '.png';
      if (isPrint && win) {
        win.document.open();
        win.document.write('<html><head><title>CyberWren Certificate Card</title>' +
          '<style>@page{size:portrait;margin:10mm}body{margin:0;text-align:center}' +
          'img{max-width:100%;max-height:96vh}</style></head><body>' +
          '<img src="' + canvas.toDataURL('image/png') + '" onload="setTimeout(function(){window.print()},300)">' +
          '</body></html>');
        win.document.close();
      } else {
        await new Promise(function (res) {
          canvas.toBlob(function (b) {
            var a = document.createElement('a');
            a.download = fname;
            a.href = URL.createObjectURL(b);
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
            res();
          }, 'image/png');
        });
      }
    } catch (err) {
      if (win) win.close();
      alert('Download failed: ' + err.message);
    }
    btn.textContent = old;
  }, true);
})();
