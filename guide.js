/* AgriCare AI Offline Farming Guide Controller */

(function () {
  const CATEGORY_DEFS = [
    { id: "all", labelKey: "guideAllCategory" },
    { id: "disease", labelKey: "guideCatDisease" },
    { id: "pest", labelKey: "guideCatPest" },
    { id: "soil", labelKey: "guideCatSoil" },
    { id: "water", labelKey: "guideCatWater" }
  ];

  let activeCategory = "all";
  let searchQuery = "";

  function getCategoryLabel(categoryId) {
    const def = CATEGORY_DEFS.find((item) => item.id === categoryId);
    return def ? window.AgriI18n.t(def.labelKey) : categoryId;
  }

  function renderCategories() {
    const container = document.getElementById("guideCategoryChips");
    if (!container) {
      return;
    }

    container.innerHTML = "";
    CATEGORY_DEFS.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `chip-btn${activeCategory === cat.id ? " active" : ""}`;
      btn.textContent = window.AgriI18n.t(cat.labelKey);
      btn.addEventListener("click", () => {
        activeCategory = cat.id;
        renderCategories();
        renderTopics();
      });
      container.appendChild(btn);
    });
  }

  function matchesSearch(topic, query) {
    if (!query) {
      return true;
    }
    const q = query.toLowerCase();
    const fields = [
      topic.crop.en, topic.crop.te, topic.crop.hi,
      topic.title.en, topic.title.te, topic.title.hi,
      topic.symptoms.en, topic.symptoms.te, topic.symptoms.hi,
      topic.action.en, topic.action.te, topic.action.hi,
      topic.prevention.en, topic.prevention.te, topic.prevention.hi
    ];
    return fields.some((val) => String(val || "").toLowerCase().includes(q));
  }

  function speakTopic(topic) {
    const lang = window.AgriI18n.getLanguage();
    const speechParts = [
      topic.title[lang] || topic.title.en,
      topic.crop[lang] || topic.crop.en,
      `${window.AgriI18n.t("guideSymptomsLabel")}: ${topic.symptoms[lang] || topic.symptoms.en}`,
      `${window.AgriI18n.t("guideActionLabel")}: ${topic.action[lang] || topic.action.en}`,
      `${window.AgriI18n.t("guidePreventionLabel")}: ${topic.prevention[lang] || topic.prevention.en}`
    ];
    window.AgriSpeech.speak(speechParts.join(". "), lang);
  }

  function renderTopics() {
    const grid = document.getElementById("guideCardsGrid");
    if (!grid) {
      return;
    }

    const lang = window.AgriI18n.getLanguage();
    const topics = (window.AGRI_GUIDE_TOPICS || []).filter((topic) => {
      const catOk = activeCategory === "all" || topic.category === activeCategory;
      return catOk && matchesSearch(topic, searchQuery);
    });

    grid.innerHTML = "";

    if (!topics.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state-box";
      empty.textContent = window.AgriI18n.t("noGuideMatches");
      grid.appendChild(empty);
      return;
    }

    topics.forEach((topic) => {
      const card = document.createElement("article");
      card.className = "guide-card";

      const topRow = document.createElement("div");
      topRow.className = "guide-card-top";

      const tag = document.createElement("span");
      tag.className = "category-tag";
      tag.textContent = `${getCategoryLabel(topic.category)} • ${topic.crop[lang] || topic.crop.en}`;

      const listenBtn = document.createElement("button");
      listenBtn.type = "button";
      listenBtn.className = "btn btn-secondary btn-sm";
      listenBtn.textContent = window.AgriI18n.t("listenGuide");
      listenBtn.addEventListener("click", () => speakTopic(topic));

      topRow.appendChild(tag);
      topRow.appendChild(listenBtn);

      const title = document.createElement("h4");
      title.textContent = topic.title[lang] || topic.title.en;

      const symptoms = document.createElement("div");
      symptoms.className = "guide-block";
      const symLabel = document.createElement("strong");
      symLabel.textContent = `${window.AgriI18n.t("guideSymptomsLabel")}: `;
      symptoms.appendChild(symLabel);
      symptoms.appendChild(document.createTextNode(topic.symptoms[lang] || topic.symptoms.en));

      const action = document.createElement("div");
      action.className = "guide-block";
      const actLabel = document.createElement("strong");
      actLabel.textContent = `${window.AgriI18n.t("guideActionLabel")}: `;
      action.appendChild(actLabel);
      action.appendChild(document.createTextNode(topic.action[lang] || topic.action.en));

      const prevention = document.createElement("div");
      prevention.className = "guide-block";
      const prevLabel = document.createElement("strong");
      prevLabel.textContent = `${window.AgriI18n.t("guidePreventionLabel")}: `;
      prevention.appendChild(prevLabel);
      prevention.appendChild(document.createTextNode(topic.prevention[lang] || topic.prevention.en));

      card.appendChild(topRow);
      card.appendChild(title);
      card.appendChild(symptoms);
      card.appendChild(action);
      card.appendChild(prevention);
      grid.appendChild(card);
    });
  }

  function init() {
    const searchInput = document.getElementById("guideSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (event) => {
        searchQuery = event.target.value.trim();
        renderTopics();
      });
    }

    const guideCountEl = document.getElementById("homeGuideCount");
    if (guideCountEl) {
      guideCountEl.textContent = String((window.AGRI_GUIDE_TOPICS || []).length);
    }

    document.addEventListener("agricare:languagechange", () => {
      renderCategories();
      renderTopics();
    });

    renderCategories();
    renderTopics();
  }

  window.AgriGuide = {
    init,
    renderTopics
  };
})();
