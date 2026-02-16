const STORAGE_KEY = "a16_events_v2";

const defaultEvents = [
  // This week
  {
    id: crypto.randomUUID(),
    name: "Tirana Jazz Night",
    date: addDaysISO(2),
    time: "20:00",
    category: "Concert",
    city: "Tirana",
    venue: "City Center Stage",
    description: "Live jazz set with local musicians and guest performers.",
    imageUrl: "./img/jazz-night.jpg"
  },
  {
    id: crypto.randomUUID(),
    name: "Durrës Food Market",
    date: addDaysISO(4),
    time: "12:00",
    category: "Festival",
    city: "Durrës",
    venue: "Seaside Promenade",
    description: "Street food, local vendors, and music by the sea.",
    imageUrl: "img/durres-food-market.jpg"
  },

  // Upcoming
  {
    id: crypto.randomUUID(),
    name: "Vlorë Summer Open-Air",
    date: addDaysISO(13),
    time: "19:30",
    category: "Concert",
    city: "Vlorë",
    venue: "Lungomare",
    description: "Open-air show with performances across genres.",
    imageUrl: "img/summer-festival.jpg"
  },
  {
    id: crypto.randomUUID(),
    name: "Korçë Tech Meetup",
    date: addDaysISO(18),
    time: "18:30",
    category: "Meetup",
    city: "Korçë",
    venue: "Innovation Space",
    description: "Short talks, networking, and project showcases.",
    imageUrl: "img/korce-meet-up.webp"
  },

  // Past
  {
    id: crypto.randomUUID(),
    name: "Shkodër Art Walk",
    date: addDaysISO(-10),
    time: "17:00",
    category: "Exhibition",
    city: "Shkodër",
    venue: "Old Town",
    description: "Gallery stops and outdoor installations across the city.",
    imageUrl: "img/shkoder-art-work.jpg"
  }
];

let state = {
  events: loadEvents(),
  search: "",
  city: "",
  category: "",
  dateRange: "all",
  tab: "all",
  sort: "dateAsc"
};

// Elements
const searchInput = document.getElementById("searchInput");

const cityFilter = document.getElementById("cityFilter");
const categoryFilter = document.getElementById("categoryFilter");
const dateRange = document.getElementById("dateRange");

const cityFilterTop = document.getElementById("cityFilterTop");
const categoryFilterTop = document.getElementById("categoryFilterTop");
const sortSelect = document.getElementById("sortSelect");
const clearBtn = document.getElementById("clearBtn");

const resultCount = document.getElementById("resultCount");
const statsEl = document.getElementById("stats");

const gridWeek = document.getElementById("gridWeek");
const gridUpcoming = document.getElementById("gridUpcoming");
const gridPast = document.getElementById("gridPast");

const countWeek = document.getElementById("countWeek");
const countUpcoming = document.getElementById("countUpcoming");
const countPast = document.getElementById("countPast");

const emptyState = document.getElementById("emptyState");

const detailsModal = document.getElementById("detailsModal");
const detailsTitle = document.getElementById("detailsTitle");
const detailsBody = document.getElementById("detailsBody");
const deleteBtn = document.getElementById("deleteBtn");

const createModal = document.getElementById("createModal");
const openCreateBtn = document.getElementById("openCreateBtn");
const closeCreateBtn = document.getElementById("closeCreateBtn");
const cancelCreateBtn = document.getElementById("cancelCreateBtn");
const createForm = document.getElementById("createForm");

let selectedId = null;

wire();
render();

function wire(){
  searchInput.addEventListener("input", (e) => {
    state.search = e.target.value.trim();
    render();
  });

  // Left filters
  cityFilter.addEventListener("change", (e) => { state.city = e.target.value; syncTopFilters(); render(); });
  categoryFilter.addEventListener("change", (e) => { state.category = e.target.value; syncTopFilters(); render(); });
  dateRange.addEventListener("change", (e) => { state.dateRange = e.target.value; setTabFromDateRange(); render(); });

  // Top filters
  cityFilterTop.addEventListener("change", (e) => { state.city = e.target.value; syncSideFilters(); render(); });
  categoryFilterTop.addEventListener("change", (e) => { state.category = e.target.value; syncSideFilters(); render(); });
  sortSelect.addEventListener("change", (e) => { state.sort = e.target.value; render(); });

  clearBtn.addEventListener("click", () => {
    state.search = "";
    state.city = "";
    state.category = "";
    state.dateRange = "all";
    state.tab = "all";
    state.sort = "dateAsc";
    searchInput.value = "";
    sortSelect.value = "dateAsc";
    syncSideFilters();
    syncTopFilters();
    setActiveTabButton();
    render();
  });

  // Tabs
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      state.dateRange = "all";
      setActiveTabButton();
      render();
    });
  });

  // Modals
  openCreateBtn.addEventListener("click", () => createModal.showModal());
  closeCreateBtn.addEventListener("click", () => createModal.close());
  cancelCreateBtn.addEventListener("click", () => createModal.close());

  document.getElementById("closeDetailsBtn").addEventListener("click", () => detailsModal.close());
  document.getElementById("closeDetailsBtn2").addEventListener("click", () => detailsModal.close());

  // Create
  createForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(createForm);

    const newEvent = {
      id: crypto.randomUUID(),
      name: String(fd.get("name") || "").trim(),
      date: String(fd.get("date") || ""),
      time: String(fd.get("time") || ""),
      category: String(fd.get("category") || "").trim(),
      city: String(fd.get("city") || "").trim(),
      venue: String(fd.get("venue") || "").trim(),
      description: String(fd.get("description") || "").trim(),
      imageUrl: String(fd.get("imageUrl") || "").trim()
    };

    if (!newEvent.name || !newEvent.date || !newEvent.time) return;

    state.events.unshift(newEvent);
    persist();
    createForm.reset();
    createModal.close();
    rebuildOptions();
    syncSideFilters();
    syncTopFilters();
    render();
  });

  // Delete
  deleteBtn.addEventListener("click", () => {
    if (!selectedId) return;
    state.events = state.events.filter(e => e.id !== selectedId);
    persist();
    detailsModal.close();
    selectedId = null;
    rebuildOptions();
    syncSideFilters();
    syncTopFilters();
    render();
  });
}

function render(){
  rebuildOptions();
  renderStats();

  const baseFiltered = applyBaseFilters(state.events);
  const split = splitByTime(baseFiltered);

  // Tab behavior: focuses view but we still keep the three sections visible;
  // if tab is not "all", we fade-out other sections by hiding their grids.
  const showWeek = state.tab === "all" || state.tab === "week";
  const showUpcoming = state.tab === "all" || state.tab === "upcoming";
  const showPast = state.tab === "all" || state.tab === "past";

  renderGrid(gridWeek, split.week, showWeek);
  renderGrid(gridUpcoming, split.upcoming, showUpcoming);
  renderGrid(gridPast, split.past, showPast);

  countWeek.textContent = `${split.week.length} item${split.week.length === 1 ? "" : "s"}`;
  countUpcoming.textContent = `${split.upcoming.length} item${split.upcoming.length === 1 ? "" : "s"}`;
  countPast.textContent = `${split.past.length} item${split.past.length === 1 ? "" : "s"}`;

  const totalShown = (showWeek ? split.week.length : 0) +
                     (showUpcoming ? split.upcoming.length : 0) +
                     (showPast ? split.past.length : 0);

  resultCount.textContent = `${baseFiltered.length} total`;

  emptyState.hidden = baseFiltered.length !== 0 && totalShown !== 0;
}

function renderGrid(gridEl, items, visible){
  if (!visible){
    gridEl.innerHTML = "";
    gridEl.closest(".section").style.display = "none";
    return;
  }
  gridEl.closest(".section").style.display = "";

  if (items.length === 0){
    gridEl.innerHTML = "";
    return;
  }

  gridEl.innerHTML = items.map(ev => card(ev)).join("");
  gridEl.querySelectorAll("[data-event-id]").forEach(cardEl => {
    cardEl.addEventListener("click", () => openDetails(cardEl.getAttribute("data-event-id")));
  });
}

function applyBaseFilters(events){
  let list = [...events];

  // Search
  if (state.search){
    const q = state.search.toLowerCase();
    list = list.filter(e =>
      (e.name || "").toLowerCase().includes(q) ||
      (e.description || "").toLowerCase().includes(q) ||
      (e.city || "").toLowerCase().includes(q) ||
      (e.venue || "").toLowerCase().includes(q) ||
      (e.category || "").toLowerCase().includes(q)
    );
  }

  // City
  if (state.city){
    list = list.filter(e => (e.city || "") === state.city);
  }

  // Category
  if (state.category){
    list = list.filter(e => (e.category || "") === state.category);
  }

  // Date range dropdown (left side)
  if (state.dateRange !== "all"){
    const split = splitByTime(list);
    if (state.dateRange === "week") list = split.week;
    if (state.dateRange === "upcoming") list = [...split.week, ...split.upcoming];
    if (state.dateRange === "past") list = split.past;
  }

  // Sort
  list = sortList(list, state.sort);
  return list;
}

function splitByTime(list){
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfWeek = addDays(startOfToday, 7); // next 7 days incl today window

  const past = [];
  const week = [];
  const upcoming = [];

  for (const e of list){
    const dt = toDateTime(e);
    if (dt < startOfToday) past.push(e);
    else if (dt >= startOfToday && dt < endOfWeek) week.push(e);
    else upcoming.push(e);
  }

  // Past typically shown newest-first, others soonest-first, but we keep global sort choice:
  // We still apply global sort via sortList in applyBaseFilters; here keep stable.
  // If user selected dateDesc, it’ll reflect already.
  return { past, week, upcoming };
}

function sortList(list, mode){
  const copy = [...list];
  if (mode === "nameAsc"){
    copy.sort((a,b) => (a.name || "").localeCompare(b.name || ""));
    return copy;
  }
  if (mode === "dateDesc"){
    copy.sort((a,b) => toDateTime(b) - toDateTime(a));
    return copy;
  }
  // dateAsc default
  copy.sort((a,b) => toDateTime(a) - toDateTime(b));
  return copy;
}

function card(ev){
  const dt = toDateTime(ev);
  const prettyDate = dt.toLocaleDateString(undefined, { weekday:"short", year:"numeric", month:"short", day:"numeric" });
  const prettyTime = ev.time || "";

  const img = (ev.imageUrl || "").trim();
  const thumb = img
    ? `<img src="${escapeHtml(img)}" alt="" loading="lazy" />`
    : `<div class="placeholder">🎫</div>`;

  const short = (ev.description || "").trim();
  const desc = short.length > 110 ? short.slice(0, 110) + "…" : short;

  return `
    <article class="event" data-event-id="${ev.id}">
      <div class="thumb">${thumb}</div>
      <div class="content">
        <h3>${escapeHtml(ev.name)}</h3>
        <div class="badges">
          <span class="badge primary">${escapeHtml(ev.category || "General")}</span>
          <span class="badge">${escapeHtml(ev.city || "—")}</span>
        </div>
        <div class="meta">
          <span>🗓 ${prettyDate}</span>
          <span>🕒 ${escapeHtml(prettyTime)}</span>
          <span>📍 ${escapeHtml(ev.venue || "")}</span>
        </div>
        <div class="desc">${escapeHtml(desc)}</div>
      </div>
    </article>
  `;
}

function openDetails(id){
  const ev = state.events.find(x => x.id === id);
  if (!ev) return;
  selectedId = id;

  const dt = toDateTime(ev);
  const prettyDate = dt.toLocaleDateString(undefined, { weekday:"long", year:"numeric", month:"long", day:"numeric" });

  detailsTitle.textContent = ev.name;

  const img = (ev.imageUrl || "").trim();
  const hero = img
    ? `<img src="${escapeHtml(img)}" alt="" style="width:100%;border-radius:14px;border:1px solid rgba(255,255,255,.08)" />`
    : "";

  detailsBody.innerHTML = `
    ${hero}
    <div style="margin-top:12px" class="badges">
      <span class="badge primary">${escapeHtml(ev.category || "General")}</span>
      <span class="badge">${escapeHtml(ev.city || "—")}</span>
    </div>

    <div class="meta" style="margin-top:10px">
      <span>🗓 ${prettyDate}</span>
      <span>🕒 ${escapeHtml(ev.time || "")}</span>
      <span>📍 ${escapeHtml(ev.venue || "")}</span>
    </div>

    <p style="margin-top:12px; line-height:1.6; color: var(--muted);">
      ${escapeHtml(ev.description || "")}
    </p>
  `;

  detailsModal.showModal();
}

function renderStats(){
  const total = state.events.length;
  const baseFiltered = applyBaseFilters(state.events);
  const split = splitByTime(baseFiltered);

  statsEl.innerHTML = `
    <div class="stat"><div class="k">This week</div><div class="v">${split.week.length}</div></div>
    <div class="stat"><div class="k">Upcoming</div><div class="v">${split.upcoming.length}</div></div>
    <div class="stat"><div class="k">Past</div><div class="v">${split.past.length}</div></div>
  `;
}

function rebuildOptions(){
  const cities = uniq(state.events.map(e => (e.city || "").trim()).filter(Boolean)).sort(alpha);
  const cats = uniq(state.events.map(e => (e.category || "").trim()).filter(Boolean)).sort(alpha);

  const cityOptions = `<option value="">All cities</option>` + cities.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  const catOptions = `<option value="">All categories</option>` + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

  cityFilter.innerHTML = cityOptions;
  cityFilterTop.innerHTML = cityOptions;

  categoryFilter.innerHTML = catOptions;
  categoryFilterTop.innerHTML = catOptions;

  syncSideFilters();
  syncTopFilters();
}

function syncSideFilters(){
  cityFilter.value = state.city;
  categoryFilter.value = state.category;
  dateRange.value = state.dateRange;
}

function syncTopFilters(){
  cityFilterTop.value = state.city;
  categoryFilterTop.value = state.category;
}

function setTabFromDateRange(){
  // If user chooses from dropdown, keep tabs on "all" for consistent layout
  state.tab = "all";
  setActiveTabButton();
}

function setActiveTabButton(){
  document.querySelectorAll(".tab").forEach(btn => {
    const active = btn.dataset.tab === state.tab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
}

function loadEvents(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...defaultEvents];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [...defaultEvents];
    return data;
  }catch{
    return [...defaultEvents];
  }
}

function persist(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.events));
}

function toDateTime(ev){
  const time = ev.time || "00:00";
  return new Date(`${ev.date}T${time}:00`);
}

function addDays(date, n){
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function addDaysISO(n){
  const d = addDays(new Date(), n);
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const day = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

function uniq(arr){
  return Array.from(new Set(arr));
}
function alpha(a,b){ return a.localeCompare(b); }

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
