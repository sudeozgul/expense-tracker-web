const STORAGE_KEY = "expenses";

const CATEGORY_ICONS = {
  "Gıda": "🛒",
  "Ulaşım": "🚌",
  "Fatura": "🧾",
  "Eğlence": "🎬",
  "Diğer": "📦",
};

const form = document.getElementById("expense-form");
const formTitle = document.getElementById("form-title");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const errorEl = document.getElementById("error");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const listEl = document.getElementById("expense-list");
const emptyEl = document.getElementById("empty");
const totalEl = document.getElementById("total");
const totalLabelEl = document.getElementById("total-label");
const summaryEl = document.getElementById("summary");
const filterEl = document.getElementById("filter");
const monthFilterEl = document.getElementById("month-filter");
const clearFiltersBtn = document.getElementById("clear-filters");
const clearAllBtn = document.getElementById("clear-all");

let expenses = loadExpenses();
let editingId = null; 

function today() {
  return new Date().toISOString().split("T")[0];
}

dateInput.value = today();

function loadExpenses() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (err) {
    return [];
  }
}

function saveExpenses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch (err) {
    errorEl.textContent = "Veriler kaydedilemedi.";
  }
}

function formatMoney(value) {
  return value.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " ₺";
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}

function formatMonth(value) {
  const [year, month] = value.split("-");
  const names = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ];
  return `${names[Number(month) - 1]} ${year}`;
}


function getFilteredExpenses() {
  const category = filterEl.value;
  const month = monthFilterEl.value; 

  return expenses.filter((e) => {
    const categoryMatch = category === "Tümü" || e.category === category;
    const monthMatch = !month || e.date.startsWith(month);
    return categoryMatch && monthMatch;
  });
}

function resetForm() {
  editingId = null;
  form.reset();
  dateInput.value = today();
  errorEl.textContent = "";
  formTitle.textContent = "Yeni Harcama";
  submitBtn.textContent = "Ekle";
  cancelBtn.classList.add("hidden");
}

function startEdit(expense) {
  editingId = expense.id;
  descriptionInput.value = expense.description;
  amountInput.value = expense.amount;
  categoryInput.value = expense.category;
  dateInput.value = expense.date;
  errorEl.textContent = "";
  formTitle.textContent = "Harcamayı Düzenle";
  submitBtn.textContent = "Güncelle";
  cancelBtn.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  descriptionInput.focus();
}

function handleSubmit(event) {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = parseFloat(amountInput.value);


  if (!description) {
    errorEl.textContent = "Lütfen bir açıklama girin.";
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    errorEl.textContent = "Tutar sıfırdan büyük olmalı.";
    return;
  }
  if (!dateInput.value) {
    errorEl.textContent = "Lütfen bir tarih seçin.";
    return;
  }

  if (editingId !== null) {

    const expense = expenses.find((e) => e.id === editingId);
    if (expense) {
      expense.description = description;
      expense.amount = amount;
      expense.category = categoryInput.value;
      expense.date = dateInput.value;
    }
  } else {

    expenses.push({
      id: Date.now(),
      description: description,
      amount: amount,
      category: categoryInput.value,
      date: dateInput.value,
    });
  }

  saveExpenses();
  resetForm();
  render();
}

function deleteExpense(id) {
  expenses = expenses.filter((expense) => expense.id !== id);
  if (editingId === id) {
    resetForm();
  }
  saveExpenses();
  render();
}

function renderList(visible) {
  const sorted = [...visible].sort((a, b) => b.date.localeCompare(a.date));

  listEl.innerHTML = "";

  if (sorted.length === 0) {
    emptyEl.style.display = "block";
    emptyEl.textContent = expenses.length === 0
      ? "Henüz harcama yok."
      : "Bu filtreye uyan harcama yok.";
  } else {
    emptyEl.style.display = "none";
  }

  sorted.forEach((expense) => {
    const li = document.createElement("li");
    li.className = "expense-item";
    li.dataset.category = expense.category; 

    const avatar = document.createElement("div");
    avatar.className = "expense-avatar";
    avatar.textContent = CATEGORY_ICONS[expense.category] || "📦";
    avatar.setAttribute("aria-hidden", "true");

    const info = document.createElement("div");
    info.className = "expense-info";

    const title = document.createElement("span");
    title.className = "expense-title";
    title.textContent = expense.description; 

    const meta = document.createElement("span");
    meta.className = "expense-meta";
    meta.textContent = `${expense.category} • ${formatDate(expense.date)}`;

    info.append(title, meta);

    const right = document.createElement("div");
    right.className = "expense-right";

    const amount = document.createElement("span");
    amount.textContent = formatMoney(expense.amount);

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn edit-btn";
    editBtn.textContent = "✎";
    editBtn.setAttribute("aria-label", `${expense.description} harcamasını düzenle`);
    editBtn.addEventListener("click", () => startEdit(expense));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "icon-btn delete-btn";
    deleteBtn.textContent = "×";
    deleteBtn.setAttribute("aria-label", `${expense.description} harcamasını sil`);
    deleteBtn.addEventListener("click", () => deleteExpense(expense.id));

    right.append(amount, editBtn, deleteBtn);
    li.append(avatar, info, right);
    listEl.appendChild(li);
  });
}

function renderTotal(visible) {
  const total = visible.reduce((sum, e) => sum + e.amount, 0);
  totalEl.textContent = formatMoney(total);

  const month = monthFilterEl.value;
  const category = filterEl.value;
  const parts = [];
  if (month) parts.push(formatMonth(month));
  if (category !== "Tümü") parts.push(category);
  totalLabelEl.textContent = parts.length
    ? `Toplam (${parts.join(" • ")})`
    : "Toplam Harcama";
}

function renderSummary(visible) {
  summaryEl.innerHTML = "";

  const totals = {};
  visible.forEach((e) => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Özet için harcama ekleyin.";
    summaryEl.appendChild(p);
    return;
  }

  const max = entries[0][1];

  entries.forEach(([category, value]) => {
    const row = document.createElement("div");
    row.className = "summary-row";
    row.dataset.category = category;

    const label = document.createElement("div");
    label.className = "summary-label";
    const name = document.createElement("span");
    name.textContent = `${CATEGORY_ICONS[category] || "📦"} ${category}`;
    const amount = document.createElement("span");
    amount.textContent = formatMoney(value);
    label.append(name, amount);

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(value / max) * 100}%`;
    track.appendChild(fill);

    row.append(label, track);
    summaryEl.appendChild(row);
  });
}

function render() {
  const visible = getFilteredExpenses();
  renderTotal(visible);
  renderSummary(visible);
  renderList(visible);

  clearAllBtn.classList.toggle("hidden", expenses.length === 0);
}

function clearFilters() {
  filterEl.value = "Tümü";
  monthFilterEl.value = "";
  render();
}

function clearAllExpenses() {
  const confirmed = confirm(
    `${expenses.length} harcamanın hepsi silinecek. Bu işlem geri alınamaz. Emin misiniz?`
  );
  if (!confirmed) return;

  expenses = [];
  saveExpenses();
  resetForm();
  render();
}

form.addEventListener("submit", handleSubmit);
clearAllBtn.addEventListener("click", clearAllExpenses);
cancelBtn.addEventListener("click", resetForm);
filterEl.addEventListener("change", render);
monthFilterEl.addEventListener("change", render);
clearFiltersBtn.addEventListener("click", clearFilters);

render();

const themeToggle = document.getElementById("theme-toggle");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "dark" ? "☀" : "☾";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"
  );
}

let savedTheme = "dark";

try {
  savedTheme = localStorage.getItem("expense-theme") || "dark";
} catch (err) {
  savedTheme = "dark";
}

applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme;
  const newTheme = currentTheme === "dark" ? "light" : "dark";

  applyTheme(newTheme);

  try {
    localStorage.setItem("expense-theme", newTheme);
  } catch (err) {
  }
});
