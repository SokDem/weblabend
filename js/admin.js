(function () {
  'use strict';

  var root = document.getElementById('admin-root');
  var currentSection = 'dashboard';

  function render() {
    window.StoreReady(function () {
      var beats = window.Store.getBeats();
      var users = window.Store.getUsers();
      var allOrders = window.Store.getOrders();
      var totalRev = allOrders.reduce(function (s, o) { return s + o.total; }, 0);

      var beatsRows = beats.map(function (b) {
        var sc = b.status === 'published' ? 'published' : 'draft';
        return '<tr><td style="color:var(--lavender);font-weight:600">#' + b.id + '</td>' +
          '<td><a href="beat.html?id=' + b.id + '" style="color:var(--text);font-weight:600">' + b.title + '</a></td>' +
          '<td>' + b.genre.toUpperCase() + '</td><td>$' + b.price + '</td>' +
          '<td>' + (b.plays / 1000).toFixed(1) + 'K</td>' +
          '<td><span class="status ' + sc + '">' + b.status.toUpperCase() + '</span></td>' +
          '<td><div class="admin-actions">' +
          '<button class="admin-btn edit-beat" data-id="' + b.id + '">EDIT</button>' +
          '<button class="admin-btn danger delete-beat" data-id="' + b.id + '">DELETE</button></div></td></tr>';
      }).join('');

      var ordersRows = allOrders.map(function (o) {
        var items = o.items.map(function (id) {
          var bt = window.Store.getBeat(id);
          return bt ? bt.title : '#' + id;
        }).join(', ');
        var u = window.Store.getUser(o.userId);
        var sc = o.status === 'completed' ? 'published' : 'draft';
        return '<tr><td style="color:var(--lavender);font-weight:600">' + o.id + '</td>' +
          '<td>' + (u ? u.name : 'User #' + o.userId) + '</td>' +
          '<td>' + o.date + '</td><td>' + items + '</td><td>$' + o.total + '</td>' +
          '<td><span class="status ' + sc + '">' + o.status.toUpperCase() + '</span></td>' +
          '<td><button class="admin-btn complete-order" data-id="' + o.id + '">TOGGLE</button></td></tr>';
      }).join('');

      var usersRows = users.map(function (u) {
        var uOrders = allOrders.filter(function (o) { return o.userId === u.id; });
        return '<tr><td>' + u.name + '</td><td>' + u.email + '</td><td>' + u.joined + '</td><td>' + uOrders.length + '</td><td><span class="status published">Active</span></td></tr>';
      }).join('');

      root.innerHTML =
        '<div class="breadcrumbs"><a href="index.html">HOME</a> <span>/</span> <span>ADMIN</span></div>' +
        '<div class="section__header"><span class="section__tag">PANEL</span><h2 class="section__title">ADMIN <span class="accent">//</span></h2></div>' +
        '<div class="admin-layout">' +
        '<aside class="admin-sidebar">' +
        '<div class="admin-sidebar__header"><h3>ADMIN PANEL</h3><p>Manage marketplace</p></div>' +
        '<nav class="admin-nav">' +
        '<button class="admin-nav__link ' + (currentSection === 'dashboard' ? 'active' : '') + '" data-section="dashboard">DASHBOARD</button>' +
        '<button class="admin-nav__link ' + (currentSection === 'beats' ? 'active' : '') + '" data-section="beats">BEATS</button>' +
        '<button class="admin-nav__link ' + (currentSection === 'orders' ? 'active' : '') + '" data-section="orders">ORDERS</button>' +
        '<button class="admin-nav__link ' + (currentSection === 'users' ? 'active' : '') + '" data-section="users">USERS</button>' +
        '</nav></aside>' +

        '<div class="admin-content">' +

        /* DASHBOARD */
        '<div class="admin-section ' + (currentSection === 'dashboard' ? 'active' : '') + '" id="adm-dashboard">' +
        '<div class="admin-stats">' +
        '<div class="admin-stat-card"><div class="admin-stat-card__label">Total Beats</div><div class="admin-stat-card__value">' + beats.length + '</div></div>' +
        '<div class="admin-stat-card"><div class="admin-stat-card__label">Total Orders</div><div class="admin-stat-card__value">' + allOrders.length + '</div></div>' +
        '<div class="admin-stat-card"><div class="admin-stat-card__label">Revenue</div><div class="admin-stat-card__value">$' + totalRev + '</div></div>' +
        '<div class="admin-stat-card"><div class="admin-stat-card__label">Users</div><div class="admin-stat-card__value">' + users.length + '</div></div>' +
        '</div>' +
        '<div class="admin-chart-placeholder">' +
        '<span style="font-size:0.7rem;letter-spacing:2px;color:var(--text-muted);text-transform:uppercase">Sales this week</span>' +
        '<div class="chart-bars"><span style="height:40%"></span><span style="height:65%"></span><span style="height:30%"></span><span style="height:80%"></span><span style="height:55%"></span><span style="height:90%"></span><span style="height:45%"></span></div>' +
        '<span style="font-size:0.7rem;color:var(--text-muted)">Mon &nbsp; Tue &nbsp; Wed &nbsp; Thu &nbsp; Fri &nbsp; Sat &nbsp; Sun</span></div></div>' +

        /* BEATS */
        '<div class="admin-section ' + (currentSection === 'beats' ? 'active' : '') + '" id="adm-beats">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:12px">' +
        '<h3 class="account-section__title" style="margin-bottom:0">Manage Beats</h3>' +
        '<button class="btn btn--primary" id="add-beat-btn">+ ADD NEW</button></div>' +
        '<div class="table-scroll"><div class="admin-table-wrapper"><table class="admin-table">' +
        '<thead><tr><th>ID</th><th>TITLE</th><th>GENRE</th><th>PRICE</th><th>PLAYS</th><th>STATUS</th><th>ACTIONS</th></tr></thead>' +
        '<tbody>' + beatsRows + '</tbody></table></div></div>' +

        '<div class="admin-form-card" id="beat-form-card" style="display:none">' +
        '<h4 id="beat-form-title">ADD NEW BEAT</h4>' +
        '<div class="form__row"><div class="form__group"><label class="form__label">TITLE</label><input class="form__input" id="bf-title"></div>' +
        '<div class="form__group"><label class="form__label">GENRE</label><select class="form__input" id="bf-genre"><option>trap</option><option>drill</option><option>rNb</option><option>boom-bap</option><option>lo-fi</option><option>pop</option></select></div></div>' +
        '<div class="form__row"><div class="form__group"><label class="form__label">BPM</label><input class="form__input" id="bf-bpm" type="number" placeholder="140"></div>' +
        '<div class="form__group"><label class="form__label">KEY</label><input class="form__input" id="bf-key" placeholder="Am"></div></div>' +
        '<div class="form__row"><div class="form__group"><label class="form__label">PRICE ($)</label><input class="form__input" id="bf-price" type="number" placeholder="29"></div>' +
        '<div class="form__group"><label class="form__label">STATUS</label><select class="form__input" id="bf-status"><option value="published">Published</option><option value="draft">Draft</option></select></div></div>' +
        '<div class="form__group"><label class="form__label">DESCRIPTION</label><textarea class="form__input form__textarea" rows="3" id="bf-desc"></textarea></div>' +
        '<div style="display:flex;gap:12px;margin-top:8px">' +
        '<button class="btn btn--primary" id="bf-save">SAVE</button>' +
        '<button class="btn btn--glass" id="bf-cancel">CANCEL</button></div></div></div>' +

        /* ORDERS */
        '<div class="admin-section ' + (currentSection === 'orders' ? 'active' : '') + '" id="adm-orders">' +
        '<h3 class="account-section__title">Manage Orders</h3>' +
        '<div class="table-scroll"><div class="admin-table-wrapper"><table class="admin-table">' +
        '<thead><tr><th>ORDER</th><th>USER</th><th>DATE</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th><th>ACTION</th></tr></thead>' +
        '<tbody>' + ordersRows + '</tbody></table></div></div></div>' +

        /* USERS */
        '<div class="admin-section ' + (currentSection === 'users' ? 'active' : '') + '" id="adm-users">' +
        '<h3 class="account-section__title">Users</h3>' +
        '<div class="table-scroll"><div class="admin-table-wrapper"><table class="admin-table">' +
        '<thead><tr><th>NAME</th><th>EMAIL</th><th>JOINED</th><th>ORDERS</th><th>STATUS</th></tr></thead>' +
        '<tbody>' + usersRows + '</tbody></table></div></div></div>' +

        '</div></div>';

      attachListeners();
    });
  }

  var editingId = null;

  function attachListeners() {
    /* Nav */
    root.querySelectorAll('.admin-nav__link').forEach(function (link) {
      link.addEventListener('click', function () {
        currentSection = link.dataset.section;
        render();
      });
    });

    /* Add beat */
    var addBtn = document.getElementById('add-beat-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        editingId = null;
        document.getElementById('beat-form-title').textContent = 'ADD NEW BEAT';
        ['bf-title','bf-bpm','bf-key','bf-price','bf-desc'].forEach(function (id) { document.getElementById(id).value = ''; });
        document.getElementById('bf-genre').value = 'trap';
        document.getElementById('bf-status').value = 'published';
        document.getElementById('beat-form-card').style.display = 'block';
        document.getElementById('beat-form-card').scrollIntoView({ behavior: 'smooth' });
      });
    }

    /* Cancel form */
    var cancelBtn = document.getElementById('bf-cancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        document.getElementById('beat-form-card').style.display = 'none';
        editingId = null;
      });
    }

    /* Save beat */
    var saveBtn = document.getElementById('bf-save');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var title = document.getElementById('bf-title').value.trim();
        var genre = document.getElementById('bf-genre').value;
        var bpm = parseInt(document.getElementById('bf-bpm').value) || 120;
        var key = document.getElementById('bf-key').value.trim() || 'Am';
        var price = parseInt(document.getElementById('bf-price').value) || 19;
        var status = document.getElementById('bf-status').value;
        var desc = document.getElementById('bf-desc').value.trim() || 'A new beat.';

        if (!title) { window.showToast('Enter a title', 'error'); return; }

        if (editingId) {
          window.Store.updateBeat(editingId, { title: title, genre: genre, bpm: bpm, key: key, price: price, status: status, desc: desc });
          window.showToast('Beat updated!', 'success');
        } else {
          window.Store.addBeat({ id: window.Store.nextBeatId(), title: title, genre: genre, bpm: bpm, key: key, price: price, duration: 180, plays: 0, created: new Date().toISOString().slice(0, 10), status: status, desc: desc });
          window.showToast('Beat added!', 'success');
        }
        document.getElementById('beat-form-card').style.display = 'none';
        editingId = null;
        render();
      });
    }

    /* Edit / Delete / Complete */
    root.querySelectorAll('.edit-beat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.dataset.id);
        var beat = window.Store.getBeat(id);
        if (!beat) return;
        editingId = id;
        document.getElementById('beat-form-title').textContent = 'EDIT BEAT';
        document.getElementById('bf-title').value = beat.title;
        document.getElementById('bf-genre').value = beat.genre;
        document.getElementById('bf-bpm').value = beat.bpm;
        document.getElementById('bf-key').value = beat.key;
        document.getElementById('bf-price').value = beat.price;
        document.getElementById('bf-status').value = beat.status;
        document.getElementById('bf-desc').value = beat.desc;
        document.getElementById('beat-form-card').style.display = 'block';
        document.getElementById('beat-form-card').scrollIntoView({ behavior: 'smooth' });
      });
    });

    root.querySelectorAll('.delete-beat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.dataset.id);
        window.Store.deleteBeat(id);
        window.showToast('Beat deleted', 'error');
        render();
      });
    });

    root.querySelectorAll('.complete-order').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var oid = btn.dataset.id;
        var allOrders = window.Store.getOrders();
        var found = null;
        for (var i = 0; i < allOrders.length; i++) {
          if (allOrders[i].id === oid) { found = allOrders[i]; break; }
        }
        if (found) {
          window.Store.updateOrderStatus(oid, found.status === 'completed' ? 'processing' : 'completed');
          window.showToast('Order status updated', 'success');
          render();
        }
      });
    });
  }

  render();

})();
