import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, ShoppingCart, Trash2, X, ArrowRight } from 'lucide-react';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  currentUser,
  onOpenAuth,
  showToast
}) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const items = cart?.chiTietGioHangs || [];
  const totalAmount = items.reduce(
    (sum, item) => sum + (Number(item.thanhTien) || Number(item.giaSauGiam ?? item.giaBan ?? 0) * Number(item.soLuong || 1)),
    0
  );

  const handleStartCheckout = () => {
    if (!currentUser) {
      showToast('Vui lòng đăng nhập để tiến hành đặt hàng', 'info');
      onClose();
      onOpenAuth('login');
      return;
    }
    if (items.length === 0) {
      showToast('Giỏ hàng của bạn đang trống!', 'warning');
      return;
    }
    onClose();
    navigate('/thanh-toan');
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-container" onClick={e => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title">
            <span className="drawer-icon"><ShoppingCart size={19} /></span>
            <h3>Giỏ Hàng Của Bạn</h3>
          </div>
          <button className="drawer-close-btn" onClick={onClose} aria-label="Đóng">
            <X size={19} strokeWidth={2} />
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="empty-cart-view">
              <div className="empty-cart-icon"><ShoppingBag size={40} /></div>
              <h4>Giỏ hàng đang trống</h4>
              <p>Hãy khám phá các sản phẩm thức ăn, phụ kiện để ủng hộ trạm cứu trợ PetUp!</p>
            </div>
          ) : (
            <div className="cart-items-list">
              {items.map(item => {
                const unitPrice = Number(item.giaSauGiam ?? item.giaBan ?? 0);
                const maxStock = item.soLuongTon !== undefined && item.soLuongTon !== null ? Number(item.soLuongTon) : 9999;
                return (
                  <div key={item.id} className="cart-item-card">
                    <img
                      src={item.duongDanAnh || 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=200&q=80'}
                      alt={item.tenSanPham}
                      className="cart-item-thumb"
                    />
                    <div className="cart-item-info">
                      <div className="cart-item-name">{item.tenSanPham}</div>
                      <div className="cart-item-price">
                        {unitPrice.toLocaleString('vi-VN')} ₫
                      </div>
                      <div className="cart-item-qty-row">
                        <div className="qty-control">
                          <button
                            className="qty-btn"
                            onClick={() => onUpdateQuantity(item.id, Math.max(1, item.soLuong - 1))}
                          >
                            -
                          </button>
                          <span className="qty-val">{item.soLuong}</span>
                          <button
                            className="qty-btn"
                            disabled={item.soLuong >= maxStock}
                            onClick={() => onUpdateQuantity(item.id, Math.min(maxStock, item.soLuong + 1))}
                          >
                            +
                          </button>
                        </div>
                        <button
                          className="cart-remove-btn"
                          onClick={() => onRemoveItem(item.id)}
                          title="Xóa sản phẩm"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="drawer-footer">
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div className="cart-total-row">
              <span>Tổng cộng:</span>
              <span className="cart-total-val">{(totalAmount || 0).toLocaleString('vi-VN')} ₫</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, fontWeight: 700 }}
                onClick={() => {
                  onClose();
                  navigate('/gio-hang');
                }}
              >
                Xem Giỏ Hàng
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                disabled={items.length === 0}
                onClick={handleStartCheckout}
              >
                <span>Thanh Toán ({items.length})</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
