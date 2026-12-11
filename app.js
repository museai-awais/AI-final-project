/* ============================================================
   VeggieLens — app.js
   Pure HTML/CSS/JavaScript — no frameworks.
   Flow: photo -> Teachable Machine model (TensorFlow.js)
         -> vegetable name -> recipe API -> recipe cards
   Recipe APIs:
     1) Spoonacular (free tier, 150 req/day) — set key below
     2) TheMealDB (100% free, no key) — automatic fallback
   Model: 22 classes trained in Teachable Machine (model/ folder)
   ============================================================ */

// ---------- CONFIG ----------
const SPOONACULAR_API_KEY = ""; // <-- paste your free key here (spoonacular.com/food-api). Empty = TheMealDB is used.
const MODEL_URL = "model/model.json";
const MODEL_METADATA_URL = "model/metadata.json";
// If the AI's best guess is below this confidence, it is NOT shown as a
// result — an error popup is shown instead (no random low-confidence guess).
const MIN_CONFIDENCE = 0.6; // 60%

// ---------- VEGETABLE DATA ----------
// id MUST match the Teachable Machine class label (lowercase, trimmed).
// mealdb = TheMealDB ingredient name (verified live); spoon = Spoonacular query.
const VEGGIES = [
  { id: "potato",       name: "Potato",            urdu: "Aloo · آلو",            emoji: "🥔", mealdb: "potatoes",     spoon: "potato" },
  { id: "bean",         name: "Green Bean",        urdu: "Phali · پھلی",          emoji: "🫘", mealdb: "green beans",  spoon: "green beans" },
  { id: "bitter-gourd", name: "Bitter Gourd",      urdu: "Kareela · کریلا",        emoji: "🥒", mealdb: "bitter gourd", spoon: "bitter gourd" },
  { id: "bottle-gourd", name: "Bottle Gourd",      urdu: "Lauki · لوکی",          emoji: "🍈", mealdb: "bottle gourd", spoon: "bottle gourd" },
  { id: "broccoli",     name: "Broccoli",          urdu: "Broccoli · بروکلی",     emoji: "🥦", mealdb: "broccoli",     spoon: "broccoli" },
  { id: "cabbage",      name: "Cabbage",           urdu: "Band Gobhi · بند گوبھی", emoji: "🥬", mealdb: "cabbage",      spoon: "cabbage" },
  { id: "capsicum",     name: "Capsicum",          urdu: "Shimla Mirch · شملہ مرچ", emoji: "🫑", mealdb: "pepper",     spoon: "bell pepper" },
  { id: "carrot",       name: "Carrot",            urdu: "Gaajar · گاجر",         emoji: "🥕", mealdb: "carrots",      spoon: "carrot" },
  { id: "cauliflower",  name: "Cauliflower",       urdu: "Gobhi · گوبھی",         emoji: "🌸", mealdb: "cauliflower",  spoon: "cauliflower" },
  { id: "radish",       name: "Radish",            urdu: "Mooli · مولی",          emoji: "🍠", mealdb: "radish",       spoon: "radish" },
  { id: "tomato",       name: "Tomato",            urdu: "Tamatar · ٹماٹر",       emoji: "🍅", mealdb: "tomato",       spoon: "tomato" },
  { id: "onion",        name: "Onion",             urdu: "Pyaaz · پیاز",          emoji: "🧅", mealdb: "onion",        spoon: "onion" },
  { id: "beetroot",     name: "Beetroot",          urdu: "Chukandar · چقندر",     emoji: "🫜", mealdb: "beetroot",     spoon: "beetroot" },
  { id: "chilli pepper",name: "Chilli Pepper",     urdu: "Lal Mirch · لال مرچ",   emoji: "🌶️", mealdb: "chilli",      spoon: "chili pepper" },
  { id: "eggplant",     name: "Eggplant",          urdu: "Baingan · بینگن",        emoji: "🍆", mealdb: "aubergine",    spoon: "eggplant" },
  { id: "garlic",       name: "Garlic",            urdu: "Lehsan · لہسن",         emoji: "🧄", mealdb: "garlic",       spoon: "garlic" },
  { id: "ginger",       name: "Ginger",            urdu: "Adrak · ادرک",          emoji: "🫚", mealdb: "ginger",       spoon: "ginger" },
  { id: "soy beans",    name: "Soy Beans",         urdu: "Soya Bean · سویا بین",   emoji: "🫛", mealdb: "soy beans",    spoon: "soy beans" },
  { id: "spinach",      name: "Spinach",           urdu: "Palak · پالک",          emoji: "🌿", mealdb: "spinach",      spoon: "spinach" },
  { id: "turnip",       name: "Turnip",            urdu: "Shaljam · شلجم",        emoji: "🌰", mealdb: "turnip",       spoon: "turnip" },
  { id: "pumpkin",      name: "Pumpkin",           urdu: "Kaddu · کدو",           emoji: "🎃", mealdb: "pumpkin",      spoon: "pumpkin" },
  { id: "ladyfinger",   name: "Ladyfinger (Okra)", urdu: "Bhindi · بھنڈی",        emoji: "🌱", mealdb: "okra",         spoon: "okra" },
];

// Popular chips shown under the detector (subset of VEGGIES).
const POPULAR_IDS = ["potato", "tomato", "onion", "ladyfinger", "carrot", "cauliflower", "capsicum", "eggplant"];

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const dropZone = $("dropZone"), fileInput = $("fileInput"), cameraInput = $("cameraInput");
const previewImg = $("previewImg"), dropEmpty = $("dropEmpty");
const cameraView = $("cameraView"), cameraPreview = $("cameraPreview");
const detectBtn = $("detectBtn"), resetBtn = $("resetBtn");
const resultEmpty = $("resultEmpty"), resultLoading = $("resultLoading"), resultBody = $("resultBody");
const recipesGrid = $("recipesGrid"), recipesLoading = $("recipesLoading"), recipesEmpty = $("recipesEmpty");

// ---------- STATE ----------
let model = null;          // Teachable Machine model (null = demo mode)
let modelReady = false;
let uploadedImage = null;  // HTMLImageElement of uploaded photo
let currentVeggie = null;
let cameraStream = null;   // live webcam MediaStream (null when camera is off)

// ---------- INIT ----------
init();

async function init() {
  populateManualSelect();
  buildChips();
  buildVeggieGrid();
  wireUploadEvents();
  initNavbar();
  initReveal();
  initCounters();
  await loadModel(); // tries model/ folder; falls back to demo mode silently
}

// ---------- UI: NAVBAR / REVEAL / COUNTERS ----------
function initNavbar() {
  const nav = $("navbar");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((el) => observer.observe(el));
}

function initCounters() {
  const counters = document.querySelectorAll(".counter");
  if (!("IntersectionObserver" in window)) {
    counters.forEach((el) => { el.textContent = (el.dataset.prefix || "") + el.dataset.count + (el.dataset.suffix || ""); });
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      observer.unobserve(el);
      const target = +el.dataset.count;
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const duration = 1200;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        el.textContent = prefix + Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  counters.forEach((el) => observer.observe(el));
}

// ---------- ERROR POPUP (in-page, always visible — never a native alert) ----------
function showError(title, message) {
  $("errorTitle").textContent = title;
  $("errorMessage").textContent = message;
  $("errorModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
function closeError() {
  $("errorModal").classList.add("hidden");
  document.body.style.overflow = "";
}
$("errorClose").addEventListener("click", closeError);
$("errorBackdrop").addEventListener("click", closeError);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeError(); closeModal(); } });

// ---------- 1) LOAD TEACHABLE MACHINE MODEL ----------
async function loadModel() {
  try {
    const res = await fetch(MODEL_URL, { method: "HEAD" });
    if (!res.ok) throw new Error("model.json not found");
    model = await tmImage.load(MODEL_URL, MODEL_METADATA_URL);
    modelReady = true;
    console.log("✅ Teachable Machine model loaded. Classes:", model.getTotalClasses());
  } catch (err) {
    modelReady = false;
    $("modelBanner").classList.remove("hidden");
    console.warn("Demo mode — no model in model/ folder yet. See model/README.md");
  }
}

// ---------- 2) UPLOAD / DRAG-DROP / CAMERA ----------
function wireUploadEvents() {
  $("browseBtn").addEventListener("click", (e) => { e.stopPropagation(); fileInput.click(); });
  $("cameraBtn").addEventListener("click", (e) => { e.stopPropagation(); cameraInput.click(); });
  $("liveCamBtn").addEventListener("click", (e) => { e.stopPropagation(); startCamera(); });
  $("captureBtn").addEventListener("click", (e) => { e.stopPropagation(); capturePhoto(); });
  $("stopCamBtn").addEventListener("click", (e) => { e.stopPropagation(); stopCamera(); });
  dropZone.addEventListener("click", (e) => {
    // Don't open the file picker when the camera is open or a button was clicked
    if (e.target.closest("button") || !cameraView.classList.contains("hidden")) return;
    fileInput.click();
  });
  dropZone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
  fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));
  cameraInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

  ["dragenter", "dragover"].forEach((ev) =>
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); }));
  ["dragleave", "drop"].forEach((ev) =>
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove("drag-over"); }));
  dropZone.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));

  detectBtn.addEventListener("click", runDetection);
  resetBtn.addEventListener("click", resetAll);
  $("getRecipesBtn").addEventListener("click", () => currentVeggie && fetchRecipes(currentVeggie));
  $("manualBtn").addEventListener("click", () => {
    const veg = VEGGIES.find((v) => v.id === $("manualSelect").value);
    if (!veg) return showError("Select a vegetable", "Please select a vegetable first.");
    showResult(veg, 100, []);
    currentVeggie = veg;
    fetchRecipes(veg);
  });
}

// ---------- 2b) LIVE CAMERA (in-browser webcam) ----------
async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return showError("Camera not supported", "Camera is not supported in this browser.\nPlease use Chrome, Edge or Firefox, or upload a photo from the gallery instead.");
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    cameraPreview.srcObject = cameraStream;
    await cameraPreview.play();
    dropEmpty.classList.add("hidden");
    previewImg.classList.add("hidden");
    cameraView.classList.remove("hidden");
    detectBtn.disabled = true;
    resetBtn.disabled = false;
  } catch (err) {
    stopCamera();
    const e = cameraError(err); // show the REAL error, not a generic one
    showError(e.title, e.message);
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
  }
  cameraPreview.srcObject = null;
  cameraView.classList.add("hidden");
  if (!previewImg.src) dropEmpty.classList.remove("hidden");
}

function capturePhoto() {
  if (!cameraStream || !cameraPreview.videoWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = cameraPreview.videoWidth;
  canvas.height = cameraPreview.videoHeight;
  canvas.getContext("2d").drawImage(cameraPreview, 0, 0);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  stopCamera();
  previewImg.src = dataUrl;
  previewImg.classList.remove("hidden");
  dropEmpty.classList.add("hidden");
  uploadedImage = new Image();
  uploadedImage.src = dataUrl;
  detectBtn.disabled = false;
  resetBtn.disabled = false;
}

// Real, specific camera error messages (shown in the popup)
function cameraError(err) {
  switch (err && err.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return { title: "Camera permission denied", message: "Click the lock icon in the address bar → Camera → Allow, then reload the page and try again." };
    case "NotFoundError":
    case "OverconstrainedError":
      return { title: "No camera found", message: "No camera was found on this device.\nPlease upload a photo from the gallery instead." };
    case "NotReadableError":
    case "AbortError":
      return { title: "Camera is busy", message: "The camera could not start.\nClose other apps using the camera (Zoom, Teams, etc.) and try again." };
    default:
      return { title: "Camera could not start", message: "Error: " + (err && err.message ? err.message : err) };
  }
}

function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) return showError("Not an image", "Please upload an image file (JPG/PNG).");
  const reader = new FileReader();
  reader.onload = (e) => {
    previewImg.src = e.target.result;
    previewImg.classList.remove("hidden");
    dropEmpty.classList.add("hidden");
    uploadedImage = new Image();
    uploadedImage.src = e.target.result;
    detectBtn.disabled = false;
    resetBtn.disabled = false;
    document.getElementById("upload").scrollIntoView({ behavior: "smooth", block: "center" });
  };
  reader.readAsDataURL(file);
}

function resetAll() {
  stopCamera();
  previewImg.src = "";
  previewImg.classList.add("hidden");
  dropEmpty.classList.remove("hidden");
  fileInput.value = ""; cameraInput.value = "";
  detectBtn.disabled = true; resetBtn.disabled = true;
  uploadedImage = null; currentVeggie = null;
  resultBody.classList.add("hidden");
  resultLoading.classList.add("hidden");
  resultEmpty.classList.remove("hidden");
  recipesGrid.innerHTML = "";
  $("recipesTitle").textContent = "🍽️ Recipes";
  $("recipesSub").textContent = "Detect a vegetable above and recipes will appear here.";
}

// ---------- 3) AI DETECTION ----------
async function runDetection() {
  if (!uploadedImage) return;
  resultEmpty.classList.add("hidden");
  resultBody.classList.add("hidden");
  resultLoading.classList.remove("hidden");

  // Demo mode: no trained model yet — ask user to pick manually
  if (!modelReady) {
    resultLoading.classList.add("hidden");
    resultEmpty.classList.remove("hidden");
    showError("AI model is not trained yet", "Train it in Teachable Machine and put the files in the model/ folder (see model/README.md).\nFor now, pick the vegetable manually from the dropdown below.");
    $("manualSelect").focus();
    return;
  }

  try {
    const predictions = await model.predict(uploadedImage);
    const sorted = [...predictions].sort((a, b) => b.probability - a.probability);
    const top = sorted[0];
    const label = top.className.toLowerCase().trim();
    const topPct = Math.round(top.probability * 100);
    // No clear match: show the REAL error in a popup, never a random guess
    if (top.probability < MIN_CONFIDENCE) {
      resultLoading.classList.add("hidden");
      resultEmpty.classList.remove("hidden");
      return showError(
        "AI is not sure about this photo",
        `Best match: ${top.className.trim()} — only ${topPct}% confidence (needs at least ${Math.round(MIN_CONFIDENCE * 100)}%).\nPlease try a clearer, well-lit photo of ONE vegetable, filling most of the frame.`
      );
    }
    const veg = VEGGIES.find((v) => v.id === label)
             || VEGGIES.find((v) => label.includes(v.id));
    resultLoading.classList.add("hidden");
    if (!veg) return showError("Could not recognise", "Sorry, I could not recognise this vegetable. Try a clearer photo.");
    currentVeggie = veg;
    showResult(veg, Math.round(top.probability * 100),
      sorted.slice(0, 3).map((p) => ({ name: p.className.trim(), pct: +(p.probability * 100).toFixed(1) })));
  } catch (err) {
    resultLoading.classList.add("hidden");
    resultEmpty.classList.remove("hidden");
    showError("Detection failed", "Something went wrong while analysing the photo. Please try again with another photo.");
    console.error(err);
  }
}

function showResult(veg, confidence, top3) {
  resultEmpty.classList.add("hidden");
  resultLoading.classList.add("hidden");
  resultBody.classList.remove("hidden");
  $("resultEmoji").textContent = veg.emoji;
  $("resultName").textContent = veg.name;
  $("resultUrdu").textContent = veg.urdu;
  $("confidenceValue").textContent = confidence + "%";
  requestAnimationFrame(() => { $("confidenceFill").style.width = confidence + "%"; });
  $("topPredictions").innerHTML = top3.length
    ? top3.map((p) => `
        <div class="pred-row">
          <span class="pred-name">${escapeHtml(p.name)}</span>
          <span class="pred-bar"><span class="pred-fill" style="display:block;width:${p.pct}%"></span></span>
          <span class="pred-pct">${p.pct}%</span>
        </div>`).join("")
    : "";
}

// ---------- 4) RECIPES FROM FREE API ----------
async function fetchRecipes(veg) {
  $("recipesTitle").textContent = `🍽️ ${veg.emoji} ${veg.name} Recipes`;
  $("recipesSub").textContent = `Fresh ideas to cook with ${veg.name.toLowerCase()} (${veg.urdu}).`;
  recipesGrid.innerHTML = "";
  recipesEmpty.classList.add("hidden");
  recipesLoading.classList.remove("hidden");
  document.getElementById("recipes").scrollIntoView({ behavior: "smooth" });

  try {
    const recipes = SPOONACULAR_API_KEY
      ? await fetchFromSpoonacular(veg)
      : await fetchFromMealDB(veg);
    recipesLoading.classList.add("hidden");
    if (!recipes.length) return recipesEmpty.classList.remove("hidden");
    renderRecipes(recipes);
  } catch (err) {
    console.error(err);
    recipesLoading.classList.add("hidden");
    // If Spoonacular fails (e.g. quota), fall back to TheMealDB automatically
    if (SPOONACULAR_API_KEY) {
      try {
        const recipes = await fetchFromMealDB(veg);
        if (recipes.length) return renderRecipes(recipes);
      } catch (_) { /* fall through */ }
    }
    recipesEmpty.classList.remove("hidden");
  }
}

// --- Option A: Spoonacular (free tier) ---
async function fetchFromSpoonacular(veg) {
  const url = `https://api.spoonacular.com/recipes/complexSearch?query=${encodeURIComponent(veg.spoon)}&number=6&addRecipeInformation=true&apiKey=${SPOONACULAR_API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Spoonacular error: " + res.status);
  const data = await res.json();
  return (data.results || []).map((r) => ({
    title: r.title,
    image: r.image,
    category: r.dishTypes?.[0] || "Main course",
    area: r.cuisines?.[0] || "International",
    time: r.readyInMinutes ? `${r.readyInMinutes} min` : "—",
    ingredients: (r.extendedIngredients || []).map((i) => i.original),
    instructions: r.instructions || r.summary?.replace(/<[^>]*>/g, "") || "See full recipe on the source site.",
    source: r.sourceUrl || r.spoonacularSourceUrl || "#",
  }));
}

// --- Option B: TheMealDB (100% free, no key) ---
async function fetchFromMealDB(veg) {
  const listRes = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(veg.mealdb)}`);
  if (!listRes.ok) throw new Error("TheMealDB error: " + listRes.status);
  const list = await listRes.json();
  let meals = list.meals || [];
  // Fallback: if the ingredient filter finds nothing, try a meal-name search
  if (!meals.length) {
    const sRes = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(veg.mealdb)}`);
    if (sRes.ok) {
      const sData = await sRes.json();
      meals = sData.meals || [];
    }
  }
  meals = meals.slice(0, 6);
  // allSettled: one failed lookup must not kill the other recipes
  const settled = await Promise.allSettled(
    meals.map(async (m) => {
      const r = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${m.idMeal}`);
      if (!r.ok) throw new Error("lookup failed");
      const d = await r.json();
      return d.meals?.[0];
    })
  );
  const details = settled.filter((s) => s.status === "fulfilled" && s.value).map((s) => s.value);
  return details.filter(Boolean).map((m) => ({
    title: m.strMeal,
    image: m.strMealThumb,
    category: m.strCategory || "Main course",
    area: m.strArea || "International",
    time: "—",
    ingredients: collectMealDBIngredients(m),
    instructions: m.strInstructions || "See full recipe on the source site.",
    source: m.strSource || `https://www.themealdb.com/meal/${m.idMeal}`,
  }));
}

function collectMealDBIngredients(meal) {
  const out = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const qty = meal[`strMeasure${i}`];
    if (ing && ing.trim()) out.push(qty && qty.trim() ? `${ing.trim()} — ${qty.trim()}` : ing.trim());
  }
  return out;
}

// ---------- 5) RENDER RECIPES + MODAL ----------
function renderRecipes(recipes) {
  recipesGrid.innerHTML = recipes.map((r, i) => `
    <article class="recipe-card" data-index="${i}" style="animation-delay:${i * 0.08}s">
      <img src="${r.image}" alt="${escapeHtml(r.title)}" loading="lazy" />
      <div class="recipe-body">
        <h3>${escapeHtml(r.title)}</h3>
        <div class="recipe-tags">
          <span class="tag">${escapeHtml(r.category)}</span>
          <span class="tag amber">${escapeHtml(r.area)}</span>
        </div>
        <p class="recipe-meta">${r.time !== "—" ? `⏱ ${r.time} &nbsp;·&nbsp; ` : ""}🛒 ${r.ingredients.length} ingredients</p>
        <span class="recipe-link">View full recipe →</span>
      </div>
    </article>`).join("");
  recipesGrid.querySelectorAll(".recipe-card").forEach((card) =>
    card.addEventListener("click", () => openModal(recipes[+card.dataset.index])));
}

function openModal(r) {
  $("modalImg").src = r.image;
  $("modalTitle").textContent = r.title;
  $("modalMeta").textContent = `${r.category} · ${r.area}${r.time !== "—" ? ` · ⏱ ${r.time}` : ""}`;
  $("modalIngredients").innerHTML = r.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join("") || "<li>No ingredient list available.</li>";
  $("modalInstructions").textContent = r.instructions;
  const src = $("modalSource");
  src.href = r.source;
  src.style.display = r.source === "#" ? "none" : "inline-flex";
  $("recipeModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
function closeModal() {
  $("recipeModal").classList.add("hidden");
  document.body.style.overflow = "";
}
$("modalClose").addEventListener("click", closeModal);
$("modalBackdrop").addEventListener("click", closeModal);

// ---------- HELPERS ----------
function populateManualSelect() {
  $("manualSelect").innerHTML =
    `<option value="">— Select vegetable —</option>` +
    VEGGIES.map((v) => `<option value="${v.id}">${v.emoji} ${v.name} (${v.urdu})</option>`).join("");
}

function buildChips() {
  const popular = POPULAR_IDS.map((id) => VEGGIES.find((v) => v.id === id)).filter(Boolean);
  $("veggieChips").innerHTML = popular.map((v) =>
    `<button class="chip" data-veg="${v.id}">${v.emoji} ${v.name}</button>`).join("");
  document.querySelectorAll("#veggieChips .chip").forEach((chip) =>
    chip.addEventListener("click", () => selectVeggie(chip.dataset.veg)));
}

function buildVeggieGrid() {
  $("veggieGrid").innerHTML = VEGGIES.map((v) => `
    <button class="veggie-card" data-veg="${v.id}">
      <span class="veggie-emoji" aria-hidden="true">${v.emoji}</span>
      <strong>${v.name}</strong>
      <span>${v.urdu}</span>
    </button>`).join("");
  document.querySelectorAll("#veggieGrid .veggie-card").forEach((card) =>
    card.addEventListener("click", () => selectVeggie(card.dataset.veg)));
}

function selectVeggie(id) {
  const veg = VEGGIES.find((v) => v.id === id);
  if (!veg) return;
  currentVeggie = veg;
  showResult(veg, 100, []);
  fetchRecipes(veg);
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
