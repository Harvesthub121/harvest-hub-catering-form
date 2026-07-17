/**
 * ============================================================================
 *  FORM LOGIC — you shouldn't need to edit this file.
 *  All editable business data lives in config.js.
 * ============================================================================
 */
(function () {
  "use strict";

  var CONFIG = window.CATERING_CONFIG;

  // --------------------------------------------------------------------
  // STATE
  // --------------------------------------------------------------------
  var state = {
    currentStep: 1,
    cart: {}, // { [productId]: { dropdownQty, customQty } }
    activePhotoIndex: {}, // { [productId]: index into that product's images[] }
    promo: { code: "", valid: false, label: "" },
    customer: {
      firstName: "", lastName: "", companyName: "",
      isOfficeEvent: true, designation: "", email: "",
    },
    delivery: { date: "", timeSlot: "" },
    paymentMethod: "", // "PayNow" or "Bank Transfer" -- self-reported by the customer
    submitting: false,
  };

  CONFIG.products.forEach(function (p) {
    state.cart[p.id] = { dropdownQty: 0, customQty: 0 };
    state.activePhotoIndex[p.id] = 0;
  });

  // --------------------------------------------------------------------
  // HELPERS
  // --------------------------------------------------------------------
  function formatMoney(n) {
    var rounded = Math.round((n + Number.EPSILON) * 100) / 100;
    return CONFIG.currencySymbol + rounded.toFixed(2);
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function getEffectiveQty(productId) {
    var entry = state.cart[productId];
    if (!entry) return 0;
    return entry.customQty > 0 ? entry.customQty : entry.dropdownQty;
  }

  function getCartLines() {
    return CONFIG.products
      .map(function (p) {
        var qty = getEffectiveQty(p.id);
        return { id: p.id, name: p.name, unitPrice: p.priceSGD, qty: qty, lineTotal: qty * p.priceSGD };
      })
      .filter(function (line) { return line.qty > 0; });
  }

  function getSubtotal() {
    return getCartLines().reduce(function (sum, l) { return sum + l.lineTotal; }, 0);
  }

  // Returns the currently-applied promo CODE's config object (the kind a
  // customer types in themselves), or null if none is applied / it's no
  // longer a recognized code.
  function getAppliedPromoCode() {
    if (!state.promo.valid) return null;
    return CONFIG.promoCodes[state.promo.label] || null;
  }

  // Generic helper shared by both the promo-code and storewide discounts:
  // given a discount rule ({type, value, minSpend}) and the live subtotal,
  // returns { discount, gap } -- gap is how much more SGD is needed before
  // the rule's minSpend is met (0 if there's no minSpend or it's already
  // met). Always computed fresh from the live subtotal, never cached, so
  // it stays correct if the customer goes back and changes their cart.
  function evaluateDiscountRule(rule, subtotal) {
    if (!rule) return { discount: 0, gap: 0 };
    var gap = rule.minSpend ? Math.max(0, rule.minSpend - subtotal) : 0;
    if (gap > 0) return { discount: 0, gap: gap };
    var discount = rule.type === "percent" ? subtotal * (rule.value / 100)
      : rule.type === "flat" ? Math.min(rule.value, subtotal)
      : 0;
    return { discount: discount, gap: 0 };
  }

  // How much more (SGD) the customer needs to add to the cart before the
  // currently-applied promo CODE's minSpend requirement is met.
  function getPromoCodeMinSpendGap(subtotal) {
    return evaluateDiscountRule(getAppliedPromoCode(), subtotal).gap;
  }

  function getPromoCodeDiscountAmount(subtotal) {
    return evaluateDiscountRule(getAppliedPromoCode(), subtotal).discount;
  }

  // The storewide discount (e.g. "FirstOrder$20off") needs no code -- it's
  // just config.js's storeWideDiscount, evaluated the same way.
  function getStoreWideDiscountAmount(subtotal) {
    return evaluateDiscountRule(CONFIG.storeWideDiscount, subtotal).discount;
  }

  function getStoreWideMinSpendGap(subtotal) {
    return evaluateDiscountRule(CONFIG.storeWideDiscount, subtotal).gap;
  }

  // A customer's promo code and the storewide discount never stack -- they
  // get whichever one is bigger. This is the single source of truth for
  // "how much discount applies right now", used everywhere (summary totals,
  // PayNow QR amount, order payload sent to the email).
  function getDiscountAmount(subtotal) {
    return Math.max(getPromoCodeDiscountAmount(subtotal), getStoreWideDiscountAmount(subtotal));
  }

  // Which discount is actually winning right now, for display purposes
  // (e.g. showing "Discount (FirstOrder$20off)" vs "Discount (FLAT30)").
  // Returns "" if neither is currently active.
  function getActiveDiscountLabel(subtotal) {
    var codeDiscount = getPromoCodeDiscountAmount(subtotal);
    var storeWideDiscount = getStoreWideDiscountAmount(subtotal);
    if (codeDiscount <= 0 && storeWideDiscount <= 0) return "";
    if (codeDiscount >= storeWideDiscount) return state.promo.label;
    return CONFIG.storeWideDiscount.label;
  }

  function getFinalTotal() {
    var subtotal = getSubtotal();
    return Math.max(0, subtotal - getDiscountAmount(subtotal));
  }

  // "Today" anchored to Asia/Singapore (UTC+8), regardless of the visitor's
  // own device timezone — important since this form is used by mobile
  // devices that could be set to any timezone. Singapore has no DST, so a
  // fixed +8h offset is always correct.
  //
  // Technique: shift the absolute instant forward by 8 hours, then read the
  // calendar date back out using the *UTC* getters (getUTCFullYear etc.).
  // Reading UTC fields off an already-shifted instant is what makes this
  // "the date in Singapore" rather than "the date in the visitor's own
  // timezone" — using the local getters here instead would silently
  // reintroduce the visitor's own offset and defeat the whole point.
  function getSingaporeToday() {
    var now = new Date();
    var sgMs = now.getTime() + 8 * 60 * 60000;
    var sg = new Date(sgMs);
    return new Date(sg.getUTCFullYear(), sg.getUTCMonth(), sg.getUTCDate());
  }

  function addDays(date, days) {
    var d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function toDateInputValue(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, "0");
    var d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  // dateStr is a "YYYY-MM-DD" string from the date input. Constructed with
  // the local Date(y,m,d) constructor (not parsed as an ISO datetime), so
  // the day-of-week comes out right regardless of the visitor's timezone.
  function isWeekend(dateStr) {
    var parts = dateStr.split("-").map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    var day = d.getDay(); // 0 = Sunday, 6 = Saturday
    return day === 0 || day === 6;
  }

  function isBlockedHoliday(dateStr) {
    return (CONFIG.blockedDeliveryDates || []).indexOf(dateStr) !== -1;
  }

  // Returns a human-readable reason the date can't be used, or "" if it's fine.
  function getDateBlockReason(dateStr) {
    if (!dateStr) return "";
    if (dateStr < dateInput.min) return "That date doesn't allow enough lead time.";
    if (isBlockedHoliday(dateStr)) return "That date is a public holiday — please choose a weekday.";
    if (isWeekend(dateStr)) return "That date is a weekend — please choose a weekday.";
    return "";
  }

  // --------------------------------------------------------------------
  // STEP NAVIGATION
  // --------------------------------------------------------------------
  function goToStep(stepNum) {
    state.currentStep = stepNum;
    document.querySelectorAll(".step").forEach(function (el) {
      el.classList.toggle("active", Number(el.dataset.step) === stepNum);
    });
    document.querySelectorAll(".stepper-item").forEach(function (el) {
      var idx = Number(el.dataset.stepIndex);
      el.classList.toggle("is-active", idx === stepNum);
      el.classList.toggle("is-complete", idx < stepNum);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (stepNum === 2) renderSummary();
    if (stepNum === 5) renderPayment();
  }

  // --------------------------------------------------------------------
  // STEP 1 — PRODUCT GRID
  // --------------------------------------------------------------------
  function renderProducts() {
    var grid = document.getElementById("product-grid");
    grid.innerHTML = "";

    var optionsHtml = "";
    for (var i = 0; i <= 10; i++) optionsHtml += '<option value="' + i + '">' + i + "</option>";

    CONFIG.products.forEach(function (p) {
      var card = document.createElement("div");
      card.className = "product-card";
      card.innerHTML =
        renderProductImageHtml(p) +
        '<div class="product-card-body">' +
          '<div class="product-card-name">' + escapeHtml(p.name) + "</div>" +
          '<div class="product-card-price">' + formatMoney(p.priceSGD) + " each</div>" +
          (p.description ? '<p class="product-description">' + escapeHtml(p.description) + "</p>" : "") +
          '<div class="product-card-controls">' +
            '<div class="qty-row">' +
              '<label for="qty-select-' + p.id + '">Qty</label>' +
              '<select class="qty-select" id="qty-select-' + p.id + '">' + optionsHtml + "</select>" +
            "</div>" +
            '<div class="qty-row">' +
              '<label for="custom-qty-' + p.id + '">Custom</label>' +
              '<input type="number" min="0" step="1" class="custom-qty-input" id="custom-qty-' + p.id + '" placeholder="e.g. 25" />' +
            "</div>" +
            '<p class="custom-qty-note" id="custom-note-' + p.id + '" hidden>Using custom quantity</p>' +
            '<p class="line-total" id="line-total-' + p.id + '">' + formatMoney(0) + "</p>" +
          "</div>" +
          renderNutritionHtml(p) +
        "</div>";
      grid.appendChild(card);
    });

    CONFIG.products.forEach(function (p) {
      var dropdown = document.getElementById("qty-select-" + p.id);
      var customInput = document.getElementById("custom-qty-" + p.id);

      dropdown.addEventListener("change", function () {
        state.cart[p.id].dropdownQty = Number(dropdown.value);
        refreshProductLine(p.id);
        refreshStep1Subtotal();
      });

      customInput.addEventListener("input", function () {
        var val = Math.max(0, Math.floor(Number(customInput.value) || 0));
        state.cart[p.id].customQty = val;
        refreshProductLine(p.id);
        refreshStep1Subtotal();
      });

      if (p.images && p.images.length > 1) {
        var dotButtons = document.querySelectorAll('.product-photo-dot[data-product-id="' + p.id + '"]');
        dotButtons.forEach(function (dot) {
          dot.addEventListener("click", function () {
            switchProductPhoto(p, Number(dot.dataset.photoIndex));
          });
        });

        // Swipe support: on a real phone, swiping the photo itself is a
        // more reliable/discoverable way to see additional photos than
        // precisely tapping a small dot. Dots remain as the visible
        // indicator + a working tap target either way.
        var imgWrap = document.getElementById("product-img-" + p.id).closest(".product-card-img-wrap");
        var touchStartX = null;
        imgWrap.addEventListener("touchstart", function (e) {
          touchStartX = e.changedTouches[0].clientX;
        }, { passive: true });
        imgWrap.addEventListener("touchend", function (e) {
          if (touchStartX === null) return;
          var deltaX = e.changedTouches[0].clientX - touchStartX;
          touchStartX = null;
          if (Math.abs(deltaX) < 40) return; // too small to count as a swipe
          var current = state.activePhotoIndex[p.id] || 0;
          switchProductPhoto(p, deltaX < 0 ? current + 1 : current - 1);
        }, { passive: true });
      }

      var nutritionToggle = document.querySelector('.nutrition-toggle[data-product-id="' + p.id + '"]');
      if (nutritionToggle) {
        nutritionToggle.addEventListener("click", function () {
          var panel = document.getElementById("nutrition-panel-" + p.id);
          var expanded = !panel.hidden;
          panel.hidden = expanded;
          nutritionToggle.setAttribute("aria-expanded", String(!expanded));
          nutritionToggle.classList.toggle("is-expanded", !expanded);
        });
      }
    });
  }

  // Single source of truth for "switch this product's card to photo N" --
  // used by both the dot buttons and swipe gestures, wrapping the index so
  // swiping past either end cycles around instead of doing nothing.
  function switchProductPhoto(p, index) {
    var images = p.images;
    if (!images || images.length < 2) return;
    index = ((index % images.length) + images.length) % images.length;
    state.activePhotoIndex[p.id] = index;
    document.getElementById("product-img-" + p.id).src = images[index];
    document.querySelectorAll('.product-photo-dot[data-product-id="' + p.id + '"]').forEach(function (d) {
      d.classList.toggle("is-active", Number(d.dataset.photoIndex) === index);
    });
  }

  // Builds the image + dot-indicator markup for one product card. Products
  // with a single photo just get a plain image; 2+ photos get small tap
  // dots so shoppers can flip through them (e.g. a food shot + the label).
  function renderProductImageHtml(p) {
    var images = p.images && p.images.length ? p.images : ["assets/products/no-image-placeholder.svg"];
    var dotsHtml = "";
    if (images.length > 1) {
      dotsHtml = '<div class="product-photo-dots">' +
        images.map(function (_, index) {
          var activeClass = index === 0 ? " is-active" : "";
          return '<button type="button" class="product-photo-dot' + activeClass + '" data-product-id="' + p.id + '" data-photo-index="' + index + '" aria-label="Show photo ' + (index + 1) + '"></button>';
        }).join("") +
        "</div>";
    }
    return '<div class="product-card-img-wrap">' +
      '<img id="product-img-' + p.id + '" src="' + images[0] + '" alt="' + escapeHtml(p.name) + '" loading="lazy" />' +
      dotsHtml +
      "</div>";
  }

  // Builds the collapsible "Nutrition & macros" section (macro pills +
  // allergens) for one product card. Returns "" if the product has
  // neither nutrition nor allergens configured, so older/simpler product
  // entries without this info still render a normal card with no gap.
  function renderNutritionHtml(p) {
    var hasNutrition = !!p.nutrition;
    var hasAllergens = p.allergens && p.allergens.length > 0;
    if (!hasNutrition && !hasAllergens) return "";

    var pillsHtml = "";
    if (hasNutrition) {
      var n = p.nutrition;
      var pills = [
        '<span class="macro-pill">' + n.kcal + " kcal</span>",
        '<span class="macro-pill macro-pill-protein">' + n.protein + "g protein</span>",
        '<span class="macro-pill">' + n.carbs + "g carbs</span>",
        '<span class="macro-pill">' + n.fat + "g fat</span>",
      ];
      if (typeof n.fibre === "number") pills.push('<span class="macro-pill">' + n.fibre + "g fibre</span>");
      pillsHtml = '<div class="macro-pills">' + pills.join("") + "</div>";
    }
    var allergensHtml = hasAllergens
      ? '<p class="allergens-line">Allergens: ' + escapeHtml(p.allergens.join(", ")) + "</p>"
      : "";

    return (
      '<button type="button" class="nutrition-toggle" data-product-id="' + p.id + '" aria-expanded="false">' +
        "<span>Nutrition &amp; macros</span>" +
        '<span class="nutrition-chevron">&#9662;</span>' +
      "</button>" +
      '<div class="nutrition-panel" id="nutrition-panel-' + p.id + '" hidden>' +
        pillsHtml +
        allergensHtml +
      "</div>"
    );
  }

  function refreshProductLine(productId) {
    var product = CONFIG.products.find(function (p) { return p.id === productId; });
    var entry = state.cart[productId];
    var qty = getEffectiveQty(productId);
    var dropdown = document.getElementById("qty-select-" + productId);
    var note = document.getElementById("custom-note-" + productId);
    var lineTotalEl = document.getElementById("line-total-" + productId);
    var usingCustom = entry.customQty > 0;

    dropdown.disabled = usingCustom;
    note.hidden = !usingCustom;
    lineTotalEl.textContent = qty > 0
      ? qty + " x " + formatMoney(product.priceSGD) + " = " + formatMoney(qty * product.priceSGD)
      : formatMoney(0);
  }

  function refreshStep1Subtotal() {
    var subtotal = getSubtotal();
    document.getElementById("step1-subtotal").textContent = formatMoney(subtotal);
    renderStoreWideBanner("storewide-banner-step1", subtotal);
  }

  document.getElementById("step1-next").addEventListener("click", function () {
    var errorEl = document.getElementById("step1-error");
    if (getSubtotal() <= 0) {
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;
    goToStep(2);
  });

  // --------------------------------------------------------------------
  // STEP 2 — SUMMARY & PROMO
  // --------------------------------------------------------------------
  function renderSummary() {
    var linesContainer = document.getElementById("summary-lines");
    linesContainer.innerHTML = getCartLines().map(function (l) {
      return '<div class="summary-line">' +
        "<div><div class=\"summary-line-name\">" + escapeHtml(l.name) + "</div>" +
        '<div class="summary-line-meta">' + l.qty + " x " + formatMoney(l.unitPrice) + "</div></div>" +
        '<div class="summary-line-total">' + formatMoney(l.lineTotal) + "</div>" +
      "</div>";
    }).join("");

    updateTotalsUI();
  }

  // Shared by Step 1 (marketing banner, shown while building the cart) and
  // Step 2 (checkout summary) -- renders the storewide discount's status
  // into whichever element id is passed in, or hides/clears it if there's
  // no storeWideDiscount configured at all.
  function renderStoreWideBanner(elementId, subtotal) {
    var el = document.getElementById(elementId);
    if (!el) return;
    var rule = CONFIG.storeWideDiscount;
    if (!rule) { el.hidden = true; return; }

    var result = evaluateDiscountRule(rule, subtotal);
    el.hidden = false;
    if (result.gap > 0) {
      el.textContent = "Spend " + formatMoney(result.gap) + " more to unlock " + rule.label + "!";
      el.classList.remove("storewide-banner-active");
    } else {
      el.textContent = "🎉 " + rule.label + " applied automatically — you're saving " + formatMoney(result.discount) + "!";
      el.classList.add("storewide-banner-active");
    }
  }

  function updateTotalsUI() {
    var subtotal = getSubtotal();
    var discount = getDiscountAmount(subtotal);
    var final = getFinalTotal();
    var codeGap = getPromoCodeMinSpendGap(subtotal);
    var codeDiscount = getPromoCodeDiscountAmount(subtotal);
    var storeWideDiscount = getStoreWideDiscountAmount(subtotal);
    var activeLabel = getActiveDiscountLabel(subtotal);

    document.getElementById("summary-subtotal").textContent = formatMoney(subtotal);
    document.getElementById("summary-final-total").textContent = formatMoney(final);
    renderStoreWideBanner("storewide-banner-step2", subtotal);

    var discountRow = document.getElementById("discount-row");
    var successEl = document.getElementById("promo-success");

    if (discount > 0) {
      discountRow.hidden = false;
      document.getElementById("discount-label").textContent = "Discount (" + activeLabel + ")";
      document.getElementById("discount-amount").textContent = "-" + formatMoney(discount);
    } else {
      discountRow.hidden = true;
    }

    // Messaging tied to the promo code input specifically (separate from
    // the storewide banner above, which always shows regardless of
    // whether a code was ever typed in).
    if (!state.promo.valid) {
      successEl.hidden = true;
    } else if (codeGap > 0) {
      // Recognized code, but the cart doesn't meet its minimum spend yet.
      // Recomputed fresh every time totals render, so this stays correct
      // even if the customer goes back and changes their cart -- and it
      // applies automatically the moment they cross the threshold,
      // without needing to re-enter the code.
      var code = getAppliedPromoCode();
      successEl.textContent = "Code \"" + state.promo.label + "\" needs a minimum order of " + formatMoney(code.minSpend) +
        " — add " + formatMoney(codeGap) + " more to use it. It'll apply automatically once you do.";
      successEl.hidden = false;
    } else if (codeDiscount > 0 && codeDiscount < storeWideDiscount) {
      // Code is valid and active, but the automatic storewide discount is
      // currently bigger, so that's what's actually being used instead.
      successEl.textContent = "Code \"" + state.promo.label + "\" is valid, but " + CONFIG.storeWideDiscount.label +
        " gives you a bigger discount right now, so that's what's applied.";
      successEl.hidden = false;
    } else if (codeDiscount > 0) {
      successEl.textContent = "Code \"" + state.promo.label + "\" applied — you saved " + formatMoney(codeDiscount) + ".";
      successEl.hidden = false;
    } else {
      successEl.textContent = "Code \"" + state.promo.label + "\" applied.";
      successEl.hidden = false;
    }
  }

  document.getElementById("promo-apply-btn").addEventListener("click", function () {
    var input = document.getElementById("promo-input");
    var errorEl = document.getElementById("promo-error");
    var successEl = document.getElementById("promo-success");
    var raw = input.value.trim();

    errorEl.hidden = true;
    successEl.hidden = true;

    if (!raw) {
      state.promo = { code: "", valid: false, label: "" };
      updateTotalsUI();
      return;
    }

    var key = raw.toUpperCase();
    var found = CONFIG.promoCodes[key];

    if (!found) {
      state.promo = { code: raw, valid: false, label: "" };
      errorEl.textContent = "That promo code isn't valid. You can still continue without it.";
      errorEl.hidden = false;
      updateTotalsUI();
      return;
    }

    state.promo = { code: raw, valid: true, label: key };
    updateTotalsUI(); // shows either the "applied, you saved $X" or the "needs $X more" message
  });

  document.getElementById("step2-back").addEventListener("click", function () { goToStep(1); });
  document.getElementById("step2-next").addEventListener("click", function () { goToStep(3); });

  // --------------------------------------------------------------------
  // STEP 3 — CUSTOMER DETAILS
  // --------------------------------------------------------------------
  var officeToggle = document.getElementById("office-event-toggle");
  var designationField = document.getElementById("designation-field");

  function refreshDesignationVisibility() {
    state.customer.isOfficeEvent = officeToggle.checked;
    // Per spec: the toggle "reveals" the Designation field. When off, it's
    // hidden entirely (and therefore not required); when on (the default),
    // it's shown and required.
    designationField.hidden = !state.customer.isOfficeEvent;
    if (!state.customer.isOfficeEvent) {
      document.getElementById("designation").classList.remove("has-error");
      document.getElementById("designation-error").hidden = true;
    }
  }

  officeToggle.addEventListener("change", refreshDesignationVisibility);

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function setFieldError(inputId, errorId, hasError) {
    document.getElementById(inputId).classList.toggle("has-error", hasError);
    document.getElementById(errorId).hidden = !hasError;
  }

  function validateStep3() {
    var valid = true;
    var firstName = document.getElementById("first-name").value.trim();
    var lastName = document.getElementById("last-name").value.trim();
    var designation = document.getElementById("designation").value.trim();
    var email = document.getElementById("email").value.trim();

    setFieldError("first-name", "first-name-error", !firstName);
    if (!firstName) valid = false;

    setFieldError("last-name", "last-name-error", !lastName);
    if (!lastName) valid = false;

    if (state.customer.isOfficeEvent) {
      setFieldError("designation", "designation-error", !designation);
      if (!designation) valid = false;
    }

    var emailValid = email && validateEmail(email);
    setFieldError("email", "email-error", !emailValid);
    if (!emailValid) valid = false;

    if (valid) {
      state.customer.firstName = firstName;
      state.customer.lastName = lastName;
      state.customer.companyName = document.getElementById("company-name").value.trim();
      state.customer.designation = designation;
      state.customer.email = email;
    }

    return valid;
  }

  document.getElementById("step3-back").addEventListener("click", function () { goToStep(2); });
  document.getElementById("step3-next").addEventListener("click", function () {
    if (validateStep3()) goToStep(4);
  });

  // --------------------------------------------------------------------
  // STEP 4 — DELIVERY DATE & TIME
  // --------------------------------------------------------------------
  var dateInput = document.getElementById("delivery-date");
  var selectedTimeSlot = "";

  function initDeliveryStep() {
    var today = getSingaporeToday();
    var minDate = addDays(today, CONFIG.leadTimeDays);
    dateInput.min = toDateInputValue(minDate);

    document.getElementById("lead-time-note").textContent = CONFIG.leadTimeNote;
    document.getElementById("weekend-holiday-note").textContent = CONFIG.weekendHolidayNote || "";

    // Immediate feedback the moment a weekend/holiday/too-soon date is
    // picked, rather than waiting until "Continue" is clicked.
    dateInput.addEventListener("change", function () {
      var reason = getDateBlockReason(dateInput.value);
      var dateErrorEl = document.getElementById("date-error");
      if (reason) {
        dateErrorEl.textContent = reason;
        dateErrorEl.hidden = false;
        dateInput.classList.add("has-error");
      } else {
        dateErrorEl.hidden = true;
        dateInput.classList.remove("has-error");
      }
    });

    var slotGrid = document.getElementById("time-slot-grid");
    slotGrid.innerHTML = CONFIG.timeSlots.map(function (slot) {
      return '<button type="button" class="time-slot-btn" data-slot="' + escapeHtml(slot) + '">' + escapeHtml(slot) + "</button>";
    }).join("");

    slotGrid.querySelectorAll(".time-slot-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedTimeSlot = btn.dataset.slot;
        slotGrid.querySelectorAll(".time-slot-btn").forEach(function (b) { b.classList.remove("is-selected"); });
        btn.classList.add("is-selected");
        document.getElementById("time-slot-error").hidden = true;
      });
    });
  }

  function validateStep4() {
    var valid = true;
    var dateVal = dateInput.value;
    var dateErrorEl = document.getElementById("date-error");
    var blockReason = dateVal ? getDateBlockReason(dateVal) : "Please select a delivery date.";

    if (!dateVal || blockReason) {
      dateErrorEl.textContent = blockReason;
      dateErrorEl.hidden = false;
      dateInput.classList.add("has-error");
      valid = false;
    } else {
      dateErrorEl.hidden = true;
      dateInput.classList.remove("has-error");
    }

    var slotErrorEl = document.getElementById("time-slot-error");
    if (!selectedTimeSlot) {
      slotErrorEl.hidden = false;
      valid = false;
    } else {
      slotErrorEl.hidden = true;
    }

    if (valid) {
      state.delivery.date = dateVal;
      state.delivery.timeSlot = selectedTimeSlot;
    }

    return valid;
  }

  document.getElementById("step4-back").addEventListener("click", function () { goToStep(3); });
  document.getElementById("step4-next").addEventListener("click", function () {
    if (validateStep4()) goToStep(5);
  });

  // --------------------------------------------------------------------
  // STEP 5 — PAYMENT (PayNow dynamic QR + Bank Transfer, side by side)
  // --------------------------------------------------------------------

  // ---- PayNow SGQR/EMVCo payload builder (client-side, exact amount) ----
  // Follows the same official EMVCo/SGQR PayNow payload format used for
  // the static fallback QR (assets/paynow-qr.png), just with Point of
  // Initiation = 12 (dynamic/one-time) and the exact order amount baked
  // in, instead of 11 (static/reusable) with an editable amount.
  //
  // This exact encoder + the vendored vendor/qrcode.js renderer were
  // tested end-to-end before shipping: built payloads for 18 different
  // order amounts ($6 to $9,999.99), rendered each one, and decoded every
  // rendered image back with an unrelated library (OpenCV) to confirm an
  // exact match. That testing is *why* cellSize=14 is used below and not
  // smaller -- cellSize 8, 10, and 12 all rendered technically-valid QR
  // codes that nonetheless failed to decode reliably for some amounts
  // (same module count, different bit pattern); 14 passed 18/18.
  function crc16CcittFalse(str) {
    var crc = 0xffff;
    for (var i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (var b = 0; b < 8; b++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc & 0xffff;
  }

  function payNowTlv(tag, value) {
    var len = String(value.length);
    if (len.length < 2) len = "0" + len;
    return tag + len + value;
  }

  function buildDynamicPayNowPayload(amount) {
    var amountStr = amount.toFixed(2);
    var merchantAccountInfo =
      payNowTlv("00", "SG.PAYNOW") +
      payNowTlv("01", "2") +                // proxy type: 2 = UEN
      payNowTlv("02", CONFIG.payNowUen) +
      payNowTlv("03", "0");                 // editable = 0 (fixed amount baked in)

    var body =
      payNowTlv("00", "01") +               // Payload Format Indicator
      payNowTlv("01", "12") +               // Point of Initiation: 12 = dynamic/one-time
      payNowTlv("26", merchantAccountInfo) +
      payNowTlv("52", "0000") +
      payNowTlv("53", "702") +              // Currency: 702 = SGD
      payNowTlv("54", amountStr) +          // Transaction Amount -- the whole point
      payNowTlv("58", "SG") +
      payNowTlv("59", CONFIG.businessName.substring(0, 25)) +
      payNowTlv("60", "Singapore");

    var withoutCrc = body + "6304";
    var crcHex = crc16CcittFalse(withoutCrc).toString(16).toUpperCase();
    while (crcHex.length < 4) crcHex = "0" + crcHex;
    return withoutCrc + crcHex;
  }

  function renderFallbackPayNowImage() {
    var container = document.getElementById("paynow-qr-container");
    container.innerHTML = '<img src="' + CONFIG.payNowQrFallbackImage + '" alt="PayNow QR code" />';
    var note = document.getElementById("paynow-instructions");
    if (note) note.textContent = "Scan with your banking app, then type in the amount above manually.";
  }

  function renderDynamicPayNowQr(amount) {
    var container = document.getElementById("paynow-qr-container");
    container.innerHTML = "";
    try {
      if (typeof qrcode !== "function") throw new Error("qrcode library not loaded");
      var payload = buildDynamicPayNowPayload(amount);
      var qr = qrcode(0, "M"); // typeNumber 0 = auto-select smallest size that fits
      qr.addData(payload);
      qr.make();
      // cellSize=14, margin=4 -- verified reliable across 18 test amounts;
      // see the comment above this section for what was actually tested.
      container.innerHTML = qr.createImgTag(14, 4, "PayNow QR code for " + formatMoney(amount));
    } catch (err) {
      console.warn("Dynamic PayNow QR generation failed, falling back to static any-amount QR image:", err);
      renderFallbackPayNowImage();
    }
  }

  function renderBankTransferDetails() {
    var container = document.getElementById("bank-transfer-details");
    var bt = CONFIG.bankTransfer;
    if (!bt) { container.innerHTML = ""; return; }
    container.innerHTML =
      '<div class="bank-transfer-row"><span class="bank-transfer-row-label">Bank</span><span class="bank-transfer-row-value">' + escapeHtml(bt.bankName) + "</span></div>" +
      '<div class="bank-transfer-row"><span class="bank-transfer-row-label">Account Number</span><span class="bank-transfer-row-value">' + escapeHtml(bt.accountNumber) + "</span></div>" +
      '<div class="bank-transfer-row"><span class="bank-transfer-row-label">Account Name</span><span class="bank-transfer-row-value">' + escapeHtml(bt.accountName) + "</span></div>";
  }

  function initPaymentStep() {
    var radios = document.querySelectorAll('input[name="payment-method"]');
    radios.forEach(function (radio) {
      radio.addEventListener("change", function () {
        state.paymentMethod = radio.value;
        radios.forEach(function (r) {
          var pill = r.closest(".radio-pill");
          if (pill) pill.classList.toggle("is-selected", r.checked);
        });
        document.getElementById("payment-method-error").hidden = true;
      });
    });
  }

  function renderPayment() {
    var finalTotal = getFinalTotal();
    document.getElementById("paynow-final-total").textContent = formatMoney(finalTotal);

    var methodsWrap = document.getElementById("payment-methods-wrap");
    var noPaymentMsg = document.getElementById("no-payment-message");
    var btn = document.getElementById("payment-made-btn");

    if (finalTotal <= 0) {
      // Fully discounted order -- nothing to pay, so skip straight to a
      // simple confirm rather than showing a QR/bank transfer for $0.
      methodsWrap.hidden = true;
      noPaymentMsg.hidden = false;
      btn.textContent = "Confirm Order";
    } else {
      methodsWrap.hidden = false;
      noPaymentMsg.hidden = true;
      btn.textContent = "Payment is made";
      renderDynamicPayNowQr(finalTotal);
      renderBankTransferDetails();
    }
  }

  document.getElementById("step5-back").addEventListener("click", function () { goToStep(4); });

  document.getElementById("payment-made-btn").addEventListener("click", function () {
    if (state.submitting) return;

    var finalTotal = getFinalTotal();
    if (finalTotal > 0 && !state.paymentMethod) {
      document.getElementById("payment-method-error").hidden = false;
      return;
    }

    state.submitting = true;
    var btn = document.getElementById("payment-made-btn");
    var statusEl = document.getElementById("payment-status");
    btn.disabled = true;
    btn.textContent = "Confirming...";
    statusEl.hidden = false;
    statusEl.textContent = "Notifying our team...";

    submitOrder()
      .catch(function (err) {
        // Notification failures are logged for the business owner to check
        // (Netlify function logs) but never block the customer from reaching
        // the confirmation screen once they've asserted payment is made.
        console.warn("Order notification email failed to send:", err);
      })
      .then(function () {
        goToStep(6);
      });
  });

  // Builds the human-readable order summary sent as the email body. Kept
  // as one multi-line "message" field (rather than many separate fields)
  // so it reads cleanly in a normal inbox without any extra formatting.
  function buildOrderEmailMessage() {
    var subtotal = getSubtotal();
    var discount = getDiscountAmount(subtotal);
    var finalTotal = getFinalTotal();
    var activeLabel = getActiveDiscountLabel(subtotal);
    var itemsText = getCartLines().map(function (l) {
      return "  " + l.qty + " x " + l.name + " @ " + formatMoney(l.unitPrice) + " = " + formatMoney(l.lineTotal);
    }).join("\n");

    var parts = [];
    parts.push("NEW CATERING ORDER — " + CONFIG.businessName);
    parts.push("");
    parts.push("Customer: " + state.customer.firstName + " " + state.customer.lastName);
    parts.push("Company: " + (state.customer.companyName || "—"));
    parts.push("Designation: " + (state.customer.isOfficeEvent === false ? "(not an office event order)" : (state.customer.designation || "—")));
    parts.push("Email: " + state.customer.email);
    parts.push("");
    parts.push("Items:");
    parts.push(itemsText);
    parts.push("");
    parts.push("Subtotal: " + formatMoney(subtotal));
    parts.push(discount > 0 ? "Discount (" + activeLabel + "): -" + formatMoney(discount) : "No discount applied");
    parts.push("Final Total: " + formatMoney(finalTotal));
    parts.push("");
    parts.push("Delivery Date: " + state.delivery.date);
    parts.push("Delivery Time: " + state.delivery.timeSlot);
    parts.push("");
    if (finalTotal > 0) {
      parts.push("Payment Method: " + state.paymentMethod);
      parts.push("⚠️ Please check for the incoming payment before preparing this order.");
    } else {
      parts.push("Payment: not required (order total is S$0.00 after discount)");
    }
    parts.push("");
    parts.push("Submitted: " + new Date().toString());
    return parts.join("\n");
  }

  // Web3Forms (web3forms.com) is designed to be called straight from the
  // browser -- see config.js's comment on web3FormsAccessKey for why that
  // key is safe to ship in client-side code. Their API requires
  // Content-Type: application/json specifically (a form-encoded body
  // triggers a CORS error per their own troubleshooting docs).
  function buildWeb3FormsPayload() {
    var finalTotal = getFinalTotal();
    return {
      access_key: CONFIG.web3FormsAccessKey,
      subject: "New order — " + state.customer.firstName + " " + state.customer.lastName + " (" + formatMoney(finalTotal) + ")",
      email: state.customer.email, // sets the notification email's reply-to address
      message: buildOrderEmailMessage(),
    };
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, timeoutMs);
      var merged = Object.assign({}, options, { signal: controller.signal });

      fetch(url, merged)
        .then(function (res) { clearTimeout(timer); resolve(res); })
        .catch(function (err) { clearTimeout(timer); reject(err); });
    });
  }

  // Sends the order notification once, with a single retry on failure
  // (covers transient network blips). Callers should proceed to the
  // confirmation step regardless of outcome — see the catch() in the
  // payment-made click handler.
  function submitOrder() {
    var body = JSON.stringify(buildWeb3FormsPayload());

    function attempt() {
      return fetchWithTimeout("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body,
      }, 8000).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || !data.success) {
            throw new Error("Web3Forms submission failed: " + (data.message || res.status));
          }
          return data;
        });
      });
    }

    return attempt().catch(function () { return attempt(); });
  }

  // --------------------------------------------------------------------
  // STEP 6 — CONFIRMATION / DOWNLOADABLE RECEIPT / RESET
  // --------------------------------------------------------------------

  // Builds a one-page PDF receipt entirely client-side (vendor/jspdf) from
  // whatever is currently in `state` -- no server round-trip, so it's
  // available immediately once payment is confirmed. Column positions
  // were tested against a worst-case 10-line-item order (this menu's max)
  // to confirm everything fits on one A4 page with room to spare.
  function generateReceiptPdf() {
    var jsPDFCtor = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDFCtor) throw new Error("PDF library (vendor/jspdf) did not load");

    var subtotal = getSubtotal();
    var discount = getDiscountAmount(subtotal);
    var finalTotal = getFinalTotal();
    var activeLabel = getActiveDiscountLabel(subtotal);
    var lines = getCartLines();

    var doc = new jsPDFCtor({ unit: "pt", format: "a4" });
    var pageWidth = doc.internal.pageSize.getWidth();
    var marginX = 40;
    var rightEdge = pageWidth - marginX;
    var y = 50;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text(CONFIG.businessName, marginX, y);
    y += 20;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(120, 120, 120);
    doc.text("Order Receipt", marginX, y);
    doc.setTextColor(0, 0, 0);
    y += 12;

    doc.setDrawColor(210, 210, 210);
    doc.line(marginX, y, rightEdge, y);
    y += 22;

    doc.setFontSize(10);
    doc.text("Receipt date: " + new Date().toLocaleString("en-SG"), marginX, y); y += 15;
    doc.text("Customer: " + state.customer.firstName + " " + state.customer.lastName, marginX, y); y += 15;
    if (state.customer.companyName) {
      doc.text("Company: " + state.customer.companyName, marginX, y);
      y += 15;
    }
    doc.text("Email: " + state.customer.email, marginX, y); y += 15;
    doc.text("Delivery: " + state.delivery.date + " at " + state.delivery.timeSlot, marginX, y);
    y += 22;

    var qtyX = marginX + 320, priceX = marginX + 400, totalX = rightEdge;
    doc.setFont("helvetica", "bold");
    doc.text("Item", marginX, y);
    doc.text("Qty", qtyX, y, { align: "right" });
    doc.text("Unit Price", priceX, y, { align: "right" });
    doc.text("Line Total", totalX, y, { align: "right" });
    y += 6;
    doc.line(marginX, y, rightEdge, y);
    y += 16;

    doc.setFont("helvetica", "normal");
    lines.forEach(function (l) {
      doc.text(l.name, marginX, y, { maxWidth: 260 });
      doc.text(String(l.qty), qtyX, y, { align: "right" });
      doc.text(formatMoney(l.unitPrice), priceX, y, { align: "right" });
      doc.text(formatMoney(l.lineTotal), totalX, y, { align: "right" });
      y += 18;
    });

    y += 4;
    doc.line(marginX, y, rightEdge, y);
    y += 20;

    doc.text("Subtotal:", priceX, y, { align: "right" });
    doc.text(formatMoney(subtotal), totalX, y, { align: "right" });
    y += 16;
    if (discount > 0) {
      doc.text("Discount (" + activeLabel + "):", priceX, y, { align: "right" });
      doc.text("-" + formatMoney(discount), totalX, y, { align: "right" });
      y += 16;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Final Total:", priceX, y, { align: "right" });
    doc.text(formatMoney(finalTotal), totalX, y, { align: "right" });
    y += 26;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Payment method: " + (finalTotal > 0 ? state.paymentMethod : "No payment required"), marginX, y);
    y += 26;

    doc.setTextColor(140, 140, 140);
    doc.text("Thank you for your order!", marginX, y);

    return doc;
  }

  document.getElementById("download-receipt-btn").addEventListener("click", function () {
    var statusEl = document.getElementById("receipt-status");
    try {
      var doc = generateReceiptPdf();
      var safeName = CONFIG.businessName.replace(/[^a-z0-9]+/gi, "-");
      var safeDate = state.delivery.date || new Date().toISOString().slice(0, 10);
      doc.save(safeName + "-Receipt-" + safeDate + ".pdf");
      statusEl.hidden = true;
    } catch (err) {
      console.warn("Receipt generation failed:", err);
      statusEl.textContent = "Sorry, the receipt couldn't be generated on this device. Please take a screenshot of this page instead, or contact us for a copy.";
      statusEl.hidden = false;
    }
  });

  document.getElementById("start-new-order-btn").addEventListener("click", function () {
    window.location.reload();
  });

  // --------------------------------------------------------------------
  // INIT
  // --------------------------------------------------------------------
  function init() {
    document.title = CONFIG.businessName + " — Order Catering";
    document.getElementById("business-name").textContent = CONFIG.businessName;
    document.getElementById("business-name-footer").textContent = "© " + new Date().getFullYear() + " " + CONFIG.businessName;
    if (CONFIG.logoImage) {
      var logoEl = document.getElementById("business-logo");
      logoEl.src = CONFIG.logoImage;
      logoEl.alt = CONFIG.businessName + " logo";
    }
    renderProducts();
    refreshStep1Subtotal();
    initDeliveryStep();
    initPaymentStep();
    refreshDesignationVisibility();
    goToStep(1);
  }

  init();
})();
