/**
 * Sân cầu lông mini với 2 vận động viên pastel đánh cầu qua lại trên lưới
 * dọc cạnh dưới màn hình.
 *
 * Dùng SVG phân khớp + `requestAnimationFrame` (`transform: translate3d`) để
 * mượt mà, tự đổi màu theo 4 bảng màu pastel qua biến CSS, không cản trở thao
 * tác bấm trên trang và tự tắt nếu người dùng bật `prefers-reduced-motion`.
 */

import { readRaw, writeRaw } from '../services/storage-service.js';
import { store } from '../state/store.js';
import { qs } from '../utils/dom.js';

const MASCOT_STORAGE_KEY = 'arito-badminton-mascot';
const WIN_SCORE = 4;

function buildPlayerSvg({ jersey, accent, hair }) {
  return `
<svg class="mascot-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <ellipse class="mascot-shadow" cx="30" cy="59" rx="14" ry="3.5" fill="rgb(0 0 0 / 12%)" />
  <g class="mascot-body">
    <g class="mascot-leg mascot-leg--back">
      <path d="M26 42l-5 11" stroke="#f6ad97" stroke-width="4.2" stroke-linecap="round" />
      <rect x="17" y="51" width="8" height="4" rx="2" fill="${jersey}" />
    </g>
    <g class="mascot-leg mascot-leg--front">
      <path d="M33 42l5 11" stroke="#ffcfb8" stroke-width="4.2" stroke-linecap="round" />
      <rect x="36" y="51" width="8" height="4" rx="2" fill="${accent}" />
    </g>
    <rect x="23" y="36" width="14" height="8" rx="3" fill="#27233a" />
    <rect x="22" y="22" width="16" height="16" rx="6" fill="${jersey}" />
    <path d="M25 25h10" stroke="#ffffff" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round" />
    <circle cx="30" cy="14" r="8.2" fill="#ffe1cf" />
    <path d="M22.2 12.5c1.5-4.5 14-4.5 15.6 0" fill="${hair}" />
    <rect x="22" y="10.5" width="16" height="3.2" rx="1.6" fill="${accent}" />
    <circle cx="33.5" cy="15" r="1.2" fill="#27233a" />
    <circle cx="35.5" cy="17.2" r="1.5" fill="#f6ad97" opacity="0.7" />
    <g class="mascot-racket-arm">
      <path d="M35 26l10-6" stroke="#ffe1cf" stroke-width="3.6" stroke-linecap="round" />
      <line x1="45" y1="20" x2="52" y2="11" stroke="var(--series-3)" stroke-width="2" stroke-linecap="round" />
      <ellipse cx="55" cy="7.5" rx="5.2" ry="6.8" transform="rotate(32 55 7.5)" fill="color-mix(in srgb, var(--series-3) 22%, #fff)" stroke="var(--series-3)" stroke-width="1.8" />
    </g>
  </g>
</svg>`;
}

const NET_SVG = `
<svg class="mascot-net-svg" viewBox="0 0 28 32" fill="none" aria-hidden="true">
  <line x1="14" y1="4" x2="14" y2="31" stroke="var(--text-3)" stroke-width="2" stroke-linecap="round" />
  <rect x="3" y="6" width="22" height="12" rx="1.5" fill="color-mix(in srgb, var(--surface) 75%, transparent)" stroke="var(--series-1)" stroke-width="1.4" />
  <path d="M3 10h22M3 14h22M8 6v12M14 6v12M20 6v12" stroke="var(--border-strong)" stroke-width="0.9" />
  <line x1="2.5" y1="6" x2="25.5" y2="6" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
</svg>`;

const SHUTTLE_SVG = `
<svg viewBox="0 0 36 18" fill="none" aria-hidden="true">
  <g class="mascot-wind-lines">
    <line x1="0" y1="5" x2="14" y2="5" stroke="var(--series-1)" stroke-width="1.6" stroke-linecap="round" />
    <line x1="2" y1="9" x2="16" y2="9" stroke="var(--series-5)" stroke-width="2" stroke-linecap="round" />
    <line x1="0" y1="13" x2="14" y2="13" stroke="var(--series-3)" stroke-width="1.6" stroke-linecap="round" />
  </g>
  <path d="M22 9l8-4.5v9z" fill="#ffffff" stroke="var(--series-1)" stroke-width="1.2" stroke-linejoin="round" />
  <circle cx="31.5" cy="9" r="2.6" fill="var(--series-2)" />
</svg>`;

function buildSpectatorSvg({ shirt, hat, flag }) {
  return `
<svg class="mascot-spectator-svg" viewBox="0 0 40 44" fill="none" aria-hidden="true">
  <ellipse cx="20" cy="41" rx="10" ry="2.5" fill="rgb(0 0 0 / 10%)" />
  <g class="mascot-spectator-body">
    <rect x="13" y="24" width="14" height="14" rx="5" fill="${shirt}" />
    <circle cx="20" cy="16" r="6.5" fill="#ffe1cf" />
    <path d="M13.8 14.5c1.3-3.6 11-3.6 12.4 0" fill="${hat}" />
    <circle cx="18" cy="16.5" r="1" fill="#27233a" />
    <circle cx="22" cy="16.5" r="1" fill="#27233a" />
    <path d="M18.3 19c1 .9 2.4.9 3.4 0" stroke="#d95f76" stroke-width="1.2" stroke-linecap="round" />
    <!-- Tay vẫy cờ cổ vũ -->
    <g class="mascot-spectator-arm">
      <path d="M26 26l6-8" stroke="#ffe1cf" stroke-width="2.8" stroke-linecap="round" />
      <line x1="32" y1="18" x2="34" y2="7" stroke="var(--text-3)" stroke-width="1.4" stroke-linecap="round" />
      <path d="M34 7l6 3-6 3z" fill="${flag}" />
    </g>
    <path d="M14 26l-5-6" stroke="#ffe1cf" stroke-width="2.8" stroke-linecap="round" />
  </g>
</svg>`;
}

function buildSeatedSpectatorSvg({ shirt, hair, pom }) {
  return `
<svg class="mascot-spectator-svg" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <g class="mascot-spectator-body">
    <!-- Thân & chân ngồi trên băng ghế -->
    <rect x="11" y="19" width="14" height="10" rx="4.5" fill="${shirt}" />
    <path d="M14 29v5M22 29v5" stroke="#27233a" stroke-width="3" stroke-linecap="round" />
    <!-- Đầu -->
    <circle cx="18" cy="12" r="5.8" fill="#ffe1cf" />
    <path d="M12.4 10.8c1.2-3.2 10-3.2 11.2 0" fill="${hair}" />
    <circle cx="16.2" cy="12.5" r="0.9" fill="#27233a" />
    <circle cx="19.8" cy="12.5" r="0.9" fill="#27233a" />
    <!-- Hai tay vung cổ vũ -->
    <g class="mascot-spectator-arm">
      <path d="M11 21l-5-6" stroke="#ffe1cf" stroke-width="2.4" stroke-linecap="round" />
      <circle cx="5.5" cy="14" r="2.6" fill="${pom}" />
      <path d="M25 21l5-6" stroke="#ffe1cf" stroke-width="2.4" stroke-linecap="round" />
      <circle cx="30.5" cy="14" r="2.6" fill="${pom}" />
    </g>
  </g>
</svg>`;
}

const REFEREE_SVG = `
<svg class="mascot-referee-svg" viewBox="0 0 44 68" fill="none" aria-hidden="true">
  <!-- Ghế trọng tài cao -->
  <path d="M13 38L9 66M31 38L35 66M11 52h22M12 45h20" stroke="var(--text-3)" stroke-width="2" stroke-linecap="round" />
  <rect x="12" y="34" width="20" height="4.5" rx="2" fill="var(--series-1)" />
  <rect x="13" y="21" width="18" height="14" rx="2" fill="none" stroke="var(--text-3)" stroke-width="1.8" />
  <!-- Trọng tài -->
  <g class="mascot-referee-body">
    <rect x="15" y="21" width="14" height="13" rx="4" fill="#27233a" />
    <path d="M18 22h8" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.5" stroke-linecap="round" />
    <circle cx="22" cy="14" r="6" fill="#ffe1cf" />
    <path d="M15.5 12c1.5-3.5 11.5-3.5 13 0H15.5z" fill="var(--series-1)" />
    <path d="M26 12h5" stroke="var(--series-1)" stroke-width="2.2" stroke-linecap="round" />
    <circle cx="20.5" cy="14.5" r="0.9" fill="#27233a" />
    <circle cx="24" cy="14.5" r="0.9" fill="#27233a" />
    <!-- Tay thổi còi / giơ thẻ phạt -->
    <g class="mascot-referee-arm">
      <path d="M28 24l6-7" stroke="#ffe1cf" stroke-width="2.6" stroke-linecap="round" />
      <rect class="mascot-referee-card" x="32" y="10" width="6" height="8" rx="1.2" fill="var(--crit)" />
    </g>
  </g>
</svg>`;

/** Khởi tạo 2 vận động viên cầu lông đánh cầu qua lại trên lưới ở cạnh dưới trang. */
export function initBadmintonMascot() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const stage = document.createElement('div');
  stage.className = 'mascot-stage';
  stage.setAttribute('aria-hidden', 'true');

  const net = document.createElement('div');
  net.className = 'mascot-net';
  net.innerHTML = NET_SVG;

  const playerLeft = document.createElement('button');
  playerLeft.type = 'button';
  playerLeft.className = 'mascot-runner';
  playerLeft.title = 'Bấm để đập cầu!';
  playerLeft.innerHTML = buildPlayerSvg({
    jersey: 'var(--series-1)',
    accent: 'var(--series-5)',
    hair: '#27233a',
  });

  const playerRight = document.createElement('button');
  playerRight.type = 'button';
  playerRight.className = 'mascot-runner';
  playerRight.title = 'Bấm để đỡ cầu!';
  playerRight.innerHTML = buildPlayerSvg({
    jersey: 'var(--series-3)',
    accent: 'var(--series-4)',
    hair: '#43385c',
  });

  const SPECTATOR_STYLES = [
    { shirt: 'var(--series-5)', hat: '#3d3357', flag: 'var(--series-1)' },
    { shirt: 'var(--series-4)', hat: '#27233a', flag: 'var(--series-3)' },
    { shirt: 'var(--series-2)', hat: '#4a3f66', flag: 'var(--series-5)' },
    { shirt: 'var(--series-1)', hat: '#2f2944', flag: 'var(--series-4)' },
    { shirt: 'var(--series-3)', hat: '#3b3252', flag: 'var(--series-2)' },
    { shirt: 'var(--series-2)', hat: '#27233a', flag: 'var(--series-1)' },
    { shirt: 'var(--series-5)', hat: '#43385c', flag: 'var(--series-3)' },
    { shirt: 'var(--series-1)', hat: '#3d3357', flag: 'var(--series-4)' },
    { shirt: 'var(--series-3)', hat: '#2f2944', flag: 'var(--series-5)' },
    { shirt: 'var(--series-4)', hat: '#4a3f66', flag: 'var(--series-2)' },
  ];
  const DOUBLED_STANDING = [...SPECTATOR_STYLES, ...SPECTATOR_STYLES];

  const renderCrowdGroup = (list, offset) =>
    list
      .map(
        (spec, idx) =>
          `<div class="mascot-spectator mascot-spectator--${((offset + idx) % 10) + 1}">${buildSpectatorSvg(spec)}</div>`,
      )
      .join('');

  const crowdLeft = document.createElement('div');
  crowdLeft.className = 'mascot-crowd';
  crowdLeft.innerHTML = renderCrowdGroup(DOUBLED_STANDING.slice(0, 10), 0);

  const crowdRight = document.createElement('div');
  crowdRight.className = 'mascot-crowd';
  crowdRight.innerHTML = renderCrowdGroup(DOUBLED_STANDING.slice(10, 20), 5);

  const renderBleacherBench = (list, offset) => `
    <div class="mascot-bench-seats">
      ${list
        .map(
          (spec, idx) =>
            `<div class="mascot-seated mascot-spectator--${((offset + idx) % 10) + 1}">${buildSeatedSpectatorSvg(spec)}</div>`,
        )
        .join('')}
    </div>
    <div class="mascot-bench-plank"></div>`;

  const SEATED_STYLES = [
    { shirt: 'var(--series-1)', hair: '#27233a', pom: 'var(--series-5)' },
    { shirt: 'var(--series-3)', hair: '#43385c', pom: 'var(--series-4)' },
    { shirt: 'var(--series-5)', hair: '#2f2944', pom: 'var(--series-1)' },
    { shirt: 'var(--series-4)', hair: '#3d3357', pom: 'var(--series-2)' },
    { shirt: 'var(--series-2)', hair: '#27233a', pom: 'var(--series-3)' },
    { shirt: 'var(--series-4)', hair: '#4a3f66', pom: 'var(--series-1)' },
    { shirt: 'var(--series-1)', hair: '#2f2944', pom: 'var(--series-3)' },
    { shirt: 'var(--series-3)', hair: '#3d3357', pom: 'var(--series-5)' },
  ];
  const DOUBLED_SEATED = [...SEATED_STYLES, ...SEATED_STYLES];

  const bleacherLeft = document.createElement('div');
  bleacherLeft.className = 'mascot-bleacher';
  bleacherLeft.innerHTML = renderBleacherBench(DOUBLED_SEATED.slice(0, 8), 0);

  const bleacherRight = document.createElement('div');
  bleacherRight.className = 'mascot-bleacher';
  bleacherRight.innerHTML = renderBleacherBench(DOUBLED_SEATED.slice(8, 16), 4);

  const cheerBadgeLeft = document.createElement('div');
  cheerBadgeLeft.className = 'mascot-cheer-badge';
  cheerBadgeLeft.textContent = 'Cố lên!';

  const cheerBadgeRight = document.createElement('div');
  cheerBadgeRight.className = 'mascot-cheer-badge';
  cheerBadgeRight.textContent = 'Hay quá!';

  const nameLeft = document.createElement('div');
  nameLeft.className = 'mascot-player-name';

  const nameRight = document.createElement('div');
  nameRight.className = 'mascot-player-name mascot-player-name--right';

  const quoteLeft = document.createElement('div');
  quoteLeft.className = 'mascot-player-quote';

  const quoteRight = document.createElement('div');
  quoteRight.className = 'mascot-player-quote mascot-player-quote--right';

  const referee = document.createElement('div');
  referee.className = 'mascot-referee';
  referee.innerHTML = REFEREE_SVG;

  const refBadge = document.createElement('div');
  refBadge.className = 'mascot-ref-badge';
  refBadge.textContent = 'Tuýt! Lỗi!';

  const scoreboard = document.createElement('div');
  scoreboard.className = 'mascot-scoreboard';
  scoreboard.innerHTML =
    '<span class="mascot-score mascot-score--left" id="mascot-score-left">0</span>' +
    '<span class="mascot-score-sep">:</span>' +
    '<span class="mascot-score mascot-score--right" id="mascot-score-right">0</span>';

  const shuttle = document.createElement('div');
  shuttle.className = 'mascot-flying-shuttle';
  shuttle.innerHTML = SHUTTLE_SVG;

  const smashRing = document.createElement('div');
  smashRing.className = 'mascot-smash-ring';

  const winBanner = document.createElement('div');
  winBanner.className = 'mascot-win-banner';

  stage.append(
    bleacherLeft,
    bleacherRight,
    crowdLeft,
    crowdRight,
    referee,
    scoreboard,
    winBanner,
    refBadge,
    cheerBadgeLeft,
    cheerBadgeRight,
    net,
    playerLeft,
    playerRight,
    nameLeft,
    nameRight,
    quoteLeft,
    quoteRight,
    smashRing,
    shuttle,
  );
  document.body.appendChild(stage);

  const toggleBtn = qs('#mascot-toggle');
  let enabled = readRaw(MASCOT_STORAGE_KEY) !== 'off';
  let rafId = 0;

  const CHEER_TEMPLATES = [
    (name) => `${name} cố lên!`,
    (name) => `${name} đỉnh chóp!`,
    (name) => `Ờ mây zing gút dzóp ${name}!`,
    (name) => `${name} 10 điểm không có nhưng!`,
    (name) => `${name} cháy quá!`,
    (name) => `Quá dữ luôn ${name} ơi!`,
    (name) => `Mãi keo ${name} ơi!`,
    (name) => `Gánh team ${name} ơi!`,
    (name) => `Cú đập chất lượng ${name} ơi!`,
    () => 'Đội bóng đỏ nào đó còn 1-10!',
  ];
  const SMASH_QUOTES = [
    'Hey, ta là nhà vô địch!',
    'Lin Dan là bạn chí cốt của ta!',
    'Lee Chong Wei còn phải kết thân với ta!',
    'Cú đập 400km/h nè!',
    'Đỡ được pha này mới tài!',
    'Pha này không trượt phát nào!',
    'Phong độ là nhất thời, đẳng cấp là mãi mãi!',
    'Luyện công cả tuần chỉ chờ pha này!',
    'Cầu lông là chân ái!',
  ];
  const FAULT_TYPES = [
    { key: 'net', text: 'Tuýt! Lỗi chạm lưới!' },
    { key: 'out', text: 'Tuýt! Ngoài sân!' },
    { key: 'mishit', text: 'Tuýt! Đánh hỏng!' },
  ];
  let cheerLeftTimer = 0;
  let cheerRightTimer = 0;
  let quoteLeftTimer = 0;
  let quoteRightTimer = 0;
  let nextAutoCheerAt = 1800;
  let faultPauseTimer = 0;
  let winPauseTimer = 0;
  let activeFault = null;
  let rallyCount = 0;
  let nextFaultAt = 5;
  let namesPicked = false;
  let leftPlayerName = 'Đội Trái';
  let rightPlayerName = 'Đội Phải';
  let scoreLeft = 0;
  let scoreRight = 0;
  const confettiList = [];

  const scoreLeftEl = scoreboard.querySelector('#mascot-score-left');
  const scoreRightEl = scoreboard.querySelector('#mascot-score-right');

  const spawnConfettiBurst = (originX) => {
    const palette = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)'];
    for (let i = 0; i < 14; i++) {
      const piece = document.createElement('div');
      piece.className = 'mascot-confetti';
      piece.style.background = palette[i % palette.length];
      stage.appendChild(piece);
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 0.09 + Math.random() * 0.14;
      confettiList.push({
        el: piece,
        x: originX,
        y: -52,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 0.45,
        life: 1800,
        maxLife: 1800,
      });
    }
  };

  const updateScoreboard = (centerX) => {
    scoreLeftEl.textContent = String(scoreLeft);
    scoreRightEl.textContent = String(scoreRight);

    if (scoreLeft >= WIN_SCORE || scoreRight >= WIN_SCORE) {
      const winner = scoreLeft >= WIN_SCORE ? leftPlayerName : rightPlayerName;
      winBanner.textContent = `${winner} thắng ${scoreLeft}–${scoreRight}!`;
      winBanner.classList.add('is-visible');
      stage.classList.add('is-celebrating');
      winPauseTimer = 2600;
      faultPauseTimer = 0;
      referee.classList.remove('is-whistling');
      refBadge.classList.remove('is-visible');
      spawnConfettiBurst(centerX);
      showCrowdCheer(scoreLeft >= WIN_SCORE ? 'left' : 'right');
    }
  };

  const pickTwoPlayerNames = () => {
    const active = store.members.filter((m) => store.activeMembers[m.name]).map((m) => m.name);
    const pool = active.length >= 2 ? active : store.members.map((m) => m.name);
    if (pool.length < 2) return;

    const firstIdx = Math.floor(Math.random() * pool.length);
    let secondIdx = Math.floor(Math.random() * pool.length);
    if (secondIdx === firstIdx) secondIdx = (firstIdx + 1) % pool.length;

    leftPlayerName = pool[firstIdx];
    rightPlayerName = pool[secondIdx];
    nameLeft.textContent = leftPlayerName;
    nameRight.textContent = rightPlayerName;
    nameLeft.classList.add('is-visible');
    nameRight.classList.add('is-visible');
    namesPicked = true;
  };

  // Tiến trình bay của quả cầu: 0 -> 1 là từ trái sang phải, sau đó đảo chiều.
  let flightT = 0;
  let flightDir = 1;
  let powerSmash = false;
  let currentArc = 38;
  let currentSpeed = 0.0007;
  let wasHighLob = false;
  let smashRingTimer = 0;
  let jumpLeft = 0;
  let jumpRight = 0;
  let elapsed = 0;
  let lastTime = performance.now();

  const pickNextShot = (forceSmash = false) => {
    if (forceSmash || wasHighLob) {
      powerSmash = true;
      wasHighLob = false;
      currentArc = 44;
      currentSpeed = 0.00128;
      shuttle.classList.add('is-whooshing');
      smashRingTimer = 360;
      smashRing.classList.add('is-active');
      return;
    }

    powerSmash = false;
    shuttle.classList.remove('is-whooshing');
    const roll = Math.random();
    if (roll < 0.34) {
      // Lốp cầu cao hẳn lên trên đầu khán đài để pha sau nhảy đập xé gió
      wasHighLob = true;
      currentArc = 88 + Math.random() * 18;
      currentSpeed = 0.00054;
    } else if (roll < 0.68) {
      // Đánh cầu tầm trung vượt mép trên khán đài
      currentArc = 42 + Math.random() * 10;
      currentSpeed = 0.00086;
    } else {
      // Phông cầu cao vừa
      currentArc = 58 + Math.random() * 14;
      currentSpeed = 0.0007;
    }
  };

  const showCrowdCheer = (side) => {
    const buildCheer = CHEER_TEMPLATES[Math.floor(Math.random() * CHEER_TEMPLATES.length)];
    if (side === 'left') {
      cheerBadgeLeft.textContent = buildCheer(leftPlayerName);
      cheerBadgeLeft.classList.add('is-visible');
      cheerLeftTimer = 3500;
    } else {
      cheerBadgeRight.textContent = buildCheer(rightPlayerName);
      cheerBadgeRight.classList.add('is-visible');
      cheerRightTimer = 3500;
    }
  };

  const showPlayerQuote = (side) => {
    const text = SMASH_QUOTES[Math.floor(Math.random() * SMASH_QUOTES.length)];
    if (side === 'left') {
      quoteLeft.textContent = text;
      quoteLeft.classList.add('is-visible');
      quoteLeftTimer = 3800;
    } else {
      quoteRight.textContent = text;
      quoteRight.classList.add('is-visible');
      quoteRightTimer = 3800;
    }
  };

  const smashFrom = (side) => {
    pickNextShot(true);
    showCrowdCheer(side);
    showPlayerQuote(side);
    if (side === 'left') {
      jumpLeft = 1.15;
      playerLeft.classList.add('is-smashing');
    } else {
      jumpRight = 1.15;
      playerRight.classList.add('is-smashing');
    }
  };

  playerLeft.addEventListener('click', () => smashFrom('left'));
  playerRight.addEventListener('click', () => smashFrom('right'));

  const tick = (now) => {
    if (!enabled) {
      rafId = 0;
      return;
    }
    const dt = Math.min(50, now - lastTime);
    lastTime = now;
    elapsed += dt;

    const minX = window.innerWidth < 560 ? 145 : 175;
    const maxX = Math.max(minX + 180, window.innerWidth - 135);
    const centerX = (minX + maxX) / 2;
    const halfCourt = Math.max(70, (maxX - minX) / 2);

    // Hai VĐV di chuyển nhún nhảy nhẹ trong phần sân của mình để đón cầu.
    const leftBase = centerX - halfCourt * 0.58 + Math.sin(elapsed * 0.0022) * Math.min(26, halfCourt * 0.22);
    const rightBase = centerX + halfCourt * 0.58 - Math.sin(elapsed * 0.0022 + 1.1) * Math.min(26, halfCourt * 0.22);

    if (winPauseTimer > 0) {
      winPauseTimer = Math.max(0, winPauseTimer - dt);
      if (winPauseTimer === 0) {
        scoreLeft = 0;
        scoreRight = 0;
        scoreLeftEl.textContent = '0';
        scoreRightEl.textContent = '0';
        winBanner.classList.remove('is-visible');
        stage.classList.remove('is-celebrating');
        activeFault = null;
        pickNextShot(false);
      }
    } else if (faultPauseTimer > 0) {
      faultPauseTimer = Math.max(0, faultPauseTimer - dt);
      if (faultPauseTimer === 0) {
        activeFault = null;
        referee.classList.remove('is-whistling');
        refBadge.classList.remove('is-visible');
        pickNextShot(false);
      }
    } else {
      flightT += flightDir * dt * currentSpeed;
    }

    if (smashRingTimer > 0) {
      smashRingTimer = Math.max(0, smashRingTimer - dt);
      if (smashRingTimer === 0) smashRing.classList.remove('is-active');
    }

    for (let i = confettiList.length - 1; i >= 0; i--) {
      const p = confettiList[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.el.remove();
        confettiList.splice(i, 1);
        continue;
      }
      p.vy += 0.00024 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(1)}deg)`;
      p.el.style.opacity = (p.life / p.maxLife).toFixed(2);
    }

    const triggerFault = (side) => {
      rallyCount = 0;
      nextFaultAt = 4 + Math.floor(Math.random() * 4);
      faultPauseTimer = 1450;
      powerSmash = false;
      wasHighLob = false;
      shuttle.classList.remove('is-whooshing');
      const chosen = FAULT_TYPES[Math.floor(Math.random() * FAULT_TYPES.length)];
      activeFault = { key: chosen.key, side };
      referee.classList.add('is-whistling');
      refBadge.textContent = chosen.text;
      refBadge.classList.add('is-visible');
      if (side === 'left') {
        scoreRight += 1;
        playerLeft.classList.add('is-smashing');
      } else {
        scoreLeft += 1;
        playerRight.classList.add('is-smashing');
      }
      updateScoreboard(centerX);
    };

    if (winPauseTimer === 0 && faultPauseTimer === 0 && flightT >= 1) {
      flightT = 1;
      flightDir = -1;
      rallyCount += 1;
      if (rallyCount >= nextFaultAt) {
        triggerFault('right');
      } else {
        const highSmash = wasHighLob;
        pickNextShot(false);
        jumpRight = highSmash ? 1.2 : 1;
        playerRight.classList.add('is-smashing');
        if (highSmash || Math.random() < 0.35) showPlayerQuote('right');
      }
    } else if (winPauseTimer === 0 && faultPauseTimer === 0 && flightT <= 0) {
      flightT = 0;
      flightDir = 1;
      rallyCount += 1;
      if (rallyCount >= nextFaultAt) {
        triggerFault('left');
      } else {
        const highSmash = wasHighLob;
        pickNextShot(false);
        jumpLeft = highSmash ? 1.2 : 1;
        playerLeft.classList.add('is-smashing');
        if (highSmash || Math.random() < 0.35) showPlayerQuote('left');
      }
    }

    if (jumpLeft > 0) {
      jumpLeft = Math.max(0, jumpLeft - dt * 0.0028);
      if (jumpLeft === 0) playerLeft.classList.remove('is-smashing');
    }
    if (jumpRight > 0) {
      jumpRight = Math.max(0, jumpRight - dt * 0.0028);
      if (jumpRight === 0) playerRight.classList.remove('is-smashing');
    }

    const leftY = jumpLeft > 0 ? -Math.sin(jumpLeft * Math.PI) * 18 : 0;
    const rightY = jumpRight > 0 ? -Math.sin(jumpRight * Math.PI) * 18 : 0;

    if (!namesPicked && store.members?.length >= 2) {
      pickTwoPlayerNames();
    }

    if (elapsed >= nextAutoCheerAt) {
      showCrowdCheer(Math.random() < 0.5 ? 'left' : 'right');
      nextAutoCheerAt = elapsed + 4200 + Math.random() * 2600;
    }

    if (cheerLeftTimer > 0) {
      cheerLeftTimer = Math.max(0, cheerLeftTimer - dt);
      if (cheerLeftTimer === 0) cheerBadgeLeft.classList.remove('is-visible');
    }
    if (cheerRightTimer > 0) {
      cheerRightTimer = Math.max(0, cheerRightTimer - dt);
      if (cheerRightTimer === 0) cheerBadgeRight.classList.remove('is-visible');
    }
    if (quoteLeftTimer > 0) {
      quoteLeftTimer = Math.max(0, quoteLeftTimer - dt);
      if (quoteLeftTimer === 0) quoteLeft.classList.remove('is-visible');
    }
    if (quoteRightTimer > 0) {
      quoteRightTimer = Math.max(0, quoteRightTimer - dt);
      if (quoteRightTimer === 0) quoteRight.classList.remove('is-visible');
    }

    playerLeft.style.transform = `translate3d(${leftBase.toFixed(1)}px, ${leftY.toFixed(1)}px, 0) scaleX(1)`;
    playerRight.style.transform = `translate3d(${rightBase.toFixed(1)}px, ${rightY.toFixed(1)}px, 0) scaleX(-1)`;
    nameLeft.style.transform = `translate3d(${(leftBase + 29).toFixed(1)}px, ${(leftY - 60).toFixed(1)}px, 0) translateX(-50%)`;
    nameRight.style.transform = `translate3d(${(rightBase + 29).toFixed(1)}px, ${(rightY - 60).toFixed(1)}px, 0) translateX(-50%)`;
    quoteLeft.style.transform = `translate3d(${(leftBase + 29).toFixed(1)}px, ${(leftY - 82).toFixed(1)}px, 0) translateX(-50%)`;
    quoteRight.style.transform = `translate3d(${(rightBase + 29).toFixed(1)}px, ${(rightY - 82).toFixed(1)}px, 0) translateX(-50%)`;
    net.style.transform = `translate3d(${(centerX + 12).toFixed(1)}px, 0, 0)`;

    const leftCrowdX = Math.max(minX + 54, centerX - 315);
    const rightCrowdX = Math.min(maxX - 285, centerX + 56);
    crowdLeft.style.transform = `translate3d(${leftCrowdX.toFixed(1)}px, 0, 0)`;
    crowdRight.style.transform = `translate3d(${rightCrowdX.toFixed(1)}px, 0, 0)`;
    bleacherLeft.style.transform = `translate3d(${(leftCrowdX + 24).toFixed(1)}px, 0, 0)`;
    bleacherRight.style.transform = `translate3d(${(rightCrowdX + 24).toFixed(1)}px, 0, 0)`;
    referee.style.transform = `translate3d(${(centerX - 18).toFixed(1)}px, 0, 0)`;
    scoreboard.style.transform = `translate3d(${(centerX + 4).toFixed(1)}px, -68px, 0) translateX(-50%)`;
    winBanner.style.transform = `translate3d(${(centerX + 4).toFixed(1)}px, -96px, 0) translateX(-50%)`;
    refBadge.style.transform = `translate3d(${(centerX - 30).toFixed(1)}px, -94px, 0)`;
    cheerBadgeLeft.style.transform = `translate3d(${(leftCrowdX + 86).toFixed(1)}px, -82px, 0)`;
    cheerBadgeRight.style.transform = `translate3d(${(rightCrowdX + 86).toFixed(1)}px, -82px, 0)`;

    // Toạ độ quả cầu: bình thường bay parabol linh hoạt qua lưới; khi phạm lỗi thì rơi đúng vị trí lỗi.
    const startX = leftBase + 46;
    const endX = rightBase + 10;
    let shuttleX = startX + (endX - startX) * flightT;
    let shuttleY = -28 - Math.sin(flightT * Math.PI) * currentArc;
    let angle = flightDir === 1 ? -18 + flightT * 42 : 198 - (1 - flightT) * 42;

    if (powerSmash && faultPauseTimer === 0) {
      const ringX = flightDir === 1 ? startX : endX;
      smashRing.style.transform = `translate3d(${ringX.toFixed(1)}px, -48px, 0) translate(-50%, -50%)`;
    }

    if (faultPauseTimer > 0 && activeFault) {
      if (activeFault.key === 'net') {
        shuttleX = centerX + 18;
        shuttleY = -12;
        angle = 90;
      } else if (activeFault.key === 'out') {
        shuttleX = activeFault.side === 'left' ? leftBase - 24 : rightBase + 68;
        shuttleY = -4;
        angle = activeFault.side === 'left' ? 160 : 20;
      } else {
        shuttleX = activeFault.side === 'left' ? leftBase + 38 : rightBase + 14;
        shuttleY = -4;
        angle = 85;
      }
    }

    shuttle.style.transform = `translate3d(${shuttleX.toFixed(1)}px, ${shuttleY.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;

    rafId = window.requestAnimationFrame(tick);
  };

  const applyEnabledState = (nextEnabled) => {
    enabled = nextEnabled;
    stage.hidden = !enabled;
    toggleBtn?.setAttribute('aria-pressed', String(enabled));
    writeRaw(MASCOT_STORAGE_KEY, enabled ? 'on' : 'off');
    if (enabled && !rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  };

  toggleBtn?.addEventListener('click', () => applyEnabledState(!enabled));
  applyEnabledState(enabled);
}
