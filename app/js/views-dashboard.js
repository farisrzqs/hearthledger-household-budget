// Dashboard page: this month at a glance — money in, money out, what is
// left, budget health, upcoming bills, savings goals and recent activity.

import { addMonths, fmtDate, fmtMoney, fmtMoneyShort, monthLabel, pct } from './format.js';
import { icon } from './icons.js';
import { billReminderCount, budgetRows, categoryById, getState, memberById, monthTotals, txInMonth, upcomingBills } from './store.js';
import { categoryChip, emptyState, esc, pageHead, progressBar } from './ui.js';
import { progressRing } from './charts.js';

export function renderDashboard(ctx) {
  const { monthKey, currency } = ctx;
  const totals = monthTotals(monthKey);
  const rows = budgetRows(monthKey).filter((r) => r.limit > 0 || r.used > 0);
  const bills = upcomingBills().slice(0, 4);
  const goals = getState().goals;
  const recent = txInMonth(monthKey).slice(0, 6);
  const spentShare = pct(totals.spending, totals.income);
  const leftTone = totals.left < 0 ? 'danger' : spentShare >= 90 ? 'warn' : 'ok';
  const prevTotals = monthTotals(addMonths(monthKey, -1));
  const spendDelta = prevTotals.spending ? Math.round(((totals.spending - prevTotals.spending) / prevTotals.spending) * 100) : 0;
  const reminders = billReminderCount();
  const overdue = bills.filter((r) => r.status.state === 'overdue');
  const alertStrip = reminders
    ? `<a class="alert-strip" href="#/bills">${icon('bell', 18)}<span><strong>${reminders} bill${reminders === 1 ? '' : 's'} need${reminders === 1 ? 's' : ''} attention</strong>${overdue.length ? ` — ${esc(overdue[0].bill.name)} is ${esc(overdue[0].status.label.toLowerCase())}` : ' — due within the next few days'}</span><span class="alert-link">Review bills ${icon('chevR', 14)}</span></a>`
    : '';

  const budgetList = rows.length
    ? rows.map((r) => {
      const share = r.limit ? pct(r.used, r.limit) : 0;
      const tone = r.over ? 'danger' : share >= 85 ? 'warn' : 'ok';
      return `<a class="budget-line" href="#/budgets">
        <span class="budget-line-top"><span class="budget-line-name">${icon(r.category.icon, 16)} ${esc(r.category.name)}</span>
        <span class="budget-line-fig">${fmtMoneyShort(r.used, currency)} of ${fmtMoneyShort(r.limit, currency)}</span></span>
        ${progressBar(share, tone)}
        <span class="budget-line-note">${r.over ? `${icon('alert', 13)} Over by ${fmtMoney(-r.remaining, currency)}` : `${fmtMoney(r.remaining, currency)} left · ${share}% used`}</span>
      </a>`;
    }).join('')
    : emptyState('No budgets yet', 'Set a monthly limit per category to see budget health here.', '<a class="btn btn-primary" href="#/budgets">Set budgets</a>');

  const billList = bills.length
    ? bills.map(({ bill, status }) => `<a class="mini-row" href="#/bills">
        <span class="mini-ico">${icon('receipt', 18)}</span>
        <span class="mini-main"><strong>${esc(bill.name)}</strong><small class="status-${status.state}">${esc(status.label)}</small></span>
        <span class="mini-amt">${fmtMoney(bill.amount, currency)}</span>
      </a>`).join('')
    : `<p class="quiet">All bills are paid for this month. ${icon('check', 14)}</p>`;

  const goalCards = goals.slice(0, 2).map((g) => {
    const share = pct(g.saved, g.target);
    return `<a class="goal-mini" href="#/goals">
      ${progressRing(share, { size: 64, stroke: 7 })}
      <span class="goal-mini-main"><strong>${esc(g.name)}</strong>
      <small>${fmtMoney(g.saved, currency)} of ${fmtMoney(g.target, currency)}</small>
      <small>Target ${fmtDate(g.deadline)}</small></span>
    </a>`;
  }).join('');

  const recentList = recent.length
    ? recent.map((t) => `<a class="mini-row" href="#/transactions">
        <span class="mini-ico" style="color:${categoryById(t.categoryId).color}">${icon(categoryById(t.categoryId).icon, 18)}</span>
        <span class="mini-main"><strong>${esc(t.note || categoryById(t.categoryId).name)}</strong>
        <small>${fmtDate(t.date)} · ${esc(memberById(t.memberId).name)}</small></span>
        <span class="mini-amt ${t.kind === 'income' ? 'amt-in' : 'amt-out'}">${t.kind === 'income' ? '+' : '−'}${fmtMoney(t.amount, currency)}</span>
      </a>`).join('')
    : emptyState('Nothing recorded yet', 'Add your first transaction for this month.', '<button class="btn btn-primary" type="button" data-add-tx>Add transaction</button>');

  return `
  ${pageHead(monthLabel(monthKey), `${getState().householdName} · money in, money out, what is left`, '<button class="btn btn-primary" type="button" data-add-tx>+ Add transaction</button>')}
  ${alertStrip}
  <section class="hero card tone-${leftTone}">
    <div class="hero-main">
      <span class="hero-label">${totals.left < 0 ? 'Overdrawn this month' : 'Left to spend this month'}</span>
      <span class="hero-value">${fmtMoney(totals.left, currency)}</span>
      <span class="hero-sub">${spentShare}% of income spent · ${fmtMoney(totals.spending, currency)} of ${fmtMoney(totals.income, currency)}${prevTotals.spending ? ` · spending ${spendDelta > 0 ? `up ${spendDelta}%` : spendDelta < 0 ? `down ${Math.abs(spendDelta)}%` : 'flat'} vs last month` : ''}</span>
      ${progressBar(spentShare, leftTone)}
    </div>
    <div class="hero-stats">
      <div class="hero-stat"><span class="hero-stat-label">${icon('briefcase', 15)} Money in</span><strong class="amt-in">${fmtMoney(totals.income, currency)}</strong></div>
      <div class="hero-stat"><span class="hero-stat-label">${icon('cart', 15)} Money out</span><strong class="amt-out">${fmtMoney(totals.spending, currency)}</strong></div>
      <div class="hero-stat"><span class="hero-stat-label">${icon('piggy', 15)} Saved toward goals</span><strong>${fmtMoney(goals.reduce((s, g) => s + g.saved, 0), currency)}</strong></div>
    </div>
  </section>

  <div class="grid-2">
    <section class="card">
      <div class="card-head"><h2>Budget health</h2><a class="card-link" href="#/budgets">All budgets ${icon('chevR', 14)}</a></div>
      <div class="budget-lines">${budgetList}</div>
    </section>
    <div class="stack">
      <section class="card">
        <div class="card-head"><h2>Coming bills</h2><a class="card-link" href="#/bills">All bills ${icon('chevR', 14)}</a></div>
        ${billList}
      </section>
      <section class="card">
        <div class="card-head"><h2>Savings goals</h2><a class="card-link" href="#/goals">All goals ${icon('chevR', 14)}</a></div>
        <div class="goal-minis">${goalCards || '<p class="quiet">No goals yet.</p>'}</div>
      </section>
    </div>
  </div>

  <section class="card">
    <div class="card-head"><h2>Recent activity</h2><a class="card-link" href="#/transactions">All transactions ${icon('chevR', 14)}</a></div>
    ${recentList}
  </section>`;
}

export function bindDashboard(root, ctx) {
  root.querySelectorAll('[data-add-tx]').forEach((btn) => btn.addEventListener('click', () => ctx.openTxForm()));
}
