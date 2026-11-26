// Sample household for Hearthledger: the Alvarez family, four members, four
// months of realistic income and spending generated relative to today so the
// site always opens on a living current month. A fixed-seed PRNG keeps the
// figures identical on every first run.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const C = (dollars) => Math.round(dollars * 100);

function monthDate(base, monthOffset, day) {
  const d = new Date(base.getFullYear(), base.getMonth() + monthOffset, day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function daysInMonth(base, monthOffset) {
  return new Date(base.getFullYear(), base.getMonth() + monthOffset + 1, 0).getDate();
}

export function buildSeed(now = new Date()) {
  const rnd = mulberry32(20261126);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const between = (min, max) => min + rnd() * (max - min);

  const members = [
    { id: 'm-maya', name: 'Maya', role: 'Parent' },
    { id: 'm-daniel', name: 'Daniel', role: 'Parent' },
    { id: 'm-sofia', name: 'Sofia', role: 'Teen' },
    { id: 'm-leo', name: 'Leo', role: 'Child' },
  ];

  const categories = [
    { id: 'c-groceries', name: 'Groceries', kind: 'expense', color: '#2E7D4F', icon: 'cart' },
    { id: 'c-housing', name: 'Housing', kind: 'expense', color: '#7A5C2E', icon: 'house' },
    { id: 'c-utilities', name: 'Utilities', kind: 'expense', color: '#B45309', icon: 'bolt' },
    { id: 'c-transport', name: 'Transport', kind: 'expense', color: '#3E6B8C', icon: 'car' },
    { id: 'c-dining', name: 'Eating out', kind: 'expense', color: '#B3261E', icon: 'smile' },
    { id: 'c-health', name: 'Health', kind: 'expense', color: '#8C4A6B', icon: 'heart' },
    { id: 'c-kids', name: 'Kids & school', kind: 'expense', color: '#5B6ABF', icon: 'book' },
    { id: 'c-clothing', name: 'Clothing', kind: 'expense', color: '#6B7C3A', icon: 'shirt' },
    { id: 'c-fun', name: 'Fun & media', kind: 'expense', color: '#9A6B1E', icon: 'gift' },
    { id: 'c-savings', name: 'Savings', kind: 'expense', color: '#1E5B4A', icon: 'piggy' },
    { id: 'c-salary', name: 'Salary', kind: 'income', color: '#1E7A4C', icon: 'briefcase' },
    { id: 'c-other-in', name: 'Other income', kind: 'income', color: '#4C7A5B', icon: 'tag' },
  ];

  const transactions = [];
  let seq = 0;
  const add = (date, kind, categoryId, memberId, note, dollars) => {
    seq += 1;
    transactions.push({ id: `t-${seq}`, date, kind, categoryId, memberId, note, amount: C(dollars) });
  };

  const groceryShops = ['Market Basket', 'FreshMart', 'Corner grocer', 'Wholesale club'];
  const diningSpots = ['Noodle house', 'Pizza night', 'Café on 5th', 'Burger joint', 'Sushi takeaway'];
  const todayDay = now.getDate();

  for (let off = -3; off <= 0; off += 1) {
    const lastDay = off === 0 ? todayDay : daysInMonth(now, off);
    const on = (day) => monthDate(now, off, Math.min(day, daysInMonth(now, off)));
    const upTo = (day) => day <= lastDay;

    // Income: two salaries, mid-month freelance top-up for Maya.
    if (upTo(1)) add(on(1), 'income', 'c-salary', 'm-daniel', 'Daniel — monthly salary', 3850);
    if (upTo(1)) add(on(1), 'income', 'c-salary', 'm-maya', 'Maya — monthly salary', 3240);
    if (upTo(15) && off !== -2) add(on(15), 'income', 'c-other-in', 'm-maya', 'Maya — freelance design invoice', between(280, 460));
    if (off === -1 && upTo(20)) add(on(20), 'income', 'c-other-in', 'm-daniel', 'Sold the old bike', 180);

    // Fixed housing + utilities.
    if (upTo(2)) add(on(2), 'expense', 'c-housing', 'm-daniel', 'Rent — Maple Street flat', 1650);
    if (upTo(6)) add(on(6), 'expense', 'c-utilities', 'm-maya', 'Electricity bill', between(86, 132));
    if (upTo(9)) add(on(9), 'expense', 'c-utilities', 'm-maya', 'Water bill', between(34, 48));
    if (upTo(12)) add(on(12), 'expense', 'c-utilities', 'm-daniel', 'Internet — fibre 300', 59.99);
    if (upTo(18)) add(on(18), 'expense', 'c-utilities', 'm-maya', 'Mobile plans (family)', 74);

    // Groceries roughly twice a week.
    for (let day = 2; day <= lastDay; day += 3 + Math.floor(rnd() * 2)) {
      add(on(day), 'expense', 'c-groceries', rnd() > 0.5 ? 'm-maya' : 'm-daniel', pick(groceryShops), between(38, 118));
    }
    // Transport: fuel + transit passes.
    if (upTo(4)) add(on(4), 'expense', 'c-transport', 'm-daniel', 'Fuel', between(52, 71));
    if (upTo(16)) add(on(16), 'expense', 'c-transport', 'm-maya', 'Fuel', between(48, 66));
    if (upTo(3)) add(on(3), 'expense', 'c-transport', 'm-sofia', 'Monthly transit pass', 45);
    // Eating out a few times.
    const meals = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < meals; i += 1) {
      const day = 3 + Math.floor(rnd() * Math.max(1, lastDay - 4));
      add(on(day), 'expense', 'c-dining', pick(['m-maya', 'm-daniel', 'm-sofia']), pick(diningSpots), between(16, 64));
    }
    // Kids, health, clothing, fun.
    if (upTo(7)) add(on(7), 'expense', 'c-kids', 'm-maya', 'School lunch money — Sofia & Leo', 96);
    if (upTo(21)) add(on(21), 'expense', 'c-kids', 'm-daniel', pick(['Leo — football club fees', 'Sofia — art supplies', 'School trip deposit']), between(28, 85));
    if (upTo(11)) add(on(11), 'expense', 'c-health', 'm-maya', pick(['Pharmacy', 'Dentist check-up', 'Physio session']), between(24, 120));
    if (upTo(24)) add(on(24), 'expense', 'c-clothing', pick(['m-maya', 'm-sofia', 'm-leo']), pick(['Winter jackets', 'School shoes', 'Work shirts']), between(35, 140));
    if (upTo(13)) add(on(13), 'expense', 'c-fun', 'm-daniel', 'Streaming bundle', 18.99);
    if (upTo(26)) add(on(26), 'expense', 'c-fun', 'm-maya', pick(['Cinema — family tickets', 'Board game night supplies', 'Museum passes']), between(22, 58));
    // Savings transfer on payday.
    if (upTo(2)) add(on(2), 'expense', 'c-savings', 'm-maya', 'Transfer to emergency fund', 350);
  }

  transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const budgets = {
    'c-groceries': C(780),
    'c-housing': C(1650),
    'c-utilities': C(330),
    'c-transport': C(260),
    'c-dining': C(220),
    'c-health': C(160),
    'c-kids': C(220),
    'c-clothing': C(150),
    'c-fun': C(120),
    'c-savings': C(400),
  };

  const goals = [
    { id: 'g-emergency', name: 'Emergency fund', target: C(6000), saved: C(3950), deadline: monthDate(now, 5, 1), icon: 'shield' },
    { id: 'g-holiday', name: 'Summer holiday in Lisbon', target: C(2800), saved: C(1120), deadline: monthDate(now, 7, 15), icon: 'plane' },
    { id: 'g-bike', name: "Sofia's new bike", target: C(420), saved: C(315), deadline: monthDate(now, 2, 10), icon: 'gift' },
  ];

  const thisMonth = monthDate(now, 0, 1).slice(0, 7);
  const lastMonth = monthDate(now, -1, 1).slice(0, 7);
  const bills = [
    { id: 'b-rent', name: 'Rent — Maple Street flat', categoryId: 'c-housing', amount: C(1650), dueDay: 2, autopay: true, lastPaidMonth: thisMonth },
    { id: 'b-electric', name: 'Electricity', categoryId: 'c-utilities', amount: C(112), dueDay: 6, autopay: false, lastPaidMonth: thisMonth },
    { id: 'b-water', name: 'Water', categoryId: 'c-utilities', amount: C(41), dueDay: 9, autopay: false, lastPaidMonth: thisMonth },
    { id: 'b-internet', name: 'Internet — fibre 300', categoryId: 'c-utilities', amount: C(59.99), dueDay: 12, autopay: true, lastPaidMonth: thisMonth },
    { id: 'b-mobile', name: 'Mobile plans (family)', categoryId: 'c-utilities', amount: C(74), dueDay: 18, autopay: true, lastPaidMonth: todayDay >= 18 ? thisMonth : lastMonth },
    { id: 'b-insurance', name: 'Home insurance', categoryId: 'c-housing', amount: C(38.5), dueDay: 22, autopay: true, lastPaidMonth: todayDay >= 22 ? thisMonth : lastMonth },
    { id: 'b-streaming', name: 'Streaming bundle', categoryId: 'c-fun', amount: C(18.99), dueDay: 13, autopay: true, lastPaidMonth: thisMonth },
    { id: 'b-gym', name: 'Gym — Daniel & Maya', categoryId: 'c-health', amount: C(64), dueDay: 27, autopay: false, lastPaidMonth: todayDay >= 27 ? thisMonth : lastMonth },
  ];

  return {
    version: 1,
    currency: 'USD',
    householdName: 'The Alvarez household',
    members,
    categories,
    transactions,
    budgets,
    goals,
    bills,
  };
}
