(function () {
  'use strict';

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fmt(sec) { var m = Math.floor(sec / 60); var s = Math.floor(sec % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

  var beatsGrid = document.getElementById('beats-grid');
  var chips = document.getElementById('chips');
  var searchInput = document.getElementById('search-input');
  var sortSelect = document.getElementById('sort-select');

  var activeGenre = 'all';
  var searchQuery = '';
  var sortBy = 'popular';

  function renderBeats(genre, query, sort) {
    var allBeats = window.Store.getBeats();
    var user = window.Store.getSession();

    var list = allBeats.filter(function (b) {
      var matchGenre = genre === 'all' || b.genre === genre;
      var matchSearch = !query || b.title.toLowerCase().indexOf(query.toLowerCase()) !== -1;
      return matchGenre && matchSearch;
    });

    var sorted = list.slice();
    if (sort === 'popular') sorted.sort(function (a, b) { return b.plays - a.plays; });
    else if (sort === 'newest') sorted.sort(function (a, b) { return b.id - a.id; });
    else if (sort === 'price-asc') sorted.sort(function (a, b) { return a.price - b.price; });
    else if (sort === 'price-desc') sorted.sort(function (a, b) { return b.price - a.price; });

    if (!beatsGrid) return;

    if (!sorted.length) {
      beatsGrid.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;text-align:center;padding:60px 0;font-size:0.95rem">No beats found matching your criteria.</p>';
      return;
    }

    var cart = user ? window.Store.getCart(user.id) : [];

    beatsGrid.innerHTML = sorted.map(function (beat) {
      var inCart = cart.indexOf(beat.id) !== -1;
      var isCurrent = window.__playerState && window.__playerState.playingId === beat.id;
      var playing = isCurrent && window.__playerState && window.__playerState.isPlaying;

      return '<div class="beat-card" data-id="' + beat.id + '">' +
        '<div class="beat-card__header">' +
        '<span class="beat-card__title">' + beat.title + '</span>' +
        '<span class="beat-card__genre">' + cap(beat.genre) + '</span></div>' +
        '<div class="beat-card__meta">' +
        '<span>&#9835; ' + beat.bpm + ' BPM</span>' +
        '<span>&#9839; ' + beat.key + '</span>' +
        '<span>&#9201; ' + fmt(beat.duration) + '</span>' +
        '<span>&#9654; ' + (beat.plays / 1000).toFixed(1) + 'K</span></div>' +
        '<div class="beat-card__actions">' +
        '<button class="beat-card__play ' + (playing ? 'playing' : '') + '" data-id="' + beat.id + '" aria-label="' + (playing ? 'Pause' : 'Play') + ' ' + beat.title + '">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">' +
        (playing ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>' : '<path d="M8 5v14l11-7z"/>') +
        '</svg></button>' +
        '<a href="beat.html?id=' + beat.id + '" class="beat-card__buy" aria-label="View ' + beat.title + '">' +
        (inCart ? '&#10003; IN CART' : '&#128722; $' + beat.price) +
        '</a></div></div>';
    }).join('');
  }

  window.StoreReady(function () {
    /* Chips */
    if (chips) {
      chips.addEventListener('click', function (e) {
        var btn = e.target.closest('.chip');
        if (!btn) return;
        chips.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
        btn.classList.add('active');
        activeGenre = btn.dataset.genre;
        renderBeats(activeGenre, searchQuery, sortBy);
      });
    }

    /* Search */
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = searchInput.value;
        renderBeats(activeGenre, searchQuery, sortBy);
      });
    }

    /* Sort */
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        sortBy = sortSelect.value;
        renderBeats(activeGenre, searchQuery, sortBy);
      });
    }

    /* Play buttons */
    document.addEventListener('click', function (e) {
      var playBtn = e.target.closest('.beat-card__play');
      if (playBtn) {
        var id = parseInt(playBtn.dataset.id);
        if (window.playBeat) window.playBeat(id);
        renderBeats(activeGenre, searchQuery, sortBy);
      }
    });

    /* Re-render on cart/player changes */
    window.addEventListener('db-updated', function () {
      renderBeats(activeGenre, searchQuery, sortBy);
    });

    /* Initial render */
    renderBeats('all', '', 'popular');
  });

})();
