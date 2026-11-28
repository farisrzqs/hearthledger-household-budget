// Goals page: savings targets with progress rings, a waffle view of the
// first goal, contributions that also land in the ledger as Savings, and
// full add / edit / delete.

import { fmtDate, fmtMoney, parseMoneyToCents, pct, todayStr } from './format.js';
import { icon, CATEGORY_ICONS } from './icons.js';
import { addGoal, contributeToGoal, deleteGoal, getState, updateGoal } from './store.js';
import { confirmDialog, dateInput, emptyState, esc, field, formError, numberInput, openModal, pageHead, selectInput, textInput, toast } from './ui.js';
import { progressRing, waffle } from './charts.js';

function openGoalForm(ctx, existing = null) {
  const goal = existing ?? { name: '', target: '', deadline: todayStr(), icon: 'piggy' };
  openModal({
    title: existing ? 'Edit goal' : 'New savings goal',
    bodyHtml: `
    <form id="goalForm" novalidate>
      ${field('Goal name', textInput('name', goal.name, 'required placeholder="e.g. New washing machine" autocomplete="off"'))}
      ${field('Target amount', numberInput('target', existing ? (goal.target / 100).toFixed(2) : '', 'required placeholder="0.00" autocomplete="off"'))}
      ${field('Target date', dateInput('deadline', goal.deadline))}
      ${field('Icon', selectInput('icon', CATEGORY_ICONS.map((i) => ({ value: i, label: i })), goal.icon))}
      <div class="form-actions">
        ${existing ? '<button class="btn btn-danger-ghost" type="button" data-delete>Delete goal</button>' : ''}
        <span class="spacer"></span>
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">${existing ? 'Save changes' : 'Create goal'}</button>
      </div>
    </form>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      const del = modal.querySelector('[data-delete]');
      if (del) {
        del.addEventListener('click', () => {
          close();
          confirmDialog({
            title: 'Delete this goal?',
            message: `“${existing.name}” and its progress will be removed. Past savings transactions stay in the ledger.`,
            confirmLabel: 'Delete goal',
            onConfirm() {
              deleteGoal(existing.id);
              toast('Goal deleted');
              ctx.rerender();
            },
          });
        });
      }
      modal.querySelector('#goalForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(e.target);
        const name = String(data.get('name') ?? '').trim();
        const target = parseMoneyToCents(String(data.get('target') ?? ''));
        const deadline = String(data.get('deadline') ?? '');
        if (!name) return formError(modal, 'Give the goal a name.');
        if (target === null || target <= 0) return formError(modal, 'Enter a target above zero.');
        if (!deadline) return formError(modal, 'Pick a target date.');
        const payload = { name, target, deadline, icon: String(data.get('icon')) };
        if (existing) {
          updateGoal(existing.id, payload);
          toast('Goal updated');
        } else {
          addGoal(payload);
          toast('Goal created');
        }
        close();
        ctx.rerender();
      });
    },
  });
}

function openContributeForm(ctx, goal) {
  const s = getState();
  openModal({
    title: `Add money — ${goal.name}`,
    bodyHtml: `
    <form id="contribForm" novalidate>
      <p class="form-intro">Saved so far: <strong>${fmtMoney(goal.saved, ctx.currency)}</strong> of ${fmtMoney(goal.target, ctx.currency)}. The amount is also recorded as a Savings transaction.</p>
      ${field('Amount', numberInput('amount', '', 'required placeholder="0.00" autocomplete="off"'))}
      ${field('Who is saving', selectInput('memberId', s.members.map((m) => ({ value: m.id, label: m.name })), s.members[0]?.id ?? ''))}
      <div class="form-actions">
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">Add to goal</button>
      </div>
    </form>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      modal.querySelector('#contribForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(e.target);
        const cents = parseMoneyToCents(String(data.get('amount') ?? ''));
        if (cents === null || cents <= 0) return formError(modal, 'Enter an amount above zero.');
        contributeToGoal(goal.id, cents, String(data.get('memberId')));
        toast('Saved toward goal');
        close();
        ctx.rerender();
      });
    },
  });
}

function monthlyNeeded(goal) {
  const remaining = goal.target - goal.saved;
  if (remaining <= 0) return 0;
  const now = new Date();
  const [y, m] = goal.deadline.split('-').map(Number);
  const months = Math.max(1, (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()));
  return Math.ceil(remaining / months);
}

export function renderGoals(ctx) {
  const { currency } = ctx;
  const goals = getState().goals;
  if (!goals.length) {
    return `${pageHead('Savings goals', 'Targets the household is saving toward', '<button class="btn btn-primary" type="button" data-new-goal>+ New goal</button>')}
      <section class="card">${emptyState('No goals yet', 'Create your first savings goal — a holiday, a repair fund, anything worth saving for.', '<button class="btn btn-primary" type="button" data-new-goal>Create a goal</button>')}</section>`;
  }

  const [first, ...rest] = goals;
  const firstShare = pct(first.saved, first.target);
  const featured = `<section class="card goal-feature">
      <div class="goal-feature-main">
        <span class="goal-ico">${icon(first.icon, 22)}</span>
        <h2>${esc(first.name)}</h2>
        <p class="goal-figs"><strong>${fmtMoney(first.saved, currency)}</strong> saved of ${fmtMoney(first.target, currency)} · ${fmtMoney(first.target - first.saved, currency)} to go</p>
        <p class="quiet">Target date ${fmtDate(first.deadline)} · save ${fmtMoney(monthlyNeeded(first), currency)} a month to get there · each square is 1% of the goal</p>
        <div class="goal-actions">
          <button class="btn btn-primary" type="button" data-contribute="${first.id}">Add money</button>
          <button class="btn btn-ghost" type="button" data-edit-goal="${first.id}">${icon('pencil', 14)} Edit</button>
        </div>
      </div>
      <div class="goal-feature-chart">${waffle(firstShare)}<span class="waffle-caption">${firstShare}% there</span></div>
    </section>`;

  const cards = rest.map((g) => {
    const share = pct(g.saved, g.target);
    const done = g.saved >= g.target;
    return `<article class="card goal-card">
      <div class="goal-card-top">${progressRing(share)}
        <div><h3>${icon(g.icon, 17)} ${esc(g.name)}</h3>
        <p class="goal-figs"><strong>${fmtMoney(g.saved, currency)}</strong> of ${fmtMoney(g.target, currency)}</p>
        <p class="quiet">${done ? `${icon('check', 13)} Goal reached` : `${fmtMoney(g.target - g.saved, currency)} to go · ${fmtMoney(monthlyNeeded(g), currency)}/month · by ${fmtDate(g.deadline)}`}</p></div>
      </div>
      <div class="goal-actions">
        <button class="btn btn-primary btn-small" type="button" data-contribute="${g.id}" ${done ? 'disabled' : ''}>Add money</button>
        <button class="btn btn-ghost btn-small" type="button" data-edit-goal="${g.id}">${icon('pencil', 14)} Edit</button>
      </div>
    </article>`;
  }).join('');

  return `
  ${pageHead('Savings goals', 'Targets the household is saving toward', '<button class="btn btn-primary" type="button" data-new-goal>+ New goal</button>')}
  ${featured}
  <div class="goal-grid">${cards}</div>`;
}

export function bindGoals(root, ctx) {
  root.querySelectorAll('[data-new-goal]').forEach((btn) => btn.addEventListener('click', () => openGoalForm(ctx)));
  root.querySelectorAll('[data-edit-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const goal = getState().goals.find((g) => g.id === btn.dataset.editGoal);
      if (goal) openGoalForm(ctx, goal);
    });
  });
  root.querySelectorAll('[data-contribute]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const goal = getState().goals.find((g) => g.id === btn.dataset.contribute);
      if (goal) openContributeForm(ctx, goal);
    });
  });
}
