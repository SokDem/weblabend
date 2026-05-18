(function () {
  'use strict';

  var content = document.getElementById('account-content');

  window.StoreReady(function () {
    var user = window.Store.getSession();

    if (!user) {
      content.innerHTML =
        '<div class="cart-page__empty">' +
        '<div class="cart-page__empty-icon">&#128100;</div>' +
        '<h3>Sign in to your account</h3>' +
        '<p>Please sign in or create an account.</p>' +
        '<a href="login.html" class="btn btn--primary">SIGN IN</a>' +
        '<a href="register.html" class="btn btn--glass" style="margin-left:8px">REGISTER</a></div>';
      return;
    }

    document.getElementById('account-header-name').textContent = user.name;
    var initials = user.name.split(' ').map(function (w) { return w[0]; }).join('');

    var orders = window.Store.getOrders(user.id);
    var favs = window.Store.getFavorites(user.id);
    var cart = window.Store.getCart(user.id);

    var ordersHtml = orders.length ? '' : '<p style="color:var(--text-muted);padding:20px 0">No orders yet.</p>';

    if (orders.length) {
      ordersHtml = '<div class="table-scroll"><table class="orders-table glass-card" style="padding:0;overflow:hidden">' +
        '<thead><tr><th>ORDER</th><th>DATE</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>';
      orders.forEach(function (o) {
        var items = o.items.map(function (id) {
          var b = window.Store.getBeat(id);
          return b ? b.title : 'Unknown';
        }).join(', ');
        var statusClass = o.status === 'completed' ? 'completed' : (o.status === 'processing' ? 'processing' : 'pending');
        ordersHtml += '<tr><td style="font-weight:600;color:var(--lavender)">' + o.id + '</td>' +
          '<td>' + o.date + '</td><td>' + items + '</td><td>$' + o.total + '</td>' +
          '<td><span class="order-status ' + statusClass + '">' + o.status.toUpperCase() + '</span></td></tr>';
      });
      ordersHtml += '</tbody></table></div>';
    }

    var favsHtml = favs.length ? '' : '<p style="color:var(--text-muted)">No saved beats yet.</p>';
    if (favs.length) {
      favsHtml = '<div class="favorites-grid">';
      favs.forEach(function (id) {
        var b = window.Store.getBeat(id);
        if (!b) return;
        favsHtml += '<div class="beat-card">' +
          '<div class="beat-card__header"><span class="beat-card__title">' + b.title + '</span><span class="beat-card__genre">' + b.genre.toUpperCase() + '</span></div>' +
          '<div class="beat-card__meta"><span>&#9835; ' + b.bpm + ' BPM</span><span>&#9839; ' + b.key + '</span></div>' +
          '<div class="beat-card__actions">' +
          '<button class="beat-card__play" data-id="' + b.id + '" aria-label="Play"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button>' +
          '<a href="beat.html?id=' + b.id + '" class="beat-card__buy">&#128722; $' + b.price + '</a></div></div>';
      });
      favsHtml += '</div>';
    }

    content.innerHTML =
      '<div class="account-layout">' +
      '<aside class="account-sidebar">' +
      '<div class="account-sidebar__user">' +
      '<div class="account-sidebar__avatar">' + initials + '</div>' +
      '<div class="account-sidebar__name">' + user.name + '</div>' +
      '<div class="account-sidebar__email">' + user.email + '</div>' +
      '</div>' +
      '<nav class="account-nav">' +
      '<button class="account-nav__link active" data-section="profile">PROFILE</button>' +
      '<button class="account-nav__link" data-section="orders">ORDERS <span class="badge">' + orders.length + '</span></button>' +
      '<button class="account-nav__link" data-section="favorites">FAVORITES <span class="badge">' + favs.length + '</span></button>' +
      '<button class="account-nav__link" data-section="cart">CART <span class="badge">' + cart.length + '</span></button>' +
      '<button class="account-nav__link" id="logout-link" style="color:var(--danger)">LOG OUT</button>' +
      '</nav></aside>' +
      '<div class="account-content">' +
      '<div class="account-section active" id="section-profile">' +
      '<h3 class="account-section__title">Profile</h3>' +
      '<div class="glass-card" style="padding:28px">' +
      '<p><strong>Name:</strong> ' + user.name + '</p>' +
      '<p><strong>Email:</strong> ' + user.email + '</p>' +
      '<p><strong>Joined:</strong> ' + user.joined + '</p>' +
      '<p><strong>Orders:</strong> ' + orders.length + '</p>' +
      '<p><strong>Favorites:</strong> ' + favs.length + '</p>' +
      '</div></div>' +
      '<div class="account-section" id="section-orders">' +
      '<h3 class="account-section__title">Order History</h3>' +
      ordersHtml +
      '</div>' +
      '<div class="account-section" id="section-favorites">' +
      '<h3 class="account-section__title">Saved Beats</h3>' +
      favsHtml +
      '</div>' +
      '<div class="account-section" id="section-cart">' +
      '<h3 class="account-section__title">Your Cart (' + cart.length + ')</h3>' +
      '<a href="cart.html" class="btn btn--primary">VIEW FULL CART</a>' +
      '</div></div></div>';

    /* Tabs */
    var navLinks = content.querySelectorAll('.account-nav__link');
    var sections = content.querySelectorAll('.account-section');

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        if (link.id === 'logout-link') {
          window.Store.logout();
          window.showToast('Logged out', 'error');
          setTimeout(function () { window.location.href = 'index.html'; }, 800);
          return;
        }

        var section = link.dataset.section;
        if (!section) return;

        navLinks.forEach(function (l) { l.classList.remove('active'); });
        link.classList.add('active');
        sections.forEach(function (s) { s.classList.remove('active'); });
        var target = document.getElementById('section-' + section);
        if (target) target.classList.add('active');
      });
    });

    /* Play buttons inside favorites */
    content.querySelectorAll('.beat-card__play').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.dataset.id);
        if (window.playBeat) window.playBeat(id);
      });
    });

  });

})();
