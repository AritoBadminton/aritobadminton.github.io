/**
 * Bộ chọn bảng màu pastel cho giao diện, ghi nhớ lựa chọn trên máy người dùng.
 *
 * Gắn thuộc tính `data-palette` lên `<html>` để `base.css` chuyển đổi đồng bộ
 * màu nền, viền, màu nhấn và hậu cảnh kính mờ ở cả chế độ sáng lẫn tối.
 */

import { readRaw, writeRaw } from '../services/storage-service.js';
import { qs, qsa } from '../utils/dom.js';

const PALETTE_STORAGE_KEY = 'arito-badminton-palette';
const DEFAULT_PALETTE = 'lavender';
const VALID_PALETTES = new Set(['lavender', 'mint', 'ocean', 'peach', 'classic']);

/** Áp dụng bảng màu lên `<html>` và đồng bộ trạng thái nút chọn. */
function applyPalette(name) {
  const palette = VALID_PALETTES.has(name) ? name : DEFAULT_PALETTE;
  if (palette === DEFAULT_PALETTE) {
    document.documentElement.removeAttribute('data-palette');
  } else {
    document.documentElement.setAttribute('data-palette', palette);
  }

  qsa('#palette-popover .js-palette-option').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.palette === palette));
  });

  return palette;
}

/** Đóng hoặc mở bảng chọn màu. */
function setPopoverOpen(open) {
  const popover = qs('#palette-popover');
  const trigger = qs('#palette-toggle');
  if (!popover || !trigger) return;

  popover.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
}

/** Khởi tạo nút và popover chọn bảng màu pastel trên header. */
export function initPaletteControl() {
  const trigger = qs('#palette-toggle');
  const popover = qs('#palette-popover');
  if (!trigger || !popover) return;

  const stored = readRaw(PALETTE_STORAGE_KEY);
  applyPalette(stored || DEFAULT_PALETTE);

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    // Đóng popover tương phản nếu đang mở để tránh hai hộp nổi đè nhau.
    const contrastPopover = qs('#contrast-popover');
    const contrastToggle = qs('#contrast-toggle');
    if (contrastPopover && !contrastPopover.hidden) {
      contrastPopover.hidden = true;
      contrastToggle?.setAttribute('aria-expanded', 'false');
    }
    setPopoverOpen(popover.hidden);
  });

  qsa('#palette-popover .js-palette-option').forEach((button) => {
    button.addEventListener('click', () => {
      const selected = applyPalette(button.dataset.palette);
      writeRaw(PALETTE_STORAGE_KEY, selected);
    });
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
