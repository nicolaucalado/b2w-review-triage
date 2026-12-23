(() => {
  "use strict";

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

  const numberFmt = new Intl.NumberFormat("pt-BR");
  const weightFmt = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  let titleExamples = [];
  let commentExamples = [];

  function formatThreshold(value) {
    return Number(value).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatPercent(value) {
    return `${Number(value).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}%`;
  }

  function setError(message) {
    formError.textContent = message;
    formError.hidden = !message;
  }

  function updateCounters() {
    titleCounter.textContent = `${numberFmt.format(titleInput.value.length)}/300`;
    textCounter.textContent = `${numberFmt.format(textInput.value.length)}/5.000`;
  }

  function renderTerms(listElement, terms, tone) {
    listElement.innerHTML = "";
    if (!Array.isArray(terms) || terms.length === 0) {
      const empty = document.createElement("li");
      empty.className = "term-empty";
      empty.textContent = "Nenhum termo relevante.";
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
      weight.textContent = `${tone === "neg" ? "+" : "−"}${weightFmt.format(Math.abs(Number(item.weight) || 0))}`;
      weight.title = "Peso no modelo (não é porcentagem)";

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
    const examplesReady = titleExamples.length > 0 && commentExamples.length > 0;
    submitButton.disabled = loading;
    submitButton.classList.toggle("is-loading", loading);
    submitLabel.textContent = loading ? "Analisando..." : "Analisar avaliação";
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

    const percent = Number(data.percent);
    scorePercent.textContent = formatPercent(percent);
    bandLabel.textContent = `Leitura: ${data.band.label} (${data.band.range})`;
    bandSummary.textContent = data.band.summary;

    priorityBadge.textContent = data.would_not_recommend
      ? "Prioridade de leitura"
      : "Fora da faixa prioritária";
    priorityBadge.className = `badge ${data.would_not_recommend ? "badge-priority" : "badge-clear"}`;

    const markerLeft = Math.max(0, Math.min(100, percent));
    gaugeMarker.style.left = `${markerLeft}%`;
    gauge.setAttribute(
      "aria-label",
      `Probabilidade estimada de ${formatPercent(percent)} de não recomendar. Leitura ${data.band.label}. Limiar em ${formatThreshold(data.threshold_percent)}%.`
    );

    const threshold = formatThreshold(data.threshold_percent);
    thresholdNote.textContent = data.would_not_recommend
      ? `Probabilidade acima do limiar de ${threshold}%: a avaliação entra na fila de leitura prioritária.`
      : `Probabilidade abaixo do limiar de ${threshold}%: a avaliação fica fora da fila prioritária.`;

    const hasPositive = renderTerms(positiveTerms, data.positive_terms, "neg");
    const hasNegative = renderTerms(negativeTerms, data.negative_terms, "pos");
    const hasTerms = hasPositive || hasNegative;
    termsGrid.hidden = !hasTerms;
    termsEmpty.hidden = hasTerms;
  }

  function populateExamples(data) {
    titleExamples = [];
    titleSelect.innerHTML = "";
    titleSelect.add(new Option("Escolha um título...", ""));
    (data.title_groups || []).forEach((group) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = group.label;
      (group.items || []).forEach((item) => {
        const index = titleExamples.push(item) - 1;
        optgroup.appendChild(
          new Option(`${item.value} (${numberFmt.format(item.count)})`, String(index))
        );
      });
      titleSelect.appendChild(optgroup);
    });
    titleSelect.disabled = false;

    commentExamples = [];
    commentSelect.innerHTML = "";
    commentSelect.add(new Option("Escolha um comentário...", ""));
    (data.comment_examples || []).forEach((item) => {
      const index = commentExamples.push(item) - 1;
      commentSelect.add(new Option(item.label, String(index)));
    });
    commentSelect.disabled = false;

    if (data.attribution) {
      licenseNote.textContent = data.attribution;
    }
  }

  async function loadExamples() {
    try {
      const response = await fetch("/ui/examples");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      populateExamples(await response.json());
    } catch (error) {
      titleSelect.options[0].textContent = "Não foi possível carregar os exemplos";
      commentSelect.options[0].textContent = "Não foi possível carregar os exemplos";
    }
  }

  async function loadInsights() {
    try {
      const response = await fetch("/ui/insights");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      renderTerms(globalPositive, data.positive_terms, "neg");
      renderTerms(globalNegative, data.negative_terms, "pos");
      if (data.note) {
        insightsNote.textContent = `${data.note} Termos como o modelo os lê, com acentos restaurados apenas para leitura.`;
      }
    } catch (error) {
      globalPositive.innerHTML = '<li class="term-empty">Não foi possível carregar os gráficos.</li>';
      globalNegative.innerHTML = "";
    }
  }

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
    showEmpty();
    titleInput.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const text = textInput.value.trim();
    setError("");

    if (title.length + text.length < 3) {
      setError("Escreva pelo menos 3 caracteres no título ou no comentário.");
      titleInput.focus();
      return;
    }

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
          setError(
            "Não foi possível analisar: escreva pelo menos 3 caracteres e respeite os limites de 300 caracteres no título e 5.000 no comentário."
          );
        } else {
          setError(`O serviço respondeu com erro (${response.status}). Tente novamente.`);
        }
        setLoading(false);
        showEmpty();
        return;
      }

      const data = await response.json();
      renderResult(data);
      setLoading(false);
      if (window.matchMedia("(max-width: 900px)").matches) {
        resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (error) {
      setError("Não foi possível conectar ao serviço. Verifique se ele está rodando e tente novamente.");
      setLoading(false);
      showEmpty();
    }
  });

  updateCounters();
  loadExamples();
  loadInsights();
})();
