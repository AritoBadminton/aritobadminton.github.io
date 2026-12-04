/**
 * Nút cuộn nhanh lên đầu trang (`#scroll-top-btn`).
 *
 * Chỉ hiện khi người dùng đã cuộn xuống quá ngưỡng nhất định, tôn trọng
 * `prefers-reduced-motion` khi cuộn mượt.
 */

import { qs } from '../utils/dom.js';

const SHOW_AFTER_PX = 260;

/** Gắn sự kiện lắng nghe cuộn trang và bấm nút lên đầu trang. */
export function initScrollTop() {
  const button = qs('#scroll-top-btn');
  if (!button) return;

  const updateVisibility = () => {
    button.classList.toggle('is-visible', window.scrollY > SHOW_AFTER_PX);
  };

  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();

  button.addEventListener('click', () => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reduced ? 'auto' : 'smooth',
    });
  });
}
