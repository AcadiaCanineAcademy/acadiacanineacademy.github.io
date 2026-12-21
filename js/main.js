(function () {
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  var TO = "acadiacanineacademy@gmail.com";
  var form = document.querySelector("#contact-form");

  function val(sel) {
    var el = form.querySelector(sel);
    return el && el.value ? el.value.trim() : "";
  }

  // Old training and home-visit links used contact.html?program=...
  // Only redirect from the Contact page. Running this on intake.html would loop.
  if (form && window.URLSearchParams) {
    var params = new URLSearchParams(window.location.search);
    var wanted = (params.get("program") || "").toLowerCase();
    var intakePrograms = {
      "home-visit": "home-visit",
      "home visit": "home-visit",
      "home visit (in-home session)": "home-visit",
      "rehab": "rehab",
      "board and train": "board-and-train",
      "puppy foundation": "puppy-foundation",
      "puppy foundations": "puppy-foundation",
      "functional obedience": "functional-obedience",
      "advanced obedience": "advanced-obedience",
      "free consultation": "consultation",
      "day training": "day-training"
    };
    if (wanted && intakePrograms[wanted] && !params.get("product")) {
      window.location.replace("intake.html?program=" + encodeURIComponent(intakePrograms[wanted]));
      return;
    }
  }

  var msgBox = document.querySelector("#message");
  if (msgBox && window.URLSearchParams) {
    var product = new URLSearchParams(window.location.search).get("product");
    if (product && !msgBox.value) {
      msgBox.value = "I'd like to order: " + product.slice(0, 120) + "\n\nMy dog: ";
    }
    var topic = document.querySelector("#topic");
    var program = new URLSearchParams(window.location.search).get("program");
    if (topic && program && program.toLowerCase() === "breeding") {
      topic.value = "Future Maso Mastiff litters";
    }
    if (topic && product) {
      topic.value = "E-Collar Technologies order";
    }
  }

  function errorId(key) { return "err-" + key; }
  function setHidden(el, hidden) {
    if (!el) { return; }
    if (hidden) { el.setAttribute("hidden", ""); } else { el.removeAttribute("hidden"); }
  }
  function showError(anchorRow, key, text, focusEl) {
    var id = errorId(key);
    var p = document.getElementById(id);
    if (!p) {
      p = document.createElement("p");
      p.className = "field-error";
      p.id = id;
      anchorRow.appendChild(p);
    }
    p.textContent = text;
    if (focusEl && focusEl.setAttribute) {
      focusEl.setAttribute("aria-invalid", "true");
      var d = focusEl.getAttribute("aria-describedby") || "";
      if (d.indexOf(id) === -1) { focusEl.setAttribute("aria-describedby", (d + " " + id).trim()); }
    }
  }
  function clearErrors() {
    if (!form) { return; }
    form.querySelectorAll(".field-error").forEach(function (p) { p.parentNode.removeChild(p); });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    form.querySelectorAll(".form-row.has-error").forEach(function (r) { r.classList.remove("has-error"); });
    var st = form.querySelector("#form-status");
    if (st) { st.textContent = ""; setHidden(st, true); }
  }
  function validate() {
    clearErrors();
    var first = null;
    var count = 0;
    function fail(row, key, text, el) {
      row.classList.add("has-error");
      showError(row, key, text, el);
      if (!first) { first = el; }
      count++;
    }
    form.querySelectorAll("input[required], select[required], textarea[required]").forEach(function (el) {
      if (el.matches(":disabled") || el.type === "radio" || el.type === "checkbox" || el.name === "website") { return; }
      var row = el.closest(".form-row");
      var v = el.value.trim();
      if (!v) {
        fail(row, el.id, el.getAttribute("data-req") || "Please fill out this field.", el);
      } else if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        fail(row, el.id, "Please enter a valid email address, like name@example.com.", el);
      }
    });
    if (count) {
      var st = form.querySelector("#form-status");
      if (st) {
        st.textContent = count === 1 ? "One thing still needs your attention. It is highlighted below." : count + " things still need your attention. They are highlighted below.";
        setHidden(st, false);
      }
      if (first && first.focus) { first.focus(); }
      return false;
    }
    return true;
  }

  if (form) {
    form.setAttribute("novalidate", "");
    form.addEventListener("input", function (e) {
      var row = e.target.closest && e.target.closest(".form-row.has-error");
      if (row) {
        row.classList.remove("has-error");
        row.querySelectorAll(".field-error").forEach(function (p) { p.parentNode.removeChild(p); });
        row.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
      }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var honey = form.querySelector("#website");
      if (honey && honey.value) { return; }
      if (!validate()) { return; }
      var name = val("#name");
      var topic = val("#topic") || "General inquiry";
      var body = [
        "Name: " + name,
        "Email: " + val("#email"),
        "Phone: " + (val("#phone") || "(not provided)"),
        "Topic: " + topic,
        "",
        "Message:",
        val("#message")
      ].join("\n");
      var subject = (topic === "E-Collar Technologies order" ? "E-Collar Technologies order from " : "Website inquiry from ") + name;
      var mailto = "mailto:" + TO +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      form.setAttribute("data-last-mailto", mailto);
      window.location.href = mailto;
    });
  }
})();
