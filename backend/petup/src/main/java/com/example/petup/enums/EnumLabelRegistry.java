package com.example.petup.enums;

import java.util.LinkedHashMap;
import java.util.Map;

/** Nhãn tiếng Việt cho các enum, dùng cho API tùy chọn lọc. */
public final class EnumLabelRegistry {

    private EnumLabelRegistry() {
    }

    public record Option(String code, String label) {
    }

    private static final Map<String, Class<? extends Enum<?>>> ENUMS = new LinkedHashMap<>();
    private static final Map<String, String> LABELS = new LinkedHashMap<>();

    static {
        ENUMS.put("trang-thai-thu-cung", TrangThaiThuCung.class);
        ENUMS.put("nhom-tuoi", NhomTuoiThuCung.class);
        ENUMS.put("trang-thai-nhan-nuoi", TrangThaiNhanNuoi.class);
        ENUMS.put("trang-thai-ban-giao", TrangThaiBanGiao.class);
        ENUMS.put("trang-thai-don-hang", TrangThaiDonHang.class);
        ENUMS.put("trang-thai-thanh-toan", TrangThaiThanhToan.class);
        ENUMS.put("phuong-thuc-thanh-toan", PhuongThucThanhToan.class);
        ENUMS.put("phuong-thuc-nhan", PhuongThucNhan.class);
        ENUMS.put("trang-thai-san-pham", TrangThaiSanPham.class);
        ENUMS.put("trang-thai-phieu-nhap", TrangThaiPhieuNhap.class);
        ENUMS.put("ket-luan-kham", KetLuanKham.class);
        ENUMS.put("tinh-trang-suc-khoe-bao-cao", TinhTrangSucKhoeBaoCao.class);
        ENUMS.put("vai-tro", VaiTro.class);

        // Thú cưng
        l("CHO_KHAM", "Chờ khám");
        l("CHO_KHAM_LAI", "Chờ khám lại");
        l("DANG_DIEU_TRI", "Đang điều trị");
        l("DANG_CHO_DANG_BAI", "Chờ đăng bài");
        l("DANG_CHO_NHAN_NUOI", "Đang chờ nhận nuôi");
        l("DA_DUOC_NHAN_NUOI", "Đã được nhận nuôi");
        l("TAM_NGUNG_NHAN_NUOI", "Tạm ngưng nhận nuôi");
        l("DA_MAT", "Đã mất");
        // Nhóm tuổi
        l("BE_CON", "Bé con");
        l("TRUONG_THANH", "Trưởng thành");
        l("LON_TUOI", "Lớn tuổi");
        // Nhận nuôi
        l("CHO_DUYET", "Chờ duyệt");
        l("DA_DUYET", "Đã duyệt");
        l("TU_CHOI", "Từ chối");
        l("DA_BAN_GIAO", "Đã bàn giao");
        l("DA_HUY", "Đã hủy");
        // Bàn giao
        l("CHO_BAN_GIAO", "Chờ bàn giao");
        // Đơn hàng
        l("CHO_XAC_NHAN", "Chờ xác nhận");
        l("DANG_CHUAN_BI", "Đang chuẩn bị");
        l("CHO_GIAO", "Chờ bàn giao");
        l("DANG_GIAO", "Đang giao");
        l("DA_GIAO", "Đã giao");
        // Thanh toán
        l("CHUA_THANH_TOAN", "Chưa thanh toán");
        l("DA_THANH_TOAN", "Đã thanh toán");
        l("THAT_BAI", "Thất bại");
        l("DA_HOAN_TIEN", "Đã hoàn tiền");
        l("TIEN_MAT", "Tiền mặt");
        l("CHUYEN_KHOAN", "Chuyển khoản");
        l("VN_PAY", "VNPay");
        l("MOMO", "MoMo");
        // Nhận hàng
        l("GIAO_HANG_TAN_NOI", "Giao hàng tận nơi");
        l("NHAN_TAI_CUA_HANG", "Nhận tại cửa hàng");
        // Sản phẩm
        l("DANG_BAN", "Đang bán");
        l("NGUNG_BAN", "Ngừng bán");
        l("HET_HANG", "Hết hàng");
        // Phiếu nhập
        l("BAN_NHAP", "Bản nháp");
        l("DA_HOAN_THANH", "Đã hoàn thành");
        // Kết luận khám
        l("DU_DIEU_KIEN", "Đủ điều kiện");
        l("CAN_DIEU_TRI", "Cần điều trị");
        l("CAN_CHAM_SOC", "Cần chăm sóc");
        // Tình trạng sức khỏe báo cáo
        l("KHOE_MANH", "Khỏe mạnh");
        l("ON_DINH", "Ổn định");
        l("CAN_THEO_DOI", "Cần theo dõi");
        l("QUA_DOI", "Qua đời");
        // Vai trò
        l("KHACH_HANG", "Khách hàng");
        l("NHAN_VIEN_CUA_HANG", "Nhân viên cửa hàng");
        l("NHAN_VIEN_CUU_TRO", "Nhân viên cứu trợ");
        l("BAC_SI_THU_Y", "Bác sĩ thú y");
        l("QUAN_LY", "Quản lý");
        l("ADMIN", "Quản trị viên");
    }

    private static void l(String code, String label) {
        LABELS.put(code, label);
    }

    public static java.util.Set<String> names() {
        return ENUMS.keySet();
    }

    public static java.util.Map<String, java.util.List<Option>> allOptions() {
        java.util.Map<String, java.util.List<Option>> result = new LinkedHashMap<>();
        for (String ten : ENUMS.keySet()) {
            result.put(ten, options(ten));
        }
        return result;
    }

    public static java.util.List<Option> options(String ten) {
        Class<? extends Enum<?>> c = ENUMS.get(ten);
        if (c == null) {
            return null;
        }
        java.util.List<Option> list = new java.util.ArrayList<>();
        for (Enum<?> e : c.getEnumConstants()) {
            list.add(new Option(e.name(), LABELS.getOrDefault(e.name(), e.name())));
        }
        return list;
    }
}
