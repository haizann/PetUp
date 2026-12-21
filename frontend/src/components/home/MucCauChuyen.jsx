import React from 'react';
import { Quote } from 'lucide-react';

export default function MucCauChuyen({ posts = [] }) {
  const stories = posts
    .filter((post) => post.thuCung?.trangThai === 'DA_DUOC_NHAN_NUOI')
    .slice(0, 3);
  if (!stories.length) return null;

  return (
    <section className="home-section home-section--soft home-stories">
      <div className="home-shell">
        <div className="home-centered-heading">
          <span className="home-eyebrow">Nhật ký mái ấm</span>
          <h2>Chia sẻ từ những gia đình nhận nuôi</h2>
          <p>Những khoảnh khắc ấm lòng khi các bé tìm thấy mái nhà mới.</p>
        </div>
        <div className="home-story-grid">
          {stories.map((story) => (
            <article className="home-story" key={story.id}>
              <Quote size={20} className="home-story-quote" />
              <p>
                {story.noiDung ||
                  'Một hành trình mới đã bắt đầu. Cảm ơn gia đình đã mở rộng vòng tay đón bé.'}
              </p>
              <strong>{story.tieuDe}</strong>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
