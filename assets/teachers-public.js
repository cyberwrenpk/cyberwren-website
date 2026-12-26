/* Connected teachers: portal teachers appear on homepage + Team.
   Always at least 7 scrolling boxes: teachers fill boxes first,
   remaining boxes stay empty Coming Soon. More than 7 teachers
   expand the row. Deleting a teacher in the portal removes them
   here automatically on next page load. Only photo/name/course. */
(function () {
  var ENDPOINT = 'https://cyberwren-teachers-public.adminkhan0310.workers.dev/api/teachers-public';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function placeholderCard() {
    return '<div class="cw-person"><div class="cw-photo"><div class="cw-ph">' +
      '<span class="cw-ph-head"></span><span class="cw-ph-body"></span>' +
      '<strong>Coming Soon</strong></div></div>' +
      '<p class="cw-name">Teacher</p><p class="cw-role">Coming Soon</p></div>';
  }
  function teacherCard(t) {
    var photo = t.photo
      ? '<img src="' + esc(t.photo) + '" alt="' + esc(t.name) + '">'
      : '<div class="cw-ph"><span class="cw-ph-head"></span><span class="cw-ph-body"></span><strong>Coming Soon</strong></div>';
    return '<div class="cw-person"><div class="cw-photo">' + photo + '</div>' +
      '<p class="cw-name">' + esc(t.name) + '</p>' +
      '<p class="cw-role">' + esc(t.course || 'Teacher') + '</p></div>';
  }
  function cardsHtml(teachers) {
    var total = Math.max(7, teachers.length);
    var html = '';
    for (var i = 0; i < total; i++) {
      html += i < teachers.length ? teacherCard(teachers[i]) : placeholderCard();
    }
    return html;
  }
  function renderHomepage(teachers) {
    var track = document.getElementById('cwTrack');
    var box = document.getElementById('cwTeachers');
    if (!track || !box) return;
    var html = cardsHtml(teachers);
    track.innerHTML = html + html;
    box.scrollLeft = 0;
  }
  function renderTeam(teachers) {
    var grid = document.querySelector('#team .team-grid');
    if (!grid) return; var existing=document.getElementById('cwTeamTrack'); if(existing){var h=cardsHtml(teachers); existing.innerHTML=h+h; return;}
    var khan = grid.querySelector('.ceo-member');
    if (!khan) return;
    grid.setAttribute('data-cw-teachers', '1');
    grid.querySelectorAll('.team-member.placeholder').forEach(function (n) { n.remove(); });
    grid.style.display = 'flex';
    grid.style.alignItems = 'flex-start';
    grid.style.gap = '18px';
    khan.style.flex = '0 0 300px';
    khan.style.maxWidth = '300px';
    var prev = document.createElement('button');
    prev.type = 'button'; prev.className = 'cw-arrow'; prev.innerHTML = '&#8249;';
    prev.setAttribute('aria-label', 'Scroll teachers left');
    var next = document.createElement('button');
    next.type = 'button'; next.className = 'cw-arrow'; next.innerHTML = '&#8250;';
    next.setAttribute('aria-label', 'Scroll teachers right');
    var box = document.createElement('div');
    box.className = 'cw-teachers'; box.id = 'cwTeamTeachers';
    box.setAttribute('aria-label', 'CyberWren teachers');
    var track = document.createElement('div');
    track.className = 'cw-track'; track.id = 'cwTeamTrack';
    var html = cardsHtml(teachers);
    track.innerHTML = html + html;
    box.appendChild(track);
    grid.appendChild(prev); grid.appendChild(box); grid.appendChild(next);
    var paused = false, timer = null;
    function pause(ms) { paused = true; clearTimeout(timer); if (ms) timer = setTimeout(function () { paused = false; }, ms); }
    box.addEventListener('mouseenter', function () { pause(); });
    box.addEventListener('mouseleave', function () { paused = false; });
    box.addEventListener('touchstart', function () { pause(); }, { passive: true });
    box.addEventListener('touchend', function () { pause(2500); }, { passive: true });
    prev.addEventListener('click', function () { pause(3000); box.scrollBy({ left: -240, behavior: 'smooth' }); });
    next.addEventListener('click', function () { pause(3000); box.scrollBy({ left: 240, behavior: 'smooth' }); });
    setInterval(function () {
      if (paused || !box.offsetParent) return;
      box.scrollLeft += 0.7;
      var half = track.scrollWidth / 2;
      if (half && box.scrollLeft >= half) box.scrollLeft -= half;
    }, 30);
  }
  function render(teachers) { renderHomepage(teachers); renderTeam(teachers); }
  render([]);
  fetch(ENDPOINT, { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) { render((d && d.teachers) || []); })
    .catch(function () { render([]); });
})();
