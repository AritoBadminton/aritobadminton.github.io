/**
 * Thanh điều chỉnh độ tương phản giao diện, ghi nhớ lựa chọn trên máy người dùng.
 *
 * Điều chỉnh trực tiếp các biến màu chữ, viền và độ đục thẻ kính trên `:root`
 * thay vì dùng `filter: contrast()` lên `body` (vốn làm hỏng `position: fixed`).
 */

import { readRaw, writeRaw } from '../services/storage-service.js';
import { qs, qsa } from '../utils/dom.js';

const CONTRAST_STORAGE_KEY = 'arito-badminton-contrast';
const DEFAULT_CONTRAST = 100;
const MIN_CONTRAST = 90;
const MAX_CONTRAST = 150;

/** Chuẩn hoá giá trị độ tương phản trong khoảng cho phép. */
function clampContrast(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return DEFAULT_CONTRAST;
  return Math.min(MAX_CONTRAST, Math.max(MIN_CONTRAST, Math.round(num)));
}

/** Áp dụng độ tương phản (%) lên biến CSS của `:root` và đồng bộ giao diện bảng điều khiển. */
function applyContrast(percent) {
  const value = clampContrast(percent);
  const root = document.documentElement;

  // Mức tăng tương phản (0 -> 1 khi kéo từ 100% lên 150%)
  const boost = value > 100 ? (value - 100) / (MAX_CONTRAST - 100) : 0;
  // Mức làm dịu nhẹ (0 -> 1 khi kéo từ 100% xuống 90%)
  const soften = value < 100 ? (100 - value) / (100 - MIN_CONTRAST) : 0;

  root.style.setProperty('--contrast-boost', `${(boost * 100).toFixed(1)}%`);
  root.style.setProperty('--contrast-soften', `${(soften * 100).toFixed(1)}%`);
  root.style.setProperty('--glass-alpha', `${(42 + boost * 52 - soften * 8).toFixed(1)}%`);

  const range = qs('#contrast-range');
  const badge = qs('#contrast-value');
  if (range) range.value = String(value);
  if (badge) badge.textContent = `${value}%`;

  qsa('#contrast-popover .js-contrast-preset').forEach((button) => {
    const active = Number(button.dataset.contrast) === value;
    button.setAttribute('aria-pressed', String(active));
  });

  return value;
}

/** Đóng hoặc mở bảng điều chỉnh độ tương phản. */
function setPopoverOpen(open) {
  const popover = qs('#contrast-popover');
  const trigger = qs('#contrast-toggle');
  if (!popover || !trigger) return;

  popover.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
}

/** Khởi tạo nút và thanh trượt độ tương phản trên header. */
export function initContrastControl() {
  const trigger = qs('#contrast-toggle');
  const popover = qs('#contrast-popover');
  const range = qs('#contrast-range');
  const reset = qs('#contrast-reset');
  if (!trigger || !popover || !range || !reset) return;

  const stored = readRaw(CONTRAST_STORAGE_KEY);
  applyContrast(stored || DEFAULT_CONTRAST);

  const commit = (nextValue) => {
    const applied = applyContrast(nextValue);
    writeRaw(CONTRAST_STORAGE_KEY, String(applied));
  };

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    const palettePopover = qs('#palette-popover');
    const paletteToggle = qs('#palette-toggle');
    if (palettePopover && !palettePopover.hidden) {
      palettePopover.hidden = true;
      paletteToggle?.setAttribute('aria-expanded', 'false');
    }
    setPopoverOpen(popover.hidden);
  });

  range.addEventListener('input', () => commit(range.value));

  reset.addEventListener('click', () => commit(DEFAULT_CONTRAST));

  qsa('#contrast-popover .js-contrast-preset').forEach((button) => {
    button.addEventListener('click', () => commit(button.dataset.contrast));
  });

  document.addEventListener('click', (event) => {
    if (!popover.hidden && !popover.contains(event.target) && !trigger.contains(event.target)) {
      setPopoverOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !popover.hidden) {
      setPopoverOpen(false);
      trigger.focus();
    }
  });
}
