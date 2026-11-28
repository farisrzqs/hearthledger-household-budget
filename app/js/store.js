// Hearthledger data store: state, localStorage persistence, CRUD and the
// derived figures every page reads. Amounts are integer cents.

import { buildSeed } from './seed.js';
import { monthKeyOf, todayStr, uid } from './format.js';

const STORAGE_KEY = 'hearthledger-v1';

let state = null;
const listeners = new Set();

export function loadState() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.transactions)) {
        state = parsed;
        if (!state.theme) state.theme = 'system';
        return state;
      }
    }
  } catch {
    // Corrupt or unavailable storage: fall through to the sample household.
  }
  state = buildSeed();
  saveState();
  return state;
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the app keeps working in memory.
  }
  for (const fn of listeners) fn(state);
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return loadState();
}

export function resetToSample() {
  state = buildSeed();
  saveState();
}

export function replaceState(next) {
  state = next;
  saveState();
}

// ---------- lookups ----------

export function categoryById(id) {
  return getState().categories.find((c) => c.id === id) ?? { id, name: 'Uncategorised', kind: 'expense', color: '#8A8171', icon: 'tag' };
}

export function memberById(id) {
  return getState().members.find((m) => m.id === id) ?? { id, name: 'Household', role: '' };
}

export function expenseCategories() {
  return getState().categories.filter((c) => c.kind === 'expense');
}

export function incomeCategories() {
  return getState().categories.filter((c) => c.kind === 'income');
}

// ---------- derived figures ----------

export function txInMonth(monthKey) {
  return getState().transactions.filter((t) => monthKeyOf(t.date) === monthKey);
}

export function monthTotals(monthKey) {
  let income = 0;
  let spending = 0;
  for (const t of txInMonth(monthKey)) {
    if (t.kind === 'income') income += t.amount;
    else spending += t.amount;
  }
  return { income, spending, left: income - spending };
}

export function spentByCategory(monthKey) {
  const map = new Map();
  for (const t of txInMonth(monthKey)) {
    if (t.kind !== 'expense') continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
  }
  return map;
}

export function incomeByCategory(monthKey) {
  const map = new Map();
  for (const t of txInMonth(monthKey)) {
    if (t.kind !== 'income') continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
  }
  return map;
}

export function budgetRows(monthKey) {
  const spent = spentByCategory(monthKey);
  return expenseCategories().map((cat) => {
    const limit = getState().budgets[cat.id] ?? 0;
    const used = spent.get(cat.id) ?? 0;
    return { category: cat, limit, used, remaining: limit - used, over: limit > 0 && used > limit };
  });
}

export function availableMonths() {
  const set = new Set(getState().transactions.map((t) => monthKeyOf(t.date)));
  set.add(monthKeyOf(todayStr()));
  return [...set].sort();
}

export function billStatus(bill, now = new Date()) {
  const thisMonth = monthKeyOf(todayStr(now));
  if (bill.lastPaidMonth === thisMonth) return { state: 'paid', label: 'Paid this month' };
  const today = now.getDate();
  const daysInThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dueDay = Math.min(bill.dueDay, daysInThisMonth);
  if (today > dueDay) return { state: 'overdue', label: `Overdue by ${today - dueDay} day${today - dueDay === 1 ? '' : 's'}` };
  if (today === dueDay) return { state: 'due', label: 'Due today' };
  const inDays = dueDay - today;
  return { state: 'upcoming', label: `Due in ${inDays} day${inDays === 1 ? '' : 's'}` };
}

export function upcomingBills(now = new Date()) {
  return getState().bills
    .map((bill) => ({ bill, status: billStatus(bill, now) }))
    .filter((row) => row.status.state !== 'paid')
    .sort((a, b) => a.bill.dueDay - b.bill.dueDay);
}

/** Bills that need attention now: overdue, due today, or due within 3 days. */
export function billReminderCount(now = new Date()) {
  return upcomingBills(now).filter(({ status }) => {
    if (status.state === 'overdue' || status.state === 'due') return true;
    const match = status.label.match(/Due in (\d+) day/);
    return match !== null && Number(match[1]) <= 3;
  }).length;
}

/** Net cashflow per month plus the running balance across the window. */
export function cashflowSeries(monthKeys) {
  let running = 0;
  return monthKeys.map((key) => {
    const t = monthTotals(key);
    const net = t.income - t.spending;
    running += net;
    return { key, income: t.income, spending: t.spending, net, running };
  });
}

// ---------- mutations ----------

export function addTransaction(data) {
  const tx = { id: uid(), ...data };
  getState().transactions.unshift(tx);
  getState().transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  saveState();
  return tx;
}

export function updateTransaction(id, data) {
  const tx = getState().transactions.find((t) => t.id === id);
  if (!tx) return;
  Object.assign(tx, data);
  getState().transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  saveState();
}

export function deleteTransaction(id) {
  const s = getState();
  s.transactions = s.transactions.filter((t) => t.id !== id);
  saveState();
}

export function setBudget(categoryId, cents) {
  getState().budgets[categoryId] = cents;
  saveState();
}

export function addGoal(data) {
  const goal = { id: uid(), saved: 0, ...data };
  getState().goals.push(goal);
  saveState();
  return goal;
}

export function updateGoal(id, data) {
  const goal = getState().goals.find((g) => g.id === id);
  if (!goal) return;
  Object.assign(goal, data);
  saveState();
}

export function deleteGoal(id) {
  const s = getState();
  s.goals = s.goals.filter((g) => g.id !== id);
  saveState();
}

export function contributeToGoal(id, cents, memberId) {
  const goal = getState().goals.find((g) => g.id === id);
  if (!goal) return;
  goal.saved = Math.min(goal.target, goal.saved + cents);
  addTransaction({
    date: todayStr(),
    kind: 'expense',
    categoryId: 'c-savings',
    memberId: memberId ?? getState().members[0]?.id ?? '',
    note: `Saved toward “${goal.name}”`,
    amount: cents,
  });
}

export function addBill(data) {
  const bill = { id: uid(), lastPaidMonth: '', ...data };
  getState().bills.push(bill);
  saveState();
  return bill;
}

export function updateBill(id, data) {
  const bill = getState().bills.find((b) => b.id === id);
  if (!bill) return;
  Object.assign(bill, data);
  saveState();
}

export function deleteBill(id) {
  const s = getState();
  s.bills = s.bills.filter((b) => b.id !== id);
  saveState();
}

export function payBill(id, memberId) {
  const bill = getState().bills.find((b) => b.id === id);
  if (!bill) return;
  bill.lastPaidMonth = monthKeyOf(todayStr());
  addTransaction({
    date: todayStr(),
    kind: 'expense',
    categoryId: bill.categoryId,
    memberId: memberId ?? getState().members[0]?.id ?? '',
    note: bill.name,
    amount: bill.amount,
  });
}

export function addMember(data) {
  const member = { id: uid(), ...data };
  getState().members.push(member);
  saveState();
  return member;
}

export function updateMember(id, data) {
  const member = getState().members.find((m) => m.id === id);
  if (!member) return;
  Object.assign(member, data);
  saveState();
}

export function deleteMember(id) {
  const s = getState();
  s.members = s.members.filter((m) => m.id !== id);
  saveState();
}

export function addCategory(data) {
  const category = { id: uid(), ...data };
  getState().categories.push(category);
  saveState();
  return category;
}

export function updateCategory(id, data) {
  const category = getState().categories.find((c) => c.id === id);
  if (!category) return;
  Object.assign(category, data);
  saveState();
}

export function categoryInUse(id) {
  const s = getState();
  return s.transactions.some((t) => t.categoryId === id) || s.bills.some((b) => b.categoryId === id);
}

export function deleteCategory(id) {
  const s = getState();
  s.categories = s.categories.filter((c) => c.id !== id);
  delete s.budgets[id];
  saveState();
}

export function setCurrency(code) {
  getState().currency = code;
  saveState();
}

export function setHouseholdName(name) {
  getState().householdName = name;
  saveState();
}

export function setTheme(theme) {
  getState().theme = theme;
  saveState();
}
