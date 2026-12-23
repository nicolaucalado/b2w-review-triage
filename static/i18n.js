// Translations for the review triage page. Portuguese is the default language;
// English is reached with the top-right button or with ?lang=en.
// Example review titles and comments come from the dataset and stay in Portuguese.
window.REVIEW_I18N = {
  pt: {
    docTitle: "Triagem de avaliações · v0.2.0",
    metaDescription:
      "Veja a probabilidade estimada de uma avaliação de produto indicar que o cliente não recomendaria a compra, com os termos que mais pesaram no resultado.",
    skipLink: "Ir para o formulário",
    "header.eyebrow": "Machine Learning Zoomcamp 2026",
    "header.title": "Triagem de avaliações",
    "header.versionTitle": "Versão da interface",
    "lang.target": "English",
    "lang.switchAria": "Mudar para inglês (English)",
    "lang.switchTitle": "Ver a interface em inglês",

    "intro.titleHtml":
      `Qual a probabilidade estimada de o cliente <span class="accent">não recomendar</span> a compra?`,
    "intro.bodyHtml":
      `Escreva o título e o comentário de uma avaliação — ou escolha um exemplo — e veja a probabilidade estimada pelo modelo, com os termos que mais pesaram. Use o resultado para <strong>priorizar a leitura</strong> das avaliações mais críticas.`,

    "form.title": "Avaliação",
    "form.titleExampleLabelHtml":
      `Escolher um título frequente <span class="optional">(opcional)</span>`,
    "form.titleExampleHint": "Preenche o campo de título; você pode editar depois.",
    "form.titleLabel": "Título da avaliação",
    "form.titlePlaceholder": "Ex.: Não recomendo",
    "form.titleHint": "Opcional. Até 300 caracteres.",
    "form.textExampleLabelHtml":
      `Escolher um comentário de exemplo <span class="optional">(opcional)</span>`,
    "form.textExampleHint": "Exemplos reais curtos; preenchem título e comentário.",
    "form.textLabel": "Comentário da avaliação",
    "form.textPlaceholder": "Ex.: Chegou quebrado e o suporte não respondeu.",
    "form.textHint": "Opcional. Até 5.000 caracteres.",
    "form.submit": "Analisar avaliação",
    "form.analyzing": "Analisando...",
    "form.clear": "Limpar",
    "form.privacy":
      "Nada é salvo: o texto é enviado apenas ao serviço de previsão para gerar o resultado.",
    "form.errorMin": "Escreva pelo menos 3 caracteres no título ou no comentário.",
    "form.errorUnprocessable":
      "Não foi possível analisar: escreva pelo menos 3 caracteres e respeite os limites de 300 caracteres no título e 5.000 no comentário.",
    "form.errorService": "O serviço respondeu com erro ({status}). Tente novamente.",
    "form.errorConnection":
      "Não foi possível conectar ao serviço. Verifique se ele está rodando e tente novamente.",

    "examples.loadingTitle": "Carregando exemplos...",
    "examples.loadingComment": "Carregando exemplos...",
    "examples.titlePlaceholder": "Escolha um título...",
    "examples.commentPlaceholder": "Escolha um comentário...",
    "examples.errorTitle": "Não foi possível carregar os exemplos",
    "examples.errorComment": "Não foi possível carregar os exemplos",

    "result.srTitle": "Resultado da análise",
    "empty.iconAria": "Documento com lupa",
    "empty.title": "Seu resultado aparece aqui.",
    "empty.bodyHtml":
      `Escolha um exemplo ou escreva uma avaliação e clique em <strong>Analisar avaliação</strong>.`,
    "loading.text": "Analisando a avaliação...",
    "result.scoreLabelHtml": `probabilidade estimada de <strong>não recomendar</strong>`,
    "result.flagPriority": "Prioridade de leitura",
    "result.flagClear": "Fora da faixa prioritária",
    "result.bandLabel": "Leitura: {label} ({range})",
    "result.gaugeAria":
      "Probabilidade estimada de {percent} de não recomendar. Leitura {label}. Limiar em {threshold}%.",
    "result.noteAbove":
      "Probabilidade acima do limiar de {threshold}%: a avaliação entra na fila de leitura prioritária.",
    "result.noteBelow":
      "Probabilidade abaixo do limiar de {threshold}%: a avaliação fica fora da fila prioritária.",
    "result.noTerms": "Nenhum termo relevante.",
    "result.weightTitle": "Peso no modelo (não é porcentagem)",
    "result.disclaimer":
      "É uma estimativa estatística, não um veredito. Use para priorizar a leitura, não para decidir sozinho.",
    "gauge.initialAria": "Régua de probabilidade de 0 a 100%",
    "gauge.thresholdLabel": "limiar 44,85%",

    "explain.summary": "Por que esse resultado?",
    "explain.intro":
      "Estes são os termos do texto que mais pesaram no modelo. O sinal + puxa para não recomendar; o sinal − puxa para recomendar. Barra maior = maior peso. O modelo não entende causas nem intenção; ele aprendeu associações nos dados.",
    "explain.negTitleHtml": `Puxaram para <span>não recomendar</span>`,
    "explain.posTitleHtml": `Puxaram para <span>recomendar</span>`,
    "explain.empty": "Não há termos suficientes para explicar esta avaliação.",

    "insights.title": "O que o modelo associa a cada resposta",
    "insights.description":
      "Peso aprendido nos dados de treino para palavras e expressões. Associação não é causa; e o modelo lê o texto, não a intenção de quem escreveu.",
    "insights.negTitleHtml": `Mais associadas a <span>não recomendar</span>`,
    "insights.posTitleHtml": `Mais associadas a <span>recomendar</span>`,
    "insights.fallbackNote":
      "Peso aprendido nos dados de treino. O tamanho da barra é relativo ao maior peso de cada lista; o peso não é uma porcentagem. Associação não é causa; o modelo lê o texto, não a intenção de quem escreveu. Termos como o modelo os lê, com acentos restaurados apenas para leitura.",
    "insights.noteSuffix":
      "Termos como o modelo os lê, com acentos restaurados apenas para leitura.",
    "insights.loadError": "Não foi possível carregar os gráficos.",

    "howto.title": "Como ler o resultado",

    "bands.baixa.label": "Baixa",
    "bands.baixa.range": "abaixo de 20%",
    "bands.baixa.summary": "O texto tem poucos sinais associados a uma avaliação negativa.",
    "bands.baixa.howto": "Poucos sinais de insatisfação. Fora da fila prioritária.",
    "bands.moderada.label": "Moderada",
    "bands.moderada.range": "20% a 44,84%",
    "bands.moderada.summary":
      "Há alguns sinais de insatisfação, mas ainda abaixo do limiar de priorização.",
    "bands.moderada.howto":
      "Alguns sinais de insatisfação, mas abaixo do limiar. Fora da fila prioritária.",
    "bands.alta.label": "Alta",
    "bands.alta.range": "44,85% a 79,99%",
    "bands.alta.summary":
      "Há sinais suficientes para colocar esta avaliação na fila de leitura prioritária.",
    "bands.alta.howto": "Sinais suficientes para priorizar a leitura.",
    "bands.muito_alta.label": "Muito alta",
    "bands.muito_alta.range": "80% ou mais",
    "bands.muito_alta.summary":
      "O texto tem sinais fortes de insatisfação; vale ler esta avaliação primeiro.",
    "bands.muito_alta.howto": "Sinais fortes de insatisfação. Ler primeiro.",

    "limits.summary": "Limites importantes",
    "limits.item1":
      "O modelo foi treinado com avaliações do Americanas.com de 2018; pode errar em textos atuais, irônicos ou muito diferentes.",
    "limits.item2":
      "O limiar de 44,85% foi escolhido na validação para equilibrar precisão e recall. A partir dele, a avaliação entra na fila prioritária.",
    "limits.item3":
      "A nota de 1 a 5 estrelas não é usada como entrada; o modelo lê apenas título e comentário.",
    "limits.item4":
      "O resultado é uma probabilidade estimada, não uma certeza. Há avaliações em que o texto e a resposta do cliente se contradizem.",

    "footer.projectHtml":
      `Projeto de estudo • Machine Learning Zoomcamp 2026 • <a href="/docs">Documentação técnica da API</a>`,
    "footer.licenseFallback":
      "Exemplos e estatísticas usam o B2W-Reviews01 (B2W Digital, CC BY-NC-SA 4.0); o arquivo completo não é redistribuído.",
  },

  en: {
    docTitle: "Review triage · v0.2.0",
    metaDescription:
      "See the estimated probability that a product review means the customer would not recommend the purchase, with the terms that weighed most in the result.",
    skipLink: "Skip to the form",
    "header.eyebrow": "Machine Learning Zoomcamp 2026",
    "header.title": "Review triage",
    "header.versionTitle": "Interface version",
    "lang.target": "Português",
    "lang.switchAria": "Switch to Portuguese (Português)",
    "lang.switchTitle": "View the interface in Portuguese",

    "intro.titleHtml":
      `What is the estimated probability that this customer would <span class="accent">not recommend</span> the purchase?`,
    "intro.bodyHtml":
      `Write a review title and comment — or pick an example — and see the probability estimated by the model, with the terms that weighed most in the result. Use the result to <strong>prioritize reading</strong> the most critical reviews. The review text and the examples stay in Portuguese.`,

    "form.title": "Review",
    "form.titleExampleLabelHtml":
      `Choose a frequent title <span class="optional">(optional)</span>`,
    "form.titleExampleHint": "Fills the title field; you can edit it afterwards.",
    "form.titleLabel": "Review title",
    "form.titlePlaceholder": "E.g.: Não recomendo",
    "form.titleHint": "Optional. Up to 300 characters.",
    "form.textExampleLabelHtml":
      `Choose an example comment <span class="optional">(optional)</span>`,
    "form.textExampleHint": "Short real examples; they fill the title and the comment.",
    "form.textLabel": "Review comment",
    "form.textPlaceholder": "E.g.: Chegou quebrado e o suporte não respondeu.",
    "form.textHint": "Optional. Up to 5,000 characters.",
    "form.submit": "Analyze review",
    "form.analyzing": "Analyzing...",
    "form.clear": "Clear",
    "form.privacy":
      "Nothing is saved: the text is sent only to the prediction service to produce the result.",
    "form.errorMin": "Write at least 3 characters in the title or the comment.",
    "form.errorUnprocessable":
      "Could not analyze the review: write at least 3 characters and respect the limits of 300 characters for the title and 5,000 for the comment.",
    "form.errorService": "The service returned an error ({status}). Please try again.",
    "form.errorConnection":
      "Could not connect to the service. Check that it is running and try again.",

    "examples.loadingTitle": "Loading examples...",
    "examples.loadingComment": "Loading examples...",
    "examples.titlePlaceholder": "Choose a title...",
    "examples.commentPlaceholder": "Choose a comment...",
    "examples.errorTitle": "Could not load the examples",
    "examples.errorComment": "Could not load the examples",

    "result.srTitle": "Analysis result",
    "empty.iconAria": "Document with magnifying glass",
    "empty.title": "Your result appears here.",
    "empty.bodyHtml":
      `Pick an example or write a review and click <strong>Analyze review</strong>.`,
    "loading.text": "Analyzing the review...",
    "result.scoreLabelHtml": `estimated probability of <strong>not recommending</strong>`,
    "result.flagPriority": "Priority reading",
    "result.flagClear": "Outside the priority band",
    "result.bandLabel": "Reading: {label} ({range})",
    "result.gaugeAria":
      "Estimated probability of {percent} of not recommending. {label} band. Threshold at {threshold}%.",
    "result.noteAbove":
      "Probability above the {threshold}% threshold: the review enters the priority reading queue.",
    "result.noteBelow":
      "Probability below the {threshold}% threshold: the review stays outside the priority reading queue.",
    "result.noTerms": "No relevant terms.",
    "result.weightTitle": "Model weight (not a percentage)",
    "result.disclaimer":
      "This is a statistical estimate, not a verdict. Use it to prioritize reading, not to decide on your own.",
    "gauge.initialAria": "Probability gauge from 0 to 100%",
    "gauge.thresholdLabel": "threshold 44.85%",

    "explain.summary": "Why this result?",
    "explain.intro":
      "These are the terms in the text that weighed most in the model. The + sign pushes toward not recommending; the − sign pushes toward recommending. Longer bar = larger weight. The model does not understand causes or intent; it learned associations from the data.",
    "explain.negTitleHtml": `Pushed toward <span>not recommending</span>`,
    "explain.posTitleHtml": `Pushed toward <span>recommending</span>`,
    "explain.empty": "There are not enough terms to explain this review.",

    "insights.title": "What the model associates with each answer",
    "insights.description":
      "Weight learned from the training data for words and phrases. Association is not causation, and the model reads the text, not the writer's intent.",
    "insights.negTitleHtml": `Most associated with <span>not recommending</span>`,
    "insights.posTitleHtml": `Most associated with <span>recommending</span>`,
    "insights.fallbackNote":
      "Weight learned from the training data. Bar length is relative to the largest weight in each list; the weight is not a percentage. Association is not causation; the model reads the text, not the writer's intent. Terms as the model reads them, with accents restored for display only.",
    "insights.noteSuffix":
      "Terms as the model reads them, with accents restored for display only.",
    "insights.loadError": "Could not load the charts.",

    "howto.title": "How to read the result",

    "bands.baixa.label": "Low",
    "bands.baixa.range": "below 20%",
    "bands.baixa.summary": "The text has few signs associated with a negative review.",
    "bands.baixa.howto": "Few signs of dissatisfaction. Outside the priority queue.",
    "bands.moderada.label": "Moderate",
    "bands.moderada.range": "20% to 44.84%",
    "bands.moderada.summary":
      "There are some signs of dissatisfaction, but still below the prioritization threshold.",
    "bands.moderada.howto":
      "Some signs of dissatisfaction, but below the threshold. Outside the priority queue.",
    "bands.alta.label": "High",
    "bands.alta.range": "44.85% to 79.99%",
    "bands.alta.summary":
      "There are enough signs to place this review in the priority reading queue.",
    "bands.alta.howto": "Enough signals to prioritize reading.",
    "bands.muito_alta.label": "Very high",
    "bands.muito_alta.range": "80% or more",
    "bands.muito_alta.summary":
      "The text has strong signs of dissatisfaction; this review is worth reading first.",
    "bands.muito_alta.howto": "Strong signs of dissatisfaction. Read first.",

    "limits.summary": "Important limitations",
    "limits.item1":
      "The model was trained on reviews from Americanas.com collected in 2018; it may fail on current, ironic or very different texts.",
    "limits.item2":
      "The 44.85% threshold was chosen on validation to balance precision and recall. From that point up, the review enters the priority queue.",
    "limits.item3":
      "The 1-to-5 star rating is not used as input; the model reads only the title and the comment.",
    "limits.item4":
      "The result is an estimated probability, not a certainty. Some reviews have text that contradicts the customer's answer.",

    "footer.projectHtml":
      `Study project • Machine Learning Zoomcamp 2026 • <a href="/docs">Technical API documentation</a>`,
    "footer.licenseFallback":
      "Examples and statistics use B2W-Reviews01 (B2W Digital, CC BY-NC-SA 4.0); the complete dataset file is not redistributed.",
  },
};
