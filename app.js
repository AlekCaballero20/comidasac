const STORAGE_KEY = "foodCompass_v2";

const DEFAULT_TAGS = [
  ["proteina", "🍗 Proteína"],
  ["vegetales", "🥦 Vegetales"],
  ["fruta", "🍎 Fruta"],
  ["carbo", "🌾 Carbo base"],
  ["legumbre", "🫘 Legumbres"],
  ["agua", "💧 Agua"],
  ["casero", "🏠 Casero"],
  ["restaurante", "🍽️ Restaurante"],
  ["frito", "🍟 Frito"],
  ["dulce", "🍰 Dulce"],
  ["bebidaAzucarada", "🥤 Bebida azucarada"],
  ["ultra", "🧃 Ultra procesado"]
];

const QUICK_MEALS = [
  { title: "Hamburguesa", category: "antojo", tags: ["proteina", "carbo", "frito", "restaurante"] },
  { title: "Pizza", category: "antojo", tags: ["carbo", "restaurante"] },
  { title: "Sushi", category: "balanceada", tags: ["proteina", "carbo", "restaurante"] },
  { title: "Helado", category: "postre", tags: ["dulce"] },
  { title: "Bowl de pollo", category: "saludable", tags: ["proteina", "vegetales", "carbo"] },
  { title: "Arroz con pollo", category: "balanceada", tags: ["proteina", "carbo", "casero"] },
  { title: "Ensalada completa", category: "saludable", tags: ["vegetales", "proteina", "agua"] },
  { title: "Pasta", category: "balanceada", tags: ["carbo"] },
  { title: "Empanadas", category: "antojo", tags: ["frito", "carbo"] },
  { title: "Alitas", category: "antojo", tags: ["proteina", "frito"] }
];

const DEFAULT_CRAVINGS = [
  { name: "Hamburguesa", priority: "media", cadence: 15 },
  { name: "Pizza", priority: "media", cadence: 15 },
  { name: "Sushi", priority: "suave", cadence: 20 },
  { name: "Helado", priority: "suave", cadence: 10 },
  { name: "Alitas", priority: "media", cadence: 20 }
];

const CATEGORY_META = {
  saludable: { label: "Saludable", emoji: "🥦", score: 100, pill: "good", weight: "light" },
  balanceada: { label: "Balanceada", emoji: "🍛", score: 78, pill: "good", weight: "medium" },
  antojo: { label: "Antojito", emoji: "🍔", score: 42, pill: "warn", weight: "heavy" },
  pesada: { label: "Pesada", emoji: "🍟", score: 24, pill: "bad", weight: "heavy" },
  bebida: { label: "Bebida", emoji: "🥤", score: 50, pill: "warn", weight: "medium" },
  postre: { label: "Postre", emoji: "🍰", score: 45, pill: "warn", weight: "medium" }
};

const state = {
  meals: [],
  cravings: [],
  currentView: "registro"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function todayISO() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(dateString) {
  return parseLocalDate(dateString).toLocaleDateString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
}

function daysBetween(dateString, from = new Date()) {
  const target = parseLocalDate(dateString);
  const cleanFrom = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.max(0, Math.round((cleanFrom - target) / 86400000));
}

function getWeekStart(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d;
}

function isCurrentWeek(dateString) {
  const date = parseLocalDate(dateString);
  const weekStart = getWeekStart(new Date());
  const nextWeek = new Date(weekStart);
  nextWeek.setDate(weekStart.getDate() + 7);
  return date >= weekStart && date < nextWeek;
}

function normalizeText(value) {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function loadState() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

  if (!saved) {
    state.meals = [];
    state.cravings = DEFAULT_CRAVINGS.map((item) => ({ ...item, id: uid(), createdAt: new Date().toISOString() }));
    persist();
    return;
  }

  state.meals = Array.isArray(saved.meals) ? saved.meals : [];
  state.cravings = Array.isArray(saved.cravings) && saved.cravings.length
    ? saved.cravings
    : DEFAULT_CRAVINGS.map((item) => ({ ...item, id: uid(), createdAt: new Date().toISOString() }));
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    meals: state.meals,
    cravings: state.cravings,
    version: 2,
    updatedAt: new Date().toISOString()
  }));
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("is-visible"), 2300);
}

function categoryLabel(category) {
  const meta = CATEGORY_META[category] || CATEGORY_META.balanceada;
  return `${meta.emoji} ${meta.label}`;
}

function renderTags() {
  const grid = $("#tagGrid");
  grid.innerHTML = DEFAULT_TAGS.map(([value, label]) => `
    <label class="chip">
      <input type="checkbox" value="${value}" />
      <span>${label}</span>
    </label>
  `).join("");
}

function renderQuickPicks() {
  const container = $("#quickPicks");
  container.innerHTML = QUICK_MEALS.map((meal) => `
    <button class="chip quick-chip" type="button" data-quick="${meal.title}">${meal.title}</button>
  `).join("");
}

function applyQuickMeal(title) {
  const meal = QUICK_MEALS.find((item) => item.title === title);
  if (!meal) return;

  $("#title").value = meal.title;
  $("#category").value = meal.category;
  $$("#tagGrid input").forEach((input) => {
    input.checked = meal.tags.includes(input.value);
  });
  if (["antojo", "postre", "pesada"].includes(meal.category)) {
    $("#reason").value = "Antojo";
  }
}

function getSelectedTags() {
  return $$("#tagGrid input:checked").map((input) => input.value);
}

function setSelectedTags(tags = []) {
  $$("#tagGrid input").forEach((input) => {
    input.checked = tags.includes(input.value);
  });
}

function resetForm() {
  $("#mealForm").reset();
  $("#date").value = todayISO();
  $("#editingId").value = "";
  $("#saveBtn").textContent = "Guardar comida";
  $("#cancelEditBtn").hidden = true;
  setSelectedTags([]);
}

function mealFromForm() {
  return {
    id: $("#editingId").value || uid(),
    date: $("#date").value,
    slot: $("#slot").value,
    title: $("#title").value.trim(),
    person: $("#person").value,
    source: $("#source").value,
    category: $("#category").value,
    tags: getSelectedTags(),
    reason: $("#reason").value,
    feeling: $("#feeling").value,
    notes: $("#notes").value.trim(),
    updatedAt: new Date().toISOString()
  };
}

function saveMeal(event) {
  event.preventDefault();
  const meal = mealFromForm();

  if (!meal.date || !meal.title) {
    toast("Falta fecha o nombre de comida. Dramático, pero necesario.");
    return;
  }

  const existingIndex = state.meals.findIndex((item) => item.id === meal.id);
  if (existingIndex >= 0) {
    state.meals[existingIndex] = { ...state.meals[existingIndex], ...meal };
    toast("Comida actualizada ✨");
  } else {
    state.meals.push({ ...meal, createdAt: new Date().toISOString() });
    toast("Comida guardada 🍽️");
  }

  persist();
  resetForm();
  renderAll();
}

function editMeal(id) {
  const meal = state.meals.find((item) => item.id === id);
  if (!meal) return;

  $("#date").value = meal.date;
  $("#slot").value = meal.slot || "Almuerzo";
  $("#title").value = meal.title || "";
  $("#person").value = meal.person || "Ambos";
  $("#source").value = meal.source || "Casa";
  $("#category").value = meal.category || "balanceada";
  $("#reason").value = meal.reason || "Hambre real";
  $("#feeling").value = meal.feeling || "Bien";
  $("#notes").value = meal.notes || "";
  $("#editingId").value = meal.id;
  setSelectedTags(meal.tags || []);
  $("#saveBtn").textContent = "Guardar cambios";
  $("#cancelEditBtn").hidden = false;
  switchView("registro");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function duplicateMeal(id) {
  const meal = state.meals.find((item) => item.id === id);
  if (!meal) return;
  state.meals.push({ ...meal, id: uid(), date: todayISO(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  persist();
  renderAll();
  toast("Duplicada para hoy. Eficiencia, por fin.");
}

function deleteMeal(id) {
  const meal = state.meals.find((item) => item.id === id);
  if (!meal) return;
  const ok = confirm(`¿Borrar “${meal.title}”?`);
  if (!ok) return;
  state.meals = state.meals.filter((item) => item.id !== id);
  persist();
  renderAll();
  toast("Registro eliminado");
}

function getWeeklyMeals() {
  return state.meals.filter((meal) => isCurrentWeek(meal.date));
}

function getMealScore(meal) {
  const meta = CATEGORY_META[meal.category] || CATEGORY_META.balanceada;
  let score = meta.score;
  const tags = meal.tags || [];
  if (tags.includes("vegetales")) score += 8;
  if (tags.includes("fruta")) score += 5;
  if (tags.includes("agua")) score += 5;
  if (tags.includes("ultra")) score -= 18;
  if (tags.includes("bebidaAzucarada")) score -= 12;
  if (tags.includes("frito")) score -= 10;
  return Math.max(0, Math.min(100, score));
}

function getWeekScore() {
  const meals = getWeeklyMeals();
  if (!meals.length) return 0;
  const sum = meals.reduce((acc, meal) => acc + getMealScore(meal), 0);
  return Math.round(sum / meals.length);
}

function getCategoryCounts(meals) {
  return meals.reduce((acc, meal) => {
    const category = meal.category || "balanceada";
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {});
}

function lastMealMatching(term) {
  const normalized = normalizeText(term);
  return [...state.meals]
    .sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date))
    .find((meal) => normalizeText(meal.title).includes(normalized));
}

function renderDashboard() {
  const weeklyMeals = getWeeklyMeals();
  const score = getWeekScore();
  const cravings = weeklyMeals.filter((meal) => ["antojo", "pesada", "postre"].includes(meal.category)).length;
  const burger = lastMealMatching("hamburguesa");

  $("#weekScore").textContent = weeklyMeals.length ? `${score}%` : "0%";
  $("#weekScoreText").textContent = weeklyMeals.length ? getScoreText(score) : "Sin registros todavía";
  $("#weekTotal").textContent = weeklyMeals.length;
  $("#weekTotalText").textContent = weeklyMeals.length === 1 ? "1 registro esta semana" : "Registros esta semana";
  $("#cravingCount").textContent = cravings;
  $("#cravingText").textContent = cravings <= 2 ? "Va tranqui" : "Ojo con el festival de fritanga";

  if (burger) {
    const days = daysBetween(burger.date);
    $("#burgerDays").textContent = days === 0 ? "Hoy" : `${days}d`;
    $("#burgerText").textContent = days === 0 ? "Fue hoy, qué conveniente" : `Hace ${days} días`;
  } else {
    $("#burgerDays").textContent = "—";
    $("#burgerText").textContent = "Sin datos";
  }

  const ring = $("#scoreRing");
  ring.style.setProperty("--score", `${score * 3.6}deg`);
  $("#scoreRingText").textContent = `${score}%`;
  $("#balanceAdvice").textContent = getAdvice(score, weeklyMeals.length, cravings);
  renderWeeklyBreakdown(weeklyMeals);
}

function getScoreText(score) {
  if (score >= 78) return "Semana bastante decente";
  if (score >= 60) return "Balance aceptable";
  if (score >= 42) return "Se puede ajustar";
  return "La freidora está ganando";
}

function getAdvice(score, total, cravings) {
  if (!total) return "Apenas empiecen a registrar, esto deja de mirar al vacío.";
  if (score >= 78) return "Van bien: hay espacio para antojitos sin que la semana se vuelva una telenovela nutricional.";
  if (score >= 60) return "Semana decente. Si meten más vegetales o agua, sube rápido el balance.";
  if (cravings >= 4) return "Hay varios antojitos esta semana. No pecado, pero sí patrón. El cuerpo también lee estadísticas, qué fastidio.";
  return "La semana está medio floja. Una comida casera balanceada puede rescatar el promedio sin drama.";
}

function renderWeeklyBreakdown(meals) {
  const counts = getCategoryCounts(meals);
  const total = Math.max(1, meals.length);
  const categories = ["saludable", "balanceada", "antojo", "pesada", "postre", "bebida"];

  $("#weeklyBreakdown").innerHTML = categories.map((category) => {
    const count = counts[category] || 0;
    const percent = Math.round((count / total) * 100);
    return `
      <div class="mini-row">
        <span>${categoryLabel(category)}</span>
        <div class="bar"><span style="width:${percent}%"></span></div>
        <strong>${count}</strong>
      </div>
    `;
  }).join("");
}

function getFilteredMeals() {
  const query = normalizeText($("#searchInput").value);
  const category = $("#filterCategory").value;
  const person = $("#filterPerson").value;

  return [...state.meals]
    .sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date) || String(b.createdAt || "").localeCompare(a.createdAt || ""))
    .filter((meal) => {
      const matchesQuery = !query || normalizeText(`${meal.title} ${meal.notes} ${meal.source} ${meal.reason}`).includes(query);
      const matchesCategory = category === "all" || meal.category === category;
      const matchesPerson = person === "all" || meal.person === person || meal.person === "Ambos";
      return matchesQuery && matchesCategory && matchesPerson;
    });
}

function renderHistory() {
  const list = $("#historyList");
  const meals = getFilteredMeals();

  if (!meals.length) {
    list.innerHTML = `<div class="empty-state"><strong>No hay registros con esos filtros.</strong><span>La comida existió, pero aquí no aparece.</span></div>`;
    return;
  }

  list.innerHTML = meals.map((meal) => {
    const meta = CATEGORY_META[meal.category] || CATEGORY_META.balanceada;
    const tags = (meal.tags || []).slice(0, 5).map((tag) => `<span class="pill">${getTagLabel(tag)}</span>`).join("");
    return `
      <article class="history-item">
        <div>
          <h3>${escapeHTML(meal.title)}</h3>
          <p class="muted">${meal.slot || "Comida"} · ${meal.person || "Ambos"} · ${meal.source || "Sin origen"}</p>
          ${meal.notes ? `<p>${escapeHTML(meal.notes)}</p>` : ""}
          <div class="item-meta">
            <span class="pill ${meta.pill}">${categoryLabel(meal.category)}</span>
            <span class="pill">${meal.reason || "Sin motivo"}</span>
            <span class="pill">${meal.feeling || "Sin sensación"}</span>
            ${tags}
          </div>
          <div class="card-actions">
            <button type="button" data-action="edit" data-id="${meal.id}">Editar</button>
            <button type="button" data-action="duplicate" data-id="${meal.id}">Comí esto hoy</button>
            <button class="danger" type="button" data-action="delete" data-id="${meal.id}">Borrar</button>
          </div>
        </div>
        <div class="history-date">
          ${formatDate(meal.date)}<br />
          <span>hace ${daysBetween(meal.date)}d</span>
        </div>
      </article>
    `;
  }).join("");
}

function getTagLabel(tag) {
  const found = DEFAULT_TAGS.find(([value]) => value === tag);
  return found ? found[1] : tag;
}

function escapeHTML(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function saveCraving(event) {
  event.preventDefault();
  const name = $("#cravingName").value.trim();
  if (!name) return;

  state.cravings.push({
    id: uid(),
    name,
    priority: $("#cravingPriority").value,
    cadence: Number($("#cravingCadence").value),
    createdAt: new Date().toISOString()
  });

  $("#cravingForm").reset();
  $("#cravingCadence").value = "15";
  persist();
  renderAll();
  toast("Antojo guardado. El caos ahora tiene nombre.");
}

function lastMealForCraving(name) {
  const term = normalizeText(name);
  return [...state.meals]
    .sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date))
    .find((meal) => normalizeText(meal.title).includes(term) || term.includes(normalizeText(meal.title)));
}

function cravingStatus(craving) {
  const last = lastMealForCraving(craving.name);
  if (!last) return { text: "Nunca registrado", ready: true, days: null };
  const days = daysBetween(last.date);
  return {
    text: days >= Number(craving.cadence) ? `Listo: hace ${days} días` : `Mejor esperar ${Number(craving.cadence) - days} días`,
    ready: days >= Number(craving.cadence),
    days
  };
}

function renderCravings() {
  const list = $("#cravingsList");
  if (!state.cravings.length) {
    list.innerHTML = `<div class="empty-state"><strong>No hay antojitos guardados.</strong><span>Una tragedia administrativamente solucionable.</span></div>`;
    return;
  }

  list.innerHTML = state.cravings.map((craving) => {
    const status = cravingStatus(craving);
    return `
      <article class="craving-item">
        <h3>${escapeHTML(craving.name)}</h3>
        <p class="muted">Prioridad ${craving.priority} · ideal cada ${craving.cadence} días</p>
        <div class="item-meta">
          <span class="pill ${status.ready ? "good" : "warn"}">${status.text}</span>
        </div>
        <div class="card-actions">
          <button type="button" data-action="eat-craving" data-id="${craving.id}">Registrar hoy</button>
          <button class="danger" type="button" data-action="delete-craving" data-id="${craving.id}">Quitar</button>
        </div>
      </article>
    `;
  }).join("");
}

function eatCraving(id) {
  const craving = state.cravings.find((item) => item.id === id);
  if (!craving) return;
  const quick = QUICK_MEALS.find((item) => normalizeText(item.title) === normalizeText(craving.name));
  state.meals.push({
    id: uid(),
    date: todayISO(),
    slot: "Antojo",
    title: craving.name,
    person: "Ambos",
    source: "Otro",
    category: quick?.category || "antojo",
    tags: quick?.tags || [],
    reason: "Antojo",
    feeling: "Normal",
    notes: "Registrado desde lista de antojos.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  persist();
  renderAll();
  toast("Antojo registrado para hoy 🍔");
}

function deleteCraving(id) {
  const craving = state.cravings.find((item) => item.id === id);
  if (!craving) return;
  const ok = confirm(`¿Quitar “${craving.name}” de antojos?`);
  if (!ok) return;
  state.cravings = state.cravings.filter((item) => item.id !== id);
  persist();
  renderAll();
}

function buildSuggestionPool() {
  const fromQuick = QUICK_MEALS.map((item) => ({ ...item, source: "favoritos" }));
  const fromCravings = state.cravings.map((item) => {
    const quick = QUICK_MEALS.find((meal) => normalizeText(meal.title) === normalizeText(item.name));
    return {
      title: item.name,
      category: quick?.category || "antojo",
      tags: quick?.tags || [],
      priority: item.priority,
      cadence: item.cadence,
      source: "antojos"
    };
  });
  const fromHistory = uniqueByTitle(state.meals.map((meal) => ({
    title: meal.title,
    category: meal.category,
    tags: meal.tags || [],
    source: "historial"
  })));

  return uniqueByTitle([...fromCravings, ...fromHistory, ...fromQuick]);
}

function uniqueByTitle(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = normalizeText(item.title);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function suggestMeals() {
  const mode = $("#decisionMode").value;
  const weight = $("#decisionWeight").value;
  const pool = buildSuggestionPool();
  let candidates = pool.map((item) => scoreSuggestion(item, mode));

  if (weight !== "all") {
    candidates = candidates.filter((item) => (CATEGORY_META[item.category] || CATEGORY_META.balanceada).weight === weight);
  }

  if (mode === "healthy") {
    candidates = candidates.filter((item) => ["saludable", "balanceada"].includes(item.category));
  }

  if (mode === "craving") {
    candidates = candidates.filter((item) => ["antojo", "postre", "pesada"].includes(item.category));
  }

  if (!candidates.length) {
    candidates = pool.map((item) => scoreSuggestion(item, "surprise"));
  }

  const picked = candidates
    .sort((a, b) => b.score - a.score + Math.random() - .5)
    .slice(0, 3);

  renderSuggestions(picked, mode);
}

function scoreSuggestion(item, mode) {
  const last = lastMealMatching(item.title);
  const days = last ? daysBetween(last.date) : 999;
  const meta = CATEGORY_META[item.category] || CATEGORY_META.balanceada;
  let score = days;

  if (mode === "balance" && ["balanceada", "saludable"].includes(item.category)) score += 80;
  if (mode === "healthy" && item.category === "saludable") score += 120;
  if (mode === "craving" && ["antojo", "postre", "pesada"].includes(item.category)) score += 90;
  if (mode === "rare") score += Math.min(days, 90) * 2;
  if (mode === "surprise") score += Math.random() * 120;
  if (item.source === "antojos") score += 25;
  if ((item.tags || []).includes("vegetales")) score += 8;
  if ((item.tags || []).includes("ultra")) score -= 12;

  return { ...item, score, days, healthScore: meta.score };
}

function renderSuggestions(items, mode) {
  const box = $("#suggestionBox");
  if (!items.length) {
    box.className = "suggestion-box empty-state";
    box.innerHTML = `<strong>No encontré sugerencias.</strong><span>Ni la app pudo con ese nivel de indecisión.</span>`;
    return;
  }

  box.className = "suggestion-box";
  box.innerHTML = items.map((item, index) => {
    const meta = CATEGORY_META[item.category] || CATEGORY_META.balanceada;
    return `
      <article class="suggestion-card">
        <h3>${index === 0 ? "⭐ " : ""}${escapeHTML(item.title)}</h3>
        <p class="muted">${getSuggestionReason(item, mode)}</p>
        <div class="item-meta">
          <span class="pill ${meta.pill}">${categoryLabel(item.category)}</span>
          <span class="pill">${item.days === 999 ? "Nunca registrado" : `Hace ${item.days} días`}</span>
          <span class="pill">Origen: ${item.source}</span>
        </div>
        <div class="card-actions">
          <button type="button" data-action="register-suggestion" data-title="${escapeHTML(item.title)}">Registrar hoy</button>
          <button type="button" data-action="crave-suggestion" data-title="${escapeHTML(item.title)}">Guardar como antojo</button>
        </div>
      </article>
    `;
  }).join("");
}

function getSuggestionReason(item, mode) {
  if (item.days === 999) return "No aparece en el historial. Puede ser buena idea probar o registrar por primera vez.";
  if (mode === "rare") return `Hace ${item.days} días no lo registran. La nostalgia culinaria también necesita administración.`;
  if (mode === "healthy") return "Suma al balance sin exigirles convertirse en monjes del brócoli.";
  if (mode === "craving") return `Antojo razonable: lo último fue hace ${item.days} días.`;
  if (mode === "balance") return "Opción para no caer directo en la trampa de comer cualquier cosa por cansancio.";
  return "La app lo eligió mezclando historial, frecuencia y un poquito de caos controlado.";
}

function registerSuggestion(title) {
  const item = buildSuggestionPool().find((entry) => normalizeText(entry.title) === normalizeText(title));
  if (!item) return;
  state.meals.push({
    id: uid(),
    date: todayISO(),
    slot: "Almuerzo",
    title: item.title,
    person: $("#decisionPerson").value,
    source: item.source === "historial" ? "Otro" : "Sugerencia app",
    category: item.category || "balanceada",
    tags: item.tags || [],
    reason: "Rutina",
    feeling: "Normal",
    notes: "Registrado desde sugerencias.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  persist();
  renderAll();
  toast("Sugerencia registrada 🍽️");
}

function craveSuggestion(title) {
  const exists = state.cravings.some((item) => normalizeText(item.name) === normalizeText(title));
  if (exists) {
    toast("Ese antojo ya estaba guardado, porque sí, el deseo insiste.");
    return;
  }
  state.cravings.push({ id: uid(), name: title, priority: "media", cadence: 15, createdAt: new Date().toISOString() });
  persist();
  renderAll();
  toast("Guardado como antojo ✨");
}

function switchView(view) {
  state.currentView = view;
  $$(".tab").forEach((tab) => tab.classList.toggle("is-active", tab.dataset.view === view));
  $$(".view").forEach((section) => section.classList.toggle("is-visible", section.id === `view-${view}`));
}

function clearFilters() {
  $("#searchInput").value = "";
  $("#filterCategory").value = "all";
  $("#filterPerson").value = "all";
  renderHistory();
}

function exportData() {
  const payload = {
    app: "Brújula de Comidas",
    version: 2,
    exportedAt: new Date().toISOString(),
    meals: state.meals,
    cravings: state.cravings
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `brujula-comidas-${todayISO()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  toast("Datos exportados");
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.meals) || !Array.isArray(data.cravings)) {
        throw new Error("Formato inválido");
      }
      state.meals = data.meals;
      state.cravings = data.cravings;
      persist();
      renderAll();
      toast("Datos importados");
    } catch (error) {
      toast("Ese JSON no tiene el formato esperado");
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

function resetData() {
  const ok = confirm("¿Borrar comidas y antojos? Esto no tiene deshacer, porque la vida ya era suficientemente intensa.");
  if (!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  loadState();
  resetForm();
  renderAll();
  toast("Datos reiniciados");
}

function renderAll() {
  renderDashboard();
  renderHistory();
  renderCravings();
}

function bindEvents() {
  $$(".tab").forEach((tab) => tab.addEventListener("click", () => switchView(tab.dataset.view)));
  $("#mealForm").addEventListener("submit", saveMeal);
  $("#cancelEditBtn").addEventListener("click", resetForm);
  $("#fillTodayBtn").addEventListener("click", () => {
    $("#date").value = todayISO();
    toast("Fecha puesta en hoy");
  });
  $("#quickPicks").addEventListener("click", (event) => {
    const button = event.target.closest("[data-quick]");
    if (button) applyQuickMeal(button.dataset.quick);
  });
  $("#historyList").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "edit") editMeal(id);
    if (action === "duplicate") duplicateMeal(id);
    if (action === "delete") deleteMeal(id);
  });
  ["#searchInput", "#filterCategory", "#filterPerson"].forEach((selector) => {
    $(selector).addEventListener("input", renderHistory);
  });
  $("#clearFiltersBtn").addEventListener("click", clearFilters);
  $("#cravingForm").addEventListener("submit", saveCraving);
  $("#cravingsList").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "eat-craving") eatCraving(id);
    if (action === "delete-craving") deleteCraving(id);
  });
  $("#suggestBtn").addEventListener("click", suggestMeals);
  $("#suggestionBox").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const title = button.dataset.title;
    if (button.dataset.action === "register-suggestion") registerSuggestion(title);
    if (button.dataset.action === "crave-suggestion") craveSuggestion(title);
  });
  $("#exportBtn").addEventListener("click", exportData);
  $("#importInput").addEventListener("change", importData);
  $("#resetBtn").addEventListener("click", resetData);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

function init() {
  renderTags();
  renderQuickPicks();
  loadState();
  resetForm();
  bindEvents();
  renderAll();
  registerServiceWorker();
}

init();
