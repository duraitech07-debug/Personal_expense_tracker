const STORAGE_ITEMS_KEY = "expense_tracker_items";
const STORAGE_BUDGETS_KEY = "expense_tracker_budgets";
const STORAGE_INIT_KEY = "expense_tracker_initialized";

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2800);
}

function getExpenses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_ITEMS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveExpenses(items) {
  localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
}

function getBudgets() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_BUDGETS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveBudgets(budgets) {
  localStorage.setItem(STORAGE_BUDGETS_KEY, JSON.stringify(budgets));
}

function seedDemoData(force = false) {
  if (!force && localStorage.getItem(STORAGE_INIT_KEY)) return;
  const today = todayIso();
  const demo = [
    { id: 1, title: "College Bus Pass", amount: 850, category: "Travel", date: today, notes: "Monthly pass" },
    { id: 2, title: "Python & SQL Reference Book", amount: 420, category: "Study", date: today, notes: "Interview prep" },
    { id: 3, title: "Lunch & Coffee", amount: 180, category: "Food", date: today, notes: "Campus canteen" },
    { id: 4, title: "Mobile Data Recharge", amount: 299, category: "Bills", date: today, notes: "28-day plan" },
  ];
  saveExpenses(demo);
  saveBudgets({ [currentMonthKey()]: 5000 });
  localStorage.setItem(STORAGE_INIT_KEY, "1");
}

function formatRupees(num) {
  return `₹${Number(num || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function renderTracker() {
  const selectedMonth = document.getElementById("month-filter").value || currentMonthKey();
  const selectedCategory = document.getElementById("category-filter").value;
  const searchTerm = document.getElementById("search-input").value.trim().toLowerCase();

  const allExpenses = getExpenses();
  const monthExpenses = allExpenses.filter((item) => item.date.startsWith(selectedMonth));

  const totalSpent = monthExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const budgets = getBudgets();
  const monthlyBudget = Number(budgets[selectedMonth] || 0);
  const remaining = monthlyBudget - totalSpent;

  document.getElementById("budget-input").value = monthlyBudget || "";
  document.getElementById("stat-spent").textContent = formatRupees(totalSpent);
  document.getElementById("stat-budget").textContent = formatRupees(monthlyBudget);

  const remEl = document.getElementById("stat-remaining");
  remEl.textContent = formatRupees(remaining);
  remEl.className = remaining < 0 ? "stat-value text-danger" : "stat-value text-success";
  document.getElementById("stat-count").textContent = monthExpenses.length;

  // Budget progress bar
  const pct = monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : 0;
  const fillEl = document.getElementById("budget-progress-fill");
  fillEl.style.width = `${Math.min(100, pct)}%`;
  fillEl.className = "progress-fill";
  if (pct > 100) fillEl.classList.add("over");
  else if (pct >= 80) fillEl.classList.add("warn");

  document.getElementById("budget-status-text").textContent =
    monthlyBudget > 0 ? `${pct}% of monthly budget used` : "Set a monthly budget above";

  // Category breakdown
  const totalsByCategory = {};
  monthExpenses.forEach((item) => {
    totalsByCategory[item.category] = (totalsByCategory[item.category] || 0) + Number(item.amount);
  });

  const breakdownEl = document.getElementById("category-breakdown");
  const categories = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
  if (categories.length === 0) {
    breakdownEl.innerHTML = '<p class="muted">No expenses logged for this month yet.</p>';
  } else {
    breakdownEl.innerHTML = categories
      .map(([cat, amt]) => {
        const catPct = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0;
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <strong>${escapeHtml(cat)}</strong>
              <span>${formatRupees(amt)} (${catPct}%)</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill" style="width: ${catPct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // Filtered table rows
  const filtered = monthExpenses
    .filter((item) => selectedCategory === "All" || item.category === selectedCategory)
    .filter((item) => {
      if (!searchTerm) return true;
      return (
        item.title.toLowerCase().includes(searchTerm) ||
        (item.notes || "").toLowerCase().includes(searchTerm)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  const tbody = document.getElementById("expenses-tbody");
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="muted">No matching expenses found.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.date)}</td>
        <td><strong>${escapeHtml(item.title)}</strong>${item.notes ? `<br><span class="muted">${escapeHtml(item.notes)}</span>` : ""}</td>
        <td><span class="cat-badge">${escapeHtml(item.category)}</span></td>
        <td><strong>${formatRupees(item.amount)}</strong></td>
        <td><button type="button" class="btn-danger" onclick="deleteExpense(${item.id})">Delete</button></td>
      </tr>
    `
    )
    .join("");
}

function deleteExpense(id) {
  const updated = getExpenses().filter((item) => item.id !== id);
  saveExpenses(updated);
  showToast("Expense removed");
  renderTracker();
}

function csvSafeCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const selectedMonth = document.getElementById("month-filter").value || currentMonthKey();
  const rows = getExpenses().filter((item) => item.date.startsWith(selectedMonth));
  if (rows.length === 0) {
    showToast("No expenses to export for this month");
    return;
  }
  const header = ["Date", "Title", "Category", "Amount", "Notes"].join(",");
  const lines = rows.map((r) =>
    [r.date, r.title, r.category, r.amount, r.notes].map(csvSafeCell).join(",")
  );
  const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `expenses-${selectedMonth}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function initThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("expense_tracker_theme", theme);
    btn.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  }
  const current = document.documentElement.getAttribute("data-theme") || "light";
  apply(current);
  btn.addEventListener("click", () => {
    apply(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  seedDemoData(false);
  initThemeToggle();

  document.getElementById("month-filter").value = currentMonthKey();
  document.getElementById("exp-date").value = todayIso();

  document.getElementById("month-filter").addEventListener("change", renderTracker);
  document.getElementById("category-filter").addEventListener("change", renderTracker);
  document.getElementById("search-input").addEventListener("input", renderTracker);
  document.getElementById("export-csv-btn").addEventListener("click", exportCsv);

  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    seedDemoData(true);
    document.getElementById("month-filter").value = currentMonthKey();
    showToast("Demo expenses restored");
    renderTracker();
  });

  document.getElementById("budget-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const month = document.getElementById("month-filter").value || currentMonthKey();
    const val = Number(document.getElementById("budget-input").value || 0);
    if (val < 0) return;
    const budgets = getBudgets();
    budgets[month] = val;
    saveBudgets(budgets);
    showToast("Monthly budget saved");
    renderTracker();
  });

  document.getElementById("expense-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("exp-title").value.trim();
    const amount = Number(document.getElementById("exp-amount").value);
    const category = document.getElementById("exp-category").value;
    const date = document.getElementById("exp-date").value;
    const notes = document.getElementById("exp-notes").value.trim();

    if (!title || !date || Number.isNaN(amount) || amount <= 0) return;

    const items = getExpenses();
    items.push({ id: Date.now(), title, amount, category, date, notes });
    saveExpenses(items);

    e.target.reset();
    document.getElementById("exp-date").value = todayIso();
    document.getElementById("month-filter").value = date.slice(0, 7);
    showToast("Expense added");
    renderTracker();
  });

  renderTracker();
});
