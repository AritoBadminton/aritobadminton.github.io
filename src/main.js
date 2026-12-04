/**
 * Điểm khởi động ứng dụng.
 *
 * Nhiệm vụ: gắn các thành phần giao diện, tải dữ liệu chung, rồi vẽ lần đầu.
 * Mọi nghiệp vụ nằm ở services/, mọi thao tác DOM nằm ở components/.
 */

import { initBadmintonMascot } from './components/badminton-mascot.js';
import { initCategoryView, renderCategoryGrid } from './components/category-view.js';
import { initContrastControl } from './components/contrast-control.js';
import { initDashboardView, renderDashboard } from './components/dashboard-view.js';
import { initHealthQuote } from './components/health-quote.js';
import { initLedgerView, renderLedger, renderLedgerFilters } from './components/ledger-view.js';
import { applyAuthState, initLoginModal, restoreAuthState } from './components/login-modal.js';
import { initMembersView, renderMembers } from './components/members-view.js';
import { initMonthsView, renderMonthPicker, renderMonths } from './components/months-view.js';
import { initPaletteControl } from './components/palette-control.js';
import { initPointerEffects } from './components/pointer-effects.js';
import { renderPresenceBadge } from './components/presence-badge.js';
import { initReportsView, renderReports } from './components/reports-view.js';
import { initScrollTop } from './components/scroll-top.js';
import { initTabNav } from './components/tab-nav.js';
import { initThemeToggle } from './components/theme-toggle.js';
import { isFirebaseMode, loadFirebase } from './services/data-source.js';
import { fetchClubData } from './services/data-service.js';
import { startPresenceTracking } from './services/presence-service.js';
import { buildDerivedState } from './services/sync-service.js';
import { registerRenderer, requestRender } from './state/render-bus.js';
import { store } from './state/store.js';
import { escapeHtml, qs, setVisible } from './utils/dom.js';

/** Vẽ lại các ô lọc rồi vẽ lại bảng tương ứng. */
function renderLedgerWithFilters() {
  renderLedgerFilters();
  renderLedger();
}

/** Vẽ lại ô chọn tháng rồi vẽ lại bảng tháng. */
function renderMonthsWithPicker() {
  renderMonthPicker();
  renderMonths();
}

/** Đăng ký các hàm vẽ để service có thể yêu cầu vẽ lại mà không cần import view. */
function registerRenderers() {
  registerRenderer('dashboard', renderDashboard);
  registerRenderer('ledger', renderLedgerWithFilters);
  registerRenderer('members', renderMembers);
  registerRenderer('months', renderMonthsWithPicker);
  registerRenderer('categories', renderCategoryGrid);
  registerRenderer('reports', renderReports);
  registerRenderer('presence', renderPresenceBadge);
}

/** Hiện thông báo khi không tải được dữ liệu. */
function showLoadError(error) {
  qs('#loading-state').innerHTML = isFirebaseMode()
    ? 'Không kết nối được Firebase.<br>' +
      `<span class="text-muted">${escapeHtml(String(error?.message ?? error))}</span>`
    : 'Không tải được <code>data.json</code>.<br>' +
      '<span class="text-muted">Nếu bạn mở file trực tiếp từ máy, hãy mở qua GitHub Pages ' +
      'hoặc chạy một máy chủ cục bộ.</span>';
}

/** Hiện dữ liệu lần đầu và tắt màn hình chờ. */
function finishFirstPaint() {
  setVisible(qs('#loading-state'), false);
  if (!qs('.tab-panel.is-active')) qs('#panel-dashboard').classList.add('is-active');
}

/** Báo khi mất kết nối tới Firebase. */
function showSyncError(message) {
  qs('#sync-error').textContent = message;
  setVisible(qs('#sync-error'), true, 'flex');
}

/** Chế độ Firebase: nghe dữ liệu và trạng thái đăng nhập theo thời gian thực. */
async function startFirebaseMode() {
  document.body.classList.add('is-live');
  const firebase = await loadFirebase();
  startPresenceTracking();

  firebase.watchAuth((state) => {
    store.isAdmin = Boolean(state?.isAdmin);
    store.authEmail = state?.email ?? '';
    applyAuthState();
  });

  firebase.watchClubData((data) => {
    setVisible(qs('#sync-error'), false);
    store.data = data;
    buildDerivedState();

    if (!data.months.length && !store.transactions.length) {
      qs('#loading-state').innerHTML =
        'Firestore chưa có dữ liệu.<br><span class="text-muted">Đăng nhập rồi ' +
        'nhập liệu để bắt đầu.</span>';
      setVisible(qs('#loading-state'), true);
      return;
    }

    finishFirstPaint();
    requestRender();
  }, showSyncError);
}

/** Chế độ data.json: tải một lần rồi vẽ. */
async function startStaticMode() {
  store.data = await fetchClubData();
  buildDerivedState();
  restoreAuthState();
  finishFirstPaint();
  requestRender();
}

/** Gắn phím tắt Ctrl+F (hoặc Cmd+F) để trỏ thẳng vào ô tìm kiếm của tab đang mở. */
function initSearchHotkey() {
  window.addEventListener(
    'keydown',
    (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.code !== 'KeyF' && event.key.toLowerCase() !== 'f') return;

      const searchInput = qs('.tab-panel.is-active input[type="search"]');
      if (!searchInput || searchInput.offsetParent === null) return;

      event.preventDefault();
      event.stopPropagation();
      searchInput.focus();
      searchInput.select();
    },
    { capture: true },
  );
}

/** Khởi động ứng dụng. */
async function bootstrap() {
  initThemeToggle();
  initPaletteControl();
  initContrastControl();
  initTabNav();
  initDashboardView();
  initLoginModal();
  initLedgerView();
  initMembersView();
  initMonthsView();
  initReportsView();
  initCategoryView();
  initHealthQuote();
  initBadmintonMascot();
  initPointerEffects();
  initScrollTop();
  initSearchHotkey();
  registerRenderers();

  try {
    if (isFirebaseMode()) await startFirebaseMode();
    else await startStaticMode();
  } catch (error) {
    showLoadError(error);
  }
}

bootstrap();
