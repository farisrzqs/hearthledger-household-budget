// Settings page: household name, display currency, members, categories,
// and data care — export, import and reset to the sample household.

import { currencyOptions } from './format.js';
import { icon, CATEGORY_ICONS } from './icons.js';
import {
  addCategory, addMember, categoryInUse, deleteCategory, deleteMember, getState,
  replaceState, resetToSample, setCurrency, setHouseholdName, setTheme, updateCategory, updateMember,
} from './store.js';
import { confirmDialog, esc, field, formError, openModal, pageHead, selectInput, textInput, toast } from './ui.js';

const PALETTE = ['#2E7D4F', '#7A5C2E', '#B45309', '#3E6B8C', '#B3261E', '#8C4A6B', '#5B6ABF', '#6B7C3A', '#9A6B1E', '#1E5B4A', '#4C7A5B', '#8A8171'];

function openMemberForm(ctx, existing = null) {
  const member = existing ?? { name: '', role: '' };
  openModal({
    title: existing ? 'Edit member' : 'Add household member',
    bodyHtml: `
    <form id="memberForm" novalidate>
      ${field('Name', textInput('name', member.name, 'required placeholder="e.g. Grandma Rose" autocomplete="off"'))}
      ${field('Role', textInput('role', member.role, 'placeholder="e.g. Parent, Teen, Grandparent" autocomplete="off"'))}
      <div class="form-actions">
        ${existing ? '<button class="btn btn-danger-ghost" type="button" data-delete>Remove member</button>' : ''}
        <span class="spacer"></span>
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">${existing ? 'Save changes' : 'Add member'}</button>
      </div>
    </form>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      const del = modal.querySelector('[data-delete]');
      if (del) {
        del.addEventListener('click', () => {
          close();
          confirmDialog({
            title: 'Remove this member?',
            message: `${existing.name} will be removed from the household. Their past transactions stay in the ledger.`,
            confirmLabel: 'Remove member',
            onConfirm() {
              deleteMember(existing.id);
              toast('Member removed');
              ctx.rerender();
            },
          });
        });
      }
      modal.querySelector('#memberForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(e.target);
        const name = String(data.get('name') ?? '').trim();
        if (!name) return formError(modal, 'Enter a name.');
        const payload = { name, role: String(data.get('role') ?? '').trim() };
        if (existing) updateMember(existing.id, payload);
        else addMember(payload);
        toast(existing ? 'Member updated' : 'Member added');
        close();
        ctx.rerender();
      });
    },
  });
}

function openCategoryForm(ctx, existing = null) {
  const cat = existing ?? { name: '', kind: 'expense', color: PALETTE[0], icon: 'tag' };
  openModal({
    title: existing ? 'Edit category' : 'New category',
    bodyHtml: `
    <form id="catForm" novalidate>
      ${field('Name', textInput('name', cat.name, 'required placeholder="e.g. Pets" autocomplete="off"'))}
      ${field('Kind', selectInput('kind', [{ value: 'expense', label: 'Money out (expense)' }, { value: 'income', label: 'Money in (income)' }], cat.kind))}
      ${field('Colour', `<div class="swatches">${PALETTE.map((c) => `<label class="swatch"><input type="radio" name="color" value="${c}" ${c === cat.color ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>`)}
      ${field('Icon', selectInput('icon', CATEGORY_ICONS.map((i) => ({ value: i, label: i })), cat.icon))}
      <div class="form-actions">
        ${existing ? '<button class="btn btn-danger-ghost" type="button" data-delete>Delete category</button>' : ''}
        <span class="spacer"></span>
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-primary" type="submit">${existing ? 'Save changes' : 'Add category'}</button>
      </div>
    </form>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      const del = modal.querySelector('[data-delete]');
      if (del) {
        del.addEventListener('click', () => {
          if (categoryInUse(existing.id)) {
            formError(modal, 'This category is used by transactions or bills, so it cannot be deleted. Rename it instead.');
            return;
          }
          close();
          confirmDialog({
            title: 'Delete this category?',
            message: `“${existing.name}” will be removed, along with its budget.`,
            confirmLabel: 'Delete category',
            onConfirm() {
              deleteCategory(existing.id);
              toast('Category deleted');
              ctx.rerender();
            },
          });
        });
      }
      modal.querySelector('#catForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(e.target);
        const name = String(data.get('name') ?? '').trim();
        if (!name) return formError(modal, 'Enter a category name.');
        const payload = {
          name,
          kind: String(data.get('kind')),
          color: String(data.get('color') ?? PALETTE[0]),
          icon: String(data.get('icon')),
        };
        if (existing) updateCategory(existing.id, payload);
        else addCategory(payload);
        toast(existing ? 'Category updated' : 'Category added');
        close();
        ctx.rerender();
      });
    },
  });
}

export function renderSettings(ctx) {
  const s = getState();
  const memberRows = s.members.map((m) => `<div class="mini-row static">
      <span class="mini-ico">${icon('users', 18)}</span>
      <span class="mini-main"><strong>${esc(m.name)}</strong><small>${esc(m.role || 'Household member')}</small></span>
      <button class="btn btn-ghost btn-small" type="button" data-edit-member="${m.id}">${icon('pencil', 14)} Edit</button>
    </div>`).join('');

  const catRows = s.categories.map((c) => `<div class="mini-row static">
      <span class="mini-ico" style="color:${c.color};background:${c.color}1f">${icon(c.icon, 18)}</span>
      <span class="mini-main"><strong>${esc(c.name)}</strong><small>${c.kind === 'income' ? 'Money in' : 'Money out'}</small></span>
      <button class="btn btn-ghost btn-small" type="button" data-edit-cat="${c.id}">${icon('pencil', 14)} Edit</button>
    </div>`).join('');

  return `
  ${pageHead('Settings', 'Household, currency, categories and your data', '')}
  <div class="grid-2">
    <section class="card">
      <div class="card-head"><h2>Household</h2></div>
      <form id="householdForm" class="settings-form">
        ${field('Household name', textInput('householdName', s.householdName, 'autocomplete="off"'))}
        ${field('Display currency', selectInput('currency', currencyOptions().map((c) => ({ value: c.code, label: c.label })), s.currency), 'Changes how amounts are shown. Amounts themselves are not converted.')}
        ${field('Appearance', selectInput('theme', [{ value: 'system', label: 'Follow device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }], s.theme ?? 'system'), 'Dark mode is easier on the eyes at night. The moon button in the top bar switches quickly.')}
        <div class="form-actions"><button class="btn btn-primary" type="submit">Save</button></div>
      </form>
      <div class="card-head"><h2>Members</h2><button class="btn btn-ghost btn-small" type="button" data-new-member>+ Add member</button></div>
      ${memberRows}
    </section>
    <section class="card">
      <div class="card-head"><h2>Categories</h2><button class="btn btn-ghost btn-small" type="button" data-new-cat>+ Add category</button></div>
      ${catRows}
    </section>
  </div>
  <section class="card">
    <div class="card-head"><h2>Your data</h2></div>
    <p class="quiet">Everything is stored only in this browser on this device. Export a backup before clearing browser data, and import it on another device to carry the household over.</p>
    <div class="data-actions">
      <button class="btn btn-ghost" type="button" data-export>${icon('download', 16)} Export backup (JSON)</button>
      <label class="btn btn-ghost file-btn">${icon('upload', 16)} Import backup<input type="file" accept="application/json,.json" data-import hidden></label>
      <button class="btn btn-danger-ghost" type="button" data-reset>${icon('refresh', 16)} Reset to sample household</button>
    </div>
  </section>`;
}

export function bindSettings(root, ctx) {
  root.querySelector('#householdForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const name = String(data.get('householdName') ?? '').trim();
    if (name) setHouseholdName(name);
    setCurrency(String(data.get('currency')));
    setTheme(String(data.get('theme')));
    ctx.applyTheme?.();
    toast('Settings saved');
    ctx.rerender();
  });
  root.querySelectorAll('[data-new-member]').forEach((btn) => btn.addEventListener('click', () => openMemberForm(ctx)));
  root.querySelectorAll('[data-edit-member]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const member = getState().members.find((m) => m.id === btn.dataset.editMember);
      if (member) openMemberForm(ctx, member);
    });
  });
  root.querySelectorAll('[data-new-cat]').forEach((btn) => btn.addEventListener('click', () => openCategoryForm(ctx)));
  root.querySelectorAll('[data-edit-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = getState().categories.find((c) => c.id === btn.dataset.editCat);
      if (cat) openCategoryForm(ctx, cat);
    });
  });
  root.querySelector('[data-export]').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hearthledger-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded');
  });
  root.querySelector('[data-import]').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.categories)) {
        throw new Error('shape');
      }
      replaceState(parsed);
      toast('Backup imported');
      ctx.rerender();
    } catch {
      toast('That file is not a Hearthledger backup', 'error');
    }
    e.target.value = '';
  });
  root.querySelector('[data-reset]').addEventListener('click', () => {
    confirmDialog({
      title: 'Reset to the sample household?',
      message: 'All current transactions, budgets, goals and bills will be replaced by the sample Prasetyo household. Export a backup first if you want to keep them.',
      confirmLabel: 'Reset everything',
      onConfirm() {
        resetToSample();
        toast('Sample household restored');
        ctx.rerender();
      },
    });
  });
}
