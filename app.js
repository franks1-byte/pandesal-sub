// Init-Init Pandesal — subscription builder + bakery production & route sheet.

const PRICE_EACH = 5;           // ₱ per pandesal (sample)
const PLANS = [
  { id: "solo",   name: "Solo",       per: 6,  note: "For 1–2 people",       disc: 0 },
  { id: "pamilya",name: "Pamilya",    per: 15, note: "Family of 4–5",        disc: 0.05, badge: "Most popular" },
  { id: "dako",   name: "Dakong Pamilya", per: 25, note: "Big household",    disc: 0.08 },
  { id: "tindahan", name: "Tindahan", per: 60, note: "For sari-sari stores reselling", disc: 0.12 },
];
const ADDONS = [
  { id: "pb",     name: "Peanut butter (small jar)", price: 45, weeklyOnly: true },
  { id: "kesong", name: "Kesong puti",               price: 35 },
  { id: "spanish",name: "Spanish bread (×4)",        price: 32 },
  { id: "ensay",  name: "Ensaymada (×2)",            price: 40 },
];
const BRGY = { Gusa: 0, Lapasan: 0, Cugman: 10, Bulua: 15 };   // delivery fee per day
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const KEY = "initinit_v1";

const $ = id => document.getElementById(id);
const peso = n => "₱" + Math.round(n).toLocaleString("en-PH");

let order = { plan: "pamilya", days: DAYS.map((d, i) => ({ on: i < 6, qty: 15 })), addons: {}, brgy: "Gusa", name: "", addr: "" };
let subs = load();

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch {}
  // sample subscribers for the bakery view
  const mk = (name, brgy, addr, plan, offDays = [], addons = {}) => ({
    name, brgy, addr, plan, addons, done: {},
    days: DAYS.map((d, i) => ({ on: !offDays.includes(i), qty: PLANS.find(p => p.id === plan).per })) });
  return [
    mk("Reyes family", "Gusa", "Green gate, Purok 3", "pamilya", [6], { kesong: 1 }),
    mk("Aling Nena Store", "Gusa", "Corner store near chapel", "tindahan", []),
    mk("Dela Cruz", "Lapasan", "Apartment 2B, beside water station", "solo", [5, 6]),
    mk("Santos household", "Cugman", "Blue house after the bridge", "dako", [6], { spanish: 1 }),
    mk("Tan", "Bulua", "Lot 14, Villa Ernesto", "pamilya", [2, 6], { pb: 1 }),
    mk("Mabini Boarding House", "Lapasan", "3-storey yellow building", "dako", [6]),
  ];
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(subs)); } catch {} }

function weekly(o) {
  const plan = PLANS.find(p => p.id === o.plan);
  const activeDays = o.days.filter(d => d.on && d.qty > 0);
  const pcs = activeDays.reduce((s, d) => s + d.qty, 0);
  const bread = pcs * PRICE_EACH;
  const disc = bread * plan.disc;
  let addons = 0;
  for (const [id, q] of Object.entries(o.addons)) {
    const a = ADDONS.find(x => x.id === id);
    if (q > 0) addons += a.price * q * (a.weeklyOnly ? 1 : activeDays.length);
  }
  const delivery = (BRGY[o.brgy] || 0) * activeDays.length;
  return { plan, pcs, days: activeDays.length, bread, disc, addons, delivery, total: bread - disc + addons + delivery };
}

// ---------- plans ----------
function renderPlans() {
  $("planGrid").innerHTML = PLANS.map(p => `
    <div class="plan ${order.plan === p.id ? "on" : ""}" data-p="${p.id}">
      ${p.badge ? `<span class="badge">${p.badge}</span>` : ""}
      <h3>${p.name}</h3>
      <span class="muted">${p.per} pandesal / day · ${p.note}</span>
      <span class="price">${peso(p.per * PRICE_EACH * 6 * (1 - p.disc))}<small> / week (6 days)</small></span>
      <span class="muted small">${p.disc ? `Save ${p.disc * 100}% on bread` : "No minimum, cancel anytime"}</span>
    </div>`).join("");
  document.querySelectorAll(".plan").forEach(el => el.onclick = () => { setPlan(el.dataset.p); $("build").scrollIntoView({ behavior: "smooth" }); });
}
function setPlan(id) {
  order.plan = id;
  const per = PLANS.find(p => p.id === id).per;
  order.days.forEach(d => d.qty = per);
  $("plan").value = id;
  renderPlans(); renderBuilder();
}

// ---------- builder ----------
function renderBuilder() {
  $("days").innerHTML = order.days.map((d, i) => `
    <div class="day ${d.on ? "on" : "off"}">
      <button class="name" data-i="${i}" type="button">${DAYS[i]}</button>
      <input type="number" min="0" max="200" value="${d.qty}" data-q="${i}" ${d.on ? "" : "disabled"}>
      <small>${d.on ? "pcs" : "skip"}</small>
    </div>`).join("");
  document.querySelectorAll(".day .name").forEach(b => b.onclick = () => { const d = order.days[+b.dataset.i]; d.on = !d.on; renderBuilder(); });
  document.querySelectorAll("[data-q]").forEach(inp => inp.oninput = () => { order.days[+inp.dataset.q].qty = Math.max(0, Math.min(200, +inp.value || 0)); renderSummary(); });
  renderSummary();
}

function renderAddons() {
  $("addons").innerHTML = ADDONS.map(a => `
    <label class="addon"><span>${a.name}<br><small class="muted">₱${a.price} ${a.weeklyOnly ? "/ week" : "/ delivery"}</small></span>
    <input type="number" min="0" max="10" value="${order.addons[a.id] || 0}" data-a="${a.id}"></label>`).join("");
  document.querySelectorAll("[data-a]").forEach(i => i.oninput = () => { order.addons[i.dataset.a] = Math.max(0, +i.value || 0); renderSummary(); });
}

function renderSummary() {
  const w = weekly(order);
  const rows = [
    [`${w.pcs} pandesal × ₱${PRICE_EACH} (${w.days} days)`, peso(w.bread)],
  ];
  if (w.disc) rows.push([`${w.plan.name} plan discount (${w.plan.disc * 100}%)`, "−" + peso(w.disc), "disc"]);
  if (w.addons) rows.push(["Add-ons", peso(w.addons)]);
  rows.push([`Delivery to ${order.brgy}`, w.delivery ? peso(w.delivery) : "FREE"]);
  $("sumLines").innerHTML = rows.map(([a, b, c]) => `<div class="${c || ""}"><span>${a}</span><span>${b}</span></div>`).join("");
  $("sumTotal").textContent = peso(w.total);
  $("sumNote").textContent = w.days
    ? `About ${peso(w.total / w.days)} per delivery day. Pay every Sunday via GCash or cash to the rider.`
    : "Pick at least one day.";
  $("subscribe").disabled = !w.days;
}

$("subscribe").onclick = () => {
  const name = $("cName").value.trim(), addr = $("cAddr").value.trim();
  if (!name || !addr) return toast("Please add your name and address/landmark");
  subs.push({ name, addr, brgy: order.brgy, plan: order.plan, addons: { ...order.addons }, days: order.days.map(d => ({ ...d })), done: {} });
  save(); renderBakery();
  toast(`Salamat, ${name.split(" ")[0]}! First delivery tomorrow morning.`);
  $("cName").value = $("cAddr").value = "";
};

// ---------- bakery ----------
function renderBakery() {
  const di = +$("bkDay").value;
  const todays = subs.map((s, idx) => ({ ...s, idx })).filter(s => s.days[di].on && s.days[di].qty > 0)
    .sort((a, b) => a.brgy.localeCompare(b.brgy) || a.name.localeCompare(b.name));
  const pcs = todays.reduce((s, x) => s + x.days[di].qty, 0);
  $("bkPandesal").textContent = pcs.toLocaleString();
  $("bkBatches").textContent = `${Math.ceil(pcs / 120)} tray batch(es) of 120 · +5% extra for walk-ins: ${Math.ceil(pcs * 1.05)}`;
  $("bkStops").textContent = todays.length;
  $("bkFlour").textContent = (pcs * 0.025).toFixed(1) + " kg";
  $("bkRevenue").textContent = peso(subs.reduce((s, x) => s + weekly(x).total, 0));
  $("route").innerHTML = todays.map(s => {
    const adds = Object.entries(s.addons).filter(([, q]) => q > 0)
      .filter(([id]) => !ADDONS.find(a => a.id === id).weeklyOnly || di === 0)
      .map(([id, q]) => `${ADDONS.find(a => a.id === id).name} ×${q}`).join(", ") || "—";
    const done = s.done?.[di];
    return `<tr class="${done ? "done" : ""}"><td>${s.brgy}</td><td>${esc(s.name)}</td><td>${esc(s.addr)}</td><td><b>${s.days[di].qty}</b></td><td>${adds}</td>
      <td><button data-done="${s.idx}">${done ? "Undo" : "Delivered ✓"}</button></td></tr>`;
  }).join("") || '<tr><td colspan="6" class="muted">No deliveries on this day.</td></tr>';
  document.querySelectorAll("[data-done]").forEach(b => b.onclick = () => {
    const s = subs[+b.dataset.done]; s.done ??= {}; s.done[di] = !s.done[di]; save(); renderBakery();
  });
}

function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.x); toast.x = setTimeout(() => t.classList.remove("show"), 2400); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// ---------- init ----------
$("plan").innerHTML = PLANS.map(p => `<option value="${p.id}">${p.name} (${p.per}/day)</option>`).join("");
$("plan").value = order.plan;
$("plan").onchange = e => setPlan(e.target.value);
$("brgy").innerHTML = Object.entries(BRGY).map(([b, f]) => `<option value="${b}">${b}${f ? ` (+₱${f}/day)` : " (free delivery)"}</option>`).join("");
$("brgy").onchange = e => { order.brgy = e.target.value; renderSummary(); };
const tomorrow = (new Date().getDay() + 6) % 7 + 1;   // JS Sunday=0 → our Mon=0 index, then +1 day
$("bkDay").innerHTML = DAYS.map((d, i) => `<option value="${i}" ${i === tomorrow % 7 ? "selected" : ""}>${d}</option>`).join("");
$("bkDay").onchange = renderBakery;
renderPlans(); renderAddons(); renderBuilder(); renderBakery();
