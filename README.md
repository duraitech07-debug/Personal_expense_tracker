# Personal Expense Tracker

A lightweight, responsive web application for tracking daily expenses, monthly budgets, and category-wise spending using pure **HTML5**, **CSS3**, and **JavaScript** (`localStorage`).

## Features
- **Expense Logging:** Add transactions with item title, amount (`₹`), category, date, and notes.
- **Monthly Budget Tracking:** Set per-month budgets with live spent, remaining balance, and color-coded budget progress bar.
- **Category Breakdown:** Automatically calculates spending totals and percentages by category (`Food`, `Travel`, `Bills`, `Study`, `Shopping`, `Other`).
- **Filtering & CSV Export:** Filter by month, category, or search text, and export monthly expenses as CSV.
- **Dark/Light Theme & Persistent Storage:** Uses browser `localStorage` with zero backend dependencies.

## Project Structure
```text
expense-tracker/
├── index.html      # Main responsive UI layout
├── styles.css      # CSS theme variables, cards, and responsive grid
├── app.js          # localStorage persistence, filters, and CSV export
└── README.md       # Project documentation
```

## Running Locally
Open `index.html` directly in any modern browser, or run a simple local static server:
```bash
python -m http.server 5050
```
Then open `http://127.0.0.1:5050`.
