/* =============================
   Store - JSON-backed data layer
   Loads seed data from db.json once, then keeps browser changes in localStorage.
   ============================= */
(function () {
  'use strict';

  var STORE_KEY = 'thyme_store';
  var SESSION_KEY = 'thyme_session';
  var DB_URL = 'db.json';
  var EMPTY_DB = { beats: [], users: [], orders: [], carts: {}, favorites: {} };

  function clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function normalize(db) {
    db = db || {};
    db.beats = Array.isArray(db.beats) ? db.beats : [];
    db.users = Array.isArray(db.users) ? db.users : [];
    db.orders = Array.isArray(db.orders) ? db.orders : [];
    db.carts = db.carts || {};
    db.favorites = db.favorites || {};

    db.users.forEach(function (user) {
      if (!db.carts[user.id]) db.carts[user.id] = [];
      if (!db.favorites[user.id]) db.favorites[user.id] = [];
    });

    return db;
  }

  function loadSeed(callback) {
    fetch(DB_URL, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('Cannot load ' + DB_URL);
        return response.json();
      })
      .then(function (data) {
        callback(normalize(data));
      })
      .catch(function () {
        callback(clone(EMPTY_DB));
      });
  }

  function init(callback) {
    try {
      var existing = localStorage.getItem(STORE_KEY);
      if (existing) {
        window.__DB = normalize(JSON.parse(existing));
        if (callback) callback();
        return;
      }
    } catch (e) {
      localStorage.removeItem(STORE_KEY);
    }

    loadSeed(function (seed) {
      window.__DB = seed;
      save();
      if (callback) callback();
    });
  }

  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(window.__DB));
    window.dispatchEvent(new CustomEvent('db-updated'));
  }

  function getBeats() {
    return (window.__DB && window.__DB.beats) || [];
  }

  function getBeat(id) {
    var beats = getBeats();
    for (var i = 0; i < beats.length; i++) {
      if (beats[i].id === id) return beats[i];
    }
    return null;
  }

  function addBeat(beat) {
    window.__DB.beats.push(beat);
    save();
  }

  function updateBeat(id, data) {
    var beats = getBeats();
    for (var i = 0; i < beats.length; i++) {
      if (beats[i].id === id) {
        for (var k in data) {
          if (Object.prototype.hasOwnProperty.call(data, k)) beats[i][k] = data[k];
        }
        save();
        return beats[i];
      }
    }
    return null;
  }

  function deleteBeat(id) {
    var beats = getBeats();
    for (var i = 0; i < beats.length; i++) {
      if (beats[i].id === id) {
        beats.splice(i, 1);
        save();
        return true;
      }
    }
    return false;
  }

  function nextBeatId() {
    var max = 0;
    getBeats().forEach(function (beat) {
      if (beat.id > max) max = beat.id;
    });
    return max + 1;
  }

  function getUsers() {
    return (window.__DB && window.__DB.users) || [];
  }

  function getUser(id) {
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === id) return users[i];
    }
    return null;
  }

  function getUserByEmail(email) {
    var normalizedEmail = String(email || '').trim().toLowerCase();
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (String(users[i].email).toLowerCase() === normalizedEmail) return users[i];
    }
    return null;
  }

  function registerUser(name, email, password) {
    var normalizedEmail = String(email || '').trim().toLowerCase();
    if (getUserByEmail(normalizedEmail)) return null;

    var users = getUsers();
    var maxId = 0;
    users.forEach(function (user) {
      if (user.id > maxId) maxId = user.id;
    });

    var user = {
      id: maxId + 1,
      name: String(name || '').trim(),
      email: normalizedEmail,
      password: password,
      joined: new Date().toISOString().slice(0, 10)
    };

    users.push(user);
    window.__DB.carts[user.id] = [];
    window.__DB.favorites[user.id] = [];
    save();
    return user;
  }

  function authUser(email, password) {
    var user = getUserByEmail(email);
    if (user && user.password === password) return user;
    return null;
  }

  function getSession() {
    var id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return getUser(parseInt(id, 10));
  }

  function setSession(userId) {
    if (userId) localStorage.setItem(SESSION_KEY, String(userId));
    else localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent('session-updated'));
  }

  function logout() {
    setSession(null);
  }

  function getCart(userId) {
    if (!window.__DB.carts) window.__DB.carts = {};
    if (!window.__DB.carts[userId]) window.__DB.carts[userId] = [];
    return window.__DB.carts[userId];
  }

  function addToCart(userId, beatId) {
    var cart = getCart(userId);
    if (cart.indexOf(beatId) === -1) cart.push(beatId);
    save();
  }

  function removeFromCart(userId, beatId) {
    var cart = getCart(userId);
    var idx = cart.indexOf(beatId);
    if (idx > -1) cart.splice(idx, 1);
    save();
  }

  function clearCart(userId) {
    window.__DB.carts[userId] = [];
    save();
  }

  function getFavorites(userId) {
    if (!window.__DB.favorites) window.__DB.favorites = {};
    if (!window.__DB.favorites[userId]) window.__DB.favorites[userId] = [];
    return window.__DB.favorites[userId];
  }

  function toggleFavorite(userId, beatId) {
    var favs = getFavorites(userId);
    var idx = favs.indexOf(beatId);
    if (idx > -1) {
      favs.splice(idx, 1);
      save();
      return false;
    }

    favs.push(beatId);
    save();
    return true;
  }

  function isFavorite(userId, beatId) {
    return getFavorites(userId).indexOf(beatId) !== -1;
  }

  function getOrders(userId) {
    if (!window.__DB.orders) return [];
    if (userId === undefined) return window.__DB.orders;
    return window.__DB.orders.filter(function (order) {
      return order.userId === userId;
    });
  }

  function addOrder(order) {
    window.__DB.orders.push(order);
    save();
  }

  function updateOrderStatus(orderId, status) {
    var orders = getOrders();
    for (var i = 0; i < orders.length; i++) {
      if (orders[i].id === orderId) {
        orders[i].status = status;
        save();
        return orders[i];
      }
    }
    return null;
  }

  function nextOrderId() {
    var n = 0;
    getOrders().forEach(function (order) {
      var m = parseInt(String(order.id).replace('ORD-', ''), 10);
      if (m > n) n = m;
    });
    return 'ORD-' + String(n + 1).padStart(3, '0');
  }

  window.Store = {
    init: init,
    getBeats: getBeats,
    getBeat: getBeat,
    addBeat: addBeat,
    updateBeat: updateBeat,
    deleteBeat: deleteBeat,
    nextBeatId: nextBeatId,
    getUsers: getUsers,
    getUser: getUser,
    getUserByEmail: getUserByEmail,
    registerUser: registerUser,
    authUser: authUser,
    getSession: getSession,
    setSession: setSession,
    logout: logout,
    getCart: getCart,
    addToCart: addToCart,
    removeFromCart: removeFromCart,
    clearCart: clearCart,
    getFavorites: getFavorites,
    toggleFavorite: toggleFavorite,
    isFavorite: isFavorite,
    getOrders: getOrders,
    addOrder: addOrder,
    updateOrderStatus: updateOrderStatus,
    nextOrderId: nextOrderId
  };
})();
