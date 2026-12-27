(function () {
  var form = document.querySelector("#intake-form");
  if (!form) { return; }

  var MAX_PHOTO = 5 * 1024 * 1024;
  var programSelect = document.querySelector("#program");
  var nextField = document.querySelector("#intake-next");
  var subjectField = document.querySelector("#intake-subject");

  function setHidden(el, hidden) {
    if (!el) { return; }
    if (hidden) { el.setAttribute("hidden", ""); } else { el.removeAttribute("hidden"); }
  }
  function picked(name) {
    var out = [];
    form.querySelectorAll('input[name="' + name + '"]:checked').forEach(function (el) {
      out.push(el.value);
    });
    return out;
  }
  function val(sel) {
    var el = form.querySelector(sel);
    return el && el.value ? el.value.trim() : "";
  }

  if (nextField) {
    nextField.value = new URL("intake-thanks.html", window.location.href).href;
  }

  if (programSelect && window.URLSearchParams) {
    var wanted = new URLSearchParams(window.location.search).get("program");
    if (wanted) {
      var w = wanted.toLowerCase().replace(/\+/g, " ");
      Array.prototype.forEach.call(programSelect.options, function (opt) {
        var slug = (opt.getAttribute("data-slug") || "").toLowerCase();
        var value = opt.value.toLowerCase();
        if (value === w || slug === w || value.replace(/\s+/g, "-") === w) {
          programSelect.value = opt.value;
        }
      });
      if (w === "puppy foundation" || w === "puppy foundations") {
        programSelect.value = "Puppy Foundations";
      }
      if (w === "board and train" || w === "board%20and%20train") {
        programSelect.value = "Board and Train";
      }
      if (w === "functional obedience") { programSelect.value = "Functional Obedience"; }
      if (w === "advanced obedience") { programSelect.value = "Advanced Obedience"; }
      if (w === "rehab") { programSelect.value = "Rehab"; }
      if (w === "home-visit" || w === "home visit" || w === "home visit (in-home session)") {
        programSelect.value = "Home Visit";
      }
      if (w === "free consultation" || w === "consultation") {
        programSelect.value = "Free Consultation";
      }
    }
  }

  function syncPhone() {
    var pref = picked("Preferred contact method")[0] || "";
    var phone = form.querySelector("#phone");
    var needPhone = pref === "Phone" || pref === "Text";
    if (phone) { phone.required = needPhone; }
    setHidden(form.querySelector("#phone-optional"), needPhone);
    setHidden(form.querySelector("#phone-required"), !needPhone);
  }

  function syncBite() {
    var row = form.querySelector("#bite-details-row");
    var box = form.querySelector("#bite-details");
    var yes = picked("Bite history")[0] === "Yes";
    setHidden(row, !yes);
    if (box) { box.disabled = !yes; }
  }

  function errorId(key) { return "err-" + key; }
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
    form.querySelectorAll(".field-error").forEach(function (p) { p.parentNode.removeChild(p); });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    form.querySelectorAll(".form-row.has-error").forEach(function (r) { r.classList.remove("has-error"); });
    var st = form.querySelector("#form-status");
    if (st) { st.textContent = ""; setHidden(st, true); }
  }
  function photoProblem(input) {
    if (!input || !input.files || !input.files.length) { return ""; }
    var file = input.files[0];
    var type = (file.type || "").toLowerCase();
    var name = (file.name || "").toLowerCase();
    var okType = type.indexOf("image/") === 0 || /\.(jpe?g|png|gif|webp|heic|heif)$/.test(name);
    if (!okType) { return "Please choose a photo file, such as a JPG or PNG."; }
    if (file.size > MAX_PHOTO) { return "Please choose a photo under 5 MB."; }
    return "";
  }
  function validate() {
    clearErrors();
    var first = null;
    var count = 0;
    function fail(row, key, text, el) {
      if (row) { row.classList.add("has-error"); }
      showError(row || form, key, text, el);
      if (!first) { first = el; }
      count++;
    }
    form.querySelectorAll("input[required], select[required], textarea[required]").forEach(function (el) {
      if (el.matches(":disabled") || el.type === "radio" || el.type === "checkbox") { return; }
      var row = el.closest(".form-row");
      var v = el.value.trim();
      if (!v) {
        fail(row, el.id, el.getAttribute("data-req") || "Please fill out this field.", el);
      } else if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        fail(row, el.id, "Please enter a valid email address, like name@example.com.", el);
      }
    });
    var phone = form.querySelector("#phone");
    if (phone && phone.required && phone.value.replace(/\D/g, "").length < 7 && !(phone.closest(".form-row") && phone.closest(".form-row").classList.contains("has-error"))) {
      fail(phone.closest(".form-row"), "phone", phone.getAttribute("data-req") || "Please add a phone number so we can reach you.", phone);
    }
    ["#dog-photo", "#dog-photo-2"].forEach(function (sel) {
      var input = form.querySelector(sel);
      var problem = photoProblem(input);
      if (problem) { fail(input.closest(".form-row"), input.id, problem, input); }
    });
    var photo1 = form.querySelector("#dog-photo");
    var photo2 = form.querySelector("#dog-photo-2");
    var total = 0;
    if (photo1 && photo1.files[0]) { total += photo1.files[0].size; }
    if (photo2 && photo2.files[0]) { total += photo2.files[0].size; }
    if (total > MAX_PHOTO) {
      fail(photo2.closest(".form-row"), "photo-total", "Please keep the photos together under 5 MB.", photo2);
    }
    var media = form.querySelectorAll('input[name="Photo and video permission"]');
    if (media.length && !picked("Photo and video permission").length) {
      fail(media[0].closest(".form-row"), "photo-video-permission", "Please choose Yes or No for photo, video and certificate permission.", media[0]);
    }
    if (count) {
      var st = form.querySelector("#form-status");
      if (st) {
        st.textContent = count === 1 ? "One thing still needs your attention. It is highlighted below." : count + " things still need your attention. They are highlighted below.";
        setHidden(st, false);
      }
      // Focus the first missing field in page order (the permission radios are checked after the other fields).
      var badRows = form.querySelectorAll(".form-row.has-error");
      if (badRows.length) {
        var top = badRows[0].querySelector("[aria-invalid='true']");
        if (top) { first = top; }
      }
      if (first && first.focus) {
        try { first.focus({ preventScroll: true }); } catch (err) { first.focus(); }
        var target = first.closest(".form-row") || first;
        if (target.scrollIntoView) {
          target.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      }
      return false;
    }
    return true;
  }

  form.setAttribute("novalidate", "");
  form.querySelectorAll('input[name="Preferred contact method"]').forEach(function (r) {
    r.addEventListener("change", syncPhone);
  });
  form.querySelectorAll('input[name="Bite history"]').forEach(function (r) {
    r.addEventListener("change", syncBite);
  });
  form.querySelectorAll('input[name="Current equipment"]').forEach(function (cb) {
    cb.addEventListener("change", function () {
      if (!cb.checked) { return; }
      form.querySelectorAll('input[name="Current equipment"]').forEach(function (o) {
        if (o !== cb && (cb.value === "None" || o.value === "None")) { o.checked = false; }
      });
    });
  });
  form.addEventListener("input", function (e) {
    var row = e.target.closest && e.target.closest(".form-row.has-error");
    if (row) {
      row.classList.remove("has-error");
      row.querySelectorAll(".field-error").forEach(function (p) { p.parentNode.removeChild(p); });
      row.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    }
  });
  form.addEventListener("change", function (e) {
    if (e.target && (e.target.type === "radio" || e.target.type === "checkbox" || e.target.tagName === "SELECT" || e.target.type === "file")) {
      var row = e.target.closest(".form-row.has-error");
      if (row) {
        row.classList.remove("has-error");
        row.querySelectorAll(".field-error").forEach(function (p) { p.parentNode.removeChild(p); });
        row.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
      }
    }
  });
  syncPhone();
  syncBite();

  form.addEventListener("submit", function (e) {
    if (!validate()) {
      e.preventDefault();
      return;
    }
    if (subjectField) {
      var dog = val("#dog-name") || "dog";
      var owner = (val("#first-name") + " " + val("#last-name")).trim();
      var program = programSelect ? programSelect.value : "Training";
      subjectField.value = "Intake: " + program + " for " + dog + " (" + owner + ")";
    }
  });
})();
