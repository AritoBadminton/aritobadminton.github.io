/**
 * Tiện ích sắp xếp chung cho các bảng có tiêu đề gắn `data-sort`.
 *
 * Tự gắn sự kiện click/bàn phím, cập nhật `aria-sort` và mũi tên chỉ hướng
 * (⇅ / ↑ / ↓) để các màn hình dùng chung một hành vi nhất quán.
 */

import { qsa } from './dom.js';

/**
 * Tạo bộ điều khiển sắp xếp cho một bảng.
 *
 * @param {object} options
 * @param {string} options.containerSelector Bộ chọn vùng chứa các `th[data-sort]`
 * @param {string|null} [options.defaultField=null] Cột sắp xếp mặc định ban đầu
 * @param {number} [options.defaultDirection=1] Hướng mặc định (1: tăng, -1: giảm)
 * @param {() => void} options.onChange Hàm vẽ lại bảng khi đổi cột hoặc chiều sắp xếp
 */
export function createTableSort({ containerSelector, defaultField = null, defaultDirection = 1, onChange }) {
  let field = defaultField;
  let direction = defaultDirection;

  /** Cập nhật trạng thái `aria-sort`, class và ký hiệu mũi tên trên các tiêu đề cột. */
  function syncHeaders() {
    qsa(`${containerSelector} th[data-sort]`).forEach((header) => {
      const isActive = header.dataset.sort === field;
      header.classList.toggle('is-sort-active', isActive);
      header.setAttribute('aria-sort', isActive ? (direction === 1 ? 'ascending' : 'descending') : 'none');

      const indicator = header.querySelector('.sort-indicator');
      if (indicator) {
        indicator.textContent = isActive ? (direction === 1 ? '↑' : '↓') : '⇅';
      }
    });
  }

  /** Gắn sự kiện click và Enter/Space cho toàn bộ `th[data-sort]` trong bảng. */
  function bind() {
    qsa(`${containerSelector} th[data-sort]`).forEach((header) => {
      if (!header.querySelector('.sort-indicator')) {
        const indicator = document.createElement('span');
        indicator.className = 'sort-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        header.append(' ', indicator);
      }

      header.setAttribute('tabindex', '0');
      header.setAttribute('role', 'button');

      const toggle = () => {
        const nextField = header.dataset.sort;
        if (field === nextField) {
          direction *= -1;
        } else {
          field = nextField;
          direction = Number(header.dataset.sortDefault) || 1;
        }
        syncHeaders();
        onChange();
      };

      header.addEventListener('click', toggle);
      header.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggle();
        }
      });
    });

    syncHeaders();
  }

  /** Đặt cột và chiều sắp xếp từ bên ngoài (vd. đồng bộ với dropdown lọc). */
  function setSort(nextField, nextDirection = 1) {
    field = nextField;
    direction = nextDirection;
    syncHeaders();
  }

  /** Sắp xếp bản sao danh sách theo comparator của cột đang chọn. */
  function sortRows(rows, comparators) {
    if (!field || !comparators[field]) return [...rows];
    const compare = comparators[field];
    return [...rows].sort((a, b) => compare(a, b) * direction);
  }

  return {
    getField: () => field,
    getDirection: () => direction,
    setSort,
    bind,
    syncHeaders,
    sortRows,
  };
}
