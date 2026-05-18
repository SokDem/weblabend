(function () {
  'use strict';

  var LICENSE_PRICES = { basic: 29, premium: 89, unlimited: 249 };

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fmt(sec) { var m = Math.floor(sec / 60); var s = Math.floor(sec % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

  window.StoreReady(function () {
    var params = new URLSearchParams(window.location.search);
    var beatId = parseInt(params.get('id') || '1');
    var beat = window.Store.getBeat(beatId);

    if (!beat) {
      document.getElementById('beat-detail').innerHTML = '<p style="color:var(--text-muted);padding:40px 0">Beat not found.</p>';
      return;
    }

    var user = window.Store.getSession();

    document.getElementById('beat-breadcrumb').textContent = beat.title;
    document.getElementById('beat-genre').textContent = cap(beat.genre);
    document.getElementById('beat-title').textContent = beat.title;
    document.getElementById('beat-bpm').textContent = beat.bpm;
    document.getElementById('beat-key').textContent = beat.key;
    document.getElementById('beat-duration').textContent = fmt(beat.duration);
    document.getElementById('beat-plays').textContent = (beat.plays / 1000).toFixed(1) + 'K';
    document.getElementById('beat-price').textContent = '$' + beat.price;
    document.getElementById('beat-desc').textContent = beat.desc;
    document.title = beat.title + ' — THYME';

    /* License selection */
    var currentLicense = 'basic';
    var licenseOptions = document.querySelectorAll('.license-option');
    document.getElementById('beat-price').textContent = '$' + LICENSE_PRICES[currentLicense];

    licenseOptions.forEach(function (opt) {
      opt.addEventListener('click', function () {
        licenseOptions.forEach(function (o) { o.classList.remove('selected'); });
        opt.classList.add('selected');
        currentLicense = opt.dataset.license;
        document.getElementById('beat-price').textContent = '$' + LICENSE_PRICES[currentLicense];
      });
    });

    /* Play */
    document.getElementById('beat-play-btn').addEventListener('click', function () {
      if (window.playBeat) window.playBeat(beat.id);
    });

    /* Cart */
    var cartBtn = document.getElementById('beat-cart-btn');
    if (user) {
      var inCart = window.Store.getCart(user.id).indexOf(beat.id) !== -1;
      if (inCart) cartBtn.innerHTML = '&#10003; IN CART';
    }

    cartBtn.addEventListener('click', function () {
      if (!user) { window.showToast('Sign in to add to cart', 'error'); return; }
      var cart = window.Store.getCart(user.id);
      var idx = cart.indexOf(beat.id);
      if (idx > -1) {
        window.Store.removeFromCart(user.id, beat.id);
        cartBtn.innerHTML = '&#128722; ADD TO CART';
        window.showToast('Removed from cart', 'error');
      } else {
        window.Store.addToCart(user.id, beat.id);
        cartBtn.innerHTML = '&#10003; IN CART';
        window.showToast('Added to cart!', 'success');
      }
      window.dispatchEvent(new CustomEvent('db-updated'));
    });

    /* Favorites */
    var favBtn = document.getElementById('beat-fav-btn');
    if (user && window.Store.isFavorite(user.id, beat.id)) {
      favBtn.innerHTML = '&#10084; SAVED';
    }

    favBtn.addEventListener('click', function () {
      if (!user) { window.showToast('Sign in to save favorites', 'error'); return; }
      var isFavNow = window.Store.toggleFavorite(user.id, beat.id);
      favBtn.innerHTML = isFavNow ? '&#10084; SAVED' : '&#9825; SAVE';
      window.showToast(isFavNow ? 'Added to favorites!' : 'Removed from favorites', isFavNow ? 'success' : 'error');
    });
  });

})();
