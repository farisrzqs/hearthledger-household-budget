// Hearthledger entry point: hash routing, navigation, the month switcher,
// and wiring every page's render + bind pair into the shell.

import { addMonths, monthKeyOf, monthLabel, todayStr } from './format.js';
import { icon } from './icons.js';
import { getState, loadState } from './store.js';
import { closeModal } from './ui.js';
import { bindDashboard, renderDashboard } from './views-dashboard.js';
import { bindTransactions, openTxForm, renderTransactions } from './views-transactions.js';
import { bindBudgets, renderBudgets } from './views-budgets.js';
import { bindGoals, renderGoals } from './views-goals.js';
import { bindBills, renderBills } from './views-bills.js';
import { renderReports } from './views-reports.js';
import { bindSettings, renderSettings } from './views-settings.js';

const ROUTES = [
  { hash: '#/', label: 'Dashboard', icon: 'home' },
  { hash: '#/transactions', label: 'Transactions', icon: 'list' },
  { hash: '#/budgets', label: 'Budgets', icon: 'wallet' },
  { hash: '#/goals', label: 'Goals', icon: 'target' },
  { hash: '#/bills', label: 'Bills', icon: 'receipt' },
  { hash: '#/reports', label: 'Reports', icon: 'chart' },
  { hash: '#/settings', label: 'Settings', icon: 'gear' },
];

const viewEl = document.getElementById('view');
const monthLabelEl = document.getElementById('monthLabel');

let monthKey = monthKeyOf(todayStr());
let txFilters = { q: '', kind: 'all', category: 'all' };

function currentRoute() {
  const hash = location.hash || '#/';
  return ROUTES.find((r) => r.hash === hash) ?? ROUTES[0];
}

function renderNav() {
  const active = currentRoute().hash;
  const side = document.getElementById('sideNav');
  side.innerHTML = ROUTES.map((r) => `<a class="side-link${r.hash === active ? ' on' : ''}" href="${r.hash}" ${r.hash === active ? 'aria-current="page"' : ''}>${icon(r.icon, 19)}<span>${r.label}</span></a>`).join('');
  const tab = document.getElementById('tabBar');
  tab.innerHTML = ROUTES.map((r) => `<a class="tab-link${r.hash === active ? ' on' : ''}" href="${r.hash}" ${r.hash === active ? 'aria-current="page"' : ''}>${icon(r.icon, 21)}<span>${r.label}</span></a>`).join('');
}

function render({ keepFocus = false } = {}) {
  const route = currentRoute();
  const ctx = {
    monthKey,
    currency: getState().currency,
    rerender: () => render(),
    openTxForm: (existing) => openTxForm(ctx, existing),
  };
  monthLabelEl.textContent = monthLabel(monthKey);
  renderNav();

  const activeId = document.activeElement?.id;
  const selStart = document.activeElement?.selectionStart;

  let html = '';
  let bind = null;
  switch (route.hash) {
    case '#/transactions':
      html = renderTransactions(ctx, txFilters);
      bind = () => bindTransactions(viewEl, ctx, txFilters, (next, opts) => {
        txFilters = next;
        render(opts);
      });
      break;
    case '#/budgets':
      html = renderBudgets(ctx);
      bind = () => bindBudgets(viewEl, ctx);
      break;
    case '#/goals':
      html = renderGoals(ctx);
      bind = () => bindGoals(viewEl, ctx);
      break;
    case '#/bills':
      html = renderBills(ctx);
      bind = () => bindBills(viewEl, ctx);
      break;
    case '#/reports':
      html = renderReports(ctx);
      break;
    case '#/settings':
      html = renderSettings(ctx);
      bind = () => bindSettings(viewEl, ctx);
      break;
    default:
      html = renderDashboard(ctx);
      bind = () => bindDashboard(viewEl, ctx);
  }

  viewEl.innerHTML = html;
  if (bind) bind();
  document.title = `${route.label} · Hearthledger`;

  if (keepFocus && activeId) {
    const restored = document.getElementById(activeId);
    if (restored) {
      restored.focus();
      if (typeof selStart === 'number' && restored.setSelectionRange) {
        restored.setSelectionRange(selStart, selStart);
      }
    }
  }
}

document.getElementById('monthPrev').innerHTML = icon('chevL', 18);
document.getElementById('monthNext').innerHTML = icon('chevR', 18);
document.getElementById('monthPrev').addEventListener('click', () => {
  monthKey = addMonths(monthKey, -1);
  render();
});
document.getElementById('monthNext').addEventListener('click', () => {
  monthKey = addMonths(monthKey, 1);
  render();
});

const openQuickAdd = () => {
  const ctx = { monthKey, currency: getState().currency, rerender: () => render(), openTxForm: (e) => openTxForm(ctx, e) };
  openTxForm(ctx);
};
document.getElementById('quickAddBtn').addEventListener('click', openQuickAdd);
document.getElementById('quickAddBtnTop').addEventListener('click', openQuickAdd);

window.addEventListener('hashchange', () => {
  closeModal();
  render();
  viewEl.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
});

loadState();
render();
