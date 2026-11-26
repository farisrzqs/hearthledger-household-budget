// Shared UI helpers for Hearthledger: element building, modal dialogs,
// toasts, form fields and small components every page reuses.

import { icon } from './icons.js';

export function esc(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function el(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

export function toast(message, kind = 'ok') {
  const root = document.getElementById('toastRoot');
  const node = el(`<div class="toast toast-${kind}" role="status">${icon(kind === 'ok' ? 'check' : 'alert', 18)}<span>${esc(message)}</span></div>`);
  root.append(node);
  requestAnimationFrame(() => node.classList.add('show'));
  setTimeout(() => {
    node.classList.remove('show');
    setTimeout(() => node.remove(), 250);
  }, 3200);
}

let openModalCleanup = null;

export function openModal({ title, bodyHtml, onMount, wide = false }) {
  closeModal();
  const root = document.getElementById('modalRoot');
  const backdrop = el(`
    <div class="modal-backdrop">
      <div class="modal${wide ? ' modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          <button class="icon-btn" type="button" data-close aria-label="Close dialog">${icon('x', 20)}</button>
        </div>
        <div class="modal-body"></div>
      </div>
    </div>`);
  backdrop.querySelector('.modal-body').innerHTML = bodyHtml;
  root.append(backdrop);
  document.body.classList.add('modal-open');

  const close = () => closeModal();
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('[data-close]').addEventListener('click', close);
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  openModalCleanup = () => document.removeEventListener('keydown', onKey);

  const firstField = backdrop.querySelector('input, select, textarea, button:not([data-close])');
  if (firstField) firstField.focus();
  if (onMount) onMount(backdrop.querySelector('.modal'), close);
  return backdrop.querySelector('.modal');
}

export function closeModal() {
  const root = document.getElementById('modalRoot');
  root.innerHTML = '';
  document.body.classList.remove('modal-open');
  if (openModalCleanup) {
    openModalCleanup();
    openModalCleanup = null;
  }
}

export function confirmDialog({ title, message, confirmLabel = 'Delete', onConfirm }) {
  openModal({
    title,
    bodyHtml: `
      <p class="confirm-text">${esc(message)}</p>
      <div class="form-actions">
        <button class="btn btn-ghost" type="button" data-cancel>Cancel</button>
        <button class="btn btn-danger" type="button" data-confirm>${esc(confirmLabel)}</button>
      </div>`,
    onMount(modal, close) {
      modal.querySelector('[data-cancel]').addEventListener('click', close);
      modal.querySelector('[data-confirm]').addEventListener('click', () => {
        close();
        onConfirm();
      });
    },
  });
}

export function field(label, controlHtml, hint = '') {
  return `<label class="field"><span class="field-label">${esc(label)}</span>${controlHtml}${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}</label>`;
}

export function textInput(name, value, attrs = '') {
  return `<input class="input" type="text" name="${name}" value="${esc(value)}" ${attrs}>`;
}

export function numberInput(name, value, attrs = '') {
  return `<input class="input" type="text" inputmode="decimal" name="${name}" value="${esc(value)}" ${attrs}>`;
}

export function dateInput(name, value) {
  return `<input class="input" type="date" name="${name}" value="${esc(value)}" required>`;
}

export function selectInput(name, options, selected) {
  const opts = options
    .map((o) => `<option value="${esc(o.value)}"${o.value === selected ? ' selected' : ''}>${esc(o.label)}</option>`)
    .join('');
  return `<select class="input" name="${name}">${opts}</select>`;
}

export function formError(modal, message) {
  let box = modal.querySelector('.form-error');
  if (!box) {
    box = el('<p class="form-error" role="alert"></p>');
    modal.querySelector('.modal-body').prepend(box);
  }
  box.textContent = message;
  box.scrollIntoView({ block: 'nearest' });
}

export function progressBar(percent, tone = 'ok') {
  const width = Math.min(100, Math.max(0, percent));
  const ariaValue = Math.round(width);
  return `<div class="bar" role="progressbar" aria-valuenow="${ariaValue}" aria-valuemin="0" aria-valuemax="100"><span class="bar-fill tone-${tone}" style="width:${width}%"></span></div>`;
}

export function categoryChip(category) {
  return `<span class="chip"><span class="chip-dot" style="background:${category.color}"></span>${icon(category.icon, 14)}${esc(category.name)}</span>`;
}

export function emptyState(title, message, actionHtml = '') {
  return `<div class="empty">${icon('wallet', 34)}<h3>${esc(title)}</h3><p>${esc(message)}</p>${actionHtml}</div>`;
}

export function pageHead(title, subtitle, actionsHtml = '') {
  return `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle ? `<p class="page-sub">${esc(subtitle)}</p>` : ''}</div><div class="page-actions">${actionsHtml}</div></div>`;
}
