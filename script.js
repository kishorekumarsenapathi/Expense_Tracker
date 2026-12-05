let items = JSON.parse(localStorage.getItem("expenses") || "[]");
let chart;

const $ = (id) => document.getElementById(id);
const fmt = (n) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const save = () => localStorage.setItem("expenses", JSON.stringify(items));

$("date").valueAsDate = new Date();

function filtered() {
  const m = $("filter-month").value;
  const c = $("filter-category").value;
  return items.filter((i) => (m === "all" || i.date.slice(0, 7) === m) && (c === "all" || i.category === c));
}

function refreshFilters() {
  const months = [...new Set(items.map((i) => i.date.slice(0, 7)))].sort().reverse();
  const cats = [...new Set(items.map((i) => i.category))].sort();
  const keepM = $("filter-month").value, keepC = $("filter-category").value;
  $("filter-month").innerHTML = '<option value="all">All months</option>' + months.map((m) => `<option>${m}</option>`).join("");
  $("filter-category").innerHTML = '<option value="all">All categories</option>' + cats.map((c) => `<option>${c}</option>`).join("");
  if (months.includes(keepM)) $("filter-month").value = keepM;
  if (cats.includes(keepC)) $("filter-category").value = keepC;
}

function render() {
  const data = filtered();
  const income = data.filter((i) => i.type === "income").reduce((s, i) => s + i.amount, 0);
  const expense = data.filter((i) => i.type === "expense").reduce((s, i) => s + i.amount, 0);
  $("income").textContent = fmt(income);
  $("expense").textContent = fmt(expense);
  $("balance").textContent = fmt(income - expense);

  const list = $("list");
  list.innerHTML = "";
  data.sort((a, b) => b.date.localeCompare(a.date)).forEach((i) => {
    const li = document.createElement("li");
    li.className = i.type;
    const left = document.createElement("div");
    const name = document.createElement("span");
    name.textContent = i.desc;
    const meta = document.createElement("small");
    meta.textContent = `${i.category} · ${i.date}`;
    left.append(name, meta);
    const right = document.createElement("div");
    right.textContent = (i.type === "expense" ? "-" : "+") + fmt(i.amount) + " ";
    const del = document.createElement("button");
    del.textContent = "✕";
    del.addEventListener("click", () => { items = items.filter((x) => x.id !== i.id); save(); refreshFilters(); render(); });
    right.appendChild(del);
    li.append(left, right);
    list.appendChild(li);
  });
  drawChart(data);
}

const COLORS = ["#4a3fd6", "#e0465a", "#14a37f", "#f0a020", "#2b8de0", "#8a5cf0"];

function drawChart(data) {
  const totals = {};
  data.filter((i) => i.type === "expense").forEach((i) => (totals[i.category] = (totals[i.category] || 0) + i.amount));
  const labels = Object.keys(totals);
  const values = Object.values(totals);
  const empty = labels.length === 0;

  $("chart-empty").hidden = !empty;
  $("chart").style.display = empty ? "none" : "block";
  if (typeof Chart === "undefined") return; // CDN not loaded (offline)

  if (empty) { if (chart) { chart.destroy(); chart = null; } return; }

  // Update the existing chart in place instead of destroying/recreating it (stops flicker)
  if (chart) {
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.update("none");
    return;
  }

  chart = new Chart($("chart"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [{ data: values, backgroundColor: COLORS, borderColor: "#fff", borderWidth: 3 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,   // fills the fixed-height box, no resize loop
      animation: false,
      cutout: "60%",
      plugins: {
        legend: { position: "bottom", labels: { color: "#111a2e", font: { size: 14 }, padding: 14 } },
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${fmt(ctx.parsed)}` } },
      },
    },
  });
}

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  items.push({
    id: crypto.randomUUID(),
    desc: $("desc").value.trim(),
    amount: parseFloat($("amount").value),
    type: $("type").value,
    category: $("category").value,
    date: $("date").value,
  });
  save();
  e.target.reset();
  $("date").valueAsDate = new Date();
  refreshFilters();
  render();
});

$("filter-month").addEventListener("change", render);
$("filter-category").addEventListener("change", render);

refreshFilters();
render();
