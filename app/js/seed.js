// Sample household for Hearthledger: the Prasetyo family in Indonesia —
// Budi, Sari, Dimas (teen) and Nadia (child) — with six months of
// realistic rupiah income and spending generated relative to today so
// the site always opens on a living current month. A fixed-seed PRNG
// keeps the figures identical on every first run. Amounts are stored
// as cents (rupiah × 100), the same convention as every currency here.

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

const C = (rupiah) => Math.round(rupiah * 100);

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
  const between = (min, max) => Math.round((min + rnd() * (max - min)) / 1000) * 1000;

  const members = [
    { id: 'm-budi', name: 'Budi', role: 'Ayah' },
    { id: 'm-sari', name: 'Sari', role: 'Ibu' },
    { id: 'm-dimas', name: 'Dimas', role: 'Remaja' },
    { id: 'm-nadia', name: 'Nadia', role: 'Anak' },
  ];

  const categories = [
    { id: 'c-groceries', name: 'Belanja dapur', kind: 'expense', color: '#2E7D4F', icon: 'cart' },
    { id: 'c-housing', name: 'Tempat tinggal', kind: 'expense', color: '#7A5C2E', icon: 'house' },
    { id: 'c-utilities', name: 'Listrik & air', kind: 'expense', color: '#B45309', icon: 'bolt' },
    { id: 'c-transport', name: 'Transportasi', kind: 'expense', color: '#3E6B8C', icon: 'car' },
    { id: 'c-dining', name: 'Makan di luar', kind: 'expense', color: '#B3261E', icon: 'smile' },
    { id: 'c-health', name: 'Kesehatan', kind: 'expense', color: '#8C4A6B', icon: 'heart' },
    { id: 'c-kids', name: 'Anak & sekolah', kind: 'expense', color: '#5B6ABF', icon: 'book' },
    { id: 'c-clothing', name: 'Pakaian', kind: 'expense', color: '#6B7C3A', icon: 'shirt' },
    { id: 'c-fun', name: 'Hiburan', kind: 'expense', color: '#9A6B1E', icon: 'gift' },
    { id: 'c-savings', name: 'Tabungan', kind: 'expense', color: '#1E5B4A', icon: 'piggy' },
    { id: 'c-salary', name: 'Gaji', kind: 'income', color: '#1E7A4C', icon: 'briefcase' },
    { id: 'c-other-in', name: 'Penghasilan lain', kind: 'income', color: '#4C7A5B', icon: 'tag' },
  ];

  const transactions = [];
  let seq = 0;
  const add = (date, kind, categoryId, memberId, note, rupiah) => {
    seq += 1;
    transactions.push({ id: `t-${seq}`, date, kind, categoryId, memberId, note, amount: C(rupiah) });
  };

  const groceryShops = ['Belanja di pasar', 'Supermarket mingguan', 'Warung sayur Bu Ratna', 'Belanja bulanan'];
  const diningSpots = ['Warteg Bu Tini', 'Bakso Pak Kumis', 'Nasi padang', 'Mie ayam langganan', 'Ayam geprek'];
  const todayDay = now.getDate();

  for (let off = -5; off <= 0; off += 1) {
    const lastDay = off === 0 ? todayDay : daysInMonth(now, off);
    const on = (day) => monthDate(now, off, Math.min(day, daysInMonth(now, off)));
    const upTo = (day) => day <= lastDay;

    // Income: Budi's office salary on the 1st, Sari's teaching salary on
    // the 5th, occasional side income from Sari's online shop.
    if (upTo(1)) add(on(1), 'income', 'c-salary', 'm-budi', 'Budi — gaji bulanan', 8500000);
    if (upTo(5)) add(on(5), 'income', 'c-salary', 'm-sari', 'Sari — gaji mengajar', 6200000);
    if (upTo(17) && off !== -3) add(on(17), 'income', 'c-other-in', 'm-sari', 'Sari — jualan online', between(450000, 1100000));
    if (off === -2 && upTo(20)) add(on(20), 'income', 'c-other-in', 'm-budi', 'Jual sepeda lama', 750000);
    if (off === -4 && upTo(25)) add(on(25), 'income', 'c-other-in', 'm-budi', 'Bonus proyek', 1500000);

    // Fixed housing + utilities.
    if (upTo(5)) add(on(5), 'expense', 'c-housing', 'm-budi', 'Kontrakan rumah', 2500000);
    if (upTo(10)) add(on(10), 'expense', 'c-utilities', 'm-sari', 'Token listrik PLN', between(300000, 450000));
    if (upTo(12)) add(on(12), 'expense', 'c-utilities', 'm-sari', 'Air PDAM', between(95000, 140000));
    if (upTo(15)) add(on(15), 'expense', 'c-utilities', 'm-budi', 'Internet rumah', 280000);
    if (upTo(18)) add(on(18), 'expense', 'c-utilities', 'm-sari', 'Pulsa & paket data keluarga', 150000);
    if (upTo(8)) add(on(8), 'expense', 'c-housing', 'm-sari', 'Iuran RT & sampah', 75000);

    // Groceries roughly twice a week.
    for (let day = 2; day <= lastDay; day += 3 + Math.floor(rnd() * 2)) {
      add(on(day), 'expense', 'c-groceries', rnd() > 0.5 ? 'm-sari' : 'm-budi', pick(groceryShops), between(180000, 620000));
    }
    // Transport: motorbike fuel, online ojek, Dimas's school transport.
    if (upTo(4)) add(on(4), 'expense', 'c-transport', 'm-budi', 'Bensin motor', between(40000, 60000));
    if (upTo(16)) add(on(16), 'expense', 'c-transport', 'm-budi', 'Bensin motor', between(40000, 60000));
    if (upTo(24)) add(on(24), 'expense', 'c-transport', 'm-sari', 'Bensin motor', between(35000, 55000));
    if (upTo(3)) add(on(3), 'expense', 'c-transport', 'm-dimas', 'Uang transport sekolah Dimas', 300000);
    if (upTo(21)) add(on(21), 'expense', 'c-transport', 'm-sari', 'Ojek online', between(45000, 90000));
    if (off === -1 && upTo(14)) add(on(14), 'expense', 'c-transport', 'm-budi', 'Servis motor + ganti oli', 285000);
    // Eating out a few times.
    const meals = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < meals; i += 1) {
      const day = 3 + Math.floor(rnd() * Math.max(1, lastDay - 4));
      add(on(day), 'expense', 'c-dining', pick(['m-budi', 'm-sari', 'm-dimas']), pick(diningSpots), between(35000, 180000));
    }
    // Kids, health, clothing, fun, community.
    if (upTo(7)) add(on(7), 'expense', 'c-kids', 'm-sari', 'SPP Nadia + uang jajan', 450000);
    if (upTo(9)) add(on(9), 'expense', 'c-kids', 'm-sari', 'SPP Dimas', 650000);
    if (upTo(21)) add(on(21), 'expense', 'c-kids', 'm-budi', pick(['Buku & alat tulis Dimas', 'Les matematika Nadia', 'Sepatu sekolah Nadia']), between(120000, 380000));
    if (upTo(10)) add(on(10), 'expense', 'c-health', 'm-budi', 'BPJS Kesehatan keluarga', 150000);
    if (upTo(11) && off % 2 === 0) add(on(11), 'expense', 'c-health', 'm-sari', pick(['Apotek — obat & vitamin', 'Periksa gigi Nadia', 'Puskesmas']), between(60000, 320000));
    if (upTo(24) && off % 2 !== 0) add(on(24), 'expense', 'c-clothing', pick(['m-sari', 'm-dimas', 'm-nadia']), pick(['Baju lebaran anak', 'Seragam sekolah Nadia', 'Kemeja kerja Budi']), between(150000, 550000));
    if (upTo(13)) add(on(13), 'expense', 'c-fun', 'm-budi', 'Langganan streaming', 65000);
    if (upTo(26)) add(on(26), 'expense', 'c-fun', 'm-sari', pick(['Nonton bioskop keluarga', 'Jalan-jalan ke taman kota', 'Buku cerita Nadia']), between(80000, 250000));
    if (upTo(25)) add(on(25), 'expense', 'c-fun', 'm-sari', 'Arisan ibu-ibu RT', 200000);
    // Motorbike instalment + savings transfer on payday.
    if (upTo(20)) add(on(20), 'expense', 'c-transport', 'm-budi', 'Cicilan motor', 1150000);
    if (upTo(2)) add(on(2), 'expense', 'c-savings', 'm-budi', 'Transfer ke dana darurat', 1000000);
  }

  transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const budgets = {
    'c-groceries': C(3200000),
    'c-housing': C(2600000),
    'c-utilities': C(1100000),
    'c-transport': C(2100000),
    'c-dining': C(800000),
    'c-health': C(500000),
    'c-kids': C(1500000),
    'c-clothing': C(500000),
    'c-fun': C(600000),
    'c-savings': C(1200000),
  };

  const goals = [
    { id: 'g-darurat', name: 'Dana darurat', target: C(30000000), saved: C(18500000), deadline: monthDate(now, 6, 1), icon: 'shield' },
    { id: 'g-mudik', name: 'Mudik Lebaran ke kampung', target: C(8000000), saved: C(3200000), deadline: monthDate(now, 4, 20), icon: 'plane' },
    { id: 'g-laptop', name: 'Laptop untuk Dimas', target: C(7500000), saved: C(5100000), deadline: monthDate(now, 3, 15), icon: 'gift' },
  ];

  const thisMonth = monthDate(now, 0, 1).slice(0, 7);
  const lastMonth = monthDate(now, -1, 1).slice(0, 7);
  const paidIf = (dueDay) => (todayDay >= dueDay ? thisMonth : lastMonth);
  const bills = [
    { id: 'b-kontrakan', name: 'Kontrakan rumah', categoryId: 'c-housing', amount: C(2500000), dueDay: 5, autopay: false, lastPaidMonth: paidIf(5) },
    { id: 'b-listrik', name: 'Token listrik PLN', categoryId: 'c-utilities', amount: C(375000), dueDay: 10, autopay: false, lastPaidMonth: paidIf(10) },
    { id: 'b-bpjs', name: 'BPJS Kesehatan keluarga', categoryId: 'c-health', amount: C(150000), dueDay: 10, autopay: true, lastPaidMonth: paidIf(10) },
    { id: 'b-pdam', name: 'Air PDAM', categoryId: 'c-utilities', amount: C(118000), dueDay: 12, autopay: false, lastPaidMonth: paidIf(12) },
    { id: 'b-internet', name: 'Internet rumah', categoryId: 'c-utilities', amount: C(280000), dueDay: 15, autopay: true, lastPaidMonth: paidIf(15) },
    { id: 'b-pulsa', name: 'Pulsa & paket data keluarga', categoryId: 'c-utilities', amount: C(150000), dueDay: 18, autopay: false, lastPaidMonth: paidIf(18) },
    { id: 'b-cicilan', name: 'Cicilan motor', categoryId: 'c-transport', amount: C(1150000), dueDay: 20, autopay: true, lastPaidMonth: paidIf(20) },
    { id: 'b-arisan', name: 'Arisan ibu-ibu RT', categoryId: 'c-fun', amount: C(200000), dueDay: 25, autopay: false, lastPaidMonth: lastMonth },
    { id: 'b-streaming', name: 'Langganan streaming', categoryId: 'c-fun', amount: C(65000), dueDay: 13, autopay: true, lastPaidMonth: paidIf(13) },
  ];

  return {
    version: 1,
    currency: 'IDR',
    householdName: 'Keluarga Prasetyo',
    theme: 'system',
    members,
    categories,
    transactions,
    budgets,
    goals,
    bills,
  };
}
