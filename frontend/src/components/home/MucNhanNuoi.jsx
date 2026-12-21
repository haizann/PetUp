import React from 'react';
import { ArrowRight } from 'lucide-react';
import TheThuCung from '../rescue/TheThuCung';

export default function MucNhanNuoi({
  pets = [],
  posts = [],
  onNavigate,
  onOpenAdoptionModal,
  onOpenApplyAdoption
}) {
  const readyPets = pets
    .filter(
      (p) =>
        p.trangThai === 'DANG_CHO_NHAN_NUOI' ||
        posts.some((post) => String(post.thuCungId) === String(p.id))
    )
    .slice(0, 4);

  return (
    <section className="home-section home-section--white" id="thu-cung">
      <div className="home-shell">
        <div className="shelter-strip-heading">
          <div>
            <span className="home-eyebrow">Đang tìm mái ấm</span>
            <h2>Chọn người bạn đồng hành của bạn</h2>
          </div>
          <button
            type="button"
            className="shelter-text-link"
            onClick={() => onNavigate('adoption')}
          >
            Xem tất cả thú cưng <ArrowRight size={16} />
          </button>
        </div>

        {readyPets.length ? (
          <div className="home-pet-grid">
            {readyPets.map((pet) => {
              const matchedPost =
                posts.find(
                  (post) => String(post.thuCungId) === String(pet.id) && post.trangThai !== false
                ) || posts.find((post) => String(post.thuCungId) === String(pet.id));
              const publishDate =
                matchedPost?.ngayDang || pet.ngayDangBai || pet.ngayTao || pet.ngayTiepNhan;
              const coverImage =
                matchedPost?.hinhAnh || matchedPost?.hinhAnhs?.[0] || pet.hinhAnh;

              return (
                <TheThuCung
                  key={pet.id}
                  pet={pet}
                  imageUrl={coverImage}
                  publishedDate={publishDate}
                  onDetails={() => onOpenAdoptionModal?.(pet)}
                  onApply={() => (onOpenApplyAdoption || onOpenAdoptionModal)?.(pet)}
                />
              );
            })}
          </div>
        ) : (
          <div className="home-empty">
            Hiện chưa có bé nào đang tìm chủ. Hãy quay lại sớm nhé!
          </div>
        )}
      </div>
    </section>
  );
}
