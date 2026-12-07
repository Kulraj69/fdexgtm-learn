/* Frontier Fieldwork auth + progress sync.
   Optional email-link sign-in (Firebase Auth) with per-user sync (Firestore).
   Site works fully logged out; without config this file renders nothing
   and progress stays browser-local. */
(function () {
  var CFG = window.NWL_FIREBASE;
  if (!CFG || !CFG.apiKey || !window.firebase) return;

  firebase.initializeApp(CFG);
  var auth = firebase.auth();
  var db = firebase.firestore();

  var KEYS = {
    progress: 'learninglab-progress',
    exercises: 'learninglab-exercises',
    gamification: 'learninglab-gamification',
    last: 'learninglab-last'
  };
  var FREE_LIMIT = 3;
  var FREE_KEY = 'nwl-free-lectures';
  function gateIfNeeded() {
    var m = location.pathname.match(/\/topics\/([^\/]+)\.html$/);
    if (!m || user) return;
    var seen;
    try { seen = JSON.parse(localStorage.getItem(FREE_KEY) || '[]'); } catch (e) { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    if (seen.indexOf(m[1]) === -1) {
      if (seen.length >= FREE_LIMIT) { openModal(true); return; }
      seen.push(m[1]);
      localStorage.setItem(FREE_KEY, JSON.stringify(seen));
    }
  }
  var EMAIL_KEY = 'nwl-email-for-signin';
  var UID_KEY = 'nwl-last-uid';
  var user = null, pushTimer = null, pulling = false;

  function readLocal(k) {
    try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; }
  }
  function writeLocal(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  function mergeState(remote) {
    var changed = false;
    ['progress', 'exercises'].forEach(function (name) {
      var k = KEYS[name], local = readLocal(k), rem = (remote && remote[name]) || {};
      Object.keys(rem).forEach(function (id) {
        if (rem[id] && !local[id]) { local[id] = true; changed = true; }
      });
      writeLocal(k, local);
    });
    var lg = readLocal(KEYS.gamification), rg = (remote && remote.gamification) || {};
    var days = {}, rb = rg.badges || {}, lb = lg.badges || {};
    (lg.days || []).concat(rg.days || []).forEach(function (d) { days[d] = true; });
    var mergedDays = Object.keys(days).sort();
    if (mergedDays.length !== (lg.days || []).length) changed = true;
    Object.keys(rb).forEach(function (b) {
      if (!lb[b]) { lb[b] = rb[b]; changed = true; }
      else if (rb[b] < lb[b]) { lb[b] = rb[b]; changed = true; }
    });
    writeLocal(KEYS.gamification, { days: mergedDays, badges: lb });
    var ll = readLocal(KEYS.last), rl = (remote && remote.last) || {};
    Object.keys(rl).forEach(function (t) { if (!ll[t]) { ll[t] = rl[t]; changed = true; } });
    writeLocal(KEYS.last, ll);
    return changed;
  }

  function localState() {
    return {
      progress: readLocal(KEYS.progress),
      exercises: readLocal(KEYS.exercises),
      gamification: readLocal(KEYS.gamification),
      last: readLocal(KEYS.last)
    };
  }

  function push() {
    if (!user) return;
    var s = localState();
    s.updatedAt = new Date().toISOString();
    db.collection('nwl_state').doc(user.uid).set(s).catch(function (e) {
      console.warn('NWL sync push failed', e && e.message);
    });
  }
  function schedulePush() {
    if (!user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, 1200);
  }
  window.NWLSync = { schedulePush: schedulePush };

  function pull() {
    if (!user || pulling) return;
    pulling = true;
    db.collection('nwl_state').doc(user.uid).get().then(function (doc) {
      pulling = false;
      var remote = doc.exists ? doc.data() : null;
      if (remote && mergeState(remote) && !sessionStorage.getItem('nwl-merged-reload')) {
        sessionStorage.setItem('nwl-merged-reload', '1');
        location.reload();
        return;
      }
      push();
    }).catch(function (e) {
      pulling = false;
      console.warn('NWL sync pull failed', e && e.message);
    });
  }

  // --- UI ---
  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.firstElementChild;
  }
  function paintAuth() {
    var host = document.querySelector('.navlinks');
    if (!host) return;
    var old = document.querySelector('.auth-slot');
    if (old) old.remove();
    var slot;
    if (user) {
      var email = user.email || 'Account';
      slot = el('<span class="auth-slot"><span class="auth-chip" title="' + email + '">' +
        email.split('@')[0] + '</span><button class="auth-btn" type="button">Sign out</button></span>');
      slot.querySelector('.auth-btn').addEventListener('click', function () {
        auth.signOut().then(function () { location.reload(); });
      });
    } else {
      slot = el('<span class="auth-slot"><button class="auth-btn auth-btn-primary" type="button">Sign in</button></span>');
      slot.querySelector('.auth-btn').addEventListener('click', function () { openModal(false); });
    }
    host.appendChild(slot);
  }

  var modal = null;
  function openModal(gated) {
    gated = gated === true;
    if (modal) { modal.remove(); modal = null; }
    modal = el('<div class="auth-overlay"><div class="auth-modal" role="dialog" aria-label="Sign in">' +
      (gated ? '' : '<button class="auth-close" type="button" aria-label="Close">&times;</button>') +
      (gated
        ? '<h2>Sign in to keep learning</h2>' +
          '<p>You have used your ' + FREE_LIMIT + ' free lectures. Sign in with your email, no password, and the lectures you finish are saved to your account. The ' + FREE_LIMIT + ' lectures you already opened stay free.</p>'
        : '<h2>Sign in to save your lectures</h2>' +
          '<p>Signing in saves the lectures you finish to your account.</p>') +
      '<form class="auth-form"><input type="email" required placeholder="you@example.com" aria-label="Email address">' +
      '<button class="auth-btn auth-btn-primary" type="submit">Email me a sign-in link</button></form>' +
      '<p class="auth-status" role="status"></p></div></div>');
    document.body.appendChild(modal);
    if (!gated) {
      modal.querySelector('.auth-close').addEventListener('click', function () { modal.remove(); modal = null; });
      modal.addEventListener('click', function (ev) { if (ev.target === modal) { modal.remove(); modal = null; } });
    } else {
      var back = document.createElement('p');
      back.innerHTML = '<a href="/">Back to the catalog</a>';
      modal.querySelector('.auth-modal').appendChild(back);
      document.documentElement.style.overflow = 'hidden';
    }
    var form = modal.querySelector('.auth-form'), status = modal.querySelector('.auth-status');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = form.querySelector('input').value.trim();
      status.textContent = 'Sending link...';
      auth.sendSignInLinkToEmail(email, {
        url: window.location.origin + '/',
        handleCodeInApp: true
      }).then(function () {
        localStorage.setItem(EMAIL_KEY, email);
        status.textContent = 'Check your inbox for the sign-in link. It opens this site signed in.';
        form.style.display = 'none';
      }).catch(function (e) {
        status.textContent = 'Could not send: ' + (e && e.message || 'unknown error');
      });
    });
    form.querySelector('input').focus();
  }

  // Complete email-link sign-in when the link brings the user back.
  if (auth.isSignInWithEmailLink(window.location.href)) {
    var email = localStorage.getItem(EMAIL_KEY) || window.prompt('Confirm your email to finish signing in:');
    if (email) {
      auth.signInWithEmailLink(email, window.location.href).then(function () {
        localStorage.removeItem(EMAIL_KEY);
        history.replaceState(null, '', window.location.pathname);
      }).catch(function (e) {
        console.warn('NWL sign-in failed', e && e.message);
      });
    }
  }

  var firstAuth = true;
  auth.onAuthStateChanged(function (u) {
    var had = !!user;
    user = u;
    paintAuth();
    if (firstAuth) { firstAuth = false; if (!auth.isSignInWithEmailLink(window.location.href)) gateIfNeeded(); }
    if (user && !had) {
      // Shared-browser guard: if the last signed-in account on this browser
      // differs, discard leftover local ticks before merging so one account's
      // progress can never flow into another account's cloud doc.
      var lastUid = localStorage.getItem(UID_KEY);
      if (lastUid && lastUid !== user.uid) {
        Object.keys(KEYS).forEach(function (k) { localStorage.removeItem(KEYS[k]); });
        sessionStorage.removeItem('nwl-merged-reload');
      }
      localStorage.setItem(UID_KEY, user.uid);
      pull();
    }
  });
})();
