(function () {
  const config = window.SHOWROOM_CONFIG;
  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    step: 1,
    maxReached: 1,
    scopeId: null,
    sqft: 180,
    cabinetId: null,
    addonIds: [],
    calculating: false,
    shouldAnimateEstimate: false,
    activeSegment: null,
    previewModal: null,
    lead: { firstName: "", email: "", phone: "", notes: "" },
    fieldErrors: {},
    formStatus: "idle",
    formError: ""
  };

  let calcTimer = null;
  let priceFrame = null;

  const ICONS = {
    spark:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 13.5 8 18.3 9.5 13.5 11 12 15.8 10.5 11 5.7 9.5 10.5 8Z"/><path d="M18 14.2l.55 1.7 1.75.55-1.75.55L18 18.7l-.55-1.7-1.75-.55 1.75-.55Z"/></svg>',
    cabinets:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7" height="16" rx="1"/><rect x="13.5" y="4" width="7" height="16" rx="1"/><path d="M8.2 12h.1M15.2 12h.1"/></svg>',
    diamond:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 19.2 9.6 12 20.8 4.8 9.6Z"/><path d="M4.8 9.6h14.4"/><path d="M8.2 9.6 12 20.8 15.8 9.6"/></svg>',
    stock:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="1.2"/><path d="M12 3.5v17M9.2 12h.1M14.8 12h.1"/></svg>',
    semi:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7" height="16" rx="1"/><rect x="13.5" y="4" width="7" height="16" rx="1"/><path d="M3.5 9.5h7M13.5 9.5h7"/></svg>',
    custom:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20.5V9.5A8 8 0 0 1 12 4a8 8 0 0 1 8 5.5v11"/><path d="M4 20.5h16M12 8.5v12"/></svg>',
    layout:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.8V20h11V9.8"/></svg>',
    wall:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V5h6M14 5h6v15"/><path d="M4 20h16M10 12h4M12 10v4"/></svg>',
    plumbing:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h6M10 4.5V10a4 4 0 0 0 4 4h.5"/><circle cx="16.8" cy="17.2" r="2.3"/></svg>',
    appliances:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="6.5" rx="1"/><rect x="4" y="13" width="7" height="7.5" rx="1"/><rect x="13" y="13" width="7" height="7.5" rx="1"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 9.2 17 19 7.5"/></svg>',
    zoom:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M11 8v6M8 11h6"/></svg>'
  };

  function init() {
    if (!config || !config.company || !config.pricing) {
      document.getElementById("stage").innerHTML =
        '<p class="config-error">Add a complete showroom config in config.js to run this calculator.</p>';
      return;
    }

    state.sqft = config.pricing.size.defaultSqft;
    applyBrand();
    bind();
    render();
  }

  function applyBrand() {
    const root = document.documentElement;
    root.style.setProperty("--navy", config.theme.navy);
    root.style.setProperty("--gold", config.theme.gold);
    document.title = config.company.name + " · Instant Kitchen Budget";

    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute(
        "content",
        "Instant kitchen remodel ballpark for " +
          config.company.name +
          " in " +
          config.company.location +
          "."
      );
    }

    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", config.theme.navy);

    document.getElementById("banner").textContent = config.company.banner;
    document.getElementById("location").textContent = config.company.location;
    document.getElementById("company-name").textContent = config.company.name;
    document.getElementById("lede").textContent = config.company.lede;
    document.getElementById("footer").textContent =
      config.company.name +
      " · " +
      config.company.owners +
      " · " +
      config.company.location +
      " · " +
      config.company.footerNote;
  }

  function bind() {
    const page = document.querySelector(".page");
    page.addEventListener("click", onClick);
    page.addEventListener("input", onInput);
    page.addEventListener("submit", onSubmit);
    page.addEventListener("keydown", onKeyDown);
    page.addEventListener("mouseover", onHover);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.previewModal) {
        closePreview();
      }
    });
  }

  function onKeyDown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest("[data-choice][role='button']");
    if (!card || event.target.closest("[data-preview]")) return;
    event.preventDefault();
    selectChoice(card.dataset.choice, card.dataset.id);
  }

  function onHover(event) {
    if (state.step !== 5 || state.calculating) return;
    const seg = event.target.closest("[data-seg-id]");
    if (!seg) return;
    highlightSegment(seg.dataset.segId);
  }

  function onClick(event) {
    const previewTrigger = event.target.closest("[data-preview]");
    if (previewTrigger) {
      event.stopPropagation();
      openPreview(previewTrigger.dataset.previewGroup, previewTrigger.dataset.preview);
      return;
    }

    const seg = event.target.closest("[data-seg-id]");
    if (seg && state.step === 5 && !state.calculating) {
      highlightSegment(seg.dataset.segId);
      return;
    }

    const goto = event.target.closest("[data-goto]");
    if (goto) {
      const step = Number(goto.dataset.goto);
      if (step <= state.maxReached && step !== state.step) go(step);
      return;
    }

    const choice = event.target.closest("[data-choice]");
    if (choice) {
      selectChoice(choice.dataset.choice, choice.dataset.id);
      return;
    }

    const preset = event.target.closest("[data-preset]");
    if (preset) {
      state.sqft = Number(preset.dataset.sqft);
      clearFormSuccess();
      render();
      return;
    }

    const action = event.target.closest("[data-action]");
    if (!action) return;

    if (action.dataset.action === "next" && canContinue()) {
      state.maxReached = Math.max(state.maxReached, state.step + 1);
      go(state.step + 1);
    } else if (action.dataset.action === "back" && state.step > 1) {
      go(state.step - 1);
    } else if (action.dataset.action === "reset") {
      resetAll();
    }
  }

  function selectChoice(group, id) {
    if (group === "scope") state.scopeId = id;
    if (group === "cabinet") state.cabinetId = id;
    if (group === "addon") {
      toggleAddon(id);
      return;
    }
    clearFormSuccess();
    render();
  }

  function onInput(event) {
    const slider = event.target.closest("#sqft-slider");
    if (slider) {
      state.sqft = Number(slider.value);
      clearFormSuccess();
      paintSize();
      return;
    }

    const field = event.target.dataset.field;
    if (!field) return;
    state.lead[field] = event.target.value;
    if (state.fieldErrors[field]) {
      delete state.fieldErrors[field];
      event.target.classList.remove("is-invalid");
      event.target.removeAttribute("aria-invalid");
      const note = document.getElementById("error-" + field);
      if (note) note.remove();
    }
  }

  function onSubmit(event) {
    if (event.target.id !== "lead-form") return;
    event.preventDefault();
    submitLead();
  }

  function go(step) {
    clearTimeout(calcTimer);
    cancelAnimationFrame(priceFrame);
    state.step = step;
    state.activeSegment = null;

    if (step === 5 && !reducedMotion) {
      state.calculating = true;
      state.shouldAnimateEstimate = true;
      render({ scroll: true });
      calcTimer = setTimeout(function () {
        state.calculating = false;
        render({ scroll: false });
      }, 820);
      return;
    }

    state.calculating = false;
    state.shouldAnimateEstimate = step === 5;
    render({ scroll: true });
  }

  function resetAll() {
    clearTimeout(calcTimer);
    cancelAnimationFrame(priceFrame);
    state.step = 1;
    state.maxReached = 1;
    state.scopeId = null;
    state.sqft = config.pricing.size.defaultSqft;
    state.cabinetId = null;
    state.addonIds = [];
    state.calculating = false;
    state.shouldAnimateEstimate = false;
    state.activeSegment = null;
    state.lead = { firstName: "", email: "", phone: "", notes: "" };
    state.fieldErrors = {};
    state.formStatus = "idle";
    state.formError = "";
    render({ scroll: true });
  }

  function toggleAddon(id) {
    const addon = findById(config.pricing.addons, id);
    if (!addon) return;

    const selected = state.addonIds.indexOf(id) !== -1;
    if (selected) {
      state.addonIds = state.addonIds.filter(function (item) {
        return item !== id;
      });
    } else {
      const blocked = addon.exclusiveWith || [];
      state.addonIds = state.addonIds.filter(function (item) {
        return blocked.indexOf(item) === -1;
      });
      state.addonIds.push(id);
    }
    clearFormSuccess();
    render();
  }

  function clearFormSuccess() {
    if (state.formStatus === "success") {
      state.formStatus = "idle";
      state.formError = "";
    }
  }

  function canContinue() {
    if (state.step === 1) return Boolean(state.scopeId);
    if (state.step === 3) return Boolean(state.cabinetId);
    return state.step < 5;
  }

  function render(options) {
    const scroll = Boolean(options && options.scroll);
    renderProgress();
    document.getElementById("stage").innerHTML = '<div class="stage-enter">' + renderStep() + "</div>";

    if (state.step === 5 && !state.calculating) {
      const estimate = calculateEstimate();
      if (estimate) {
        if (state.shouldAnimateEstimate) {
          state.shouldAnimateEstimate = false;
          animateEstimate(estimate);
        } else {
          paintEstimateStatic(estimate);
        }
      }
    }

    if (scroll) {
      const title = document.getElementById("step-title");
      if (title) title.focus({ preventScroll: true });
      document.getElementById("stage").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function renderProgress() {
    const steps = config.steps;
    const progress = ((state.step - 1) / (steps.length - 1)) * 100;
    const items = steps
      .map(function (step, index) {
        const number = index + 1;
        const locked = number > state.maxReached;
        const classes = ["progress-step"];
        if (number === state.step) classes.push("is-current");
        else if (number < state.step || number <= state.maxReached) classes.push("is-complete");
        return (
          '<button type="button" class="' +
          classes.join(" ") +
          '" data-goto="' +
          number +
          '"' +
          (locked ? " disabled" : "") +
          (number === state.step ? ' aria-current="step"' : "") +
          ' aria-label="' +
          esc(step.title) +
          '">' +
          '<span class="dot">' +
          number +
          '</span><span class="label">' +
          esc(step.short) +
          "</span></button>"
        );
      })
      .join("");

    const nav = document.getElementById("progress");
    nav.style.setProperty("--progress", String(progress));
    nav.innerHTML = items;
  }

  function renderStep() {
    if (state.step === 5 && state.calculating) {
      return (
        '<div class="calc-loader">' +
        '<span class="calc-loader-badge">Building Ballpark</span>' +
        "<h3>Calculating your " +
        esc(config.company.location) +
        " estimate…</h3>" +
        "<p>Weighting cabinetry, surfaces, labor, and layout allowances.</p>" +
        '<div class="calc-track"><div class="calc-fill"></div></div>' +
        "</div>"
      );
    }

    const step = config.steps[state.step - 1];
    let body = "";
    if (state.step === 1) body = renderScope();
    else if (state.step === 2) body = renderSize();
    else if (state.step === 3) body = renderCabinetry();
    else if (state.step === 4) body = renderLayout();
    else body = renderEstimate();

    return (
      '<p class="panel-kicker">Step ' +
      state.step +
      " of " +
      config.steps.length +
      "</p>" +
      '<h2 id="step-title" tabindex="-1"' +
      (state.step === 5 ? ' aria-describedby="estimate-price"' : "") +
      ">" +
      esc(step.title) +
      "</h2>" +
      '<p class="panel-copy">' +
      esc(step.copy) +
      "</p>" +
      body +
      renderNav()
    );
  }

  function renderScope() {
    return (
      '<div class="choice-grid">' +
      config.pricing.scopes.map(renderChoiceCard("scope", state.scopeId)).join("") +
      "</div>" +
      '<p class="gallery-note">Tip: Tap "View look" on any card to inspect a full showroom example photo.</p>'
    );
  }

  function renderCabinetry() {
    return (
      '<div class="choice-grid">' +
      config.pricing.cabinetry.map(renderChoiceCard("cabinet", state.cabinetId)).join("") +
      "</div>" +
      '<p class="gallery-note">Example visuals shown — easily customizable with real showroom project photos.</p>'
    );
  }

  function renderChoiceCard(group, selectedId) {
    return function (item) {
      const selected = item.id === selectedId;
      const badge = selected ? "Selected" : item.tag || "Example";
      return (
        '<div class="choice' +
        (selected ? " is-selected" : "") +
        '" role="button" tabindex="0" data-choice="' +
        group +
        '" data-id="' +
        esc(item.id) +
        '" aria-pressed="' +
        (selected ? "true" : "false") +
        '">' +
        '<div class="choice-media">' +
        (item.image
          ? '<img src="' +
            esc(item.image) +
            '" alt="' +
            esc(item.title) +
            '" loading="lazy" onerror="this.parentElement.classList.add(\'is-fallback\')" />'
          : "") +
        '<div class="choice-fallback-icon">' +
        icon(item.icon) +
        "</div>" +
        '<span class="choice-tag">' +
        esc(badge) +
        "</span>" +
        '<button type="button" class="choice-zoom" data-preview="' +
        esc(item.id) +
        '" data-preview-group="' +
        group +
        '" aria-label="Preview ' +
        esc(item.title) +
        '">' +
        icon("zoom") +
        "View look</button>" +
        "</div>" +
        '<div class="choice-body">' +
        '<div class="choice-head"><span class="choice-icon">' +
        icon(item.icon) +
        '</span><span class="choice-title">' +
        esc(item.title) +
        "</span></div>" +
        '<span class="choice-detail">' +
        esc(item.detail) +
        "</span></div></div>"
      );
    };
  }

  function renderSize() {
    const size = config.pricing.size;
    const fill = ((state.sqft - size.min) / (size.max - size.min)) * 100;
    const presets = size.presets
      .map(function (preset) {
        const selected = preset.sqft === state.sqft;
        return (
          '<button type="button" class="preset' +
          (selected ? " is-selected" : "") +
          '" data-preset="' +
          esc(preset.id) +
          '" data-sqft="' +
          preset.sqft +
          '" aria-pressed="' +
          (selected ? "true" : "false") +
          '"><span class="preset-label">' +
          esc(preset.label) +
          '</span><span class="preset-hint">' +
          esc(preset.hint) +
          " · " +
          preset.sqft +
          " " +
          esc(size.unit) +
          "</span></button>"
        );
      })
      .join("");

    return (
      '<div class="size-block"><p class="size-readout" id="sqft-readout">' +
      state.sqft +
      "<span>" +
      esc(size.unit) +
      '</span></p><input id="sqft-slider" class="sqft-slider" type="range" min="' +
      size.min +
      '" max="' +
      size.max +
      '" step="' +
      size.step +
      '" value="' +
      state.sqft +
      '" style="--fill:' +
      fill +
      '%" aria-label="Kitchen size in ' +
      esc(size.unit) +
      '" aria-valuemin="' +
      size.min +
      '" aria-valuemax="' +
      size.max +
      '" aria-valuenow="' +
      state.sqft +
      '" aria-valuetext="' +
      state.sqft +
      " " +
      esc(size.unit) +
      '" /><div class="slider-scale"><span>' +
      size.min +
      " sq ft</span><span>" +
      size.max +
      ' sq ft</span></div><div class="presets">' +
      presets +
      "</div></div>"
    );
  }

  function paintSize() {
    const size = config.pricing.size;
    const readout = document.getElementById("sqft-readout");
    const slider = document.getElementById("sqft-slider");
    if (!readout || !slider) return;

    readout.firstChild.nodeValue = String(state.sqft);
    const fill = ((state.sqft - size.min) / (size.max - size.min)) * 100;
    slider.style.setProperty("--fill", fill + "%");
    slider.setAttribute("aria-valuenow", String(state.sqft));
    slider.setAttribute("aria-valuetext", state.sqft + " " + size.unit);

    document.querySelectorAll("[data-preset]").forEach(function (button) {
      const selected = Number(button.dataset.sqft) === state.sqft;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  }

  function renderLayout() {
    const rows = config.pricing.addons
      .map(function (addon) {
        const selected = state.addonIds.indexOf(addon.id) !== -1;
        return (
          '<button type="button" class="toggle' +
          (selected ? " is-selected" : "") +
          '" data-choice="addon" data-id="' +
          esc(addon.id) +
          '" aria-pressed="' +
          (selected ? "true" : "false") +
          '"><span class="toggle-icon">' +
          icon(addon.icon) +
          '</span><span><span class="toggle-title">' +
          esc(addon.title) +
          '</span><span class="toggle-detail">' +
          esc(addon.detail) +
          '</span></span><span class="switch" aria-hidden="true"></span></button>'
        );
      })
      .join("");
    return '<div class="toggle-list">' + rows + "</div>";
  }

  function renderEstimate() {
    const estimate = calculateEstimate();
    if (!estimate) {
      return '<p class="panel-copy">Choose a scope and a finish level, then the range will appear here.</p>';
    }

    const chips = estimate.chips
      .map(function (chip) {
        return "<li>" + esc(chip) + "</li>";
      })
      .join("");

    const segments = estimate.lines
      .map(function (line) {
        return (
          '<button type="button" class="split-seg" data-seg="' +
          esc(line.id) +
          '" data-seg-id="' +
          esc(line.id) +
          '" data-target-width="' +
          line.percent +
          '%" aria-label="' +
          esc(line.label + ": " + line.percent + "%") +
          '"></button>'
        );
      })
      .join("");

    const legend = estimate.lines
      .map(function (line) {
        return (
          '<button type="button" class="legend-item" data-seg-id="' +
          esc(line.id) +
          '"><span class="legend-dot" data-seg="' +
          esc(line.id) +
          '"></span>' +
          esc(line.label) +
          " (" +
          line.percent +
          "%)</button>"
        );
      })
      .join("");

    const lines = estimate.lines
      .map(function (line) {
        return (
          '<li data-seg-id="' +
          esc(line.id) +
          '"><div class="breakdown-top"><span>' +
          esc(line.label) +
          '</span><span class="pct">' +
          line.percent +
          '%</span></div><div class="breakdown-money">' +
          esc(formatRange(line.low, line.high)) +
          '</div><div class="bar" style="--w:' +
          line.percent +
          '%"><span></span></div></li>'
        );
      })
      .join("");

    return (
      '<div class="estimate-hero"><p class="price" id="estimate-price">' +
      esc(state.shouldAnimateEstimate ? formatRange(0, 0) : estimate.rangeLabel) +
      '</p><div class="timeline"><span class="timeline-label">Estimated timeline</span><strong>' +
      esc(estimate.timelineLabel) +
      "</strong></div></div>" +
      '<ul class="chips">' +
      chips +
      "</ul>" +
      '<p class="disclaimer">' +
      esc(config.disclaimer) +
      "</p>" +
      '<div class="split-graph-card">' +
      '<div class="split-graph-head">' +
      '<span class="split-graph-title">Interactive Budget Allocation</span>' +
      '<span class="split-callout" id="split-callout">Hover or tap any segment to inspect</span>' +
      "</div>" +
      '<div class="split-track" id="split-track">' +
      segments +
      "</div>" +
      '<div class="split-legend">' +
      legend +
      "</div></div>" +
      '<ul class="breakdown">' +
      lines +
      "</ul>" +
      renderLead(estimate)
    );
  }

  function animateEstimate(estimate) {
    const priceEl = document.getElementById("estimate-price");
    if (reducedMotion || !priceEl) {
      paintEstimateStatic(estimate);
      return;
    }

    // 1. Roll the ballpark price smoothly from $0 up to the real estimate
    const duration = 850;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const curLow = roundTo(estimate.low * eased, 100);
      const curHigh = roundTo(estimate.high * eased, 100);
      priceEl.textContent = progress < 1 ? formatRange(curLow, curHigh) : estimate.rangeLabel;
      if (progress < 1) {
        priceFrame = requestAnimationFrame(tick);
      }
    }
    priceFrame = requestAnimationFrame(tick);

    // 2. Grow the stacked budget graph segments smoothly right in front of the user
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.querySelectorAll(".split-seg").forEach(function (seg) {
          seg.style.width = seg.dataset.targetWidth;
        });
        document.querySelectorAll(".bar").forEach(function (bar, index) {
          setTimeout(function () {
            bar.classList.add("is-grown");
          }, index * 110);
        });
      });
    });
  }

  function paintEstimateStatic(estimate) {
    const priceEl = document.getElementById("estimate-price");
    if (priceEl) priceEl.textContent = estimate.rangeLabel;
    document.querySelectorAll(".split-seg").forEach(function (seg) {
      seg.style.width = seg.dataset.targetWidth;
    });
    document.querySelectorAll(".bar").forEach(function (bar) {
      bar.classList.add("is-grown");
    });
    if (state.activeSegment) highlightSegment(state.activeSegment);
  }

  function highlightSegment(segId) {
    const estimate = calculateEstimate();
    if (!estimate) return;
    const line = findById(estimate.lines, segId);
    if (!line) return;

    state.activeSegment = segId;
    const track = document.getElementById("split-track");
    if (track) track.classList.add("has-active");

    document.querySelectorAll("[data-seg-id]").forEach(function (el) {
      el.classList.toggle("is-active", el.dataset.segId === segId);
    });

    const callout = document.getElementById("split-callout");
    if (callout) {
      callout.textContent =
        line.label + " · " + line.percent + "% (" + formatRange(line.low, line.high) + ")";
    }
  }

  /* Photo Preview Modal */
  function openPreview(group, id) {
    const list = group === "scope" ? config.pricing.scopes : config.pricing.cabinetry;
    const item = findById(list, id);
    if (!item) return;
    state.previewModal = { group: group, item: item };

    const existing = document.getElementById("preview-backdrop");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "preview-backdrop";
    backdrop.className = "preview-backdrop";
    backdrop.innerHTML =
      '<div class="preview-modal" role="dialog" aria-modal="true" aria-label="' +
      esc(item.title) +
      '">' +
      '<div class="preview-modal-media">' +
      '<img src="' +
      esc(item.image) +
      '" alt="' +
      esc(item.title) +
      '" />' +
      '<button type="button" class="preview-close" id="preview-close" aria-label="Close preview">&times;</button>' +
      "</div>" +
      '<div class="preview-modal-body">' +
      "<h3>" +
      esc(item.title) +
      "</h3>" +
      "<p>" +
      esc(item.imageCaption || item.detail) +
      "</p>" +
      '<div class="preview-modal-actions">' +
      '<span class="preview-swap-hint">Swappable with real ' +
      esc(config.company.name) +
      " portfolio photos</span>" +
      '<button type="button" class="btn btn-primary" id="preview-select">Select this option</button>' +
      "</div></div></div>";

    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop || event.target.id === "preview-close") {
        closePreview();
      } else if (event.target.id === "preview-select") {
        selectChoice(group, id);
        closePreview();
      }
    });

    document.body.appendChild(backdrop);
  }

  function closePreview() {
    state.previewModal = null;
    const existing = document.getElementById("preview-backdrop");
    if (existing) existing.remove();
  }

  function renderLead(estimate) {
    const heading = fillOwners(config.lead.heading);
    const body = fillOwners(config.lead.body);

    if (state.formStatus === "success") {
      return (
        '<section class="lead-card" id="form-status" tabindex="-1"><div class="success-mark">' +
        icon("check") +
        "</div><h3>" +
        esc(fillOwners(config.lead.successHeading)) +
        '</h3><p class="lead-body">' +
        esc(fillOwners(config.lead.successBody)) +
        "</p></section>"
      );
    }

    const loading = state.formStatus === "loading";
    const alert = state.formError
      ? '<p class="form-alert" id="form-status" tabindex="-1">' + esc(state.formError) + "</p>"
      : "";

    return (
      '<section class="lead-card"><h3>' +
      esc(heading) +
      '</h3><p class="lead-body">' +
      esc(body) +
      '</p><form id="lead-form" novalidate><div class="form-grid">' +
      field("firstName", "First name", "text", true, "given-name") +
      field("email", "Email", "email", true, "email") +
      field("phone", "Phone number (optional)", "tel", false, "tel") +
      field("notes", "Notes (optional)", "textarea", false, "off") +
      "</div>" +
      alert +
      '<div class="form-actions"><button type="submit" class="btn btn-primary"' +
      (loading ? " disabled" : "") +
      ">" +
      (loading ? '<span class="spinner" aria-hidden="true"></span>' : "") +
      esc(loading ? config.lead.sendingLabel : config.lead.submitLabel) +
      '</button><p class="privacy">Your details go straight to the showroom.</p></div></form></section>'
    );
  }

  function field(name, label, type, required, autocomplete) {
    const value = state.lead[name] || "";
    const invalid = Boolean(state.fieldErrors[name]);
    const wide = name === "phone" || name === "notes" ? " field-wide" : "";
    const requiredMark = required ? " *" : "";
    const control =
      type === "textarea"
        ? '<textarea id="field-' +
          name +
          '" name="' +
          name +
          '" data-field="' +
          name +
          '" autocomplete="' +
          autocomplete +
          '" maxlength="1000" placeholder="Timing, must-keep pieces, or anything the showroom should know."' +
          (invalid ? ' class="is-invalid" aria-invalid="true"' : "") +
          (state.formStatus === "loading" ? " disabled" : "") +
          ">" +
          esc(value) +
          "</textarea>"
        : '<input id="field-' +
          name +
          '" name="' +
          name +
          '" data-field="' +
          name +
          '" type="' +
          type +
          '" autocomplete="' +
          autocomplete +
          '" maxlength="' +
          (name === "phone" ? "20" : "120") +
          '" value="' +
          esc(value) +
          '"' +
          (required ? " required" : "") +
          (invalid ? ' class="is-invalid" aria-invalid="true"' : "") +
          (state.formStatus === "loading" ? " disabled" : "") +
          " />";

    const error = invalid
      ? '<p class="field-error" id="error-' + name + '">' + esc(state.fieldErrors[name]) + "</p>"
      : "";

    return (
      '<label class="field' +
      wide +
      '" for="field-' +
      name +
      '"><span>' +
      esc(label + requiredMark) +
      "</span>" +
      control +
      error +
      "</label>"
    );
  }

  function renderNav() {
    const onEstimate = state.step === 5;
    const enabled = canContinue();
    const backLabel = onEstimate ? "Edit selections" : "Back";
    const nextLabel = state.step === 4 ? "See my estimate" : "Continue";
    let hint = "";
    if (state.step === 1 && !enabled) hint = "Select a project scope to continue.";
    if (state.step === 3 && !enabled) hint = "Select a cabinetry and countertop level to continue.";

    const back =
      state.step > 1
        ? '<button type="button" class="btn btn-ghost" data-action="back">' + backLabel + "</button>"
        : "";
    const next = onEstimate
      ? '<button type="button" class="btn btn-ghost" data-action="reset">Start over</button>'
      : '<button type="button" class="btn btn-primary" data-action="next"' +
        (enabled ? "" : " disabled") +
        ">" +
        nextLabel +
        "</button>";

    return (
      '<div class="nav">' +
      back +
      next +
      "</div>" +
      (hint ? '<p class="nav-hint">' + esc(hint) + "</p>" : "")
    );
  }

  function calculateEstimate() {
    const pricing = config.pricing;
    const scope = findById(pricing.scopes, state.scopeId);
    const cabinet = findById(pricing.cabinetry, state.cabinetId);
    if (!scope || !cabinet) return null;

    let low = state.sqft * (scope.rateLow + cabinet.addLow);
    let high = state.sqft * (scope.rateHigh + cabinet.addHigh);
    let weeksLow = scope.weeksLow;
    let weeksHigh = scope.weeksHigh;

    const addons = pricing.addons.filter(function (addon) {
      return state.addonIds.indexOf(addon.id) !== -1;
    });

    addons.forEach(function (addon) {
      const scale =
        addon.scopeScale && addon.scopeScale[scope.id] != null ? addon.scopeScale[scope.id] : 1;
      low += addon.low * scale;
      high += addon.high * scale;
      weeksLow += addon.weeksLow || 0;
      weeksHigh += addon.weeksHigh || 0;
    });

    low = roundTo(low, pricing.roundTo);
    high = roundTo(high, pricing.roundTo);
    if (high < low) high = low;

    const shift = addons.some(function (addon) {
      return addon.shiftsBreakdown;
    })
      ? pricing.layoutShiftPercent
      : 0;
    const parts = withLayoutShift(pricing.breakdown[cabinet.id], shift);
    const lines = allocate(low, high, parts);

    const chips = [scope.title, state.sqft + " " + pricing.size.unit, cabinet.title];
    if (addons.length) {
      addons.forEach(function (addon) {
        chips.push(addon.title);
      });
    } else {
      chips.push("Layout unchanged");
    }

    return {
      scope: scope,
      cabinet: cabinet,
      addons: addons,
      sqft: state.sqft,
      low: low,
      high: high,
      lines: lines,
      chips: chips,
      rangeLabel: formatRange(low, high),
      timelineLabel: formatWeeks(weeksLow, weeksHigh)
    };
  }

  function withLayoutShift(parts, shift) {
    const next = parts.map(function (part) {
      return { id: part.id, label: part.label, percent: part.percent };
    });
    if (!shift) return next;

    const donors = next.filter(function (part) {
      return part.id !== "contingency";
    });
    const donorTotal = donors.reduce(function (sum, part) {
      return sum + part.percent;
    }, 0);
    let taken = 0;

    donors.forEach(function (part, index) {
      const share =
        index === donors.length - 1 ? shift - taken : Math.round((shift * part.percent) / donorTotal);
      const cut = Math.max(0, Math.min(part.percent - 5, share));
      part.percent -= cut;
      taken += cut;
    });

    const contingency = next.find(function (part) {
      return part.id === "contingency";
    });
    contingency.percent += taken;
    return next;
  }

  function allocate(totalLow, totalHigh, parts) {
    const lines = parts.map(function (part) {
      return {
        id: part.id,
        label: part.label,
        percent: part.percent,
        low: roundTo((totalLow * part.percent) / 100, 100),
        high: roundTo((totalHigh * part.percent) / 100, 100)
      };
    });

    ["low", "high"].forEach(function (key) {
      const total = key === "low" ? totalLow : totalHigh;
      const sum = lines.reduce(function (running, line) {
        return running + line[key];
      }, 0);
      lines[lines.length - 1][key] += total - sum;
    });

    return lines;
  }

  function validateLead() {
    const errors = {};
    const name = state.lead.firstName.trim();
    const email = state.lead.email.trim();
    const phone = state.lead.phone.trim();

    if (!name) errors.firstName = "Enter your first name.";
    if (!email) errors.email = "Enter your email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email.";
    if (phone && !/^[0-9+().\-\s]{7,20}$/.test(phone)) errors.phone = "Check that phone number.";
    return errors;
  }

  async function submitLead() {
    if (state.formStatus === "loading") return;

    state.fieldErrors = validateLead();
    state.formError = "";
    if (Object.keys(state.fieldErrors).length) {
      render();
      const invalid = document.querySelector(".is-invalid");
      if (invalid) invalid.focus();
      return;
    }

    const estimate = calculateEstimate();
    const key = (config.web3forms.accessKey || "").trim();
    if (!estimate || !key) {
      state.formStatus = "error";
      state.formError = "Add your Web3Forms access key in config.js, then try again.";
      render();
      return;
    }

    state.formStatus = "loading";
    render();

    try {
      const response = await fetch(config.web3forms.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(buildPayload(estimate))
      });
      const data = await response.json().catch(function () {
        return {};
      });
      if (!response.ok || data.success === false) {
        const detail = typeof data.message === "string" ? data.message : "";
        state.formStatus = "error";
        state.formError = detail
          ? config.lead.errorFallback + " " + detail
          : config.lead.errorFallback;
      } else {
        state.formStatus = "success";
        state.formError = "";
      }
    } catch (error) {
      state.formStatus = "error";
      state.formError = config.lead.errorFallback;
    }

    render();
    const status = document.getElementById("form-status");
    if (status) status.focus();
  }

  function buildPayload(estimate) {
    const lead = state.lead;
    const addonText = estimate.addons.length
      ? estimate.addons
          .map(function (addon) {
            return addon.title;
          })
          .join(", ")
      : "None selected";
    const notes = lead.notes.trim();

    return {
      access_key: config.web3forms.accessKey.trim(),
      subject: "New kitchen estimate — " + config.company.name,
      from_name: lead.firstName.trim(),
      name: lead.firstName.trim(),
      email: lead.email.trim(),
      phone: lead.phone.trim() || "Not provided",
      notes: notes || "None",
      message: [
        notes || "No additional notes.",
        "",
        "Company: " + config.company.name,
        "Showroom: " + config.company.location,
        "Owners: " + config.company.owners,
        "Scope: " + estimate.scope.title,
        "Kitchen size: " + estimate.sqft + " sq ft",
        "Cabinetry & countertops: " + estimate.cabinet.title,
        "Layout & appliances: " + addonText,
        "Estimate: " + estimate.rangeLabel,
        "Timeline: " + estimate.timelineLabel
      ].join("\n"),
      first_name: lead.firstName.trim(),
      project_scope: estimate.scope.title,
      kitchen_size: estimate.sqft + " sq ft",
      cabinetry_and_countertops: estimate.cabinet.title,
      layout_and_appliances: addonText,
      estimate_range: estimate.rangeLabel,
      estimated_timeline: estimate.timelineLabel,
      showroom: config.company.name + ", " + config.company.location,
      botcheck: ""
    };
  }

  function fillOwners(text) {
    return String(text).replace(/\{owners\}/g, config.company.owners);
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat(config.locale, {
      style: "currency",
      currency: config.currency,
      maximumFractionDigits: 0
    }).format(amount);
  }

  function formatRange(low, high) {
    if (low === high) return formatMoney(low);
    return formatMoney(low) + " \u2013 " + formatMoney(high);
  }

  function formatWeeks(low, high) {
    const unit = high === 1 ? config.pricing.weekSingular : config.pricing.weekPlural;
    if (low === high) return low + " " + (low === 1 ? config.pricing.weekSingular : config.pricing.weekPlural);
    return low + "\u2013" + high + " " + unit;
  }

  function roundTo(value, step) {
    return Math.round(value / step) * step;
  }

  function findById(list, id) {
    return list.find(function (item) {
      return item.id === id;
    });
  }

  function icon(name) {
    return ICONS[name] || "";
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  init();
})();