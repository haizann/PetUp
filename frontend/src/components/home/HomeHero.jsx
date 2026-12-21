import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

const HERO_SLIDES = [
  {
    image:
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=1800&q=85',
    alt: 'Chú chó tại trung tâm cứu trợ thú cưng PetUp Đà Nẵng',
    position: 'center 30%'
  },
  {
    image:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1800&q=85',
    alt: 'Chú mèo đang chờ mái ấm yêu thương tại PetUp',
    position: 'center 35%'
  },
  {
    image:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1800&q=85',
    alt: 'Những chú chó khỏe mạnh vui chơi cùng nhau sau khi được chăm sóc',
    position: 'center 40%'
  }
];

const AUTO_SLIDE_MS = 3500;

export default function HomeHero({ onNavigate }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, AUTO_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [activeIndex]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section
      className="leopet-hero"
      aria-roledescription="carousel"
      aria-label="Banner trang chủ PetUp"
    >
      {/* 3 ảnh nền chuyển mượt mà */}
      <div className="leopet-hero-slides" aria-hidden="true">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.image}
            className={`leopet-hero-slide ${idx === activeIndex ? 'is-active' : ''}`}
          >
            <img
              src={slide.image}
              alt={slide.alt}
              style={{ objectPosition: slide.position }}
            />
          </div>
        ))}
      </div>

      <div className="leopet-hero-overlay" />

      <div className="home-shell leopet-hero-inner">
        <div className="leopet-hero-copy">
          <span className="leopet-hero-eyebrow">
            PetUp Đà Nẵng · Trung tâm cứu trợ & cửa hàng thú cưng
          </span>
          <h1>
            Chăm sóc các bé<br />
            <em>như chính gia đình bạn.</em>
          </h1>
          <p>
            PetUp tiếp nhận, điều trị thú y và kết nối những chú chó mèo cần mái ấm với các gia đình yêu thương, đồng thời gây quỹ chăm sóc qua cửa hàng sản phẩm thú cưng.
          </p>
          <div className="leopet-hero-actions">
            <button
              type="button"
              className="leopet-btn leopet-btn--teal"
              onClick={() => onNavigate('adoption')}
            >
              Tìm bé nhận nuôi <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="leopet-btn leopet-btn--hero-outline"
              onClick={() => onNavigate('shop')}
            >
              Ghé cửa hàng
            </button>
          </div>
        </div>
      </div>

      {/* Nút chuyển ảnh trái / phải */}
      <button
        type="button"
        className="leopet-hero-nav leopet-hero-nav--prev"
        onClick={handlePrev}
        aria-label="Ảnh trước"
        title="Ảnh trước"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        type="button"
        className="leopet-hero-nav leopet-hero-nav--next"
        onClick={handleNext}
        aria-label="Ảnh tiếp theo"
        title="Ảnh tiếp theo"
      >
        <ChevronRight size={20} />
      </button>

      {/* Thanh chấm chuyển slide */}
      <div className="leopet-hero-dots" role="tablist" aria-label="Chọn ảnh banner">
        {HERO_SLIDES.map((slide, idx) => (
          <button
            key={slide.image}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={`Chuyển sang ảnh ${idx + 1}`}
            className={`leopet-hero-dot ${idx === activeIndex ? 'is-active' : ''}`}
            onClick={() => setActiveIndex(idx)}
          />
        ))}
      </div>
    </section>
  );
}
