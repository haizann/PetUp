import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Search,
    ShoppingBag,
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    PawPrint,
    Building2,
    CalendarClock,
    CreditCard,
    Landmark,
    Banknote,
    CheckCircle2,
    AlertCircle,
    Eye,
    X,
    Loader2,
    Sparkles,
    Tag
} from 'lucide-react';
import { apiClient } from '../../services/dichVuApi';
import { useRealtimeSync } from '../../services/dongBoThoiGianThuc';
import BankPaymentPanel from '../../components/common/KhungThanhToanNganHang';

const FALLBACK_PRODUCT_IMG = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=400&q=80';
const FALLBACK_PET_IMG = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=400&q=80';
const STORE_ADDRESS = 'Cửa hàng / Trung tâm Cứu trợ PetUp Đà Nẵng (48 Cao Thắng, Hải Châu, Đà Nẵng)';

function getPrimaryImg(duongDanAnh) {
    if (!duongDanAnh) return FALLBACK_PRODUCT_IMG;
    return String(duongDanAnh).split(',')[0].trim() || FALLBACK_PRODUCT_IMG;
}

function getEffectivePrice(product) {
    const base = Number(product?.giaBan) || 0;
    const pct = Number(product?.phanTramGiam) || 0;
    if (product?.giaSauGiam !== undefined && product?.giaSauGiam !== null) {
        return Number(product.giaSauGiam);
    }
    return pct > 0 ? Math.round(base - (base * pct) / 100) : base;
}

export default function TrangMuaKemNhanNuoi({ currentUser, showToast }) {
    const { id: hoSoId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [adoption, setAdoption] = useState(null);
    const [existingOrders, setExistingOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    // Filters & modal
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [detailProduct, setDetailProduct] = useState(null);
    const [detailQty, setDetailQty] = useState(1);

    // Bundle cart & checkout state
    const [bundleCart, setBundleCart] = useState([]);
    const [phuongThucThanhToan, setPhuongThucThanhToan] = useState('VN_PAY');
    const [ghiChu, setGhiChu] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [createdOrder, setCreatedOrder] = useState(null);

    const loadBundleData = useCallback(async ({ silent = false } = {}) => {
        if (!currentUser) return;
        if (!silent) {
            setLoading(true);
            setError('');
        }
        try {
            const [appRes, linkedOrdersRes, prodRes, catRes] = await Promise.all([
                apiClient.getAdoptionById(hoSoId),
                apiClient.getOrdersByAdoption(hoSoId),
                apiClient.getShopProducts({ page: 0, size: 100 }),
                apiClient.getCategories()
            ]);

            if (!appRes.success || !appRes.data) {
                if (!silent) {
                    setError(appRes.message || 'Không tìm thấy đơn đăng ký nhận nuôi hoặc bạn không có quyền truy cập.');
                }
                return;
            }
            setAdoption(appRes.data);

            if (linkedOrdersRes.success && Array.isArray(linkedOrdersRes.data)) {
                setExistingOrders(linkedOrdersRes.data);
            }

            if (prodRes.success) {
                const list = prodRes.data?.content || (Array.isArray(prodRes.data) ? prodRes.data : []);
                setProducts(list);
            }

            if (catRes.success && Array.isArray(catRes.data)) {
                setCategories(catRes.data);
            }
        } catch (err) {
            if (!silent) setError(err.message || 'Lỗi tải dữ liệu mua sản phẩm đi kèm.');
        } finally {
            if (!silent) setLoading(false);
        }
    }, [hoSoId, currentUser?.id]);

    useEffect(() => {
        if (!currentUser) {
            navigate('/login', { replace: true });
            return;
        }
        loadBundleData({ silent: false });
    }, [currentUser?.id, navigate, loadBundleData]);

    useRealtimeSync(['adoptions', 'handovers', 'orders', 'products', 'categories', 'inventory'], () => {
        loadBundleData({ silent: true });
    }, { enabled: Boolean(currentUser) });

    const activeExistingOrder = useMemo(
        () => existingOrders.find((o) => o.trangThai !== 'DA_HUY') || null,
        [existingOrders]
    );

    const filteredProducts = useMemo(() => {
        return products.filter((p) => {
            if (p.trangThai === 'NGUNG_BAN') return false;
            if (selectedCategory !== 'ALL' && String(p.danhMucId) !== String(selectedCategory)) {
                return false;
            }
            if (searchTerm.trim()) {
                const kw = searchTerm.trim().toLowerCase();
                const text = `${p.tenSanPham || ''} ${p.moTa || ''} ${p.thuongHieu || ''}`.toLowerCase();
                if (!text.includes(kw)) return false;
            }
            return true;
        });
    }, [products, selectedCategory, searchTerm]);

    const summary = useMemo(() => {
        let originalTotal = 0;
        let finalTotal = 0;
        let totalQty = 0;
        for (const item of bundleCart) {
            const qty = Number(item.soLuong) || 0;
            const base = Number(item.giaBan) || 0;
            const unit = getEffectivePrice(item);
            originalTotal += base * qty;
            finalTotal += unit * qty;
            totalQty += qty;
        }
        return {
            totalQty,
            originalTotal,
            discountTotal: Math.max(0, originalTotal - finalTotal),
            finalTotal
        };
    }, [bundleCart]);

    const handleAddToBundle = (product, qty = 1) => {
        const stock = Number(product.soLuongTon) || 0;
        if (stock <= 0 || product.trangThai === 'HET_HANG') {
            showToast?.(`Sản phẩm "${product.tenSanPham}" hiện đã hết hàng!`, 'warning');
            return;
        }

        setBundleCart((prev) => {
            const existing = prev.find((i) => String(i.id) === String(product.id));
            if (existing) {
                const nextQty = Math.min(existing.soLuong + qty, stock);
                if (nextQty === existing.soLuong) {
                    showToast?.(`Đã đạt tối đa tồn kho (${stock}) cho "${product.tenSanPham}"`, 'warning');
                    return prev;
                }
                showToast?.(`Đã cập nhật "${product.tenSanPham}" (SL: ${nextQty}) vào giỏ mua kèm`, 'success');
                return prev.map((i) => (String(i.id) === String(product.id) ? { ...i, soLuong: nextQty } : i));
            }
            showToast?.(`Đã thêm "${product.tenSanPham}" vào giỏ mua kèm`, 'success');
            return [...prev, { ...product, soLuong: Math.min(qty, stock) }];
        });
    };

    const handleUpdateQty = (productId, nextQty) => {
        const safeQty = Number(nextQty) || 0;
        if (safeQty <= 0) {
            setBundleCart((prev) => prev.filter((i) => String(i.id) !== String(productId)));
            return;
        }
        setBundleCart((prev) =>
            prev.map((i) => {
                if (String(i.id) !== String(productId)) return i;
                const stock = Number(i.soLuongTon) || 1;
                return { ...i, soLuong: Math.min(safeQty, stock) };
            })
        );
    };

    const handleSubmitBundleOrder = async (e) => {
        e.preventDefault();
        if (submitting) return;
        if (bundleCart.length === 0) {
            showToast?.('Vui lòng chọn ít nhất một sản phẩm để mua kèm thú cưng!', 'warning');
            return;
        }

        const bundlePayload = {
            hoSoNhanNuoiId: hoSoId,
            phuongThucThanhToan,
            ghiChu: ghiChu.trim() || null,
            items: bundleCart.map((item) => ({
                sanPhamId: item.id,
                soLuong: item.soLuong
            }))
        };

        // Thanh toán qua ngân hàng NCB: CHƯA tạo đơn mua kèm cho tới khi khách thanh toán xong
        if (phuongThucThanhToan === 'VN_PAY') {
            showToast?.('Đang chuyển sang cổng thanh toán ngân hàng NCB...', 'info');
            navigate('/thanh-toan/ngan-hang', {
                state: {
                    pendingPayment: {
                        kind: 'BUNDLE',
                        orderPayload: bundlePayload,
                        preview: {
                            tongTien: summary.finalTotal,
                            tongSoSanPham: summary.totalQty,
                            phuongThucNhan: 'NHAN_TAI_CUA_HANG',
                            tenThuCungNhanNuoi: adoption?.tenThuCung || '',
                            hoSoNhanNuoiId: hoSoId,
                            returnPath: `/tai-khoan/don-nhan-nuoi/${hoSoId}/mua-kem`
                        }
                    }
                }
            });
            return;
        }

        setSubmitting(true);
        try {
            const res = await apiClient.createBundleOrder(bundlePayload);

            if (res.success && res.data) {
                setBundleCart([]);
                setCreatedOrder(res.data);
                showToast?.('Đặt đơn mua sản phẩm đi kèm thành công!', 'success');
            } else {
                showToast?.(res.message || 'Không thể tạo đơn mua sản phẩm đi kèm.', 'error');
            }
        } catch (err) {
            showToast?.('Lỗi kết nối: ' + err.message, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const shortCode = (prefix, id) =>
        id ? `${prefix}-${String(id).replace(/-/g, '').substring(0, 6).toUpperCase()}` : `${prefix}---`;

    if (loading) {
        return (
            <div className="min-h-[65vh] flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                <p className="text-sm font-medium">Đang tải gian hàng mua kèm thú cưng...</p>
            </div>
        );
    }

    if (error || !adoption) {
        return (
            <div className="min-h-[65vh] flex items-center justify-center p-6">
                <div className="max-w-lg w-full bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-4 shadow-xs">
                    <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                    <h2 className="text-lg font-extrabold text-slate-900">Không thể truy cập trang mua kèm</h2>
                    <p className="text-xs text-slate-600">{error || 'Hồ sơ nhận nuôi không tồn tại.'}</p>
                    <button
                        type="button"
                        onClick={() => navigate('/tai-khoan/don-nhan-nuoi')}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                    >
                        Quay lại Đơn đăng ký nhận nuôi
                    </button>
                </div>
            </div>
        );
    }

    // Nếu vừa tạo đơn thành công -> hiển thị màn hình xác nhận + VietQR nếu chọn chuyển khoản
    if (createdOrder) {
        return (
            <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-emerald-200 p-6 sm:p-8 shadow-sm space-y-6 text-xs">
                    <div className="text-center space-y-2 border-b border-slate-100 pb-5">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                            <CheckCircle2 className="w-9 h-9" />
                        </div>
                        <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold inline-block">
                            Đơn mua kèm nhận nuôi • Nhận tại cửa hàng
                        </span>
                        <h1 className="text-2xl font-extrabold text-slate-900">
                            Đặt đơn mua kèm cho bé {createdOrder.tenThuCungNhanNuoi || adoption.tenThuCung} thành công!
                        </h1>
                        <p className="text-slate-500 max-w-lg mx-auto">
                            Sản phẩm sẽ được chuẩn bị sẵn để bạn nhận trực tiếp tại cửa hàng PetUp cùng với bé.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                        <div className="space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Mã đơn mua kèm:</span>
                                <strong className="font-mono text-slate-900 text-sm">{shortCode('DH', createdOrder.id)}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Đơn nhận nuôi:</span>
                                <strong className="font-mono text-indigo-700">{shortCode('HS', adoption.id)}</strong>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Thú cưng:</span>
                                <strong className="text-emerald-700">Bé {createdOrder.tenThuCungNhanNuoi || adoption.tenThuCung}</strong>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Hình thức nhận:</span>
                                <strong className="text-teal-700">Nhận tại cửa hàng (0 ₫)</strong>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Thanh toán:</span>
                                <strong className="text-slate-900">
                                    {createdOrder.phuongThucThanhToan === 'CHUYEN_KHOAN'
                                        ? 'Chuyển khoản ngân hàng (VietQR)'
                                        : 'Tiền mặt tại cửa hàng'}
                                </strong>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Tổng thanh toán:</span>
                                <strong className="text-emerald-700 text-sm font-extrabold">
                                    {Number(createdOrder.tongTien || 0).toLocaleString('vi-VN')} ₫
                                </strong>
                            </div>
                        </div>
                    </div>

                    {createdOrder.phuongThucThanhToan === 'CHUYEN_KHOAN' && (
                        <BankPaymentPanel
                            order={createdOrder}
                            onOrderUpdated={(updated) => setCreatedOrder(updated)}
                            showToast={showToast}
                        />
                    )}

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                        {(createdOrder.chiTietDonHangs || []).map((item, idx) => (
                            <div key={item.id || idx} className="p-3.5 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={getPrimaryImg(item.duongDanAnh)}
                                        alt={item.tenSanPham}
                                        className="w-11 h-11 rounded-xl object-cover border border-slate-200"
                                    />
                                    <div>
                                        <p className="font-bold text-slate-900 text-sm">{item.tenSanPham}</p>
                                        <p className="text-slate-500">
                                            SL: <strong>{item.soLuong}</strong> × {Number(item.donGia || 0).toLocaleString('vi-VN')} ₫
                                        </p>
                                    </div>
                                </div>
                                <strong className="text-emerald-700 text-sm font-extrabold">
                                    {Number(item.thanhTien || 0).toLocaleString('vi-VN')} ₫
                                </strong>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => navigate(`/tai-khoan/don-hang/${createdOrder.id}`)}
                            className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 transition"
                        >
                            <Eye className="w-4 h-4" />
                            <span>Xem chi tiết đơn mua kèm</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${adoption.id}`)}
                            className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                        >
                            Về chi tiết đơn nhận nuôi
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Nếu hồ sơ chưa ở trạng thái DA_DUYET hoặc đã có đơn mua kèm chưa hủy
    const isApproved = adoption.trangThai === 'DA_DUYET';
    if (!isApproved || activeExistingOrder) {
        return (
            <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto space-y-5">
                    <button
                        type="button"
                        onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${adoption.id}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Quay lại chi tiết đơn nhận nuôi</span>
                    </button>

                    {activeExistingOrder ? (
                        <div className="bg-white rounded-3xl border border-teal-200 p-6 sm:p-8 shadow-xs space-y-5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                    <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px]">
                                        Đã có đơn mua kèm cho bé {adoption.tenThuCung}
                                    </span>
                                    <h2 className="text-xl font-extrabold text-slate-900 mt-1.5">
                                        Đơn mua kèm {shortCode('DH', activeExistingOrder.id)}
                                    </h2>
                                </div>
                                <strong className="text-lg text-emerald-700 font-extrabold">
                                    {Number(activeExistingOrder.tongTien || 0).toLocaleString('vi-VN')} ₫
                                </strong>
                            </div>

                            <p className="text-slate-600 leading-relaxed">
                                Mỗi đơn đăng ký nhận nuôi đã duyệt được liên kết 1 đơn mua sản phẩm đi kèm đang hoạt động (nhận tại cửa hàng cùng thú cưng). Bạn có thể xem chi tiết hoặc hoàn tất thanh toán ngân hàng bên dưới.
                            </p>

                            {activeExistingOrder.phuongThucThanhToan === 'CHUYEN_KHOAN' && (
                                <BankPaymentPanel
                                    order={activeExistingOrder}
                                    onOrderUpdated={(updated) =>
                                        setExistingOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)))
                                    }
                                    showToast={showToast}
                                />
                            )}

                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={() => navigate(`/tai-khoan/don-hang/${activeExistingOrder.id}`)}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 transition"
                                >
                                    <Eye className="w-4 h-4" />
                                    <span>Xem chi tiết đơn hàng</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-3xl border border-amber-200 p-8 text-center space-y-4">
                            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
                            <h2 className="text-lg font-extrabold text-slate-900">
                                Đơn nhận nuôi hiện không đủ điều kiện mua kèm
                            </h2>
                            <p className="text-xs text-slate-600 max-w-md mx-auto">
                                {adoption.trangThai === 'DA_BAN_GIAO'
                                    ? 'Đơn nhận nuôi này đã hoàn tất bàn giao thú cưng nên không thể tạo đơn mua kèm mới.'
                                    : adoption.trangThai === 'TU_CHOI'
                                        ? 'Đơn nhận nuôi đã bị từ chối nên không thể mua sản phẩm đi kèm.'
                                        : 'Chỉ sau khi Quản lý duyệt đơn đăng ký nhận nuôi, bạn mới có thể mua sản phẩm đi kèm thú cưng.'}
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${adoption.id}`)}
                                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                            >
                                Quay lại hồ sơ nhận nuôi
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50/80 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* TOP NAV & LINKED PET BANNER */}
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => navigate(`/tai-khoan/don-nhan-nuoi/${adoption.id}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Quay lại chi tiết đơn nhận nuôi {shortCode('HS', adoption.id)}</span>
                    </button>

                    <div className="bg-gradient-to-r from-teal-700 to-emerald-700 rounded-3xl p-5 sm:p-6 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <img
                                src={adoption.hinhAnhThuCung || FALLBACK_PET_IMG}
                                alt={adoption.tenThuCung}
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/40 flex-shrink-0 bg-white"
                            />
                            <div className="space-y-1">
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Mua sản phẩm đi kèm nhận nuôi • Mã {shortCode('HS', adoption.id)}</span>
                                </div>
                                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
                                    <PawPrint className="w-5 h-5" />
                                    <span>Chuẩn bị đồ dùng cho bé {adoption.tenThuCung}</span>
                                </h1>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100">
                                    <span>Loài: <strong className="text-white">{adoption.loaiThuCung || 'Thú cưng'}</strong></span>
                                    {adoption.ngayHen && (
                                        <span className="inline-flex items-center gap-1">
                                            <CalendarClock className="w-3.5 h-3.5" />
                                            Lịch hẹn: <strong className="text-white">{String(adoption.ngayHen).replace('T', ' ').substring(0, 16)}</strong>
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl p-3.5 text-xs space-y-1 lg:max-w-xs">
                            <div className="font-bold flex items-center gap-1.5 text-white">
                                <Building2 className="w-4 h-4 text-emerald-200" />
                                <span>Nhận tại cửa hàng</span>
                            </div>
                            <p className="text-emerald-100 leading-relaxed text-[11px]">
                                Nhận trực tiếp sản phẩm cùng thú cưng tại 48 Cao Thắng, Hải Châu, Đà Nẵng.
                            </p>
                        </div>
                    </div>
                </div>

                {/* MAIN 2-COLUMN LAYOUT */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* CỘT TRÁI: DANH SÁCH SẢN PHẨM */}
                    <div className="lg:col-span-8 space-y-4">
                        {/* Thanh tìm kiếm & lọc danh mục */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Tìm thức ăn, sữa tắm, đồ chơi, lồng vận chuyển cho bé..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                                />
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory('ALL')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${selectedCategory === 'ALL'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                >
                                    Tất cả ({products.filter((p) => p.trangThai !== 'NGUNG_BAN').length})
                                </button>
                                {categories.map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${String(selectedCategory) === String(cat.id)
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                    >
                                        {cat.tenDanhMuc}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Lưới sản phẩm */}
                        {filteredProducts.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
                                Không tìm thấy sản phẩm phù hợp với từ khóa/danh mục đã chọn.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                                {filteredProducts.map((product) => {
                                    const base = Number(product.giaBan) || 0;
                                    const pct = Number(product.phanTramGiam) || 0;
                                    const unitPrice = getEffectivePrice(product);
                                    const stock = Number(product.soLuongTon) || 0;
                                    const outOfStock = stock <= 0 || product.trangThai === 'HET_HANG';
                                    const inCartItem = bundleCart.find((i) => String(i.id) === String(product.id));

                                    return (
                                        <div
                                            key={product.id}
                                            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:border-emerald-300 transition flex flex-col"
                                        >
                                            <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                                                <img
                                                    src={getPrimaryImg(product.duongDanAnh)}
                                                    alt={product.tenSanPham}
                                                    className="w-full h-full object-cover"
                                                />
                                                {pct > 0 && (
                                                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold inline-flex items-center gap-0.5 shadow-xs">
                                                        <Tag className="w-3 h-3" /> -{pct}%
                                                    </span>
                                                )}
                                                {outOfStock && (
                                                    <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                                                        <span className="px-3 py-1 rounded-full bg-white text-slate-800 text-xs font-bold">
                                                            Hết hàng
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                                                        <span className="truncate">{product.tenDanhMuc || 'Sản phẩm'}</span>
                                                        <span className="font-semibold text-slate-500">Kho: {stock}</span>
                                                    </div>
                                                    <h3 className="font-bold text-slate-900 text-sm line-clamp-2 min-h-[40px]">
                                                        {product.tenSanPham}
                                                    </h3>
                                                    <div className="mt-1.5 flex items-baseline gap-2">
                                                        <span className="text-base font-extrabold text-emerald-700">
                                                            {unitPrice.toLocaleString('vi-VN')} ₫
                                                        </span>
                                                        {pct > 0 && (
                                                            <span className="text-xs text-slate-400 line-through">
                                                                {base.toLocaleString('vi-VN')} ₫
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setDetailProduct(product);
                                                            setDetailQty(1);
                                                        }}
                                                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
                                                        title="Xem chi tiết sản phẩm"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={outOfStock}
                                                        onClick={() => handleAddToBundle(product, 1)}
                                                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${outOfStock
                                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                                            : inCartItem
                                                                ? 'bg-teal-600 hover:bg-teal-700 text-white'
                                                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                                            }`}
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                        <span>{inCartItem ? `Đã chọn (${inCartItem.soLuong})` : 'Thêm mua kèm'}</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* CỘT PHẢI: GIỎ MUA KÈM & XÁC NHẬN ĐƠN */}
                    <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs lg:sticky lg:top-24 space-y-4 text-xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                <ShoppingCart className="w-5 h-5 text-emerald-600" />
                                <span>Giỏ mua kèm ({summary.totalQty})</span>
                            </h2>
                            {bundleCart.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setBundleCart([])}
                                    className="text-[11px] font-semibold text-rose-600 hover:underline"
                                >
                                    Xóa hết
                                </button>
                            )}
                        </div>

                        {bundleCart.length === 0 ? (
                            <div className="py-8 text-center space-y-2 text-slate-400">
                                <ShoppingBag className="w-10 h-10 mx-auto opacity-40" />
                                <p className="text-xs font-medium text-slate-500">
                                    Chưa chọn sản phẩm nào cho bé {adoption.tenThuCung}
                                </p>
                                <p className="text-[11px]">Hãy chọn các vật dụng cần thiết bên trái để thêm vào đơn mua kèm.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
                                {bundleCart.map((item) => {
                                    const unit = getEffectivePrice(item);
                                    return (
                                        <div key={item.id} className="py-2.5 flex items-center justify-between gap-2.5">
                                            <img
                                                src={getPrimaryImg(item.duongDanAnh)}
                                                alt={item.tenSanPham}
                                                className="w-11 h-11 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="font-bold text-slate-800 truncate">{item.tenSanPham}</p>
                                                <p className="text-[11px] text-emerald-700 font-semibold">
                                                    {unit.toLocaleString('vi-VN')} ₫
                                                </p>
                                                <div className="mt-1 inline-flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateQty(item.id, item.soLuong - 1)}
                                                        className="w-6 h-6 rounded-md bg-white hover:bg-slate-200 flex items-center justify-center text-slate-700"
                                                    >
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <span className="w-7 text-center font-bold text-slate-900">{item.soLuong}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateQty(item.id, item.soLuong + 1)}
                                                        className="w-6 h-6 rounded-md bg-white hover:bg-slate-200 flex items-center justify-center text-slate-700"
                                                    >
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateQty(item.id, 0)}
                                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                                                title="Xóa sản phẩm"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <form onSubmit={handleSubmitBundleOrder} className="space-y-4 pt-3 border-t border-slate-200">
                            {/* Hình thức nhận cố định */}
                            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-teal-900">
                                    <Building2 className="w-4 h-4 text-teal-600" />
                                    <span>Nhận tại cửa hàng cùng bé {adoption.tenThuCung}</span>
                                </div>
                                <p className="text-[11px] text-teal-800">{STORE_ADDRESS}</p>
                            </div>

                            {/* Phương thức thanh toán */}
                            <div className="space-y-2">
                                <label className="font-bold text-slate-800 flex items-center gap-1.5">
                                    <CreditCard className="w-4 h-4 text-emerald-600" />
                                    <span>Phương thức thanh toán</span>
                                </label>

                                <label className={`p-3 rounded-xl border-2 cursor-pointer flex items-start gap-2.5 transition ${phuongThucThanhToan === 'VN_PAY'
                                    ? 'border-blue-600 bg-blue-50/50'
                                    : 'border-slate-200 hover:border-slate-300'
                                    }`}>
                                    <input
                                        type="radio"
                                        name="bundlePay"
                                        checked={phuongThucThanhToan === 'VN_PAY'}
                                        onChange={() => setPhuongThucThanhToan('VN_PAY')}
                                        className="mt-0.5 accent-blue-600"
                                    />
                                    <div>
                                        <strong className="text-slate-900 flex items-center gap-1.5">
                                            <Landmark className="w-3.5 h-3.5 text-blue-600" />
                                            Thanh toán ngân hàng NCB
                                        </strong>
                                        <span className="text-[11px] text-slate-500 block">
                                            Thanh toán trực tuyến an toàn bằng thẻ nội địa NCB
                                        </span>
                                    </div>
                                </label>

                                <label className={`p-3 rounded-xl border-2 cursor-pointer flex items-start gap-2.5 transition ${phuongThucThanhToan === 'TIEN_MAT'
                                    ? 'border-emerald-600 bg-emerald-50/50'
                                    : 'border-slate-200 hover:border-slate-300'
                                    }`}>
                                    <input
                                        type="radio"
                                        name="bundlePay"
                                        checked={phuongThucThanhToan === 'TIEN_MAT'}
                                        onChange={() => setPhuongThucThanhToan('TIEN_MAT')}
                                        className="mt-0.5 accent-emerald-600"
                                    />
                                    <div>
                                        <strong className="text-slate-900 flex items-center gap-1.5">
                                            <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                                            Tiền mặt tại cửa hàng
                                        </strong>
                                        <span className="text-[11px] text-slate-500 block">
                                            Thanh toán trực tiếp khi đến đón thú cưng
                                        </span>
                                    </div>
                                </label>
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Ghi chú</label>
                                <textarea
                                    rows="2"
                                    value={ghiChu}
                                    onChange={(e) => setGhiChu(e.target.value)}
                                    placeholder="Lời nhắn cho nhân viên cửa hàng..."
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="space-y-1.5 pt-2 border-t border-slate-100 text-slate-600">
                                <div className="flex justify-between">
                                    <span>Tạm tính:</span>
                                    <strong className="text-slate-800">{summary.originalTotal.toLocaleString('vi-VN')} ₫</strong>
                                </div>
                                {summary.discountTotal > 0 && (
                                    <div className="flex justify-between text-rose-600 font-semibold">
                                        <span>Giảm giá:</span>
                                        <span>-{summary.discountTotal.toLocaleString('vi-VN')} ₫</span>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span>Phí vận chuyển:</span>
                                    <strong className="text-teal-700">Miễn phí</strong>
                                </div>
                                <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                                    <span>Tổng tiền:</span>
                                    <span className="text-xl text-emerald-700">
                                        {summary.finalTotal.toLocaleString('vi-VN')} ₫
                                    </span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting || bundleCart.length === 0}
                                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Đang tạo đơn mua kèm...</span>
                                    </>
                                ) : (
                                    <span>Xác nhận đơn mua kèm</span>
                                )}
                            </button>
                        </form>
                    </aside>
                </div>
            </div>

            {/* MODAL CHI TIẾT SẢN PHẨM */}
            {detailProduct && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-4 relative">
                        <button
                            type="button"
                            onClick={() => setDetailProduct(null)}
                            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                            <img
                                src={getPrimaryImg(detailProduct.duongDanAnh)}
                                alt={detailProduct.tenSanPham}
                                className="w-full aspect-square rounded-2xl object-cover border border-slate-200"
                            />
                            <div className="space-y-2.5 text-xs">
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                                    {detailProduct.tenDanhMuc || 'Sản phẩm PetUp'}
                                </span>
                                <h3 className="text-lg font-extrabold text-slate-900">{detailProduct.tenSanPham}</h3>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-xl font-extrabold text-emerald-700">
                                        {getEffectivePrice(detailProduct).toLocaleString('vi-VN')} ₫
                                    </span>
                                    {Number(detailProduct.phanTramGiam) > 0 && (
                                        <span className="text-slate-400 line-through">
                                            {Number(detailProduct.giaBan || 0).toLocaleString('vi-VN')} ₫
                                        </span>
                                    )}
                                </div>
                                <p className="text-slate-600 leading-relaxed">
                                    {detailProduct.moTa || 'Sản phẩm chính hãng dành cho thú cưng tại hệ thống PetUp.'}
                                </p>
                                <p className="text-slate-500">
                                    Tồn kho hiện tại: <strong className="text-slate-800">{detailProduct.soLuongTon || 0}</strong> {detailProduct.donViTinh || 'sản phẩm'}
                                </p>

                                <div className="flex items-center gap-2 pt-2">
                                    <div className="inline-flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                                        <button
                                            type="button"
                                            onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                                            className="w-7 h-7 rounded-lg bg-white flex items-center justify-center"
                                        >
                                            <Minus className="w-3.5 h-3.5" />
                                        </button>
                                        <span className="w-8 text-center font-bold">{detailQty}</span>
                                        <button
                                            type="button"
                                            onClick={() => setDetailQty((q) => Math.min(Number(detailProduct.soLuongTon) || 1, q + 1))}
                                            className="w-7 h-7 rounded-lg bg-white flex items-center justify-center"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={(Number(detailProduct.soLuongTon) || 0) <= 0}
                                        onClick={() => {
                                            handleAddToBundle(detailProduct, detailQty);
                                            setDetailProduct(null);
                                        }}
                                        className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:bg-slate-200 disabled:text-slate-400 transition"
                                    >
                                        Thêm vào giỏ mua kèm
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

