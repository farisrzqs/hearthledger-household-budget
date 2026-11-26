// Transactions page: the household ledger — search, filter by kind and
// category, add, edit and delete entries. The add/edit form lives here and
// is shared with the quick-add buttons on other pages.

import { fmtDate, fmtDayHeading, fmtMoney, monthLabel, parseMoneyToCents, todayStr } from './format.js';
import { icon } from './icons.js';
import {
  addTransaction, categoryById, deleteTransaction, expenseCategories, getState,
  incomeCategories, memberById, txInMonth, updateTransaction,
} from './store.js';
import { confirmDialog, dateInput, emptyState, esc, field, formError, numberInput, openModal, pageHead, selectInput, textInput, toast } from './ui.js';

export function openTxForm(ctx, existing = null) {
  const s = getState();
  const tx = existing ?? {
    kind: 'expense', amount: '', categoryId: expenseCategories()[0]?.id ?? '',
    memberId: s.members[0]?.id ?? '', date: todayStr(), note: '',
  };
  const amountText = existing ? (existing.amount / 100).toFixed(2) : '';

  const catOptions = (kind) => (kind === 'income' ? incomeCategories() : expenseCategories())
    .map((c) => ({ value: c.id, label: c.name }));

  openModal({
    title: existing ? 'Edit transaction' : 'Add transaction',
    bodyHtml: `
    <form id="txForm" novalidate>
      <div class="segmented" role="group" aria-label="Kind">
        <button type="button" data-kind="expense" class="${tx.kind === 'expense' ? 'on' : ''}">Money out</button>
        <button type="button" data-kind="income" class="${tx.kind === 'income' ? 'on' : ''}">Money in</button>
      </div>
      ${field('Amount', numberInput('amount', amountText, 'required placeholder="0.00" autocomplete="off"'))}
      ${field('Category', selectInput('categoryId', catOptions(tx.kind), tx.categoryId))}
      ${field('Who', selectInput('memberId', s.members.map((m) => ({ value: m.id, label: m.name })), tx.memberId))}
      ${field('Date', dateInput('date', tx.date))}
      ${field('Note', textInput('note', tx.note, 'placeholder="What was it for?" autocomplete="off"'))}
      <div class="form-actions">
        ${existing ? '<button class="btn btn-danger-ghost" type="button" data-delete>Delete</button>' : ''}
        <span class="spacer"></span>
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">${existing ? 'Save changes' : 'Add transaction'}</button>
      </div>
    </form>`,
    onMount(modal, close) {
      let kind = tx.kind;
      const form = modal.querySelector('#txForm');
      const catSelect = form.querySelector('[name="categoryId"]');
      modal.querySelectorAll('[data-kind]').forEach((btn) => {
        btn.addEventListener('click', () => {
          kind = btn.dataset.kind;
          modal.querySelectorAll('[data-kind]').forEach((b) => b.classList.toggle('on', b === btn));
          catSelect.innerHTML = catOptions(kind)
            .map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
        });
      });
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      const del = modal.querySelector('[data-delete]');
      if (del) {
        del.addEventListener('click', () => {
          close();
          confirmDialog({
            title: 'Delete transaction?',
            message: `“${existing.note || categoryById(existing.categoryId).name}” (${fmtMoney(existing.amount, ctx.currency)}) will be removed from the ledger.`,
            onConfirm() {
              deleteTransaction(existing.id);
              toast('Transaction deleted');
              ctx.rerender();
            },
          });
        });
      }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(form);
        const cents = parseMoneyToCents(String(data.get('amount') ?? ''));
        if (cents === null || cents <= 0) {
          formError(modal, 'Enter an amount above zero, for example 42.50.');
          return;
        }
        const date = String(data.get('date') ?? '');
        if (!date) {
          formError(modal, 'Pick a date for this transaction.');
          return;
        }
        const payload = {
          kind,
          amount: cents,
          categoryId: String(data.get('categoryId')),
          memberId: String(data.get('memberId')),
          date,
          note: String(data.get('note') ?? '').trim(),
        };
        if (existing) {
          updateTransaction(existing.id, payload);
          toast('Transaction updated');
        } else {
          addTransaction(payload);
          toast(kind === 'income' ? 'Income added' : 'Expense added');
        }
        close();
        ctx.rerender();
      });
    },
  });
}

export function renderTransactions(ctx, filters) {
  const { monthKey, currency } = ctx;
  const all = txInMonth(monthKey);
  const query = (filters.q ?? '').toLowerCase();
  const rows = all.filter((t) => {
    if (filters.kind && filters.kind !== 'all' && t.kind !== filters.kind) return false;
    if (filters.category && filters.category !== 'all' && t.categoryId !== filters.category) return false;
    if (query) {
      const hay = `${t.note} ${categoryById(t.categoryId).name} ${memberById(t.memberId).name}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const totalIn = rows.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOut = rows.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);

  const byDay = new Map();
  for (const t of rows) {
    if (!byDay.has(t.date)) byDay.set(t.date, []);
    byDay.get(t.date).push(t);
  }

  const list = rows.length
    ? [...byDay.entries()].map(([date, items]) => `
      <h3 class="day-head">${esc(fmtDayHeading(date, todayStr()))} <span>${fmtDate(date)}</span></h3>
      ${items.map((t) => {
        const cat = categoryById(t.categoryId);
        return `<button class="tx-row" type="button" data-edit="${t.id}">
          <span class="tx-ico" style="color:${cat.color};background:${cat.color}1f">${icon(cat.icon, 19)}</span>
          <span class="tx-main"><strong>${esc(t.note || cat.name)}</strong>
          <small>${esc(cat.name)} · ${esc(memberById(t.memberId).name)}</small></span>
          <span class="tx-amt ${t.kind === 'income' ? 'amt-in' : 'amt-out'}">${t.kind === 'income' ? '+' : '−'}${fmtMoney(t.amount, currency)}</span>
          ${icon('chevR', 16)}
        </button>`;
      }).join('')}`).join('')
    : emptyState('No transactions match', 'Try a different search or filter, or add a transaction.', '<button class="btn btn-primary" type="button" data-add-tx>Add transaction</button>');

  const catOpts = [{ value: 'all', label: 'All categories' }, ...getState().categories.map((c) => ({ value: c.id, label: c.name }))];

  return `
  ${pageHead('Transactions', `${monthLabel(monthKey)} · ${rows.length} of ${all.length} shown`, '<button class="btn btn-primary" type="button" data-add-tx>+ Add transaction</button>')}
  <section class="card filters">
    <label class="search-box">${icon('search', 18)}<input type="search" id="txSearch" placeholder="Search notes, categories, people…" value="${esc(filters.q ?? '')}" aria-label="Search transactions"></label>
    <div class="filter-row">
      <div class="segmented small" role="group" aria-label="Filter by kind">
        ${['all', 'expense', 'income'].map((k) => `<button type="button" data-kind-filter="${k}" class="${(filters.kind ?? 'all') === k ? 'on' : ''}">${k === 'all' ? 'All' : k === 'expense' ? 'Money out' : 'Money in'}</button>`).join('')}
      </div>
      ${selectInput('categoryFilter', catOpts, filters.category ?? 'all')}
    </div>
    <p class="filter-totals">In <strong class="amt-in">${fmtMoney(totalIn, currency)}</strong> · Out <strong class="amt-out">${fmtMoney(totalOut, currency)}</strong> · Net <strong>${fmtMoney(totalIn - totalOut, currency)}</strong></p>
  </section>
  <section class="card tx-list">${list}</section>`;
}

export function bindTransactions(root, ctx, filters, setFilters) {
  root.querySelectorAll('[data-add-tx]').forEach((btn) => btn.addEventListener('click', () => openTxForm(ctx)));
  root.querySelectorAll('[data-edit]').forEach((row) => {
    row.addEventListener('click', () => {
      const tx = getState().transactions.find((t) => t.id === row.dataset.edit);
      if (tx) openTxForm(ctx, tx);
    });
  });
  const search = root.querySelector('#txSearch');
  if (search) {
    search.addEventListener('input', () => setFilters({ ...filters, q: search.value }, { keepFocus: true }));
  }
  root.querySelectorAll('[data-kind-filter]').forEach((btn) => {
    btn.addEventListener('click', () => setFilters({ ...filters, kind: btn.dataset.kindFilter }));
  });
  const catFilter = root.querySelector('[name="categoryFilter"]');
  if (catFilter) {
    catFilter.addEventListener('change', () => setFilters({ ...filters, category: catFilter.value }));
  }
}
