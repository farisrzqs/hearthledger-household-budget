// Reports page: where the money went (category donut with a full text
// legend), income versus spending across recent months, the biggest single
// expenses, and the household savings rate.

import { addMonths, fmtDate, fmtMoney, fmtMoneyShort, monthLabel, pct } from './format.js';
import { icon } from './icons.js';
import { cashflowSeries, categoryById, memberById, monthTotals, spentByCategory, txInMonth } from './store.js';
import { emptyState, esc, pageHead } from './ui.js';
import { cashflowChart, donutChart, monthlyBars } from './charts.js';

export function renderReports(ctx) {
  const { monthKey, currency } = ctx;
  const spent = spentByCategory(monthKey);
  const totalSpent = [...spent.values()].reduce((s, v) => s + v, 0);
  const donutRows = [...spent.entries()]
    .map(([id, value]) => {
      const cat = categoryById(id);
      return { label: cat.name, value, color: cat.color, icon: cat.icon, id };
    })
    .sort((a, b) => b.value - a.value);

  const legend = donutRows.length
    ? donutRows.map((r) => `<li class="legend-row">
        <span class="chip-dot" style="background:${r.color}"></span>
        <span class="legend-name">${icon(r.icon, 15)} ${esc(r.label)}</span>
        <span class="legend-fig">${fmtMoney(r.value, currency)} · ${pct(r.value, totalSpent)}%</span>
      </li>`).join('')
    : '<li class="quiet">No spending recorded this month.</li>';

  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const key = addMonths(monthKey, -i);
    const t = monthTotals(key);
    months.push({ key, income: t.income, spending: t.spending });
  }
  const cashflow = cashflowSeries(months.map((m) => m.key));
  const cashflowRows = cashflow.map((m) => `<tr${m.key === monthKey ? ' class="now"' : ''}>
      <td>${monthLabel(m.key)}</td>
      <td class="amt-in">${fmtMoney(m.income, currency)}</td>
      <td class="amt-out">${fmtMoney(m.spending, currency)}</td>
      <td class="${m.net < 0 ? 'amt-out' : 'amt-in'}">${m.net < 0 ? '−' : '+'}${fmtMoney(Math.abs(m.net), currency)}</td>
      <td>${fmtMoney(m.running, currency)}</td>
    </tr>`).join('');

  const topExpenses = txInMonth(monthKey)
    .filter((t) => t.kind === 'expense')
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const totals = monthTotals(monthKey);
  const savingsRate = totals.income ? pct(totals.income - totals.spending, totals.income) : 0;
  const avgDaily = Math.round(totals.spending / 30);

  return `
  ${pageHead('Reports', `${monthLabel(monthKey)} · where the money went`, '')}
  <div class="grid-2">
    <section class="card">
      <div class="card-head"><h2>Spending by category</h2></div>
      ${donutRows.length ? `<div class="donut-wrap">${donutChart(donutRows, { centerValue: fmtMoneyShort(totalSpent, currency), centerLabel: 'spent' })}<ul class="legend">${legend}</ul></div>` : emptyState('Nothing to chart yet', 'Add expenses this month and the breakdown appears here.')}
    </section>
    <section class="card">
      <div class="card-head"><h2>Income vs spending</h2></div>
      ${monthlyBars(months, currency)}
      <p class="chart-legend"><span class="chip-dot" style="background:#1E7A4C"></span> Income <span class="chip-dot" style="background:#C77400"></span> Spending</p>
      <div class="report-stats">
        <div><span class="sum-label">Savings rate</span><strong>${savingsRate}%</strong><small>of income kept</small></div>
        <div><span class="sum-label">Average per day</span><strong>${fmtMoney(avgDaily, currency)}</strong><small>spending this month</small></div>
        <div><span class="sum-label">Left this month</span><strong class="${totals.left < 0 ? 'amt-out' : 'amt-in'}">${fmtMoney(totals.left, currency)}</strong><small>income minus spending</small></div>
      </div>
    </section>
  </div>
  <section class="card">
    <div class="card-head"><h2>Monthly cashflow</h2></div>
    ${cashflowChart(cashflow, currency)}
    <p class="chart-legend"><span class="chip-dot" style="background:#1E7A4C"></span> Net positive <span class="chip-dot" style="background:#B3261E"></span> Net negative <span class="chip-dot" style="background:#B45309"></span> Running balance</p>
    <div class="table-scroll"><table class="cashflow-table">
      <thead><tr><th>Month</th><th>Money in</th><th>Money out</th><th>Net</th><th>Balance</th></tr></thead>
      <tbody>${cashflowRows}</tbody>
    </table></div>
  </section>
  <section class="card">
    <div class="card-head"><h2>Biggest expenses</h2><a class="card-link" href="#/transactions">All transactions ${icon('chevR', 14)}</a></div>
    ${topExpenses.length ? topExpenses.map((t) => {
      const cat = categoryById(t.categoryId);
      return `<div class="mini-row static">
        <span class="mini-ico" style="color:${cat.color}">${icon(cat.icon, 18)}</span>
        <span class="mini-main"><strong>${esc(t.note || cat.name)}</strong><small>${fmtDate(t.date)} · ${esc(cat.name)} · ${esc(memberById(t.memberId).name)}</small></span>
        <span class="mini-amt amt-out">−${fmtMoney(t.amount, currency)}</span>
      </div>`;
    }).join('') : '<p class="quiet">No expenses this month yet.</p>'}
  </section>`;
}
