// Budgets page: a monthly limit per spending category, how much is used,
// what remains, and a clear warning when a category goes over.

import { fmtMoney, monthLabel, parseMoneyToCents, pct } from './format.js';
import { icon } from './icons.js';
import { budgetRows, monthTotals, setBudget } from './store.js';
import { esc, field, formError, numberInput, openModal, pageHead, progressBar, toast } from './ui.js';

function openBudgetForm(ctx, row) {
  openModal({
    title: `Budget — ${row.category.name}`,
    bodyHtml: `
    <form id="budgetForm" novalidate>
      <p class="form-intro">Spent so far in ${monthLabel(ctx.monthKey)}: <strong>${fmtMoney(row.used, ctx.currency)}</strong>.</p>
      ${field('Monthly limit', numberInput('limit', (row.limit / 100).toFixed(2), 'required placeholder="0.00" autocomplete="off"'), 'Set 0 to remove the limit for this category.')}
      <div class="form-actions">
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">Save budget</button>
      </div>
    </form>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      modal.querySelector('#budgetForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const cents = parseMoneyToCents(String(new FormData(e.target).get('limit') ?? ''));
        if (cents === null || cents < 0) {
          formError(modal, 'Enter a limit of zero or more, for example 250.');
          return;
        }
        setBudget(row.category.id, cents);
        toast(cents === 0 ? 'Budget removed' : 'Budget saved');
        close();
        ctx.rerender();
      });
    },
  });
}

export function renderBudgets(ctx) {
  const { monthKey, currency } = ctx;
  const rows = budgetRows(monthKey);
  const totals = monthTotals(monthKey);
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
  const overCount = rows.filter((r) => r.over).length;

  const cards = rows.map((r) => {
    const share = r.limit ? pct(r.used, r.limit) : 0;
    const tone = r.over ? 'danger' : share >= 85 ? 'warn' : 'ok';
    return `<article class="budget-card card${r.over ? ' is-over' : ''}">
      <header>
        <span class="budget-ico" style="color:${r.category.color};background:${r.category.color}1f">${icon(r.category.icon, 20)}</span>
        <h3>${esc(r.category.name)}</h3>
        <button class="btn btn-small btn-ghost" type="button" data-edit-budget="${r.category.id}">${icon('pencil', 14)} Edit</button>
      </header>
      <p class="budget-figs"><strong>${fmtMoney(r.used, currency)}</strong> <span>spent of ${r.limit ? fmtMoney(r.limit, currency) : 'no limit'}</span></p>
      ${r.limit ? progressBar(share, tone) : '<p class="quiet">No limit set for this category.</p>'}
      <p class="budget-note ${r.over ? 'note-danger' : ''}">${r.over
        ? `${icon('alert', 14)} Over budget by ${fmtMoney(-r.remaining, currency)} (${share}% used)`
        : r.limit
          ? `${fmtMoney(r.remaining, currency)} left · ${share}% used`
          : `${fmtMoney(r.used, currency)} spent this month`}</p>
    </article>`;
  }).join('');

  return `
  ${pageHead('Budgets', `${monthLabel(monthKey)} · limits per category`, '')}
  <section class="card summary-strip">
    <div><span class="sum-label">Income this month</span><strong class="amt-in">${fmtMoney(totals.income, currency)}</strong></div>
    <div><span class="sum-label">Total budgeted</span><strong>${fmtMoney(totalLimit, currency)}</strong></div>
    <div><span class="sum-label">Spent so far</span><strong class="amt-out">${fmtMoney(totals.spending, currency)}</strong></div>
    <div><span class="sum-label">Categories over</span><strong class="${overCount ? 'amt-out' : ''}">${overCount}</strong></div>
  </section>
  ${overCount ? `<p class="banner banner-danger" role="alert">${icon('alert', 18)} ${overCount} ${overCount === 1 ? 'category is' : 'categories are'} over budget this month. The cards below show by how much.</p>` : ''}
  <div class="budget-grid">${cards}</div>`;
}

export function bindBudgets(root, ctx) {
  root.querySelectorAll('[data-edit-budget]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = budgetRows(ctx.monthKey).find((r) => r.category.id === btn.dataset.editBudget);
      if (row) openBudgetForm(ctx, row);
    });
  });
}
