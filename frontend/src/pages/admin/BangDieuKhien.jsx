import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import { useAuth } from '../../contexts/XacThucContext';
import {
  PawPrint,
  Heart,
  Package,
  ShoppingCart,
  DollarSign,
  Clock,
  CheckCircle2,
  Stethoscope,
  ArrowUpRight,
  BarChart3
} from 'lucide-react';
import {
  StatCard,
  StatusBadge,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

const ADOPTION_SERIES = [
  { month: 'T6', dogs: 4, cats: 6, total: 10 },
  { month: 'T7', dogs: 6, cats: 8, total: 14 },
  { month: 'T8', dogs: 5, cats: 9, total: 14 },
  { month: 'T9', dogs: 7, cats: 11, total: 18 },
  { month: 'T10', dogs: 9, cats: 13, total: 22 },
  { month: 'T11', dogs: 8, cats: 12, total: 20 }
];

const FINANCE_SERIES = [
  { month: 'T6', rev: 18, don: 12 },
  { month: 'T7', rev: 24, don: 15 },
  { month: 'T8', rev: 22, don: 20 },
  { month: 'T9', rev: 31, don: 28 },
  { month: 'T10', rev: 38, don: 35 },
  { month: 'T11', rev: 34, don: 30 }
];

export default function BangDieuKhien() {
  const { currentUser } = useAuth();
  const {
    pets,
    orders,
    products,
    donations
  } = useAdminData();
  const navigate = useNavigate();

  // 1. Thống kê thú cưng (giữ nguyên toàn bộ dữ liệu thực)
  const totalPets = pets.length;
  const caringPets = pets.filter(
    (p) =>
      p.trangThai === 'DANG_CHAM_SOC' ||
      p.trangThai === 'DANG_DIEU_TRI' ||
      p.trangThai === 'CHO_KHAM'
  ).length;
  const readyPets = pets.filter(
    (p) =>
      p.trangThai === 'DANG_CHO_NHAN_NUOI' ||
      p.trangThai === 'SAN_SANG_NHAN_NUOI'
  ).length;
  const adoptedPets = pets.filter(
    (p) =>
      p.trangThai === 'DA_DUOC_NHAN_NUOI' ||
      p.trangThai === 'DA_NHAN_NUOI'
  ).length;

  // 2. Thống kê kinh doanh & tài chính
  const totalProducts = products.length;
  const totalOrders = orders.length;
  const validOrders = orders.filter((o) => o.trangThai !== 'DA_HUY');
  const totalRevenue = validOrders.reduce((sum, o) => sum + (o.tongTien || 0), 0);
  const confirmedDonations = donations.filter((d) => d.trangThai === 'DA_XAC_NHAN');
  const totalDonations = confirmedDonations.reduce((sum, d) => sum + (d.soTien || 0), 0);

  // 3. Danh sách gần đây
  const recentOrders = [...orders].slice(0, 5);
  const recentPets = [...pets].slice(0, 4);

  const adoptionRate = totalPets > 0 ? Math.round((adoptedPets / totalPets) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Page Header (Zenith minimal header) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Tổng quan hệ thống
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Xin chào, <span className="font-medium text-zinc-800">{currentUser?.hoTen || 'Quản trị viên'}</span> · Đang theo dõi{' '}
            <span className="font-medium text-zinc-800 tabular-nums">{totalPets}</span> thú cưng,{' '}
            <span className="font-medium text-zinc-800 tabular-nums">{totalOrders}</span> đơn hàng và quỹ{' '}
            <span className="font-medium text-zinc-800 tabular-nums">{formatCurrency(totalDonations)}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/admin/reports')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 transition"
          >
            <BarChart3 className="w-3.5 h-3.5 text-zinc-500" />
            <span>Báo cáo chi tiết</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/orders')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 transition shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Quản lý đơn hàng</span>
          </button>
        </div>
      </div>

      {/* 8 THẺ THỐNG KÊ KPI — 2 hàng 4 cột sắc nét */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Doanh thu bán hàng"
          value={formatCurrency(totalRevenue)}
          subtext={`${validOrders.length} đơn hợp lệ`}
          icon={DollarSign}
        />
        <StatCard
          title="Quỹ quyên góp"
          value={formatCurrency(totalDonations)}
          subtext={`${confirmedDonations.length} lượt đã xác nhận`}
          icon={Heart}
        />
        <StatCard
          title="Tổng đơn hàng"
          value={totalOrders}
          subtext={`${totalProducts} sản phẩm đang quản lý`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Tổng thú cưng"
          value={totalPets}
          subtext={`Tỷ lệ có mái ấm ${adoptionRate}%`}
          icon={PawPrint}
        />
        <StatCard
          title="Đang chăm sóc y tế"
          value={caringPets}
          subtext="Chờ khám & đang điều trị"
          icon={Stethoscope}
        />
        <StatCard
          title="Sẵn sàng nhận nuôi"
          value={readyPets}
          subtext="Đang chờ tìm chủ mới"
          icon={Heart}
        />
        <StatCard
          title="Đã nhận nuôi"
          value={adoptedPets}
          subtext="Đã bàn giao về mái ấm"
          icon={CheckCircle2}
        />
        <StatCard
          title="Tổng sản phẩm"
          value={totalProducts}
          subtext="Danh mục cửa hàng PetUp"
          icon={Package}
        />
      </div>

      {/* 2 BIỂU ĐỒ THỐNG KÊ — phong cách achromatic Zenith */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 tracking-tight">
                Thống kê nhận nuôi
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Số lượng chó và mèo được nhận nuôi 6 tháng gần nhất
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500 flex-shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-zinc-900" />
                Mèo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-zinc-300" />
                Chó
              </span>
            </div>
          </div>

          <div className="relative h-52 flex flex-col justify-end">
            <div className="pointer-events-none absolute inset-x-0 top-2 bottom-7 flex flex-col justify-between">
              <div className="border-t border-dashed border-zinc-100" />
              <div className="border-t border-dashed border-zinc-100" />
              <div className="border-t border-dashed border-zinc-100" />
              <div className="border-t border-zinc-200" />
            </div>

            <div className="relative z-10 h-44 flex items-end justify-between gap-3 px-2 pb-1">
              {ADOPTION_SERIES.map((item, idx) => {
                const max = 25;
                const catHeight = (item.cats / max) * 100;
                const dogHeight = (item.dogs / max) * 100;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                    <div className="text-[11px] font-medium text-white bg-zinc-900 px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition tabular-nums">
                      {item.total}
                    </div>
                    <div className="w-full max-w-[34px] flex items-end gap-1 h-32">
                      <div
                        style={{ height: `${dogHeight}%` }}
                        className="w-1/2 bg-zinc-300 rounded-t-[4px] group-hover:bg-zinc-400 transition-colors"
                        title={`Chó: ${item.dogs}`}
                      />
                      <div
                        style={{ height: `${catHeight}%` }}
                        className="w-1/2 bg-zinc-900 rounded-t-[4px] group-hover:bg-zinc-700 transition-colors"
                        title={`Mèo: ${item.cats}`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-500">{item.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 tracking-tight">
                Doanh thu & Quyên góp
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Đơn vị: Triệu VNĐ · 6 tháng gần nhất
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500 flex-shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-zinc-900" />
                Doanh thu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-zinc-400" />
                Quyên góp
              </span>
            </div>
          </div>

          <div className="relative h-52 flex flex-col justify-end">
            <div className="pointer-events-none absolute inset-x-0 top-2 bottom-7 flex flex-col justify-between">
              <div className="border-t border-dashed border-zinc-100" />
              <div className="border-t border-dashed border-zinc-100" />
              <div className="border-t border-dashed border-zinc-100" />
              <div className="border-t border-zinc-200" />
            </div>

            <div className="relative z-10 h-44 flex items-end justify-between gap-3 px-2 pb-1">
              {FINANCE_SERIES.map((item, idx) => {
                const max = 50;
                const revHeight = (item.rev / max) * 100;
                const donHeight = (item.don / max) * 100;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                    <div className="text-[11px] font-medium text-white bg-zinc-900 px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition tabular-nums">
                      {item.rev + item.don}Tr
                    </div>
                    <div className="w-full max-w-[34px] flex items-end gap-1 h-32">
                      <div
                        style={{ height: `${revHeight}%` }}
                        className="w-1/2 bg-zinc-900 rounded-t-[4px] group-hover:bg-zinc-700 transition-colors"
                        title={`Doanh thu: ${item.rev} triệu`}
                      />
                      <div
                        style={{ height: `${donHeight}%` }}
                        className="w-1/2 bg-zinc-400 rounded-t-[4px] group-hover:bg-zinc-500 transition-colors"
                        title={`Quyên góp: ${item.don} triệu`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-500">{item.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* 2 BẢNG DỮ LIỆU GẦN ĐÂY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 tracking-tight">
                Đơn hàng mới nhất
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                5 giao dịch gần đây nhất trên cửa hàng
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/orders')}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition"
            >
              <span>Xem tất cả</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-zinc-100 px-5">
            {recentOrders.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-400">
                Chưa có đơn hàng nào.
              </div>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => navigate('/admin/orders')}
                  className="py-3.5 flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-zinc-50/70 -mx-5 px-5 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-900 font-mono text-[11px] whitespace-nowrap">
                        {order.id}
                      </span>
                      <span className="text-zinc-600 truncate max-w-[180px]" title={order.khachHang}>
                        {order.khachHang}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      <span className="whitespace-nowrap">{order.ngayDat}</span>
                      <span>·</span>
                      <span className="text-zinc-500">
                        {order.hinhThucNhan === 'GIAO_TAN_NHA' ? 'Giao tận nhà' : 'Tại trạm'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right space-y-1 whitespace-nowrap flex-shrink-0">
                    <div className="font-semibold text-zinc-950 tabular-nums">
                      {formatCurrency(order.tongTien)}
                    </div>
                    <StatusBadge status={order.trangThai} />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 tracking-tight">
                Thú cưng mới tiếp nhận
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Hồ sơ các bé vừa cập nhật vào hệ thống
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/pets')}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition"
            >
              <span>Xem tất cả</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentPets.length === 0 ? (
              <div className="col-span-full py-10 text-center text-xs text-zinc-400">
                Chưa có dữ liệu thú cưng.
              </div>
            ) : (
              recentPets.map((pet) => (
                <div
                  key={pet.id}
                  onClick={() => navigate('/admin/pets')}
                  className="p-3 rounded-lg border border-zinc-200/80 hover:border-zinc-300 hover:bg-zinc-50/70 transition cursor-pointer flex items-center gap-3"
                >
                  <img
                    src={pet.hinhAnh}
                    alt={pet.tenThuCung}
                    className="w-11 h-11 rounded-lg object-cover bg-zinc-100 flex-shrink-0"
                  />
                  <div className="min-w-0 space-y-1 text-xs">
                    <div className="font-semibold text-zinc-900 truncate" title={pet.tenThuCung}>
                      {pet.tenThuCung}
                    </div>
                    <div className="text-zinc-500 truncate text-[11px]">
                      {pet.loai}{pet.giongLoai ? ` · ${pet.giongLoai}` : ''}
                    </div>
                    <div>
                      <StatusBadge status={pet.trangThai} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
