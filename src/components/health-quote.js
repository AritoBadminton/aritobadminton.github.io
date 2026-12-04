/**
 * Hiển thị ngẫu nhiên các câu nói truyền cảm hứng về rèn luyện sức khoẻ (Anh - Việt)
 * tại dòng phụ đề dưới tiêu đề chính trên header.
 */

import { qs } from '../utils/dom.js';

const HEALTH_QUOTES = [
  'Sức khoẻ là tài sản quý giá nhất — Health is the greatest wealth.',
  'Mỗi giọt mồ hôi trên sân là một bước tiến tới phiên bản khoẻ mạnh hơn.',
  'Take care of your body. It’s the only place you have to live.',
  'Cơ thể khoẻ mạnh tạo nên tinh thần minh mẫn — A healthy body nurtures a clear mind.',
  'Đừng đợi có thời gian mới tập, hãy tập để có thêm nhiều thời gian sống khoẻ.',
  'Movement is medicine — Vận động mỗi ngày là liều thuốc tốt nhất.',
  'Không cần phải giỏi ngay từ đầu, chỉ cần bạn không bỏ buổi sân nào.',
  'Sweat today, smile tomorrow — Đổ mồ hôi hôm nay, rạng rỡ ngày mai.',
  'Một giờ trên sân cầu lông bằng cả ngày nạp lại năng lượng tích cực.',
  'Consistency beats intensity — Kiên trì mỗi tuần quan trọng hơn tập nặng một ngày.',
  'Rèn luyện thể thao là đầu tư sinh lời cao nhất cho tương lai.',
  'Stronger every rally — Khoẻ hơn sau từng pha cầu.',
  'Thể lực tốt giúp bạn làm việc bền bỉ và tận hưởng cuộc sống trọn vẹn hơn.',
  'Your only limit is you — Vượt qua sự lười biếng là bạn đã thắng nửa trận đấu.',
];

let lastIndex = -1;

/** Chọn ngẫu nhiên một câu không trùng câu vừa hiển thị. */
function pickNextQuote() {
  let index = Math.floor(Math.random() * HEALTH_QUOTES.length);
  if (HEALTH_QUOTES.length > 1 && index === lastIndex) {
    index = (index + 1) % HEALTH_QUOTES.length;
  }
  lastIndex = index;
  return HEALTH_QUOTES[index];
}

/** Hiển thị câu nói ngẫu nhiên ở `#app-subtitle` và cho phép bấm để đổi câu khác. */
export function initHealthQuote() {
  const subtitle = qs('#app-subtitle');
  if (!subtitle) return;

  const updateQuote = () => {
    const track = document.createElement('span');
    track.className = 'app-header__quote-track';
    track.textContent = pickNextQuote();
    subtitle.replaceChildren(track);
  };

  subtitle.title = 'Bấm để xem câu nói khác về sức khoẻ';
  subtitle.addEventListener('click', updateQuote);
  updateQuote();
}
