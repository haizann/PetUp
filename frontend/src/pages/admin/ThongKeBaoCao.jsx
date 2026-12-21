import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../contexts/DuLieuQuanTriContext';
import {
  BarChart3,
  DollarSign,
  ShoppingCart,
  Clock,
  CheckCircle2,
  Package,
  AlertTriangle,
  Award,
  TrendingUp
} from 'lucide-react';
import {
  PageHeader,
  StatCard,
  formatCurrency
} from '../../components/admin/shared/AdminShared';

export default function ThongKeBaoCao() {
  const { orders, products } = useAdminData();

  const [timeRange, setTimeRange] = useState('THIS_YEAR');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    return orders.filter((o) => {
      const orderDateStr = o.ngayDat || '';
      if (!orderDateStr) return true;

      if (timeRange === 'TODAY') {
        return orderDateStr === todayStr;
      }
      if (timeRange === 'LAST_7_DAYS') {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 7);
        const minStr = sevenDaysAgo.toISOString().split('T')[0];
        return orderDateStr >= minStr && orderDateStr <= todayStr;
      }
      if (timeRange === 'THIS_MONTH') {
        const ym = todayStr.substring(0, 7);
        return orderDateStr.startsWith(ym);
      }
      if (timeRange === 'THIS_YEAR') {
        const y = todayStr.substring(0, 4);
        return orderDateStr.startsWith(y);
      }
      if (timeRange === 'CUSTOM') {
        const okFrom = !customFrom || orderDateStr >= customFrom;
        const okTo = !customTo || orderDateStr <= customTo;
        return okFrom && okTo;
      }
      return true;
    });
  }, [orders, timeRange, customFrom, customTo]);

  const metrics = useMemo(() => {
    const validPaidOrders = filteredOrders.filter(
      (o) =>
        o.trangThai !== 'DA_HUY' &&
        (o.trangThaiThanhToan === 'DA_THANH_TOAN' || o.trangThai === 'DA_GIAO')
    );

    const totalRevenue = validPaidOrders.reduce((sum, o) => sum + (Number(o.tongTien) || 0), 0);
    const totalOrders = filteredOrders.length;
    const pendingOrders = filteredOrders.filter((o) =>
      ['CHO_XAC_NHAN', 'DANG_CHUAN_BI', 'CHO_GIAO', 'DANG_GIAO'].includes(o.trangThai)
    ).length;
    const completedOrders = filteredOrders.filter((o) => o.trangThai === 'DA_GIAO').length;
    const cancelledOrders = filteredOrders.filter((o) => o.trangThai === 'DA_HUY').length;

    const activeProductsCount = products.filter((p) => p.trangThai === 'DANG_BAN').length;
    const lowStockProductsCount = products.filter(
      (p) => Number(p.soLuongTon) > 0 && Number(p.soLuongTon) < 10 && p.trangThai !== 'NGUNG_BAN'
    ).length;

    const productSalesMap = new Map();
    for (const o of filteredOrders) {
      if (o.trangThai === 'DA_HUY') continue;
      for (const ct of o.chiTietDonHangs || []) {
        const key = String(ct.sanPhamId || ct.tenSanPham);
        const existing = productSalesMap.get(key) || {
          id: key,
          tenSanPham: ct.tenSanPham || 'Sản phẩm',
          soLuongBan: 0,
          doanhThu: 0
        };
        existing.soLuongBan += Number(ct.soLuong) || 0;
        existing.doanhThu += Number(ct.thanhTien) || Number(ct.soLuong || 0) * Number(ct.donGia || 0);
        productSalesMap.set(key, existing);
      }
    }

    const topProducts = Array.from(productSalesMap.values()).sort(
      (a, b) => b.soLuongBan - a.soLuongBan || b.doanhThu - a.doanhThu
    );

    const timeSeriesMap = new Map();
    for (const o of filteredOrders) {
      const key =
        timeRange === 'THIS_YEAR'
          ? o.ngayDat
            ? o.ngayDat.substring(0, 7)
            : 'Khác'
          : o.ngayDat || 'Khác';

      const bucket = timeSeriesMap.get(key) || {
        period: key,
        orderCount: 0,
        revenue: 0
      };
      bucket.orderCount += 1;
      if (
        o.trangThai !== 'DA_HUY' &&
        (o.trangThaiThanhToan === 'DA_THANH_TOAN' || o.trangThai === 'DA_GIAO')
      ) {
        bucket.revenue += Number(o.tongTien) || 0;
      }
      timeSeriesMap.set(key, bucket);
    }

    const timeSeries = Array.from(timeSeriesMap.values()).sort((a, b) =>
      String(a.period).localeCompare(String(b.period))
    );

    return {
      totalRevenue,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      activeProductsCount,
      lowStockProductsCount,
      topProducts,
      timeSeries
    };
  }, [filteredOrders, products, timeRange]);

  const maxSeriesRevenue = Math.max(1, ...metrics.timeSeries.map((t) => t.revenue));

  const statusBreakdown = [
    {
      code: 'CHO_XAC_NHAN',
      label: 'Chờ xác nhận',
      bar: 'bg-zinc-400',
      count: filteredOrders.filter((o) => o.trangThai === 'CHO_XAC_NHAN').length
    },
    {
      code: 'DANG_CHUAN_BI',
      label: 'Đang chuẩn bị',
      bar: 'bg-zinc-600',
      count: filteredOrders.filter((o) => o.trangThai === 'DANG_CHUAN_BI').length
    },
    {
      code: 'CHO_GIAO',
      label: 'Chờ bàn giao',
      bar: 'bg-zinc-700',
      count: filteredOrders.filter((o) => o.trangThai === 'CHO_GIAO').length
    },
    {
      code: 'DANG_GIAO',
      label: 'Đang giao',
      bar: 'bg-zinc-800',
      count: filteredOrders.filter((o) => o.trangThai === 'DANG_GIAO').length
    },
    {
      code: 'DA_GIAO',
      label: 'Đã giao',
      bar: 'bg-zinc-950',
      count: filteredOrders.filter((o) => o.trangThai === 'DA_GIAO').length
    },
    {
      code: 'DA_HUY',
      label: 'Đã hủy',
      bar: 'bg-rose-500',
      count: filteredOrders.filter((o) => o.trangThai === 'DA_HUY').length
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thống kê & Báo cáo"
        description="Theo dõi doanh thu, tiến độ xử lý đơn hàng và hiệu quả bán hàng theo thời gian."
        icon={BarChart3}
      >
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-100 border border-zinc-200/80">
          {[
            { id: 'TODAY', label: 'Hôm nay' },
            { id: 'LAST_7_DAYS', label: '7 ngày' },
            { id: 'THIS_MONTH', label: 'Tháng này' },
            { id: 'THIS_YEAR', label: 'Năm nay' },
            { id: 'CUSTOM', label: 'Tùy chọn' }
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setTimeRange(btn.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                timeRange === btn.id
                  ? 'bg-white text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {timeRange === 'CUSTOM' && (
          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="h-8 border border-zinc-200 rounded-md px-2 bg-white text-xs"
            />
            <span className="text-zinc-400">–</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="h-8 border border-zinc-200 rounded-md px-2 bg-white text-xs"
            />
          </div>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Doanh thu thực nhận"
          value={formatCurrency(metrics.totalRevenue)}
          subtext="Đơn đã thanh toán / hoàn tất"
          icon={DollarSign}
        />
        <StatCard
          title="Tổng đơn hàng"
          value={`${metrics.totalOrders} đơn`}
          subtext={`Hoàn tất: ${metrics.completedOrders} · Đang xử lý: ${metrics.pendingOrders}`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Đơn chờ xử lý"
          value={`${metrics.pendingOrders} đơn`}
          subtext="Chờ xác nhận / chuẩn bị / giao"
          icon={Clock}
        />
        <StatCard
          title="Đơn hoàn tất"
          value={`${metrics.completedOrders} đơn`}
          subtext={`Đã hủy: ${metrics.cancelledOrders} đơn`}
          icon={CheckCircle2}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Sản phẩm đang bán"
          value={`${metrics.activeProductsCount} SP`}
          subtext="Đang hoạt động trên cửa hàng"
          icon={Package}
        />
        <StatCard
          title="Sắp hết hàng"
          value={`${metrics.lowStockProductsCount} SP`}
          subtext="Tồn kho dưới 10 sản phẩm"
          icon={AlertTriangle}
        />
        <StatCard
          title="Bán chạy nhất"
          value={metrics.topProducts[0]?.tenSanPham || 'Chưa có'}
          subtext={
            metrics.topProducts[0]
              ? `Đã bán ${metrics.topProducts[0].soLuongBan} SP · ${formatCurrency(metrics.topProducts[0].doanhThu)}`
              : 'Chưa có dữ liệu đơn hàng'
          }
          icon={Award}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <h2 className="font-semibold text-zinc-950 text-sm flex items-center gap-2 tracking-tight">
              <TrendingUp className="w-4 h-4 text-zinc-500" />
              <span>Doanh thu theo thời gian</span>
            </h2>
            <span className="text-xs text-zinc-400 tabular-nums">{metrics.timeSeries.length} mốc</span>
          </div>

          {metrics.timeSeries.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-400">
              Chưa có dữ liệu đơn hàng trong kỳ.
            </div>
          ) : (
            <div className="space-y-3.5 pt-1">
              {metrics.timeSeries.map((item) => {
                const widthPct = Math.max(5, Math.round((item.revenue / maxSeriesRevenue) * 100));
                return (
                  <div key={item.period} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-zinc-800 tabular-nums">{item.period}</span>
                      <span className="text-zinc-500 tabular-nums">
                        <strong className="font-semibold text-zinc-950">{formatCurrency(item.revenue)}</strong> · {item.orderCount} đơn
                      </span>
                    </div>
                    <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-zinc-900 h-2 rounded-full transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white p-5 rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <h2 className="font-semibold text-zinc-950 text-sm tracking-tight">Phân bổ trạng thái đơn hàng</h2>
            <span className="text-xs text-zinc-400 tabular-nums">Tổng {metrics.totalOrders} đơn</span>
          </div>

          <div className="space-y-3 pt-1 text-xs">
            {statusBreakdown.map((st) => {
              const pct = metrics.totalOrders > 0 ? Math.round((st.count / metrics.totalOrders) * 100) : 0;
              return (
                <div key={st.code} className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-medium text-zinc-700">{st.label}</span>
                    <span className="text-zinc-500 tabular-nums">
                      <strong className="font-semibold text-zinc-900">{st.count}</strong> đơn ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden">
                    <div className={`${st.bar} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="bg-white rounded-xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-semibold text-zinc-950 text-sm flex items-center gap-2 tracking-tight">
            <Award className="w-4 h-4 text-zinc-500" />
            <span>Top sản phẩm bán chạy</span>
          </h2>
        </div>

        {metrics.topProducts.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-400">
            Chưa có dữ liệu bán hàng trong kỳ.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-600">
              <thead>
                <tr>
                  <th className="px-5 py-3">Hạng</th>
                  <th className="px-5 py-3">Sản phẩm</th>
                  <th className="px-5 py-3 text-center">Đã bán</th>
                  <th className="px-5 py-3 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {metrics.topProducts.slice(0, 8).map((prod, idx) => (
                  <tr key={prod.id || idx}>
                    <td className="px-5 py-3 font-medium text-zinc-500 tabular-nums whitespace-nowrap">
                      #{idx + 1}
                    </td>
                    <td className="px-5 py-3 font-medium text-zinc-900 max-w-[320px]">
                      <div className="truncate" title={prod.tenSanPham}>{prod.tenSanPham}</div>
                    </td>
                    <td className="px-5 py-3 text-center font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                      {prod.soLuongBan}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                      {formatCurrency(prod.doanhThu)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
