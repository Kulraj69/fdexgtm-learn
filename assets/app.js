// Frontier Fieldwork: progress, exercise check-offs, continue-learning, search, resource filter, gamification.
// All state lives in this browser's localStorage only. No account, no tracking.
(function () {
  var shell = document.createElement("script"); shell.src = "/assets/chrome.js"; document.head.appendChild(shell);
  var KEY = 'learninglab-progress';
  var OLD_KEY = 'fdexgtm-progress';
  var EXKEY = 'learninglab-exercises';
  var LASTKEY = 'learninglab-last';

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function loadRaw(k) {
    try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; }
  }
  function loadProgress() {
    var raw = localStorage.getItem(KEY);
    if (!raw) {
      var old = localStorage.getItem(OLD_KEY);
      if (old) { localStorage.setItem(KEY, old); localStorage.removeItem(OLD_KEY); raw = old; }
    }
    try { return JSON.parse(raw || '{}'); } catch (e) { return {}; }
  }
  function save(k, v) {
    localStorage.setItem(k, JSON.stringify(v));
    if (window.NWLSync) window.NWLSync.schedulePush();
  }

  var progress = loadProgress();
  var exDone = loadRaw(EXKEY);
  var COURSES = window.COURSES || {};
  var EXERCISES = window.EXERCISES || {};
  var META = window.LESSON_META || {};

  // Course display names. A track that is not listed here still gets a readable
  // label, so a missing key can never print the string "undefined".
  var COURSE_NAMES = window.COURSE_NAMES || {};
  var COURSE_LABELS = { fde: 'FDE', gtm: 'GTM', ai: 'AI', research: 'Research', cirq: 'Cirq', inf: 'Inference' };
  var COURSE_NOUNS = { inf: 'stages' };
  function courseLabel(c) {
    var l = COURSE_LABELS[c] || COURSE_NAMES[c] || String(c).replace(/[-_]+/g, ' ');
    return l.charAt(0).toUpperCase() + l.slice(1);
  }
  function courseNoun(c) { return COURSE_NOUNS[c] || 'lessons'; }

  function paintNodes() {
    document.querySelectorAll('[data-node]').forEach(function (n) {
      if (progress[n.getAttribute('data-node')]) n.classList.add('is-done');
      else n.classList.remove('is-done');
    });
  }

  function paintCourseProgress() {
    Object.keys(COURSES).forEach(function (c) {
      var ids = COURSES[c];
      var done = ids.filter(function (id) { return progress[id]; }).length;
      var pct = ids.length ? Math.round((done / ids.length) * 100) : 0;
      document.querySelectorAll('[data-course-bar="' + c + '"]').forEach(function (b) {
        b.style.width = pct + '%';
      });
      document.querySelectorAll('[data-course-progress="' + c + '"]').forEach(function (el) {
        el.textContent = done === 0 ? 'Not started - ' + ids.length + ' ' + courseNoun(c)
          : done === ids.length ? 'Course complete - ' + done + ' of ' + ids.length + ' ' + courseNoun(c)
          : done + ' of ' + ids.length + ' ' + courseNoun(c) + ' complete (' + pct + '%)';
      });
    });
  }

  // --- exercise check-offs ---
  function paintEx() {
    document.querySelectorAll('input[data-ex]').forEach(function (cb) {
      cb.checked = !!exDone[cb.getAttribute('data-ex')];
    });
    document.querySelectorAll('[data-ex-progress]').forEach(function (el) {
      var id = el.getAttribute('data-ex-progress');
      var total = EXERCISES[id] || 0;
      var done = 0;
      for (var i = 0; i < total; i++) if (exDone[id + ':' + i]) done++;
      el.textContent = total ? (done + ' of ' + total + ' exercises done') : '';
    });
    Object.keys(COURSES).forEach(function (c) {
      var total = 0, done = 0;
      COURSES[c].forEach(function (id) {
        var n = EXERCISES[id] || 0;
        total += n;
        for (var i = 0; i < n; i++) if (exDone[id + ':' + i]) done++;
      });
      document.querySelectorAll('[data-ex-course="' + c + '"]').forEach(function (el) {
        el.textContent = done + ' of ' + total + ' course exercises done';
      });
    });
  }
  document.querySelectorAll('input[data-ex]').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var k = cb.getAttribute('data-ex');
      if (cb.checked) { exDone[k] = true; recordActivity(); } else delete exDone[k];
      save(EXKEY, exDone);
      paintEx();
      renderJourney();
    });
  });

  // --- continue learning: record last visited lesson per course ---
  if (window.LASTLESSON) {
    var last = loadRaw(LASTKEY);
    last[window.LASTLESSON.track] = window.LASTLESSON;
    save(LASTKEY, last);
  }
  var cont = document.querySelector('[data-continue]');
  if (cont) {
    var lastMap = loadRaw(LASTKEY);
    var cards = [];
    Object.keys(COURSES).forEach(function (c) {
      var l = lastMap[c];
      if (!l) return;
      var ids = COURSES[c];
      var done = ids.filter(function (id) { return progress[id]; }).length;
      if (done === 0) return; // nothing started in this track yet: it is not "where you left off"
      if (done === ids.length) return;
      var href = l.url || ('/topics/' + l.id + '.html');
      cards.push(
        '<a class="continue-card" href="' + escHtml(href) + '">' +
        '<span class="cc-k">Continue ' + escHtml(courseLabel(c)) + '</span>' +
        '<span class="cc-t">' + (courseNoun(c) === 'lessons' ? 'Lesson ' : 'Stage ') + l.stage + ': ' + escHtml(l.title) + '</span>' +
        '<span class="cc-p">' + done + ' of ' + ids.length + ' ' + courseNoun(c) + ' complete</span></a>'
      );
    });
    if (cards.length) {
      cont.innerHTML = '<h2 class="catalog-h">Continue where you left off</h2><div class="continue-cards">' + cards.join('') + '</div>';
    } else {
      var contWrap = cont.closest('.continue-wrap');
      if (contWrap) contWrap.hidden = true;
    }
  }

  // --- next-up buttons on course pages ---
  function paintNextUp() {
    document.querySelectorAll('[data-nextup]').forEach(function (el) {
      var c = el.getAttribute('data-nextup');
      var ids = COURSES[c] || [];
      var next = null;
      for (var i = 0; i < ids.length; i++) { if (!progress[ids[i]]) { next = ids[i]; break; } }
      if (!next) {
        el.innerHTML = '<span class="nextup-done">All lessons complete. Revisit any lesson to keep it fresh.</span>';
        return;
      }
      var m = META[next] || {};
      el.innerHTML = '<a class="nextup-btn" href="/topics/' + next + '.html">Next up: Lesson ' +
        m.stage + ' - ' + escHtml(m.title || '') + ' &rarr;</a>';
    });
  }

  // --- lesson complete buttons ---
  document.querySelectorAll('.mark-done[data-topic]').forEach(function (b) {
    var id = b.getAttribute('data-topic');
    function paint() {
      var done = !!progress[id];
      b.classList.toggle('is-done', done);
      b.textContent = done ? 'Completed ✓' : 'Mark lesson complete';
    }
    b.addEventListener('click', function () {
      progress[id] = !progress[id];
      if (!progress[id]) delete progress[id];
      save(KEY, progress);
      if (progress[id]) recordActivity();
      paint();
      paintNodes();
      paintCourseProgress();
      paintNextUp();
      renderJourney();
    });
    paint();
  });

  // --- gamification: XP, levels, streaks, badges (all derived from local progress) ---
  var GAMKEY = 'learninglab-gamification';
  var XP_LESSON = 100, XP_EXERCISE = 25;
  var LEVELS = [
    [0, 'Newcomer'], [150, 'Explorer'], [400, 'Builder'], [800, 'Problem Solver'],
    [1400, 'Architect'], [2200, 'Expert'], [3200, 'Master'], [4550, 'Legend']
  ];
  function lessonsDone() {
    var n = 0;
    Object.keys(COURSES).forEach(function (c) { COURSES[c].forEach(function (id) { if (progress[id]) n++; }); });
    return n;
  }
  function totalLessons() {
    var n = 0;
    Object.keys(COURSES).forEach(function (c) { n += COURSES[c].length; });
    return n;
  }
  function exCount() {
    var n = 0;
    Object.keys(exDone).forEach(function (k) { if (exDone[k]) n++; });
    return n;
  }
  function totalXP() { return lessonsDone() * XP_LESSON + exCount() * XP_EXERCISE; }
  function levelFor(xp) {
    var cur = LEVELS[0], next = null;
    for (var i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i][0]) cur = LEVELS[i]; else { next = LEVELS[i]; break; }
    }
    return { level: LEVELS.indexOf(cur) + 1, name: cur[1], base: cur[0], next: next };
  }
  function trackDone(c) {
    return (COURSES[c] || []).every(function (id) { return progress[id]; });
  }
  function anyLessonAllEx() {
    var ids = [];
    Object.keys(COURSES).forEach(function (c) { ids = ids.concat(COURSES[c]); });
    return ids.some(function (id) {
      var n = EXERCISES[id] || 0;
      if (!n) return false;
      for (var i = 0; i < n; i++) if (!exDone[id + ':' + i]) return false;
      return true;
    });
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function gam() {
    var g = loadRaw(GAMKEY);
    if (!g.days) g.days = [];
    if (!g.badges) g.badges = {};
    return g;
  }
  function recordActivity() {
    var g = gam();
    var t = todayStr();
    if (g.days.indexOf(t) < 0) { g.days.push(t); save(GAMKEY, g); }
  }
  function streakCount() {
    var days = gam().days.slice().sort().reverse();
    if (!days.length) return 0;
    var ms = 86400000;
    function parse(d) { var p = d.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
    var today = parse(todayStr());
    var newest = parse(days[0]);
    if (today - newest > ms) return 0;
    var streak = 1;
    for (var i = 1; i < days.length; i++) {
      if (parse(days[i - 1]) - parse(days[i]) === ms) streak++;
      else break;
    }
    return streak;
  }
  var BADGES = [
    { id: 'first-step', name: 'First Step', desc: 'Complete your first lesson', test: function () { return lessonsDone() >= 1; } },
    { id: 'hands-on', name: 'Hands On', desc: 'Finish your first exercise', test: function () { return exCount() >= 1; } },
    { id: 'bookworm', name: 'Bookworm', desc: 'Complete 5 lessons', test: function () { return lessonsDone() >= 5; } },
    { id: 'grinder', name: 'Exercise Grinder', desc: 'Finish 10 exercises', test: function () { return exCount() >= 10; } },
    { id: 'full-marks', name: 'Full Marks', desc: 'Finish every exercise in one lesson', test: anyLessonAllEx },
    { id: 'fde-grad', name: 'FDE Graduate', desc: 'Complete the FDE track', test: function () { return trackDone('fde'); } },
    { id: 'gtm-grad', name: 'GTM Graduate', desc: 'Complete the GTM track', test: function () { return trackDone('gtm'); } },
    { id: 'ai-grad', name: 'AI Graduate', desc: 'Complete the AI track', test: function () { return trackDone('ai'); } },
    { id: 'halfway', name: 'Half Way There', desc: 'Complete 13 lessons', test: function () { return lessonsDone() >= 13; } },
    { id: 'streak-3', name: 'On Fire', desc: 'Learn 3 days in a row', test: function () { return streakCount() >= 3; } },
    { id: 'completionist', name: 'Completionist', desc: 'Complete every lesson and paper', test: function () { return lessonsDone() === totalLessons(); } }
  ];
  function awardBadges() {
    var g = gam();
    var changed = false;
    BADGES.forEach(function (b) {
      if (!g.badges[b.id] && b.test()) { g.badges[b.id] = todayStr(); changed = true; }
    });
    if (changed) save(GAMKEY, g);
    return g.badges;
  }
  function renderJourney() {
    var el = document.querySelector('[data-journey]');
    if (!el) return;
    var xp = totalXP();
    var lv = levelFor(xp);
    var badges = awardBadges();
    var earned = Object.keys(badges).length;
    var streak = streakCount();
    var pct = lv.next ? Math.round(((xp - lv.base) / (lv.next[0] - lv.base)) * 100) : 100;
    var nextTxt = lv.next ? (lv.next[0] - xp) + ' XP to ' + lv.next[1] : 'Highest level reached';
    el.innerHTML =
      '<h2 class="catalog-h">Your journey</h2>' +
      '<div class="journey-cards">' +
        '<div class="j-card"><div class="j-k">Level ' + lv.level + '</div><div class="j-t">' + escHtml(lv.name) + '</div>' +
          '<div class="pbar"><span style="width:' + pct + '%"></span></div>' +
          '<div class="j-p">' + xp + ' XP &middot; ' + escHtml(nextTxt) + '</div></div>' +
        '<div class="j-card"><div class="j-k">Streak</div><div class="j-t">' + (streak > 0 ? '&#128293; ' + streak + (streak === 1 ? ' day' : ' days') : 'Not started') + '</div>' +
          '<div class="j-p">' + (streak > 0 ? 'Complete a lesson or exercise tomorrow to keep it going.' : 'Complete a lesson or exercise today to start one.') + '</div></div>' +
        '<div class="j-card"><div class="j-k">Badges</div><div class="j-t">' + earned + ' of ' + BADGES.length + '</div>' +
          '<div class="j-p">' + (earned ? 'Latest: ' + escHtml(latestBadge(badges)) : 'Complete a lesson to earn your first badge (+100 XP).') + '</div></div>' +
      '</div>' +
      '<div class="badge-shelf">' +
        BADGES.map(function (b) {
          var got = badges[b.id];
          return '<div class="badge' + (got ? ' is-earned' : '') + '">' +
            '<div class="b-name">' + escHtml(b.name) + '</div>' +
            '<div class="b-desc">' + escHtml(b.desc) + '</div>' +
            '<div class="b-date">' + (got ? 'Earned ' + got : 'Locked') + '</div></div>';
        }).join('') +
      '</div>';
  }
  function latestBadge(badges) {
    var best = null, bestD = '';
    Object.keys(badges).forEach(function (id) {
      if (badges[id] >= bestD) {
        var b = BADGES.filter(function (x) { return x.id === id; })[0];
        if (b) { best = b.name; bestD = badges[id]; }
      }
    });
    return best || '';
  }

  paintNodes();
  paintCourseProgress();
  paintEx();
  paintNextUp();
  renderJourney();

  // --- search page ---
  var si = document.querySelector('[data-search-input]');
  if (si) {
    var resultsEl = document.querySelector('[data-search-results]');
    var countEl = document.querySelector('[data-search-count]');
    var startEl = document.querySelector('[data-search-start]');
    var index = null;
    fetch('/assets/search-index.json').then(function (r) { return r.json(); }).then(function (data) {
      index = data;
      var q = (location.hash || '').replace(/^#q=/, '');
      if (q) { si.value = decodeURIComponent(q); }
      if (si.value) { run(); }
    }).catch(function () {
      countEl.textContent = 'Search index failed to load. Check your connection and reload.';
    });
    document.addEventListener('click', function (ev) {
      var chip = ev.target.closest ? ev.target.closest('[data-search-chip]') : null;
      if (!chip) return;
      si.value = chip.getAttribute('data-search-chip');
      run();
      si.focus();
    });
    function snippet(text, terms) {
      var low = text.toLowerCase();
      var at = -1;
      for (var i = 0; i < terms.length; i++) { at = low.indexOf(terms[i]); if (at >= 0) break; }
      if (at < 0) return escHtml(text.slice(0, 160)) + (text.length > 160 ? '\u2026' : '');
      var start = Math.max(0, at - 60);
      var out = (start > 0 ? '\u2026' : '') + escHtml(text.slice(start, start + 200)) + (start + 200 < text.length ? '\u2026' : '');
      terms.forEach(function (t) {
        if (!t) return;
        out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
      });
      return out;
    }
    function emptyState(q) {
      var suggestions = ['retention', 'OAuth', 'RAG', 'attribution', 'evals', 'warehouse']
        .filter(function (t) { return q.indexOf(t.toLowerCase()) < 0; }).slice(0, 4);
      return '<div class="search-empty">' +
        '<div class="se-title">No lessons matched &ldquo;' + escHtml(q) + '&rdquo;</div>' +
        '<p>Try a shorter word, a different spelling, or one of these:</p>' +
        '<div class="search-chips">' + suggestions.map(function (t) {
          return '<button type="button" class="chip" data-search-chip="' + escHtml(t) + '">' + escHtml(t) + '</button>';
        }).join('') + '</div>' +
        '<p class="se-browse">Or browse the full catalog on the <a href="/">home page</a>.</p>' +
        '</div>';
    }
    function run() {
      if (!index) return;
      var q = si.value.trim().toLowerCase();
      if (q.length < 2) {
        resultsEl.innerHTML = '';
        countEl.textContent = '';
        if (startEl) startEl.style.display = '';
        return;
      }
      if (startEl) startEl.style.display = 'none';
      var terms = q.split(/\s+/);
      var hits = [];
      index.forEach(function (e) {
        var title = e.title.toLowerCase(), text = e.text.toLowerCase();
        var score = 0, ok = true;
        terms.forEach(function (t) {
          var inT = title.indexOf(t) >= 0, inX = text.indexOf(t) >= 0;
          if (!inT && !inX) { ok = false; return; }
          score += (inT ? 10 : 0) + (inX ? 2 : 0);
        });
        if (ok) hits.push({ e: e, score: score });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      countEl.textContent = hits.length ? hits.length + ' result' + (hits.length === 1 ? '' : 's') + ' matched' : '';
      resultsEl.innerHTML = hits.length ? hits.slice(0, 20).map(function (h) {
        var e = h.e;
        return '<a class="search-result" href="' + e.url + '">' +
          '<span class="sr-head"><span class="sr-title">' + escHtml(e.title) + '</span>' +
          '<span class="sr-meta">' + e.track.toUpperCase() + ' \u00b7 ' + (e.type === 'resource' ? 'Resource' : 'Lesson ' + e.stage) + ' \u00b7 ' + e.min + ' min' + (e.vid ? ' \u00b7 video' : '') + '</span></span>' +
          '<span class="sr-snip">' + snippet(e.text, terms) + '</span></a>';
      }).join('') : emptyState(q);
    }
    si.addEventListener('input', run);
    si.focus();
  }

  // --- resource library filter ---
  document.querySelectorAll('.res-filter button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      document.querySelectorAll('.res-filter button').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      document.querySelectorAll('table.restab tbody tr[data-track]').forEach(function (tr) {
        tr.style.display = (f === 'all' || tr.getAttribute('data-track') === f) ? '' : 'none';
      });
    });
  });
})();
