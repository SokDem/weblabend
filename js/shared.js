/* =============================
   Shared — nav, player, global UI, session
   ============================= */
(function () {
  'use strict';

  /* ---- Init Store first ---- */
  var ready = false;
  var queue = [];

  function onReady(fn) {
    if (ready) { fn(); return; }
    queue.push(fn);
  }

  window.Store.init(function () {
    ready = true;
    queue.forEach(function (fn) { fn(); });
    /* update UI after store init */
    updateCartBadge();
    updateAccountName();
  });

  /* ---- Session / Account Header ---- */
  function getCurrentUser() { return window.Store.getSession(); }

  function updateAccountName() {
    var user = getCurrentUser();
    var els = document.querySelectorAll('.js-account-name');
    els.forEach(function (el) {
      el.textContent = user ? user.name : 'SIGN IN';
    });
    /* Sign in link / account */
    var signInEl = document.getElementById('js-signin');
    if (signInEl) {
      signInEl.textContent = user ? 'ACCOUNT' : 'SIGN IN';
      signInEl.href = user ? 'account.html' : 'login.html';
    }
  }

  /* ---- Cart badge ---- */
  function updateCartBadge() {
    var el = document.getElementById('cart-count');
    if (!el) return;
    var user = getCurrentUser();
    if (!user) { el.textContent = '0'; return; }
    var cart = window.Store.getCart(user.id);
    el.textContent = cart.length;
  }

  window.addEventListener('db-updated', function () {
    updateCartBadge();
    updateAccountName();
  });

  window.addEventListener('session-updated', function () {
    updateCartBadge();
    updateAccountName();
  });

  /* ---- Nav toggle ---- */
  function setupNav() {
    var toggle = document.querySelector('.nav__toggle');
    var list = document.querySelector('.nav__list');
    if (!toggle || !list) return;
    toggle.addEventListener('click', function () {
      var open = list.classList.toggle('open');
      toggle.classList.toggle('active');
      toggle.setAttribute('aria-expanded', open);
    });
    list.querySelectorAll('.nav__link').forEach(function (link) {
      link.addEventListener('click', function () {
        list.classList.remove('open');
        toggle.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---- Player ---- */
  function initPlayer() {
    var player = document.getElementById('player');
    if (!player) return;

    var playBtn = document.getElementById('player-play');
    var prevBtn = document.getElementById('player-prev');
    var nextBtn = document.getElementById('player-next');
    var nameEl = document.getElementById('player-name');
    var currentEl = document.getElementById('player-current');
    var durationEl = document.getElementById('player-duration');
    var bar = document.getElementById('player-bar');
    var barFill = document.getElementById('player-bar-fill');
    var volBar = document.getElementById('player-vol-bar');
    var volFill = document.getElementById('player-vol-fill');
    var muteBtn = document.getElementById('player-mute');
    var playIcon = document.getElementById('play-icon');

    if (!playBtn) return;

    var st = { playingId: null, isPlaying: false, currentProgress: 0, interval: null, currentVolume: 80, isMuted: false };
    window.__playerState = st;

    function fmt(sec) { var m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

    function updateIcon() {
      if (!playIcon) return;
      playIcon.innerHTML = st.isPlaying
        ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
        : '<path d="M8 5v14l11-7z"/>';
    }

    function playBeat(id) {
      var beat = window.Store.getBeat(id);
      if (!beat) return;
      st.playingId = id;
      st.isPlaying = true;
      st.currentProgress = 0;
      player.classList.add('visible');
      if (nameEl) nameEl.textContent = beat.title;
      if (durationEl) durationEl.textContent = fmt(beat.duration);
      if (currentEl) currentEl.textContent = '0:00';
      if (barFill) barFill.style.width = '0%';
      updateIcon();
      startProgress(beat.duration);
      showToast('NOW PLAYING: ' + beat.title, 'success');
    }

    function pause() { st.isPlaying = false; clearInterval(st.interval); updateIcon(); }

    function resume() {
      if (!st.playingId) return;
      var beat = window.Store.getBeat(st.playingId);
      if (!beat) return;
      st.isPlaying = true;
      updateIcon();
      startProgress(beat.duration);
    }

    function startProgress(duration) {
      clearInterval(st.interval);
      st.interval = setInterval(function () {
        if (st.currentProgress < duration) {
          st.currentProgress++;
          var pct = (st.currentProgress / duration) * 100;
          if (barFill) barFill.style.width = pct + '%';
          if (currentEl) currentEl.textContent = fmt(st.currentProgress);
        } else {
          clearInterval(st.interval);
          st.isPlaying = false;
          updateIcon();
          next();
        }
      }, 1000);
    }

    function next() {
      if (!st.playingId) return;
      var beats = window.Store.getBeats();
      var idx = beats.findIndex(function (b) { return b.id === st.playingId; });
      if (idx < beats.length - 1) playBeat(beats[idx + 1].id);
      else playBeat(beats[0].id);
    }

    function prev() {
      if (!st.playingId) return;
      var beats = window.Store.getBeats();
      var idx = beats.findIndex(function (b) { return b.id === st.playingId; });
      if (idx > 0) playBeat(beats[idx - 1].id);
      else playBeat(beats[beats.length - 1].id);
    }

    playBtn.addEventListener('click', function () {
      if (!st.playingId) { var b = window.Store.getBeats(); if (b.length) playBeat(b[0].id); return; }
      if (st.isPlaying) pause(); else resume();
    });
    if (nextBtn) nextBtn.addEventListener('click', next);
    if (prevBtn) prevBtn.addEventListener('click', prev);

    if (bar) {
      bar.addEventListener('click', function (e) {
        if (!st.playingId) return;
        var rect = bar.getBoundingClientRect();
        var pct = (e.clientX - rect.left) / rect.width;
        var beat = window.Store.getBeat(st.playingId);
        if (!beat) return;
        st.currentProgress = Math.floor(pct * beat.duration);
        if (barFill) barFill.style.width = (st.currentProgress / beat.duration) * 100 + '%';
        if (currentEl) currentEl.textContent = fmt(st.currentProgress);
      });
    }

    if (volBar && volFill) {
      volBar.addEventListener('click', function (e) {
        var rect = volBar.getBoundingClientRect();
        var pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        st.currentVolume = Math.round(pct);
        volFill.style.width = st.currentVolume + '%';
        if (st.isMuted) { st.isMuted = false; if (muteBtn) muteBtn.querySelector('svg').style.opacity = '1'; }
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        st.isMuted = !st.isMuted;
        muteBtn.querySelector('svg').style.opacity = st.isMuted ? '0.3' : '1';
        if (volFill) volFill.style.width = st.isMuted ? '0%' : st.currentVolume + '%';
      });
    }

    window.playBeat = playBeat;
  }

  /* ---- Toast ---- */
  var toastTimeout = null;
  window.showToast = function (msg, type) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = 'toast ' + (type || '');
    toast.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(function () { toast.classList.remove('visible'); }, 3000);
  };

  /* ---- Init on DOM ready ---- */
  document.addEventListener('DOMContentLoaded', function () {
    setupNav();
    initPlayer();
    updateCartBadge();
    updateAccountName();

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var modal = document.getElementById('cart-modal');
        if (modal) modal.classList.remove('open');
      }
      if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        if (window.__playerState) {
          var s = window.__playerState;
          if (!s.playingId) { var b = window.Store.getBeats(); if (b.length) window.playBeat(b[0].id); }
          else if (s.isPlaying) { s.isPlaying = false; clearInterval(s.interval); var pi = document.getElementById('play-icon'); if (pi) pi.innerHTML = '<path d="M8 5v14l11-7z"/>'; }
          else { s.isPlaying = true; var $pi = document.getElementById('play-icon'); if ($pi) $pi.innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'; var bt = window.Store.getBeat(s.playingId); if (bt) { var d = bt.duration; clearInterval(s.interval); s.interval = setInterval(function () { if (s.currentProgress < d) { s.currentProgress++; var pct = (s.currentProgress / d) * 100; var bf = document.getElementById('player-bar-fill'); if (bf) bf.style.width = pct + '%'; var ce = document.getElementById('player-current'); if (ce) ce.textContent = Math.floor(s.currentProgress / 60) + ':' + (s.currentProgress % 60 < 10 ? '0' : '') + (s.currentProgress % 60); } else { clearInterval(s.interval); s.isPlaying = false; if ($pi) $pi.innerHTML = '<path d="M8 5v14l11-7z"/>'; } }, 1000); } }
        }
      }
    });
  });

  /* Expose onReady for pages that need store */
  window.StoreReady = onReady;

})();
