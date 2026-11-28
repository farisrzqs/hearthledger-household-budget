// Hand-built SVG charts for Hearthledger: donut, paired monthly bars and a
// progress ring. Each returns an SVG string; every chart is paired with a
// text legend or labels so colour is never the only signal.

import { clamp, fmtMoneyShort, monthShort, pct } from './format.js';

export function donutChart(rows, { size = 190, stroke = 26, centerLabel = '', centerValue = '' } = {}) {
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  let offset = 0;
  const segments = rows
    .filter((r) => r.value > 0)
    .map((r) => {
      const share = total ? r.value / total : 0;
      const dash = Math.max(0, share * circumference - 2);
      const seg = `<circle cx="${cx}" cy="${cx}" r="${radius}" fill="none" stroke="${r.color}" stroke-width="${stroke}" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cx})"><title>${r.label}: ${pct(r.value, total)}%</title></circle>`;
      offset += share * circumference;
      return seg;
    })
    .join('');
  const empty = total === 0
    ? `<circle cx="${cx}" cy="${cx}" r="${radius}" fill="none" stroke="#E7DFD0" stroke-width="${stroke}"/>`
    : '';
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category chart">${empty}${segments}`
    + `<text x="${cx}" y="${cx - 6}" text-anchor="middle" class="chart-center-value">${centerValue}</text>`
    + `<text x="${cx}" y="${cx + 16}" text-anchor="middle" class="chart-center-label">${centerLabel}</text></svg>`;
}

export function monthlyBars(months, currency) {
  // months: [{ key, income, spending }]
  const width = 640;
  const height = 240;
  const padLeft = 8;
  const padBottom = 26;
  const padTop = 14;
  const chartH = height - padBottom - padTop;
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.spending]));
  const groupW = (width - padLeft * 2) / months.length;
  const barW = Math.min(22, groupW / 3.2);
  const bars = months.map((m, i) => {
    const gx = padLeft + i * groupW + groupW / 2;
    const ih = (m.income / max) * chartH;
    const sh = (m.spending / max) * chartH;
    const base = padTop + chartH;
    return `<rect x="${gx - barW - 2}" y="${base - ih}" width="${barW}" height="${ih}" rx="3" fill="#1E7A4C"><title>${monthShort(m.key)} income ${fmtMoneyShort(m.income, currency)}</title></rect>`
      + `<rect x="${gx + 2}" y="${base - sh}" width="${barW}" height="${sh}" rx="3" fill="#C77400"><title>${monthShort(m.key)} spending ${fmtMoneyShort(m.spending, currency)}</title></rect>`
      + `<text x="${gx}" y="${height - 8}" text-anchor="middle" class="chart-axis">${monthShort(m.key)}</text>`;
  }).join('');
  const base = padTop + chartH;
  return `<svg viewBox="0 0 ${width} ${height}" class="chart-wide" role="img" aria-label="Income versus spending by month">`
    + `<line x1="${padLeft}" y1="${base}" x2="${width - padLeft}" y2="${base}" stroke="#D8CDB6" stroke-width="1"/>${bars}</svg>`;
}

export function cashflowChart(months, currency) {
  // months: [{ key, income, spending, net, running }] — net bars (green
  // above zero, red below) with the running balance as a line on top.
  const width = 640;
  const height = 240;
  const padLeft = 8;
  const padBottom = 26;
  const padTop = 16;
  const chartH = height - padBottom - padTop;
  const values = months.flatMap((m) => [m.net, m.running]);
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const range = max - min || 1;
  const y = (v) => padTop + ((max - v) / range) * chartH;
  const zeroY = y(0);
  const groupW = (width - padLeft * 2) / months.length;
  const barW = Math.min(34, groupW / 2.2);
  const bars = months.map((m, i) => {
    const gx = padLeft + i * groupW + groupW / 2;
    const top = Math.min(y(m.net), zeroY);
    const h = Math.max(2, Math.abs(y(m.net) - zeroY));
    const fill = m.net >= 0 ? '#1E7A4C' : '#B3261E';
    return `<rect x="${gx - barW / 2}" y="${top}" width="${barW}" height="${h}" rx="3" fill="${fill}"><title>${monthShort(m.key)} net ${fmtMoneyShort(m.net, currency)}</title></rect>`
      + `<text x="${gx}" y="${height - 8}" text-anchor="middle" class="chart-axis">${monthShort(m.key)}</text>`;
  }).join('');
  const points = months.map((m, i) => `${padLeft + i * groupW + groupW / 2},${y(m.running)}`).join(' ');
  const dots = months.map((m, i) => `<circle cx="${padLeft + i * groupW + groupW / 2}" cy="${y(m.running)}" r="3.5" fill="#B45309"><title>${monthShort(m.key)} balance ${fmtMoneyShort(m.running, currency)}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${width} ${height}" class="chart-wide" role="img" aria-label="Monthly net cashflow and running balance">`
    + `<line x1="${padLeft}" y1="${zeroY}" x2="${width - padLeft}" y2="${zeroY}" stroke="#D8CDB6" stroke-width="1"/>${bars}`
    + `<polyline points="${points}" fill="none" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>${dots}</svg>`;
}

export function progressRing(percent, { size = 84, stroke = 9, color = '#1E5B4A' } = {}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (clamp(percent, 0, 100) / 100) * circumference;
  const cx = size / 2;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${percent}% saved">`
    + `<circle cx="${cx}" cy="${cx}" r="${radius}" fill="none" stroke="#E7DFD0" stroke-width="${stroke}"/>`
    + `<circle cx="${cx}" cy="${cx}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${filled} ${circumference - filled}" transform="rotate(-90 ${cx} ${cx})"/>`
    + `<text x="${cx}" y="${cx + 5}" text-anchor="middle" class="ring-value">${percent}%</text></svg>`;
}

export function waffle(percent, color = '#1E5B4A') {
  const filled = Math.round(clamp(percent, 0, 100));
  let cells = '';
  for (let i = 0; i < 100; i += 1) {
    cells += `<span class="waffle-cell${i < filled ? ' on' : ''}"${i < filled ? ` style="background:${color}"` : ''}></span>`;
  }
  return `<div class="waffle" role="img" aria-label="${percent} of 100 squares filled">${cells}</div>`;
}
