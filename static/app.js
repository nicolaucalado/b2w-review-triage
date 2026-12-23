(() => {
  "use strict";

  const I18N = window.REVIEW_I18N || {};
  const STORAGE_KEY = "review-triage-lang";

  const $ = (id) => document.getElementById(id);

  const form = $("review-form");
  const titleInput = $("title");
  const textInput = $("text");
  const titleSelect = $("example-title");
  const commentSelect = $("example-comment");
  const titleCounter = $("title-counter");
  const textCounter = $("text-counter");
  const formError = $("form-error");
  const submitButton = $("submit-button");
  const submitLabel = submitButton.querySelector(".btn-label");
  const clearButton = $("clear-button");
  const langToggle = $("lang-toggle");

  const resultCard = $("result-card");
  const resultEmpty = $("result-empty");
  const resultLoading = $("result-loading");
  const resultContent = $("result-content");
  const priorityBadge = $("priority-badge");
  const scorePercent = $("score-percent");
  const bandLabel = $("band-label");
  const bandSummary = $("band-summary");
  const gauge = $("gauge");
  const gaugeMarker = $("gauge-marker");
  const thresholdNote = $("threshold-note");
  const positiveTerms = $("positive-terms");
  const negativeTerms = $("negative-terms");
  const termsGrid = $("terms-grid");
  const termsEmpty = $("terms-empty");

  const globalPositive = $("global-positive");
  const globalNegative = $("global-negative");
  const insightsNote = $("insights-note");
  const licenseNote = $("license-note");

  let lang = initialLanguage();
  let titleExamples = [];
  let commentExamples = [];
  let examplesData = null;
  let examplesState = "loading";
  let insightsData = null;
  let insightsState = "loading";
  let lastResult = null;
  let hasResult = false;
  let isLoading = false;
  let errorState = null;

  function initialLanguage() {
    try {
      const fromQuery = new URLSearchParams(window.location.search).get("lang");
      if (fromQuery === "en" || fromQuery === "pt") {
        return fromQuery;
      }
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "pt") {
        return stored;
      }
    } catch (error) {
      // Storage or URL access can be blocked; Portuguese remains the default.
    }
    return "pt";
  }

  function dict() {
    return I18N[lang] || {};
  }

  function has(key) {
    return Object.prototype.hasOwnProperty.call(dict(), key);
  }

  function t(key, vars) {
    const template = has(key) ? dict()[key] : key;
    if (!vars) {
      return template;
    }
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
    );
  }

  function locale() {
    return lang === "pt" ? "pt-BR" : "en-US";
  }

  function formatNumber(value) {
    return new Intl.NumberFormat(locale()).format(value);
  }

  function formatDecimal(value) {
    return Number(value).toLocaleString(locale(), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatThreshold(value) {
    return formatDecimal(value);
  }

  function formatPercent(value) {
    return `${formatDecimal(value)}%`;
  }

  function renderError() {
    if (!errorState) {
      formError.textContent = "";
      formError.hidden = true;
      return;
    }
    formError.textContent = t(errorState.key, errorState.vars);
    formError.hidden = false;
  }

  function setError(key, vars) {
    errorState = key ? { key, vars } : null;
    renderError();
  }

  function updateCounters() {
    titleCounter.textContent = `${formatNumber(titleInput.value.length)}/300`;
    textCounter.textContent = `${formatNumber(textInput.value.length)}/${formatNumber(5000)}`;
  }

  function applyStatic() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    document.title = t("docTitle");

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((element) => {
      element.innerHTML = t(element.dataset.i18nHtml);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
      element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((element) => {
      element.setAttribute("title", t(element.dataset.i18nTitle));
    });
    document.querySelectorAll("[data-i18n-content]").forEach((element) => {
      element.setAttribute("content", t(element.dataset.i18nContent));
    });
    document.querySelectorAll("[data-i18n-band]").forEach((element) => {
      const bandId = element.dataset.i18nBand;
      const range = document.createElement("span");
      range.textContent = t(`bands.${bandId}.range`);
      element.textContent = `${t(`bands.${bandId}.label`)} `;
      element.appendChild(range);
    });
  }

  function renderTerms(listElement, terms, tone) {
    listElement.innerHTML = "";
    if (!Array.isArray(terms) || terms.length === 0) {
      const empty = document.createElement("li");
      empty.className = "term-empty";
      empty.textContent = t("result.noTerms");
      listElement.appendChild(empty);
      return false;
    }

    const maxAbs = Math.max(...terms.map((item) => Math.abs(Number(item.weight) || 0)), 0) || 1;
    terms.forEach((item) => {
      const li = document.createElement("li");
      li.className = `term-item term-item-${tone}`;

      const row = document.createElement("span");
      row.className = "term-row";

      const name = document.createElement("span");
      name.className = "term-name";
      name.textContent = item.display || item.term;

      const weight = document.createElement("span");
      weight.className = "term-weight";
      weight.textContent = `${tone === "neg" ? "+" : "−"}${formatDecimal(Math.abs(Number(item.weight) || 0))}`;
      weight.title = t("result.weightTitle");

      row.append(name, weight);

      const wrap = document.createElement("span");
      wrap.className = "term-bar-wrap";
      wrap.setAttribute("aria-hidden", "true");

      const bar = document.createElement("span");
      bar.className = `term-bar ${tone === "neg" ? "term-bar-neg" : "term-bar-pos"}`;
      const width = Math.max(4, Math.round((Math.abs(Number(item.weight)) / maxAbs) * 100));
      bar.style.width = `${Math.min(100, width)}%`;

      wrap.appendChild(bar);
      li.append(row, wrap);
      listElement.appendChild(li);
    });
    return true;
  }

  function showEmpty() {
    resultLoading.hidden = true;
    resultContent.hidden = true;
    resultEmpty.hidden = false;
    resultContent.className = "";
  }

  function setLoading(loading) {
    isLoading = loading;
    const examplesReady = examplesState === "ready";
    submitButton.disabled = loading;
    submitButton.classList.toggle("is-loading", loading);
    submitLabel.textContent = loading ? t("form.analyzing") : t("form.submit");
    clearButton.disabled = loading;
    titleSelect.disabled = loading || !examplesReady;
    commentSelect.disabled = loading || !examplesReady;
    resultCard.setAttribute("aria-busy", loading ? "true" : "false");
    if (loading) {
      resultEmpty.hidden = true;
      resultContent.hidden = true;
      resultLoading.hidden = false;
    } else {
      resultLoading.hidden = true;
    }
  }

  function renderResult(data) {
    resultEmpty.hidden = true;
    resultLoading.hidden = true;
    resultContent.hidden = false;
    resultContent.className = `band-${data.band.id}`;

    const bandKey = `bands.${data.band.id}`;
    const bandText = has(`${bandKey}.label`) ? t(`${bandKey}.label`) : data.band.label;
    const bandRange = has(`${bandKey}.range`) ? t(`${bandKey}.range`) : data.band.range;
    const bandSummaryText = has(`${bandKey}.summary`)
      ? t(`${bandKey}.summary`)
      : data.band.summary;

    const percent = Number(data.percent);
    const threshold = formatThreshold(data.threshold_percent);
    scorePercent.textContent = formatPercent(percent);
    bandLabel.textContent = t("result.bandLabel", { label: bandText, range: bandRange });
    bandSummary.textContent = bandSummaryText;

    priorityBadge.textContent = data.would_not_recommend
      ? t("result.flagPriority")
      : t("result.flagClear");
    priorityBadge.className = `badge ${data.would_not_recommend ? "badge-priority" : "badge-clear"}`;

    const markerLeft = Math.max(0, Math.min(100, percent));
    gaugeMarker.style.left = `${markerLeft}%`;
    gauge.setAttribute(
      "aria-label",
      t("result.gaugeAria", {
        percent: formatPercent(percent),
        label: bandText,
        threshold,
      })
    );

    thresholdNote.textContent = t(
      data.would_not_recommend ? "result.noteAbove" : "result.noteBelow",
      { threshold }
    );

    const hasPositive = renderTerms(positiveTerms, data.positive_terms, "neg");
    const hasNegative = renderTerms(negativeTerms, data.negative_terms, "pos");
    const hasTerms = hasPositive || hasNegative;
    termsGrid.hidden = !hasTerms;
    termsEmpty.hidden = hasTerms;
  }

  function renderExamplesOptions() {
    titleSelect.innerHTML = "";
    commentSelect.innerHTML = "";
    titleExamples = [];
    commentExamples = [];

    if (examplesState === "ready" && examplesData) {
      titleSelect.add(new Option(t("examples.titlePlaceholder"), ""));
      (examplesData.title_groups || []).forEach((group) => {
        const optgroup = document.createElement("optgroup");
        optgroup.label = lang === "en" && group.label_en ? group.label_en : group.label;
        (group.items || []).forEach((item) => {
          const index = titleExamples.push(item) - 1;
          optgroup.appendChild(
            new Option(`${item.value} (${formatNumber(item.count)})`, String(index))
          );
        });
        titleSelect.appendChild(optgroup);
      });

      commentSelect.add(new Option(t("examples.commentPlaceholder"), ""));
      (examplesData.comment_examples || []).forEach((item) => {
        const index = commentExamples.push(item) - 1;
        const label = lang === "en" && item.label_en ? item.label_en : item.label;
        commentSelect.add(new Option(label, String(index)));
      });

      licenseNote.textContent =
        lang === "en" && examplesData.attribution_en
          ? examplesData.attribution_en
          : examplesData.attribution;
    } else {
      const loading = examplesState === "loading";
      const titleKey = loading ? "examples.loadingTitle" : "examples.errorTitle";
      const commentKey = loading ? "examples.loadingComment" : "examples.errorComment";
      titleSelect.add(new Option(t(titleKey), ""));
      commentSelect.add(new Option(t(commentKey), ""));
    }

    titleSelect.disabled = isLoading || examplesState !== "ready";
    commentSelect.disabled = isLoading || examplesState !== "ready";
  }

  function renderInsights() {
    globalPositive.innerHTML = "";
    globalNegative.innerHTML = "";
    if (insightsState === "ready" && insightsData) {
      renderTerms(globalPositive, insightsData.positive_terms, "neg");
      renderTerms(globalNegative, insightsData.negative_terms, "pos");
      const baseNote =
        lang === "en" && insightsData.note_en ? insightsData.note_en : insightsData.note;
      if (baseNote) {
        insightsNote.textContent = `${baseNote} ${t("insights.noteSuffix")}`;
      }
    } else if (insightsState === "error") {
      const item = document.createElement("li");
      item.className = "term-empty";
      item.textContent = t("insights.loadError");
      globalPositive.appendChild(item);
      insightsNote.textContent = "";
    }
  }

  function applyLanguage(nextLang, options = {}) {
    const { persist = true, updateUrl = true } = options;
    lang = nextLang === "en" ? "en" : "pt";

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch (error) {
        // The page still switches language when storage is unavailable.
      }
    }
    if (updateUrl) {
      try {
        const url = new URL(window.location.href);
        if (lang === "en") {
          url.searchParams.set("lang", "en");
        } else {
          url.searchParams.delete("lang");
        }
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      } catch (error) {
        // URL rewriting is only a convenience for sharing the English page.
      }
    }

    applyStatic();
    updateCounters();
    renderError();
    submitLabel.textContent = isLoading ? t("form.analyzing") : t("form.submit");
    renderExamplesOptions();
    renderInsights();
    if (hasResult && lastResult && !isLoading) {
      renderResult(lastResult);
    }
  }

  async function loadExamples() {
    examplesState = "loading";
    renderExamplesOptions();
    try {
      const response = await fetch("/ui/examples");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      examplesData = await response.json();
      examplesState = "ready";
    } catch (error) {
      examplesState = "error";
    }
    renderExamplesOptions();
  }

  async function loadInsights() {
    insightsState = "loading";
    try {
      const response = await fetch("/ui/insights");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      insightsData = await response.json();
      insightsState = "ready";
    } catch (error) {
      insightsState = "error";
    }
    renderInsights();
  }

  langToggle.addEventListener("click", () => {
    applyLanguage(lang === "pt" ? "en" : "pt");
  });

  titleSelect.addEventListener("change", () => {
    if (titleSelect.value === "") {
      return;
    }
    const item = titleExamples[Number(titleSelect.value)];
    if (item) {
      titleInput.value = item.value;
      updateCounters();
      setError("");
      titleSelect.value = "";
      titleInput.focus();
    }
  });

  commentSelect.addEventListener("change", () => {
    if (commentSelect.value === "") {
      return;
    }
    const item = commentExamples[Number(commentSelect.value)];
    if (item) {
      titleInput.value = item.title || "";
      textInput.value = item.text || "";
      updateCounters();
      setError("");
      commentSelect.value = "";
      textInput.focus();
    }
  });

  titleInput.addEventListener("input", updateCounters);
  textInput.addEventListener("input", updateCounters);

  clearButton.addEventListener("click", () => {
    form.reset();
    titleSelect.value = "";
    commentSelect.value = "";
    updateCounters();
    setError("");
    hasResult = false;
    lastResult = null;
    showEmpty();
    titleInput.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const text = textInput.value.trim();
    setError("");

    if (title.length + text.length < 3) {
      setError("form.errorMin");
      titleInput.focus();
      return;
    }

    hasResult = false;
    lastResult = null;
    setLoading(true);
    try {
      const payload = {};
      if (title) payload.title = title;
      if (text) payload.text = text;

      const response = await fetch("/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        if (response.status === 422) {
          setError("form.errorUnprocessable");
        } else {
          setError("form.errorService", { status: response.status });
        }
        setLoading(false);
        showEmpty();
        return;
      }

      const data = await response.json();
      lastResult = data;
      hasResult = true;
      renderResult(data);
      setLoading(false);
      if (window.matchMedia("(max-width: 900px)").matches) {
        resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (error) {
      setError("form.errorConnection");
      setLoading(false);
      showEmpty();
    }
  });

  window.addEventListener("popstate", () => {
    applyLanguage(initialLanguage(), { persist: false, updateUrl: false });
  });

  applyLanguage(lang, { persist: false, updateUrl: false });
  loadExamples();
  loadInsights();
})();
