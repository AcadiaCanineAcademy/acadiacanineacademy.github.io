/* Acadia Canine Academy multi-item cart.
   Stores the cart in localStorage (aca_cart_v1) and sends price IDs and quantities
   to the checkout Worker, which creates the Stripe Checkout session.
   The browser never sends prices. Price IDs and quantity limits must match
   /workspace/aca-checkout-worker/src/index.js exactly. */
(function () {
  "use strict";

  var STORAGE_KEY = "aca_cart_v1";
  var CHECKOUT_ENDPOINT = "https://aca-checkout.acadiacanineacademy.workers.dev/create-checkout-session";
  var MAX_DISTINCT_ITEMS = 10;

  // physical: true means a paperback book (shipping or pick-up is chosen at checkout).
  var CATALOG = {
    "price_1URHjwLJgbfuXRRy7QJS0gVN": { name: "How To Train Your Puppy (Paperback)", price: 34.99, physical: true, maxQty: 5 },
    "price_1URHk4LJgbfuXRRyBLBAOG2i": { name: "General Obedience (Paperback)", price: 41.99, physical: true, maxQty: 5 },
    "price_1URHjyLJgbfuXRRyCDfhPC8K": { name: "Old Dogs New Tricks (Paperback)", price: 27.99, physical: true, maxQty: 5 },
    "price_1URHk1LJgbfuXRRyDFhN0k2i": { name: "Canine Rehabilitation (Paperback)", price: 48.99, physical: true, maxQty: 5 },
    "price_1UoC9dLJgbfuXRRyrPj7NwpO": { name: "E-Collar Training Guide (Paperback)", price: 34.99, physical: true, maxQty: 5 },
    "price_1UqKIkLJgbfuXRRyEOlxL59w": { name: "Puppy Foundations", price: 1650, physical: false, maxQty: 1 },
    "price_1UqKIoLJgbfuXRRyPBXGk8Ta": { name: "Functional Obedience", price: 1650, physical: false, maxQty: 1 },
    "price_1UqKIpLJgbfuXRRyNLk8nGDQ": { name: "Advanced Obedience", price: 1650, physical: false, maxQty: 1 },
    "price_1UqKIrLJgbfuXRRyVfeoiahU": { name: "1 Week Board and Train Bootcamp", price: 1850, physical: false, maxQty: 1 },
    "price_1UqKItLJgbfuXRRyM1WAhtun": { name: "Single Training Session", price: 175, physical: false, maxQty: 10 }
  };

  function has(id) { return Object.prototype.hasOwnProperty.call(CATALOG, id); }

  function isThanksPage() {
    return /\/payment-thanks\.html$/i.test(window.location.pathname);
  }

  function readCart() {
    var raw;
    try { raw = window.localStorage.getItem(STORAGE_KEY); } catch (e) { return []; }
    if (!raw) return [];
    var data;
    try { data = JSON.parse(raw); } catch (e) { return []; }
    if (!Array.isArray(data)) return [];
    var merged = {};
    var order = [];
    data.forEach(function (it) {
      if (!it || typeof it !== "object" || !has(it.priceId)) return;
      var q = parseInt(it.quantity, 10);
      if (!isFinite(q) || q < 1) return;
      if (!(it.priceId in merged)) { merged[it.priceId] = 0; order.push(it.priceId); }
      merged[it.priceId] += q;
    });
    return order.slice(0, MAX_DISTINCT_ITEMS).map(function (id) {
      return { priceId: id, quantity: Math.min(merged[id], CATALOG[id].maxQty) };
    });
  }

  function writeCart(cart) {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) { /* storage unavailable */ }
  }

  function clearCart() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* storage unavailable */ }
  }

  function money(n) {
    var whole = Math.round(n * 100) % 100 === 0;
    return "$" + n.toLocaleString("en-CA", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }) + " CAD";
  }

  function countItems(cart) {
    return cart.reduce(function (s, it) { return s + it.quantity; }, 0);
  }

  function subtotal(cart) {
    return cart.reduce(function (s, it) { return s + CATALOG[it.priceId].price * it.quantity; }, 0);
  }

  var cart = readCart();
  var els = {};
  var lastFocus = null;
  var busy = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var CART_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M3 4h2.2l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8.3a1.6 1.6 0 0 0 1.6-1.2L21 8H6.1"/><circle cx="9.5" cy="20" r="1.4" fill="currentColor"/><circle cx="17.5" cy="20" r="1.4" fill="currentColor"/></svg>';

  function buildHeaderButton() {
    var header = document.querySelector(".site-header .header-inner");
    if (!header) return;
    var toggle = header.querySelector(".nav-toggle");
    var btn = el("button", "cart-toggle");
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-controls", "aca-cart-drawer");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = CART_ICON;
    var badge = el("span", "cart-badge", "0");
    badge.setAttribute("aria-hidden", "true");
    btn.appendChild(badge);
    if (toggle && toggle.parentNode === header) header.insertBefore(btn, toggle);
    else header.appendChild(btn);
    btn.addEventListener("click", function () { openDrawer(btn); });
    els.toggle = btn;
    els.badge = badge;
  }

  function buildDrawer() {
    var overlay = el("div", "cart-overlay");
    overlay.hidden = true;

    var drawer = el("aside", "cart-drawer");
    drawer.id = "aca-cart-drawer";
    drawer.hidden = true;
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-labelledby", "aca-cart-title");
    drawer.setAttribute("tabindex", "-1");

    var head = el("div", "cart-drawer-head");
    var title = el("h2", "cart-drawer-title", "Your Cart");
    title.id = "aca-cart-title";
    var close = el("button", "cart-close", "\u00d7");
    close.type = "button";
    close.setAttribute("aria-label", "Close cart");
    head.appendChild(title);
    head.appendChild(close);

    var body = el("div", "cart-drawer-body");
    var live = el("p", "cart-live sr-only");
    live.setAttribute("aria-live", "polite");

    var foot = el("div", "cart-drawer-foot");
    var sub = el("div", "cart-subtotal");
    sub.appendChild(el("span", "", "Subtotal"));
    var subVal = el("strong", "cart-subtotal-value", "$0 CAD");
    sub.appendChild(subVal);
    var shipNote = el("p", "cart-note cart-ship-note", "Books: Canadian shipping ($12 CAD) or free local pick-up is chosen at checkout.");
    var promoNote = el("p", "cart-note cart-promo-note");
    promoNote.appendChild(document.createTextNode("Training: use promo code "));
    promoNote.appendChild(el("span", "cart-code", "JAN20"));
    promoNote.appendChild(document.createTextNode(" at checkout for 20% off through January 31, 2027."));
    var error = el("p", "cart-error");
    error.hidden = true;
    error.setAttribute("role", "alert");
    var checkout = el("button", "btn btn-primary cart-checkout", "Proceed to Checkout");
    checkout.type = "button";

    foot.appendChild(sub);
    foot.appendChild(shipNote);
    foot.appendChild(promoNote);
    foot.appendChild(error);
    foot.appendChild(checkout);

    drawer.appendChild(head);
    drawer.appendChild(body);
    drawer.appendChild(live);
    drawer.appendChild(foot);
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    overlay.addEventListener("click", closeDrawer);
    close.addEventListener("click", closeDrawer);
    checkout.addEventListener("click", startCheckout);
    document.addEventListener("keydown", function (e) {
      if (drawer.hidden) return;
      if (e.key === "Escape") { closeDrawer(); return; }
      if (e.key === "Tab") trapFocus(e, drawer);
    });

    els.overlay = overlay;
    els.drawer = drawer;
    els.body = body;
    els.live = live;
    els.subVal = subVal;
    els.shipNote = shipNote;
    els.promoNote = promoNote;
    els.error = error;
    els.checkout = checkout;
    els.close = close;
  }

  function trapFocus(e, root) {
    var f = Array.prototype.filter.call(
      root.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])"),
      function (n) { return !n.disabled && n.offsetParent !== null; }
    );
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }

  function openDrawer(from) {
    if (!els.drawer) return;
    lastFocus = from || document.activeElement;
    render();
    els.overlay.hidden = false;
    els.drawer.hidden = false;
    document.body.classList.add("cart-open");
    if (els.toggle) els.toggle.setAttribute("aria-expanded", "true");
    // Close the mobile menu if it is open.
    var nav = document.getElementById("site-nav");
    var navToggle = document.querySelector(".nav-toggle");
    if (nav && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    }
    window.setTimeout(function () { els.close.focus(); }, 30);
  }

  function closeDrawer() {
    if (!els.drawer || els.drawer.hidden) return;
    els.drawer.hidden = true;
    els.overlay.hidden = true;
    document.body.classList.remove("cart-open");
    if (els.toggle) els.toggle.setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function announce(msg) {
    if (els.live) els.live.textContent = msg;
  }

  function render() {
    var count = countItems(cart);
    if (els.badge) {
      els.badge.textContent = count > 99 ? "99+" : String(count);
      els.badge.hidden = count === 0;
    }
    if (els.toggle) {
      els.toggle.setAttribute("aria-label", count === 0 ? "Cart, empty" : "Cart, " + count + (count === 1 ? " item" : " items"));
    }
    updateAddButtons();
    if (!els.drawer) return;

    var body = els.body;
    body.textContent = "";
    if (!cart.length) {
      var empty = el("div", "cart-empty");
      empty.appendChild(el("p", "", "Your cart is empty."));
      var links = el("p", "cart-empty-links");
      var a1 = el("a", "", "Browse the store");
      a1.href = "/store.html";
      var a2 = el("a", "", "Make a payment");
      a2.href = "/pay.html";
      links.appendChild(a1);
      links.appendChild(document.createTextNode(" or "));
      links.appendChild(a2);
      empty.appendChild(links);
      body.appendChild(empty);
    }

    var hasBooks = false;
    var hasTraining = false;
    cart.forEach(function (it) {
      var p = CATALOG[it.priceId];
      if (p.physical) hasBooks = true; else hasTraining = true;
      var row = el("div", "cart-item");
      row.setAttribute("data-price-id", it.priceId);

      var info = el("div", "cart-item-info");
      info.appendChild(el("p", "cart-item-title", p.name));
      info.appendChild(el("p", "cart-item-unit", money(p.price) + " each"));
      row.appendChild(info);

      var controls = el("div", "cart-item-controls");
      var qty = el("div", "cart-qty");
      var minus = el("button", "cart-qty-btn", "\u2212");
      minus.type = "button";
      minus.setAttribute("aria-label", "Decrease quantity of " + p.name);
      minus.disabled = it.quantity <= 1;
      minus.addEventListener("click", function () { changeQty(it.priceId, -1); });
      var val = el("span", "cart-qty-value", String(it.quantity));
      val.setAttribute("aria-label", "Quantity " + it.quantity);
      var plus = el("button", "cart-qty-btn", "+");
      plus.type = "button";
      plus.setAttribute("aria-label", "Increase quantity of " + p.name);
      plus.disabled = it.quantity >= p.maxQty;
      plus.addEventListener("click", function () { changeQty(it.priceId, 1); });
      qty.appendChild(minus);
      qty.appendChild(val);
      qty.appendChild(plus);
      controls.appendChild(qty);
      controls.appendChild(el("p", "cart-item-total", money(p.price * it.quantity)));
      var remove = el("button", "cart-remove", "Remove");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove " + p.name + " from cart");
      remove.addEventListener("click", function () { removeItem(it.priceId); });
      controls.appendChild(remove);
      row.appendChild(controls);
      body.appendChild(row);
    });

    els.subVal.textContent = money(subtotal(cart));
    els.shipNote.hidden = !hasBooks;
    els.promoNote.hidden = !hasTraining;
    els.checkout.disabled = !cart.length || busy;
  }

  function focusRow(priceId, selector) {
    if (!els.body) return;
    var row = els.body.querySelector('[data-price-id="' + priceId + '"]');
    var target = row && row.querySelector(selector);
    if (target && !target.disabled) target.focus();
    else if (els.close) els.close.focus();
  }

  function changeQty(priceId, delta) {
    var p = CATALOG[priceId];
    cart.forEach(function (it) {
      if (it.priceId !== priceId) return;
      it.quantity = Math.max(1, Math.min(p.maxQty, it.quantity + delta));
      announce(p.name + ", quantity " + it.quantity);
    });
    writeCart(cart);
    render();
    focusRow(priceId, delta < 0 ? ".cart-qty-btn:first-child" : ".cart-qty-btn:last-child");
  }

  function removeItem(priceId) {
    var name = CATALOG[priceId].name;
    cart = cart.filter(function (it) { return it.priceId !== priceId; });
    writeCart(cart);
    render();
    announce(name + " removed from cart");
    if (els.close) els.close.focus();
  }

  function addItem(priceId, btn) {
    if (!has(priceId)) return;
    var p = CATALOG[priceId];
    var found = null;
    cart.forEach(function (it) { if (it.priceId === priceId) found = it; });
    var msg;
    if (found) {
      if (found.quantity < p.maxQty) {
        found.quantity += 1;
        msg = p.name + " added to cart. Quantity " + found.quantity + ".";
      } else {
        msg = p.maxQty === 1 ? p.name + " is already in your cart." : "You can add up to " + p.maxQty + " of " + p.name + ".";
      }
    } else if (cart.length >= MAX_DISTINCT_ITEMS) {
      msg = "Your cart is full.";
    } else {
      cart.push({ priceId: priceId, quantity: 1 });
      msg = p.name + " added to cart.";
    }
    writeCart(cart);
    openDrawer(btn);
    announce(msg);
  }

  function updateAddButtons() {
    document.querySelectorAll("[data-add-to-cart]").forEach(function (btn) {
      var id = btn.getAttribute("data-add-to-cart");
      if (!has(id)) return;
      var p = CATALOG[id];
      var inCart = cart.some(function (it) { return it.priceId === id; });
      if (p.maxQty === 1 && inCart) {
        btn.textContent = "In Cart";
        btn.setAttribute("aria-label", p.name + " is in your cart. View cart");
      } else {
        btn.textContent = "Add to Cart";
      }
    });
  }

  function setError(msg) {
    if (!els.error) return;
    els.error.textContent = msg || "";
    els.error.hidden = !msg;
  }

  function startCheckout() {
    if (busy || !cart.length) return;
    busy = true;
    setError("");
    els.checkout.disabled = true;
    els.checkout.textContent = "Starting checkout...";
    els.checkout.setAttribute("aria-busy", "true");

    var payload = {
      items: cart.map(function (it) { return { priceId: it.priceId, quantity: it.quantity }; }),
      cancelUrl: window.location.origin + window.location.pathname + window.location.search
    };

    var done = function () {
      busy = false;
      els.checkout.textContent = "Proceed to Checkout";
      els.checkout.removeAttribute("aria-busy");
      els.checkout.disabled = !cart.length;
    };

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () { if (controller) controller.abort(); }, 20000);

    fetch(CHECKOUT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, data: data };
      });
    }).then(function (r) {
      window.clearTimeout(timer);
      var url = r.data && r.data.url;
      if (r.ok && typeof url === "string" && url.indexOf("https://checkout.stripe.com/") === 0) {
        window.location.assign(url);
        return;
      }
      done();
      setError((r.data && r.data.error) || "Could not start checkout. Please try again.");
    }).catch(function () {
      window.clearTimeout(timer);
      done();
      setError("Could not start checkout. Please check your connection and try again.");
    });
  }

  function init() {
    if (isThanksPage()) {
      clearCart();
      cart = [];
    }
    buildHeaderButton();
    if (els.toggle) buildDrawer();
    render();

    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("[data-add-to-cart]");
      if (!btn) return;
      e.preventDefault();
      addItem(btn.getAttribute("data-add-to-cart"), btn);
    });

    window.addEventListener("storage", function (e) {
      if (e.key !== STORAGE_KEY && e.key !== null) return;
      cart = isThanksPage() ? [] : readCart();
      render();
    });

    // Returning from Stripe with the Back button can restore this page from cache.
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      if (isThanksPage()) { clearCart(); cart = []; }
      else cart = readCart();
      busy = false;
      if (els.checkout) {
        els.checkout.textContent = "Proceed to Checkout";
        els.checkout.removeAttribute("aria-busy");
      }
      render();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
