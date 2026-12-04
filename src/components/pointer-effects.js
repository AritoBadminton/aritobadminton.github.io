/**
 * Hiệu ứng pastel dịu nhẹ theo con trỏ chuột.
 *
 * Chỉ chạy trên thiết bị có chuột thật (`hover: hover` và `pointer: fine`) và
 * khi người dùng không bật giảm chuyển động, dùng `requestAnimationFrame` +
 * `transform: translate3d` để không gây giật khung hình.
 */

/** Kiểm tra thiết bị có hỗ trợ hover chuột và không yêu cầu giảm chuyển động. */
function shouldEnablePointerEffects() {
  if (!window.matchMedia) return false;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return finePointer && !reducedMotion;
}

/** Khởi tạo quầng sáng pastel theo chuột và ánh sáng nhẹ trên thẻ `.card`, `.rule-item`. */
export function initPointerEffects() {
  if (!shouldEnablePointerEffects()) return;

  const glow = document.createElement('div');
  glow.className = 'pointer-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);

  let targetX = -999;
  let targetY = -999;
  let currentX = -999;
  let currentY = -999;
  let rafId = 0;
  let activeSurface = null;

  const renderFrame = () => {
    rafId = 0;
    if (currentX < -500) {
      currentX = targetX;
      currentY = targetY;
    } else {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
    }

    glow.style.transform = `translate3d(${currentX - 50}px, ${currentY - 50}px, 0)`;

    if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      glow.classList.add('is-active');

      const surface = event.target?.closest?.('.card, .rule-item');
      if (activeSurface && activeSurface !== surface) {
        activeSurface.style.removeProperty('--mx');
        activeSurface.style.removeProperty('--my');
      }
      activeSurface = surface ?? null;

      if (activeSurface) {
        const rect = activeSurface.getBoundingClientRect();
        activeSurface.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        activeSurface.style.setProperty('--my', `${event.clientY - rect.top}px`);
      }

      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    },
    { passive: true },
  );

  document.addEventListener('pointerleave', () => {
    glow.classList.remove('is-active');
    if (activeSurface) {
      activeSurface.style.removeProperty('--mx');
      activeSurface.style.removeProperty('--my');
      activeSurface = null;
    }
  });
}
