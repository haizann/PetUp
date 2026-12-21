import React from 'react';
import HomeHero from '../../components/home/HomeHero';
import AboutSection from '../../components/home/MucGioiThieu';
import AdoptionSection from '../../components/home/MucNhanNuoi';
import ProcessSection from '../../components/home/MucQuyTrinh';
import ShopSection from '../../components/home/MucCuaHang';
import DonationSection from '../../components/home/MucQuyenGop';
import StoriesSection from '../../components/home/MucCauChuyen';
import './trang-chu.css';

export default function TrangChu({
  pets = [],
  petStats,
  posts = [],
  products = [],
  categories = [],
  donations = [],
  loading = false,
  onNavigate,
  onOpenAdoptionModal,
  onOpenApplyAdoption,
  onAddToCart,
  onOpenProductDetail,
  showToast
}) {
  if (loading && !pets.length && !products.length) {
    return (
      <div className="home-loading">
        <div className="home-spinner" />
        PetUp đang tải dữ liệu...
      </div>
    );
  }

  return (
    <div className="petup-home">
      <HomeHero onNavigate={onNavigate} />
      <AdoptionSection
        pets={pets}
        posts={posts}
        onNavigate={onNavigate}
        onOpenAdoptionModal={onOpenAdoptionModal}
        onOpenApplyAdoption={onOpenApplyAdoption}
      />
      <AboutSection
        pets={pets}
        petStats={petStats}
        donations={donations}
        onNavigate={onNavigate}
      />
      <ProcessSection onNavigate={onNavigate} />
      <ShopSection
        products={products}
        categories={categories}
        onNavigate={onNavigate}
        onAddToCart={onAddToCart}
        onOpenProductDetail={onOpenProductDetail}
        showToast={showToast}
      />
      <DonationSection onNavigate={onNavigate} />
      <StoriesSection posts={posts} />
    </div>
  );
}
