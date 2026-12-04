/**
 * Sân cầu lông mini với 2 vận động viên pastel đánh cầu qua lại trên lưới
 * dọc cạnh dưới màn hình.
 *
 * Dùng SVG phân khớp + `requestAnimationFrame` (`transform: translate3d`) để
 * mượt mà, tự đổi màu theo 4 bảng màu pastel qua biến CSS, không cản trở thao
 * tác bấm trên trang và tự tắt nếu người dùng bật `prefers-reduced-motion`.
 */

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
<svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
  <path d="M4 9l8-4.5v9z" fill="#ffffff" stroke="var(--series-1)" stroke-width="1.2" stroke-linejoin="round" />
  <circle cx="13.5" cy="9" r="2.6" fill="var(--series-2)" />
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

  const shuttle = document.createElement('div');
  shuttle.className = 'mascot-flying-shuttle';
  shuttle.innerHTML = SHUTTLE_SVG;

  stage.append(net, playerLeft, playerRight, shuttle);
  document.body.appendChild(stage);

  // Tiến trình bay của quả cầu: 0 -> 1 là từ trái sang phải, sau đó đảo chiều.
  let flightT = 0;
  let flightDir = 1;
  let powerSmash = false;
  let jumpLeft = 0;
  let jumpRight = 0;
  let elapsed = 0;
  let lastTime = performance.now();

  const smashFrom = (side) => {
    powerSmash = true;
    if (side === 'left') {
      jumpLeft = 1;
      playerLeft.classList.add('is-smashing');
    } else {
      jumpRight = 1;
      playerRight.classList.add('is-smashing');
    }
  };

  playerLeft.addEventListener('click', () => smashFrom('left'));
  playerRight.addEventListener('click', () => smashFrom('right'));

  const tick = (now) => {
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

    const speed = powerSmash ? 0.00115 : 0.00072;
    flightT += flightDir * dt * speed;

    if (flightT >= 1) {
      flightT = 1;
      flightDir = -1;
      powerSmash = false;
      jumpRight = 1;
      playerRight.classList.add('is-smashing');
    } else if (flightT <= 0) {
      flightT = 0;
      flightDir = 1;
      powerSmash = false;
      jumpLeft = 1;
      playerLeft.classList.add('is-smashing');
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

    playerLeft.style.transform = `translate3d(${leftBase.toFixed(1)}px, ${leftY.toFixed(1)}px, 0) scaleX(1)`;
    playerRight.style.transform = `translate3d(${rightBase.toFixed(1)}px, ${rightY.toFixed(1)}px, 0) scaleX(-1)`;
    net.style.transform = `translate3d(${(centerX + 12).toFixed(1)}px, 0, 0)`;

    // Toạ độ parabol của quả cầu bay qua lưới từ vợt VĐV trái sang vợt VĐV phải
    const startX = leftBase + 46;
    const endX = rightBase + 10;
    const shuttleX = startX + (endX - startX) * flightT;
    const arcHeight = powerSmash ? 44 : 36;
    const shuttleY = -28 - Math.sin(flightT * Math.PI) * arcHeight;
    const angle = flightDir === 1 ? -18 + flightT * 42 : 198 - (1 - flightT) * 42;

    shuttle.style.transform = `translate3d(${shuttleX.toFixed(1)}px, ${shuttleY.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;

    window.requestAnimationFrame(tick);
  };

  window.requestAnimationFrame(tick);
}
