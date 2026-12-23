(() => {
  "use strict";

  const STORAGE_KEY = "dream_recorder_entries_v1";
  const TOAST_DURATION_MS = 3800;
  const UNDO_TOAST_DURATION_MS = 5500;
  const DELETE_ANIMATION_MS = 260;

  const dreamForm = document.getElementById("dream-form");
  const titleInput = document.getElementById("dream-title");
  const descriptionInput = document.getElementById("dream-description");
  const titleError = document.getElementById("title-error");
  const descriptionError = document.getElementById("description-error");
  const charCount = document.getElementById("char-count");
  const searchInput = document.getElementById("search-input");
  const clearSearchBtn = document.getElementById("clear-search-btn");
  const searchStatus = document.getElementById("search-status");
  const dreamCount = document.getElementById("dream-count");
  const dreamsList = document.getElementById("dreams-list");
  const emptyState = document.getElementById("empty-state");
  const emptyTitle = document.getElementById("empty-title");
  const emptyMessage = document.getElementById("empty-message");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toast-message");
  const toastUndoBtn = document.getElementById("toast-undo-btn");
  const starfield = document.getElementById("starfield");

  let dreams = loadDreams();
  let toastTimer = null;
  let lastDeleted = null;

  function createStarfield() {
    if (!starfield) return;
    const starCount = 46;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < starCount; i += 1) {
      const star = document.createElement("span");
      star.className = "star";

      // Deterministic pseudo-random spread for a balanced night sky
      const x = ((i * 37.3 + 11) % 100).toFixed(2);
      const y = ((i * 53.7 + 7) % 100).toFixed(2);
      const size = (i % 5 === 0 ? 2.6 : i % 3 === 0 ? 2 : 1.3);
      const duration = (3 + (i % 5) * 0.9).toFixed(1);
      const delay = ((i % 7) * -0.8).toFixed(1);

      star.style.left = `${x}%`;
      star.style.top = `${y}%`;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.setProperty("--twinkle-duration", `${duration}s`);
      star.style.setProperty("--twinkle-delay", `${delay}s`);

      fragment.appendChild(star);
    }

    starfield.appendChild(fragment);
  }

  function loadDreams() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.description === "string"
      );
    } catch {
      return [];
    }
  }

  function saveDreams() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dreams));
      return true;
    } catch {
      showToast("Could not save to localStorage. Storage may be full or disabled.");
      return false;
    }
  }

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `dream_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function formatDate(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Just now";
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
    } catch {
      return date.toLocaleString();
    }
  }

  function updateCharCount() {
    const length = descriptionInput.value.length;
    charCount.textContent = `${length.toLocaleString()} ${length === 1 ? "character" : "characters"}`;
  }

  function clearFieldError(input, errorEl) {
    input.classList.remove("is-invalid");
    errorEl.textContent = "";
  }

  function setFieldError(input, errorEl, message) {
    input.classList.remove("is-invalid");
    // Force reflow so repeat validation replays the gentle shake animation
    void input.offsetWidth;
    input.classList.add("is-invalid");
    errorEl.textContent = message;
  }

  function showToast(message, options = {}) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }

    toastMessage.textContent = message;

    if (options.onUndo) {
      toastUndoBtn.hidden = false;
      toastUndoBtn.onclick = () => {
        options.onUndo();
        hideToast();
      };
    } else {
      toastUndoBtn.hidden = true;
      toastUndoBtn.onclick = null;
    }

    toast.hidden = false;

    const duration = options.onUndo ? UNDO_TOAST_DURATION_MS : TOAST_DURATION_MS;
    toastTimer = setTimeout(hideToast, duration);
  }

  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toast.hidden = true;
    toastUndoBtn.hidden = true;
    toastUndoBtn.onclick = null;
  }

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function appendHighlightedText(element, text, query) {
    if (!query) {
      element.textContent = text;
      return;
    }

    const pattern = new RegExp(`(${escapeRegExp(query)})`, "gi");
    const parts = text.split(pattern);

    parts.forEach((part, index) => {
      if (index % 2 === 1) {
        const mark = document.createElement("mark");
        mark.className = "search-highlight";
        mark.textContent = part;
        element.appendChild(mark);
      } else if (part) {
        element.appendChild(document.createTextNode(part));
      }
    });
  }

  function createDeleteIcon() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "15");
    svg.setAttribute("height", "15");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const paths = [
      "M3 6h18",
      "M8 6V4h8v2",
      "M19 6l-1 14H6L5 6",
      "M10 11v6",
      "M14 11v6",
    ];
    paths.forEach((d) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });

    return svg;
  }

  function createCalendarIcon() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "13");
    svg.setAttribute("height", "13");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", "3");
    rect.setAttribute("y", "5");
    rect.setAttribute("width", "18");
    rect.setAttribute("height", "16");
    rect.setAttribute("rx", "3");
    svg.appendChild(rect);

    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", "16");
    line.setAttribute("y1", "3");
    line.setAttribute("x2", "16");
    line.setAttribute("y2", "7");
    svg.appendChild(line);

    const line2 = document.createElementNS(svgNS, "line");
    line2.setAttribute("x1", "8");
    line2.setAttribute("y1", "3");
    line2.setAttribute("x2", "8");
    line2.setAttribute("y2", "7");
    svg.appendChild(line2);

    const line3 = document.createElementNS(svgNS, "line");
    line3.setAttribute("x1", "3");
    line3.setAttribute("y1", "10");
    line3.setAttribute("x2", "21");
    line3.setAttribute("y2", "10");
    svg.appendChild(line3);

    return svg;
  }

  function createDreamCard(dream, query, index) {
    const article = document.createElement("article");
    article.className = "dream-card";
    article.dataset.id = dream.id;
    article.style.animationDelay = `${Math.min(index * 45, 240)}ms`;

    const header = document.createElement("div");
    header.className = "dream-card-header";

    const meta = document.createElement("div");
    meta.className = "dream-meta";

    const title = document.createElement("h3");
    title.className = "dream-title";
    appendHighlightedText(title, dream.title, query);

    const dateEl = document.createElement("time");
    dateEl.className = "dream-date";
    dateEl.dateTime = dream.createdAt || "";
    dateEl.appendChild(createCalendarIcon());
    dateEl.appendChild(document.createTextNode(formatDate(dream.createdAt)));

    meta.appendChild(title);
    meta.appendChild(dateEl);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-delete";
    deleteBtn.setAttribute("aria-label", `Delete dream: ${dream.title}`);
    deleteBtn.appendChild(createDeleteIcon());
    deleteBtn.appendChild(document.createTextNode("Delete"));
    deleteBtn.addEventListener("click", () => handleDeleteDream(dream.id, article));

    header.appendChild(meta);
    header.appendChild(deleteBtn);

    const description = document.createElement("p");
    description.className = "dream-description";
    appendHighlightedText(description, dream.description, query);

    article.appendChild(header);
    article.appendChild(description);

    return article;
  }

  function getFilteredDreams() {
    const query = searchInput.value.trim();
    if (!query) {
      return { query: "", items: dreams };
    }

    const lowerQuery = query.toLowerCase();
    const items = dreams.filter(
      (dream) =>
        dream.title.toLowerCase().includes(lowerQuery) ||
        dream.description.toLowerCase().includes(lowerQuery)
    );

    return { query, items };
  }

  function renderDreams() {
    const { query, items } = getFilteredDreams();
    const total = dreams.length;

    dreamCount.textContent = `${total} ${total === 1 ? "dream" : "dreams"}`;
    clearSearchBtn.hidden = query.length === 0;

    if (query) {
      searchStatus.hidden = false;
      searchStatus.textContent =
        items.length === 0
          ? `No dreams match "${query}".`
          : `Showing ${items.length} of ${total} ${total === 1 ? "dream" : "dreams"} matching "${query}".`;
    } else {
      searchStatus.hidden = true;
      searchStatus.textContent = "";
    }

    dreamsList.innerHTML = "";

    if (total === 0) {
      emptyState.hidden = false;
      emptyTitle.textContent = "Your dream journal is waiting";
      emptyMessage.textContent =
        "No dreams saved yet. Record your first dream above and start building your midnight memory collection.";
      return;
    }

    if (items.length === 0) {
      emptyState.hidden = false;
      emptyTitle.textContent = "No matching dreams found";
      emptyMessage.textContent =
        "Try searching with a different keyword, or clear the search bar to see all your saved dreams.";
      return;
    }

    emptyState.hidden = true;

    const fragment = document.createDocumentFragment();
    items.forEach((dream, index) => {
      fragment.appendChild(createDreamCard(dream, query, index));
    });
    dreamsList.appendChild(fragment);
  }

  function handleSaveDream(event) {
    event.preventDefault();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    let isValid = true;

    if (!title) {
      setFieldError(titleInput, titleError, "Please give your dream a title.");
      isValid = false;
    } else {
      clearFieldError(titleInput, titleError);
    }

    if (!description) {
      setFieldError(descriptionInput, descriptionError, "Please write a description of your dream.");
      isValid = false;
    } else {
      clearFieldError(descriptionInput, descriptionError);
    }

    if (!isValid) {
      if (!title) {
        titleInput.focus();
      } else {
        descriptionInput.focus();
      }
      return;
    }

    const newDream = {
      id: generateId(),
      title,
      description,
      createdAt: new Date().toISOString(),
    };

    dreams.unshift(newDream);
    saveDreams();

    dreamForm.reset();
    updateCharCount();

    if (searchInput.value.trim()) {
      searchInput.value = "";
    }

    renderDreams();
    showToast("Dream saved to your journal!");
    titleInput.focus();
  }

  function handleDeleteDream(id, cardElement) {
    const index = dreams.findIndex((dream) => dream.id === id);
    if (index === -1) return;

    const [removed] = dreams.splice(index, 1);
    lastDeleted = { dream: removed, index };
    saveDreams();

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const finishRemoval = () => {
      renderDreams();
      showToast(`Deleted "${removed.title}".`, {
        onUndo: restoreLastDeletedDream,
      });
    };

    if (cardElement && !prefersReducedMotion) {
      cardElement.classList.add("is-removing");
      setTimeout(finishRemoval, DELETE_ANIMATION_MS);
    } else {
      finishRemoval();
    }
  }

  function restoreLastDeletedDream() {
    if (!lastDeleted) return;
    const { dream, index } = lastDeleted;
    lastDeleted = null;

    const insertAt = Math.min(Math.max(index, 0), dreams.length);
    dreams.splice(insertAt, 0, dream);
    saveDreams();
    renderDreams();
    showToast(`Restored "${dream.title}".`);
  }

  // Event listeners
  dreamForm.addEventListener("submit", handleSaveDream);

  titleInput.addEventListener("input", () => {
    if (titleInput.value.trim()) {
      clearFieldError(titleInput, titleError);
    }
  });

  descriptionInput.addEventListener("input", () => {
    updateCharCount();
    if (descriptionInput.value.trim()) {
      clearFieldError(descriptionInput, descriptionError);
    }
  });

  descriptionInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (typeof dreamForm.requestSubmit === "function") {
        dreamForm.requestSubmit();
      } else {
        dreamForm.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    }
  });

  searchInput.addEventListener("input", renderDreams);

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && searchInput.value) {
      searchInput.value = "";
      renderDreams();
    }
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    renderDreams();
    searchInput.focus();
  });

  // Initial render
  createStarfield();
  updateCharCount();
  renderDreams();
})();
