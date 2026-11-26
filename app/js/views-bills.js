// Bills page: recurring monthly bills with due days, paid / due / overdue
// status, one-tap "mark paid" (which writes a ledger transaction), and
// full add / edit / delete.

import { fmtMoney, monthLabel, parseMoneyToCents } from './format.js';
import { icon } from './icons.js';
import { addBill, billStatus, categoryById, deleteBill, expenseCategories, getState, payBill, updateBill } from './store.js';
import { confirmDialog, emptyState, esc, field, formError, numberInput, openModal, pageHead, selectInput, textInput, toast } from './ui.js';

function openBillForm(ctx, existing = null) {
  const bill = existing ?? { name: '', categoryId: expenseCategories()[0]?.id ?? '', amount: '', dueDay: 1, autopay: false };
  openModal({
    title: existing ? 'Edit bill' : 'New recurring bill',
    bodyHtml: `
    <form id="billForm" novalidate>
      ${field('Bill name', textInput('name', bill.name, 'required placeholder="e.g. Electricity" autocomplete="off"'))}
      ${field('Category', selectInput('categoryId', expenseCategories().map((c) => ({ value: c.id, label: c.name })), bill.categoryId))}
      ${field('Typical amount', numberInput('amount', existing ? (bill.amount / 100).toFixed(2) : '', 'required placeholder="0.00" autocomplete="off"'))}
      ${field('Due day of month', `<input class="input" type="number" name="dueDay" min="1" max="31" step="1" value="${bill.dueDay}" required>`)}
      <label class="check-row"><input type="checkbox" name="autopay" ${bill.autopay ? 'checked' : ''}> <span>Paid automatically (autopay)</span></label>
      <div class="form-actions">
        ${existing ? '<button class="btn btn-danger-ghost" type="button" data-delete>Delete bill</button>' : ''}
        <span class="spacer"></span>
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">${existing ? 'Save changes' : 'Add bill'}</button>
      </div>
    </form>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      const del = modal.querySelector('[data-delete]');
      if (del) {
        del.addEventListener('click', () => {
          close();
          confirmDialog({
            title: 'Delete this bill?',
            message: `“${existing.name}” will be removed from the recurring list. Past payments stay in the ledger.`,
            confirmLabel: 'Delete bill',
            onConfirm() {
              deleteBill(existing.id);
              toast('Bill deleted');
              ctx.rerender();
            },
          });
        });
      }
      modal.querySelector('#billForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(e.target);
        const name = String(data.get('name') ?? '').trim();
        const amount = parseMoneyToCents(String(data.get('amount') ?? ''));
        const dueDay = Number(data.get('dueDay'));
        if (!name) return formError(modal, 'Give the bill a name.');
        if (amount === null || amount <= 0) return formError(modal, 'Enter an amount above zero.');
        if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return formError(modal, 'Due day must be between 1 and 31.');
        const payload = {
          name,
          categoryId: String(data.get('categoryId')),
          amount,
          dueDay,
          autopay: data.get('autopay') === 'on',
        };
        if (existing) {
          updateBill(existing.id, payload);
          toast('Bill updated');
        } else {
          addBill(payload);
          toast('Bill added');
        }
        close();
        ctx.rerender();
      });
    },
  });
}

export function renderBills(ctx) {
  const { currency } = ctx;
  const bills = [...getState().bills].sort((a, b) => a.dueDay - b.dueDay);
  const rows = bills.map((bill) => ({ bill, status: billStatus(bill) }));
  const dueTotal = rows.filter((r) => r.status.state !== 'paid').reduce((s, r) => s + r.bill.amount, 0);
  const monthlyTotal = bills.reduce((s, b) => s + b.amount, 0);

  const list = bills.length
    ? rows.map(({ bill, status }) => {
      const cat = categoryById(bill.categoryId);
      return `<article class="bill-row card">
        <span class="bill-ico" style="color:${cat.color};background:${cat.color}1f">${icon(cat.icon, 20)}</span>
        <div class="bill-main">
          <h3>${esc(bill.name)}</h3>
          <p class="quiet">${esc(cat.name)} · due on day ${bill.dueDay}${bill.autopay ? ' · autopay' : ''}</p>
          <p class="bill-status status-${status.state}">${status.state === 'paid' ? icon('check', 13) : status.state === 'overdue' ? icon('alert', 13) : icon('calendar', 13)} ${esc(status.label)}</p>
        </div>
        <div class="bill-side">
          <strong>${fmtMoney(bill.amount, currency)}</strong>
          <div class="bill-actions">
            ${status.state !== 'paid' ? `<button class="btn btn-primary btn-small" type="button" data-pay="${bill.id}">Mark paid</button>` : '<span class="paid-tag">Paid</span>'}
            <button class="btn btn-ghost btn-small" type="button" data-edit-bill="${bill.id}">${icon('pencil', 14)} Edit</button>
          </div>
        </div>
      </article>`;
    }).join('')
    : `<section class="card">${emptyState('No recurring bills', 'Add rent, utilities, subscriptions — anything that comes back every month.', '<button class="btn btn-primary" type="button" data-new-bill>Add a bill</button>')}</section>`;

  return `
  ${pageHead('Bills', `${monthLabel(ctx.monthKey)} · recurring monthly bills`, '<button class="btn btn-primary" type="button" data-new-bill>+ New bill</button>')}
  <section class="card summary-strip">
    <div><span class="sum-label">All bills per month</span><strong>${fmtMoney(monthlyTotal, currency)}</strong></div>
    <div><span class="sum-label">Still to pay</span><strong class="${dueTotal ? 'amt-out' : ''}">${fmtMoney(dueTotal, currency)}</strong></div>
    <div><span class="sum-label">Bills tracked</span><strong>${bills.length}</strong></div>
  </section>
  <div class="bill-list">${list}</div>`;
}

export function bindBills(root, ctx) {
  root.querySelectorAll('[data-new-bill]').forEach((btn) => btn.addEventListener('click', () => openBillForm(ctx)));
  root.querySelectorAll('[data-edit-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bill = getState().bills.find((b) => b.id === btn.dataset.editBill);
      if (bill) openBillForm(ctx, bill);
    });
  });
  root.querySelectorAll('[data-pay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      payBill(btn.dataset.pay);
      toast('Bill marked paid — added to transactions');
      ctx.rerender();
    });
  });
}
