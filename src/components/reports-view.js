/**
 * Trang Báo cáo & Biểu đồ (công khai): 5 góc nhìn tài chính & đóng quỹ bằng SVG thuần.
 *
 * Dùng trực tiếp biến CSS (`--series-1..5`, `--good`, `--crit`, `--text`) nên
 * biểu đồ tự động đổi màu theo 4 bảng màu pastel, chế độ Sáng/Tối và thanh
 * điều chỉnh độ tương phản mà không cần thư viện ngoài.
 */

import { DUES_STATUS } from '../config/constants.js';
import { getCategoryColorMap } from '../services/category-service.js';
import { getDuesStatus, getDuesTotal, getMonthMembers } from '../services/dues-service.js';
import { getCompanyFundTotal, isDuesEntry } from '../services/ledger-service.js';
import { store } from '../state/store.js';
import { escapeHtml, qs, qsa } from '../utils/dom.js';
import { formatCurrency, formatMonthLabel, getCategoryColor } from '../utils/format.js';

/** Định dạng số tiền rút gọn cho trục Y biểu đồ (vd. 1.5tr, 250k). */
function formatShortCurrency(value) {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1_000_000) {
    const m = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1);
    return `${sign}${m}tr`;
  }
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${sign}${abs}`;
}

/** Nhãn tháng ngắn gọn cho trục X biểu đồ (vd. 11/24). */
function formatShortMonth(monthKey) {
  const [year, month] = monthKey.split('-');
  return `${month}/${year.slice(2)}`;
}

/** Danh sách các tháng có dữ liệu (từ `store.months` và `store.transactions`), sắp xếp tăng dần. */
function getAllSortedMonths() {
  const set = new Set(store.months.map((m) => m.month));
  store.transactions.forEach((t) => {
    if (t.date?.length >= 7) set.add(t.date.slice(0, 7));
  });
  return Array.from(set).sort();
}

/** Cắt danh sách tháng theo bộ lọc `#report-range` (`6`, `12`, hoặc `all`). */
function sliceMonthsByRange(months) {
  const range = qs('#report-range')?.value ?? '12';
  if (range === 'all') return months;
  const limit = Number(range);
  return Number.isFinite(limit) && limit > 0 ? months.slice(-limit) : months;
}

/** Tập hợp tháng đang nằm trong phạm vi lọc. */
function getScopedMonthSet() {
  return new Set(sliceMonthsByRange(getAllSortedMonths()));
}

/** Vẽ 3 thẻ KPI tóm tắt phía trên biểu đồ. */
function renderKpiRow(items) {
  qs('#reports-kpi').innerHTML = items
    .map(
      (item) => `<div class="card stat-tile">
        <div class="stat-tile__label">${escapeHtml(item.label)}</div>
        <div class="stat-tile__value stat-tile__value--compact ${item.tone ?? ''}">${escapeHtml(item.value)}</div>
        ${item.note ? `<div class="stat-tile__footnote">${escapeHtml(item.note)}</div>` : ''}
      </div>`,
    )
    .join('');
}

/** Gắn tooltip tương tác cho các phần tử có `data-tip` bên trong biểu đồ SVG. */
function bindChartTooltips(container) {
  const tip = document.createElement('div');
  tip.className = 'report-tooltip';
  tip.hidden = true;
  container.appendChild(tip);

  const show = (target, clientX, clientY) => {
    const text = target.dataset.tip;
    if (!text) return;
    tip.textContent = text;
    tip.hidden = false;
    const rect = container.getBoundingClientRect();
    const left = Math.min(rect.width - tip.offsetWidth - 8, Math.max(8, clientX - rect.left + 12));
    const top = Math.max(8, clientY - rect.top - tip.offsetHeight - 10);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  };

  container.querySelectorAll('[data-tip]').forEach((el) => {
    el.addEventListener('pointerenter', (e) => show(el, e.clientX, e.clientY));
    el.addEventListener('pointermove', (e) => show(el, e.clientX, e.clientY));
    el.addEventListener('pointerleave', () => {
      tip.hidden = true;
    });
  });
}

/* ---------- 1. Thu – Chi & Số dư luỹ kế theo tháng ---------- */

function renderCashflowReport() {
  const allMonths = getAllSortedMonths();
  const visibleMonths = sliceMonthsByRange(allMonths);

  // Tính luỹ kế từ tháng đầu tiên để đường số dư phản ánh đúng số dư quỹ thực tế.
  let runningBalance = 0;
  const byMonth = {};
  allMonths.forEach((m) => {
    const txInMonth = store.transactions.filter((t) => t.date.startsWith(m));
    const otherIncome = txInMonth
      .filter((t) => t.type === 'thu' && !isDuesEntry(t))
      .reduce((sum, t) => sum + t.amount, 0);
    const thu = otherIncome + getDuesTotal(m);
    const chi = txInMonth.filter((t) => t.type === 'chi').reduce((sum, t) => sum + t.amount, 0);
    runningBalance += thu - chi;
    byMonth[m] = { month: m, thu, chi, balance: runningBalance };
  });

  const rows = visibleMonths.map((m) => byMonth[m]);
  const totalThu = rows.reduce((s, r) => s + r.thu, 0);
  const totalChi = rows.reduce((s, r) => s + r.chi, 0);
  const latestBalance = rows[rows.length - 1]?.balance ?? 0;

  renderKpiRow([
    { label: 'Tổng thu trong kỳ', value: formatCurrency(totalThu), tone: 'stat-tile__value--positive' },
    { label: 'Tổng chi trong kỳ', value: formatCurrency(totalChi), tone: 'stat-tile__value--negative' },
    {
      label: 'Số dư cuối kỳ',
      value: formatCurrency(latestBalance),
      tone: latestBalance >= 0 ? 'stat-tile__value--positive' : 'stat-tile__value--negative',
      note: `Qua ${rows.length} tháng`,
    },
  ]);

  qs('#report-title').textContent = 'Thu – Chi & Số dư luỹ kế theo tháng';
  qs('#report-subtitle').textContent = 'Cột xanh: Tổng thu (gồm đóng quỹ + công ty cấp) · Cột đỏ: Tổng chi · Đường tím: Số dư luỹ kế';

  if (!rows.length) {
    qs('#report-chart').innerHTML = '<p class="text-muted">Chưa có dữ liệu giao dịch.</p>';
    qs('#report-legend').innerHTML = '';
    return;
  }

  const W = 820;
  const H = 310;
  const pad = { top: 22, right: 24, bottom: 40, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxVal = Math.max(1, ...rows.flatMap((r) => [r.thu, r.chi, r.balance]));
  const minVal = Math.min(0, ...rows.map((r) => r.balance));
  const span = maxVal - minVal || 1;
  const yOf = (v) => pad.top + ((maxVal - v) / span) * plotH;
  const zeroY = yOf(0);

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const val = minVal + span * ratio;
      const y = yOf(val);
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="report-axis-text">${escapeHtml(formatShortCurrency(val))}</text>`;
    })
    .join('');

  const groupW = plotW / rows.length;
  const barW = Math.min(18, Math.max(6, groupW * 0.28));

  const bars = rows
    .map((r, i) => {
      const cx = pad.left + groupW * (i + 0.5);
      const thuH = Math.max(1, zeroY - yOf(r.thu));
      const chiH = Math.max(1, zeroY - yOf(r.chi));
      const labelStep = rows.length > 14 ? 2 : 1;
      const xLabel =
        i % labelStep === 0 || i === rows.length - 1
          ? `<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" class="report-axis-text">${escapeHtml(formatShortMonth(r.month))}</text>`
          : '';

      return `<rect x="${(cx - barW - 1.5).toFixed(1)}" y="${yOf(r.thu).toFixed(1)}" width="${barW}" height="${thuH.toFixed(1)}" rx="3" fill="var(--good)" opacity="0.88"
          data-tip="${escapeHtml(`${formatMonthLabel(r.month)} · Thu: ${formatCurrency(r.thu)}`)}"></rect>
        <rect x="${(cx + 1.5).toFixed(1)}" y="${yOf(r.chi).toFixed(1)}" width="${barW}" height="${chiH.toFixed(1)}" rx="3" fill="var(--crit)" opacity="0.85"
          data-tip="${escapeHtml(`${formatMonthLabel(r.month)} · Chi: ${formatCurrency(r.chi)}`)}"></rect>
        ${xLabel}`;
    })
    .join('');

  const linePoints = rows
    .map((r, i) => `${(pad.left + groupW * (i + 0.5)).toFixed(1)},${yOf(r.balance).toFixed(1)}`)
    .join(' ');

  const dots = rows
    .map((r, i) => {
      const cx = pad.left + groupW * (i + 0.5);
      const cy = yOf(r.balance);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="var(--surface)" stroke="var(--series-1)" stroke-width="2.4"
        data-tip="${escapeHtml(`${formatMonthLabel(r.month)} · Số dư luỹ kế: ${formatCurrency(r.balance)}`)}"></circle>`;
    })
    .join('');

  qs('#report-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="report-svg" role="img" aria-label="Biểu đồ thu chi và số dư luỹ kế">
    ${gridLines}
    ${bars}
    <polyline fill="none" stroke="var(--series-1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${linePoints}" />
    ${dots}
  </svg>`;

  qs('#report-legend').innerHTML = `
    <span class="report-legend__item"><i class="color-dot" style="background: var(--good)"></i>Tổng thu</span>
    <span class="report-legend__item"><i class="color-dot" style="background: var(--crit)"></i>Tổng chi</span>
    <span class="report-legend__item"><i class="color-dot" style="background: var(--series-1)"></i>Số dư luỹ kế</span>`;

  bindChartTooltips(qs('#report-chart'));
}

/* ---------- 2 & 3. Cơ cấu Donut dùng chung cho Chi tiêu & Nguồn thu ---------- */

function renderDonutWithBreakdown({ title, subtitle, entries, kpis, emptyText }) {
  renderKpiRow(kpis);
  qs('#report-title').textContent = title;
  qs('#report-subtitle').textContent = subtitle;

  const total = entries.reduce((sum, e) => sum + e.value, 0);
  if (!entries.length || total <= 0) {
    qs('#report-chart').innerHTML = `<p class="text-muted">${escapeHtml(emptyText)}</p>`;
    qs('#report-legend').innerHTML = '';
    return;
  }

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const segments = entries
    .map((entry) => {
      const ratio = entry.value / total;
      const dash = ratio * circumference;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${escapeHtml(entry.color)}" stroke-width="32"
        stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}"
        transform="rotate(-90 ${cx} ${cy})"
        data-tip="${escapeHtml(`${entry.label}: ${formatCurrency(entry.value)} (${(ratio * 100).toFixed(1)}%)`)}"></circle>`;
      offset += dash;
      return seg;
    })
    .join('');

  const breakdown = entries
    .map((entry) => {
      const pct = ((entry.value / total) * 100).toFixed(1);
      return `<div class="report-breakdown__row">
        <div class="report-breakdown__label">
          <i class="color-dot" style="background:${escapeHtml(entry.color)}"></i>
          <span>${escapeHtml(entry.label)}</span>
        </div>
        <div class="report-breakdown__bar"><span style="width:${pct}%;background:${escapeHtml(entry.color)}"></span></div>
        <div class="report-breakdown__val">${escapeHtml(formatCurrency(entry.value))} <span class="text-muted">(${pct}%)</span></div>
      </div>`;
    })
    .join('');

  qs('#report-chart').innerHTML = `<div class="report-donut-layout">
    <svg viewBox="0 0 ${size} ${size}" class="report-donut-svg" role="img" aria-label="${escapeHtml(title)}">
      ${segments}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="report-donut-total-label">Tổng cộng</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="report-donut-total-val">${escapeHtml(formatShortCurrency(total))}</text>
    </svg>
    <div class="report-breakdown">${breakdown}</div>
  </div>`;
  qs('#report-legend').innerHTML = '';

  bindChartTooltips(qs('#report-chart'));
}

function renderExpenseCategoriesReport() {
  const scopedMonths = getScopedMonthSet();
  const colorMap = getCategoryColorMap();
  const totals = {};

  store.transactions
    .filter((t) => t.type === 'chi' && scopedMonths.has(t.date.slice(0, 7)))
    .forEach((t) => {
      const cat = t.cat || 'Khác';
      totals[cat] = (totals[cat] ?? 0) + t.amount;
    });

  const entries = Object.entries(totals)
    .map(([label, value]) => ({ label, value, color: getCategoryColor(label, colorMap) }))
    .sort((a, b) => b.value - a.value);

  const total = entries.reduce((s, e) => s + e.value, 0);
  const top = entries[0];

  renderDonutWithBreakdown({
    title: 'Cơ cấu chi tiêu theo danh mục',
    subtitle: `Phân bổ các khoản chi qua ${scopedMonths.size} tháng đang chọn`,
    entries,
    emptyText: 'Chưa có khoản chi nào trong khoảng thời gian này.',
    kpis: [
      { label: 'Tổng chi trong kỳ', value: formatCurrency(total), tone: 'stat-tile__value--negative' },
      { label: 'Số danh mục chi', value: `${entries.length} danh mục` },
      { label: 'Khoản chi lớn nhất', value: top ? top.label : '—', note: top ? formatCurrency(top.value) : '' },
    ],
  });
}

function renderIncomeSourcesReport() {
  const scopedMonths = getScopedMonthSet();
  const colorMap = getCategoryColorMap();

  let duesTotal = 0;
  let companyTotal = 0;
  const otherMap = {};

  scopedMonths.forEach((m) => {
    duesTotal += getDuesTotal(m);
    companyTotal += getCompanyFundTotal(m);
  });

  store.transactions
    .filter((t) => t.type === 'thu' && !isDuesEntry(t) && scopedMonths.has(t.date.slice(0, 7)))
    .forEach((t) => {
      // Khoản công ty cấp đã được gom riêng bằng getCompanyFundTotal để đồng bộ với bảng Đóng quỹ.
      if (t.cat === 'Tiền quỹ công ty hàng tháng') return;
      const cat = t.cat || 'Thu khác';
      otherMap[cat] = (otherMap[cat] ?? 0) + t.amount;
    });

  const entries = [];
  if (duesTotal > 0) entries.push({ label: 'Thành viên đóng quỹ', value: duesTotal, color: 'var(--series-3)' });
  if (companyTotal > 0) {
    entries.push({ label: 'Quỹ công ty cấp', value: companyTotal, color: 'var(--series-1)' });
  }
  Object.entries(otherMap).forEach(([label, value]) => {
    entries.push({ label, value, color: getCategoryColor(label, colorMap) });
  });
  entries.sort((a, b) => b.value - a.value);

  const total = entries.reduce((s, e) => s + e.value, 0);

  renderDonutWithBreakdown({
    title: 'Cơ cấu nguồn thu của CLB',
    subtitle: `Tỷ trọng đóng góp qua ${scopedMonths.size} tháng đang chọn`,
    entries,
    emptyText: 'Chưa có khoản thu nào trong khoảng thời gian này.',
    kpis: [
      { label: 'Tổng thu trong kỳ', value: formatCurrency(total), tone: 'stat-tile__value--positive' },
      { label: 'Thành viên đóng quỹ', value: formatCurrency(duesTotal) },
      { label: 'Quỹ công ty cấp', value: formatCurrency(companyTotal) },
    ],
  });
}

/* ---------- 4. Tỷ lệ hoàn thành đóng quỹ theo tháng ---------- */

function renderDuesRateReport() {
  const months = sliceMonthsByRange(store.months.map((m) => m.month).sort());
  const rows = months.map((monthKey) => {
    const members = getMonthMembers(monthKey);
    let paid = 0;
    let unpaid = 0;
    let skipped = 0;
    members.forEach((member) => {
      const status = getDuesStatus(monthKey, member);
      if (status === DUES_STATUS.PAID) paid += 1;
      else if (status === DUES_STATUS.SKIPPED) skipped += 1;
      else unpaid += 1;
    });
    const expected = paid + unpaid;
    const rate = expected ? (paid / expected) * 100 : 100;
    return { month: monthKey, paid, unpaid, skipped, expected, rate };
  });

  const avgRate = rows.length ? rows.reduce((s, r) => s + r.rate, 0) / rows.length : 0;
  const fullMonths = rows.filter((r) => r.expected > 0 && r.unpaid === 0).length;
  const latest = rows[rows.length - 1];

  renderKpiRow([
    { label: 'Tỷ lệ trung bình', value: `${avgRate.toFixed(1)}%`, tone: 'stat-tile__value--positive' },
    { label: 'Số tháng đóng đủ 100%', value: `${fullMonths}/${rows.length} tháng` },
    {
      label: latest ? formatMonthLabel(latest.month) : 'Tháng gần nhất',
      value: latest ? `${latest.paid}/${latest.expected} người` : '—',
      note: latest ? `${latest.rate.toFixed(0)}% đã đóng` : '',
    },
  ]);

  qs('#report-title').textContent = 'Tỷ lệ hoàn thành đóng quỹ theo tháng';
  qs('#report-subtitle').textContent = 'Tính trên số thành viên có tham gia chơi trong từng tháng (không tính người nghỉ)';

  if (!rows.length) {
    qs('#report-chart').innerHTML = '<p class="text-muted">Chưa có dữ liệu tháng nào.</p>';
    qs('#report-legend').innerHTML = '';
    return;
  }

  const W = 820;
  const H = 290;
  const pad = { top: 20, right: 20, bottom: 38, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const grid = [0, 25, 50, 75, 100]
    .map((pct) => {
      const y = pad.top + ((100 - pct) / 100) * plotH;
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="report-axis-text">${pct}%</text>`;
    })
    .join('');

  const groupW = plotW / rows.length;
  const barW = Math.min(28, Math.max(10, groupW * 0.56));
  const bars = rows
    .map((r, i) => {
      const x = pad.left + groupW * (i + 0.5) - barW / 2;
      const paidH = (r.rate / 100) * plotH;
      const paidY = pad.top + plotH - paidH;
      const unpaidH = plotH - paidH;
      const labelStep = rows.length > 14 ? 2 : 1;
      const xLabel =
        i % labelStep === 0 || i === rows.length - 1
          ? `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="report-axis-text">${escapeHtml(formatShortMonth(r.month))}</text>`
          : '';
      const tip = `${formatMonthLabel(r.month)} · Đã đóng: ${r.paid}/${r.expected} (${r.rate.toFixed(0)}%) · Nghỉ: ${r.skipped}`;

      return `<rect x="${x.toFixed(1)}" y="${pad.top}" width="${barW}" height="${unpaidH.toFixed(1)}" rx="3" fill="color-mix(in srgb, var(--crit) 24%, var(--surface-2))" data-tip="${escapeHtml(tip)}"></rect>
        <rect x="${x.toFixed(1)}" y="${paidY.toFixed(1)}" width="${barW}" height="${Math.max(1, paidH).toFixed(1)}" rx="4" fill="var(--good)" opacity="0.88" data-tip="${escapeHtml(tip)}"></rect>
        ${xLabel}`;
    })
    .join('');

  qs('#report-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="report-svg" role="img" aria-label="Biểu đồ tỷ lệ đóng quỹ theo tháng">
    ${grid}
    ${bars}
  </svg>`;

  qs('#report-legend').innerHTML = `
    <span class="report-legend__item"><i class="color-dot" style="background: var(--good)"></i>Đã đóng</span>
    <span class="report-legend__item"><i class="color-dot" style="background: color-mix(in srgb, var(--crit) 35%, var(--surface-2))"></i>Chưa đóng</span>`;

  bindChartTooltips(qs('#report-chart'));
}

/* ---------- 5. Top đóng góp & chuyên cần thành viên ---------- */

function renderMembersTopReport() {
  const activeOnly = store.members.filter((m) => store.activeMembers[m.name]);
  const sorted = [...store.members].sort((a, b) => b.total - a.total);
  const top12 = sorted.slice(0, 12);
  const totalAll = store.members.reduce((s, m) => s + m.total, 0);
  const leader = sorted[0];

  renderKpiRow([
    { label: 'Tổng quỹ thành viên đóng', value: formatCurrency(totalAll), tone: 'stat-tile__value--positive' },
    { label: 'Đang tham gia / Tổng', value: `${activeOnly.length}/${store.members.length} người` },
    { label: 'Đóng góp cao nhất', value: leader ? leader.name : '—', note: leader ? formatCurrency(leader.total) : '' },
  ]);

  qs('#report-title').textContent = 'Top 12 thành viên đóng góp nhiều nhất';
  qs('#report-subtitle').textContent = 'Tổng tiền đã đóng quỹ luỹ kế và tỷ lệ tháng đóng đủ';

  if (!top12.length) {
    qs('#report-chart').innerHTML = '<p class="text-muted">Chưa có dữ liệu thành viên.</p>';
    qs('#report-legend').innerHTML = '';
    return;
  }

  const maxTotal = Math.max(1, ...top12.map((m) => m.total));
  qs('#report-chart').innerHTML = `<div class="report-hbar-list">
    ${top12
      .map((member, idx) => {
        const pct = ((member.total / maxTotal) * 100).toFixed(1);
        const rate = member.months ? Math.round((member.paidMonths / member.months) * 100) : 0;
        return `<div class="report-hbar-row">
          <div class="report-hbar-name">${idx + 1}. ${escapeHtml(member.name)}</div>
          <div class="report-hbar-track">
            <span class="report-hbar-fill" style="width:${pct}%"></span>
          </div>
          <div class="report-hbar-val">${escapeHtml(formatCurrency(member.total))} <span class="text-muted">(${rate}%)</span></div>
        </div>`;
      })
      .join('')}
  </div>`;
  qs('#report-legend').innerHTML = '';
}

/* ---------- 6. Tình hình tăng giảm người chơi / nghỉ theo tháng ---------- */

function renderPlayerTrendReport() {
  const allMonths = store.months.map((m) => m.month).sort();
  const visibleSet = new Set(sliceMonthsByRange(allMonths));

  let prevPlaying = null;
  const rows = [];
  allMonths.forEach((monthKey) => {
    const members = getMonthMembers(monthKey);
    let playing = 0;
    let skipped = 0;
    members.forEach((member) => {
      if (getDuesStatus(monthKey, member) === DUES_STATUS.SKIPPED) skipped += 1;
      else playing += 1;
    });
    const delta = prevPlaying === null ? 0 : playing - prevPlaying;
    prevPlaying = playing;

    if (visibleSet.has(monthKey)) {
      rows.push({ month: monthKey, playing, skipped, total: playing + skipped, delta });
    }
  });

  const latest = rows[rows.length - 1];
  const avgPlaying = rows.length ? rows.reduce((s, r) => s + r.playing, 0) / rows.length : 0;
  const maxPlaying = rows.length ? Math.max(...rows.map((r) => r.playing)) : 0;
  const deltaText = !latest
    ? ''
    : latest.delta > 0
      ? `+${latest.delta} người so với tháng trước`
      : latest.delta < 0
        ? `${latest.delta} người so với tháng trước`
        : 'Không đổi so với tháng trước';

  renderKpiRow([
    {
      label: 'Đang chơi tháng gần nhất',
      value: latest ? `${latest.playing} người` : '—',
      tone: !latest ? '' : latest.delta >= 0 ? 'stat-tile__value--positive' : 'stat-tile__value--negative',
      note: deltaText,
    },
    {
      label: 'Nghỉ tháng gần nhất',
      value: latest ? `${latest.skipped} người` : '—',
      note: latest ? `Trên tổng ${latest.total} thành viên` : '',
    },
    {
      label: 'Trung bình người chơi/tháng',
      value: `${avgPlaying.toFixed(1)} người`,
      note: `Cao nhất: ${maxPlaying} người`,
    },
  ]);

  qs('#report-title').textContent = 'Tình hình tăng giảm người chơi & người nghỉ';
  qs('#report-subtitle').textContent = 'Cột xanh: Số người tham gia chơi · Cột cam: Số người nghỉ · Đường tím: Tổng danh sách tháng';

  if (!rows.length) {
    qs('#report-chart').innerHTML = '<p class="text-muted">Chưa có dữ liệu tháng nào.</p>';
    qs('#report-legend').innerHTML = '';
    return;
  }

  const W = 820;
  const H = 300;
  const pad = { top: 22, right: 24, bottom: 38, left: 44 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxVal = Math.max(1, ...rows.map((r) => r.total));
  const yOf = (v) => pad.top + ((maxVal - v) / maxVal) * plotH;
  const baseY = yOf(0);

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const val = Math.round(maxVal * ratio);
      const y = yOf(val);
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="report-axis-text">${val}</text>`;
    })
    .join('');

  const groupW = plotW / rows.length;
  const barW = Math.min(18, Math.max(6, groupW * 0.28));

  const bars = rows
    .map((r, i) => {
      const cx = pad.left + groupW * (i + 0.5);
      const playH = Math.max(1, baseY - yOf(r.playing));
      const skipH = Math.max(r.skipped ? 2 : 0, baseY - yOf(r.skipped));
      const labelStep = rows.length > 14 ? 2 : 1;
      const xLabel =
        i % labelStep === 0 || i === rows.length - 1
          ? `<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" class="report-axis-text">${escapeHtml(formatShortMonth(r.month))}</text>`
          : '';
      const signDelta = r.delta > 0 ? `+${r.delta}` : String(r.delta);
      const tip = `${formatMonthLabel(r.month)} · Chơi: ${r.playing} (${signDelta}) · Nghỉ: ${r.skipped} · Tổng: ${r.total}`;

      return `<rect x="${(cx - barW - 1.5).toFixed(1)}" y="${yOf(r.playing).toFixed(1)}" width="${barW}" height="${playH.toFixed(1)}" rx="3" fill="var(--series-3)" opacity="0.9"
          data-tip="${escapeHtml(tip)}"></rect>
        <rect x="${(cx + 1.5).toFixed(1)}" y="${yOf(r.skipped).toFixed(1)}" width="${barW}" height="${skipH.toFixed(1)}" rx="3" fill="var(--series-2)" opacity="0.88"
          data-tip="${escapeHtml(tip)}"></rect>
        ${xLabel}`;
    })
    .join('');

  const linePoints = rows
    .map((r, i) => `${(pad.left + groupW * (i + 0.5)).toFixed(1)},${yOf(r.total).toFixed(1)}`)
    .join(' ');

  const dots = rows
    .map((r, i) => {
      const cx = pad.left + groupW * (i + 0.5);
      const cy = yOf(r.total);
      const signDelta = r.delta > 0 ? `+${r.delta}` : String(r.delta);
      const tip = `${formatMonthLabel(r.month)} · Tổng: ${r.total} (Chơi: ${r.playing}, ${signDelta})`;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="var(--surface)" stroke="var(--series-1)" stroke-width="2.4"
        data-tip="${escapeHtml(tip)}"></circle>`;
    })
    .join('');

  qs('#report-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="report-svg" role="img" aria-label="Biểu đồ tăng giảm người chơi và người nghỉ">
    ${grid}
    ${bars}
    <polyline fill="none" stroke="var(--series-1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${linePoints}" />
    ${dots}
  </svg>`;

  qs('#report-legend').innerHTML = `
    <span class="report-legend__item"><i class="color-dot" style="background: var(--series-3)"></i>Số người chơi</span>
    <span class="report-legend__item"><i class="color-dot" style="background: var(--series-2)"></i>Số người nghỉ</span>
    <span class="report-legend__item"><i class="color-dot" style="background: var(--series-1)"></i>Tổng danh sách tháng</span>`;

  bindChartTooltips(qs('#report-chart'));
}

const REPORT_RENDERERS = {
  cashflow: renderCashflowReport,
  'expense-cat': renderExpenseCategoriesReport,
  'income-source': renderIncomeSourcesReport,
  'dues-rate': renderDuesRateReport,
  'members-top': renderMembersTopReport,
  'player-trend': renderPlayerTrendReport,
};

/** Vẽ lại báo cáo đang chọn. */
export function renderReports() {
  if (!store.data) return;
  const type = qs('#report-type')?.value ?? 'cashflow';
  const rangeSelect = qs('#report-range');
  if (rangeSelect) rangeSelect.disabled = type === 'members-top';
  (REPORT_RENDERERS[type] ?? renderCashflowReport)();
}

/** Gắn sự kiện đổi loại báo cáo và khoảng thời gian. */
export function initReportsView() {
  qsa('#report-type, #report-range').forEach((el) => {
    el.addEventListener('change', renderReports);
  });
}
