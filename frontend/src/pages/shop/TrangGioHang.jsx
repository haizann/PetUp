import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=400&q=80';

function getPrimaryImg(duongDanAnh) {
  if (!duongDanAnh) return FALLBACK_IMAGE;
  return String(duongDanAnh).split(',')[0].trim() || FALLBACK_IMAGE;
}

export default function TrangGioHang({
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  currentUser,
  onOpenAuth,
  showToast
}) {
  const navigate = useNavigate();
  const items = cart?.chiTietGioHangs || [];

  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmRemoveItem, setConfirmRemoveItem] = useState(null);

  // Mặc định chọn tất cả sản phẩm còn hàng trong giỏ
  useEffect(() => {
    const validIds = items
      .filter(it => {
        const stock = it.soLuongTon !== undefined ? Number(it.soLuongTon) : 999;
        return stock > 0 && it.trangThaiSanPham !== 'NGUNG_BAN' && it.trangThaiSanPham !== 'HET_HANG';
      })
      .map(it => it.id);
    setSelectedIds(prev => {
      if (prev.length === 0 && validIds.length > 0) return validIds;
      return prev.filter(id => validIds.includes(id));
    });
  }, [items]);

  const toggleSelectItem = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const validIds = items
      .filter(it => {
        const stock = it.soLuongTon !== undefined ? Number(it.soLuongTon) : 999;
        return stock > 0 && it.trangThaiSanPham !== 'NGUNG_BAN';
      })
      .map(it => it.id);

    if (selectedIds.length === validIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(validIds);
    }
  };

  const handleQtyChange = async (item, nextQty) => {
    if (nextQty < 1) {
      setConfirmRemoveItem(item);
      return;
    }
    const maxStock = item.soLuongTon !== undefined ? Number(item.soLuongTon) : 999;
    if (nextQty > maxStock) {
      showToast?.(`Sản phẩm "${item.tenSanPham}" chỉ còn tối đa ${maxStock} sản phẩm trong kho!`, 'warning');
      return;
    }
    await onUpdateQuantity(item.id, nextQty);
  };

  // Tính tổng tiền các sản phẩm được chọn thanh toán
  const summary = useMemo(() => {
    const chosenItems = items.filter(it => selectedIds.includes(it.id));
    let originalTotal = 0;
    let finalTotal = 0;
    let totalQty = 0;

    for (const it of chosenItems) {
      const qty = Number(it.soLuong) || 0;
      const basePrice = Number(it.giaBan) || 0;
      const pct = Number(it.phanTramGiam) || 0;
      const unitAfterDiscount =
        it.giaSauGiam !== undefined && it.giaSauGiam !== null
          ? Number(it.giaSauGiam)
          : Math.round(basePrice - (basePrice * pct) / 100);

      originalTotal += basePrice * qty;
      finalTotal += unitAfterDiscount * qty;
      totalQty += qty;
    }

    return {
      chosenItems,
      totalQty,
      originalTotal,
      discountAmount: Math.max(0, originalTotal - finalTotal),
      finalTotal
    };
  }, [items, selectedIds]);

  const handleProceedToCheckout = () => {
    if (!currentUser) {
      showToast?.('Vui lòng đăng nhập tài khoản để tiến hành đặt hàng!', 'info');
      onOpenAuth?.('login');
      return;
    }
    if (summary.chosenItems.length === 0) {
      showToast?.('Vui lòng chọn ít nhất một sản phẩm trong giỏ hàng để đặt mua!', 'warning');
      return;
    }

    // Kiểm tra tồn kho của các mục đã chọn trước khi chuyển sang trang Đặt hàng
    for (const it of summary.chosenItems) {
      const maxStock = it.soLuongTon !== undefined ? Number(it.soLuongTon) : 999;
      if (maxStock <= 0 || it.trangThaiSanPham === 'HET_HANG' || it.trangThaiSanPham === 'NGUNG_BAN') {
        showToast?.(`Sản phẩm "${it.tenSanPham}" hiện đã hết hàng hoặc ngừng kinh doanh. Vui lòng bỏ chọn!`, 'error');
        return;
      }
      if (Number(it.soLuong) > maxStock) {
        showToast?.(`Sản phẩm "${it.tenSanPham}" vượt quá số lượng tồn kho hiện có (${maxStock})!`, 'error');
        return;
      }
    }

    navigate('/thanh-toan', {
      state: { selectedCartItemIds: selectedIds }
    });
  };

  return (
    <div className="min-h-[75vh] bg-slate-50/70 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate('/cua-hang')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Tiếp tục mua sắm tại Cửa hàng</span>
            </button>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Giỏ Hàng Của Bạn ({items.length} sản phẩm)
            </h1>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Làm trống giỏ hàng</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center space-y-4 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-800">Giỏ hàng trống</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Chưa có sản phẩm nào trong giỏ hàng của bạn.
            </p>
            <button
              type="button"
              onClick={() => navigate('/cua-hang')}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Mua sắm ngay</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Danh sách sản phẩm trong giỏ */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={items.length > 0 && selectedIds.length === items.length}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>Chọn tất cả ({items.length} sản phẩm)</span>
                </label>
                <span className="text-slate-500">Đã chọn {selectedIds.length} mặt hàng</span>
              </div>

              <div className="divide-y divide-slate-100">
                {items.map((item) => {
                  const basePrice = Number(item.giaBan) || 0;
                  const pct = Number(item.phanTramGiam) || 0;
                  const unitPrice =
                    item.giaSauGiam !== undefined && item.giaSauGiam !== null
                      ? Number(item.giaSauGiam)
                      : Math.round(basePrice - (basePrice * pct) / 100);
                  const lineTotal = unitPrice * (Number(item.soLuong) || 1);
                  const maxStock = item.soLuongTon !== undefined ? Number(item.soLuongTon) : 999;
                  const isOut = maxStock <= 0 || item.trangThaiSanPham === 'HET_HANG' || item.trangThaiSanPham === 'NGUNG_BAN';

                  return (
                    <div
                      key={item.id}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${isOut ? 'bg-slate-50 opacity-75' : 'hover:bg-slate-50/60'
                        }`}
                    >
                      <div className="flex items-start sm:items-center gap-3.5">
                        <input
                          type="checkbox"
                          disabled={isOut}
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleSelectItem(item.id)}
                          className="w-4 h-4 accent-emerald-600 rounded mt-2 sm:mt-0 flex-shrink-0"
                        />
                        <img
                          src={getPrimaryImg(item.duongDanAnh)}
                          alt={item.tenSanPham}
                          onClick={() => item.sanPhamId && navigate(`/san-pham/${item.sanPhamId}`)}
                          className="w-20 h-20 rounded-xl object-cover border border-slate-200 cursor-pointer flex-shrink-0"
                        />
                        <div className="space-y-1">
                          <h3
                            onClick={() => item.sanPhamId && navigate(`/san-pham/${item.sanPhamId}`)}
                            className="font-bold text-slate-900 text-sm hover:text-emerald-700 cursor-pointer"
                          >
                            {item.tenSanPham}
                          </h3>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <strong className="text-emerald-700 text-sm">
                              {unitPrice.toLocaleString('vi-VN')} ₫
                            </strong>
                            {pct > 0 && (
                              <>
                                <del className="text-slate-400">{basePrice.toLocaleString('vi-VN')} ₫</del>
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                  -{pct}%
                                </span>
                              </>
                            )}
                          </div>

                          <div className="text-[11px] text-slate-500">
                            {isOut ? (
                              <span className="text-rose-600 font-bold inline-flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Hết hàng
                              </span>
                            ) : (
                              <span>
                                Còn <strong className="text-slate-700">{maxStock} {item.donViTinh || 'sản phẩm'}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                        <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item, Number(item.soLuong) - 1)}
                            className="p-2 text-slate-600 hover:text-emerald-700 transition"
                            title="Giảm số lượng"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 font-extrabold text-xs text-slate-900">
                            {item.soLuong}
                          </span>
                          <button
                            type="button"
                            disabled={isOut || Number(item.soLuong) >= maxStock}
                            onClick={() => handleQtyChange(item, Number(item.soLuong) + 1)}
                            className="p-2 text-slate-600 hover:text-emerald-700 disabled:opacity-40 transition"
                            title="Tăng số lượng"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[95px]">
                          <span className="text-[10px] text-slate-400 block">Thành tiền:</span>
                          <strong className="text-sm font-extrabold text-slate-900">
                            {lineTotal.toLocaleString('vi-VN')} ₫
                          </strong>
                        </div>

                        <button
                          type="button"
                          onClick={() => setConfirmRemoveItem(item)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Xóa sản phẩm khỏi giỏ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tóm tắt giỏ hàng & Tiến hành đặt hàng */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4 lg:sticky lg:top-24">
              <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                Tóm tắt đơn hàng
              </h2>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Số lượng đã chọn:</span>
                  <strong className="text-slate-900">{summary.totalQty} sản phẩm</strong>
                </div>
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <strong className="text-slate-800">{summary.originalTotal.toLocaleString('vi-VN')} ₫</strong>
                </div>
                {summary.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-600 font-semibold">
                    <span>Giảm giá:</span>
                    <span>-{summary.discountAmount.toLocaleString('vi-VN')} ₫</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Phí vận chuyển:</span>
                  <strong className="text-emerald-700">Miễn phí</strong>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                  <span>Tổng thanh toán:</span>
                  <span className="text-xl text-emerald-700">
                    {summary.finalTotal.toLocaleString('vi-VN')} ₫
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={summary.chosenItems.length === 0}
                onClick={handleProceedToCheckout}
                className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <span>Tiến hành đặt hàng</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </aside>
          </div>
        )}
      </div>

      {/* Modal xác nhận xóa sản phẩm khỏi giỏ */}
      {confirmRemoveItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmRemoveItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900">Xóa sản phẩm khỏi giỏ hàng</h3>
            <p className="text-slate-600 leading-relaxed">
              Bạn có chắc chắn muốn xóa sản phẩm <strong>"{confirmRemoveItem.tenSanPham}"</strong> khỏi giỏ hàng không?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRemoveItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmRemoveItem.id;
                  setConfirmRemoveItem(null);
                  await onRemoveItem(id);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
