package com.example.petup.services.impl;

import com.example.petup.dtos.response.DonHangResponse;
import com.example.petup.entities.ChiTietDonHang;
import com.example.petup.entities.DonHang;
import com.example.petup.entities.HoSoNhanNuoi;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.PhieuBanGiao;
import com.example.petup.entities.SanPham;
import com.example.petup.entities.ThuCung;
import com.example.petup.enums.LoaiDonHang;
import com.example.petup.enums.PhuongThucNhan;
import com.example.petup.enums.PhuongThucThanhToan;
import com.example.petup.repositories.ChiTietDonHangRepository;
import com.example.petup.repositories.PhieuBanGiaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class DonHangMapper {

    private final ChiTietDonHangRepository chiTietDonHangRepository;
    private final PhieuBanGiaoRepository phieuBanGiaoRepository;

    @Value("${payment.bank.code:MB}")
    private String bankCode;

    @Value("${payment.bank.name:MB Bank (Ngân hàng TMCP Quân Đội)}")
    private String bankName;

    @Value("${payment.bank.account-no:0369888999}")
    private String bankAccountNo;

    @Value("${payment.bank.account-name:PETUP DA NANG}")
    private String bankAccountName;

    @Value("${payment.bank.template:compact2}")
    private String bankQrTemplate;

    private String buildTransferContent(DonHang d) {
        String hex = d.getId() != null
                ? d.getId().toString().replace("-", "").substring(0, 8).toUpperCase()
                : "PETUP";
        return "PETUP DH" + hex;
    }

    public DonHangResponse.BankTransferInfo buildBankTransferInfo(DonHang d) {
        String ref = buildTransferContent(d);
        BigDecimal amount = d.getTongTien() != null ? d.getTongTien() : BigDecimal.ZERO;
        long roundedAmount = amount.setScale(0, RoundingMode.HALF_UP).longValue();

        String encodedInfo = URLEncoder.encode(ref, StandardCharsets.UTF_8);
        String encodedAccName = URLEncoder.encode(bankAccountName, StandardCharsets.UTF_8);
        String qrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?amount=%d&addInfo=%s&accountName=%s",
                bankCode, bankAccountNo, bankQrTemplate, roundedAmount, encodedInfo, encodedAccName);

        return DonHangResponse.BankTransferInfo.builder()
                .bankCode(bankCode)
                .bankName(bankName)
                .accountNo(bankAccountNo)
                .accountName(bankAccountName)
                .soTien(amount)
                .noiDungChuyenKhoan(ref)
                .qrUrl(qrUrl)
                .build();
    }

    public DonHangResponse toResponse(DonHang d) {
        List<ChiTietDonHang> chiTiet = chiTietDonHangRepository.findByDonHangId(d.getId());
        int tongSoSanPham = 0;
        List<DonHangResponse.ChiTietDonHangResponse> chiTietResponses = new ArrayList<>();
        for (ChiTietDonHang ct : chiTiet) {
            int sl = ct.getSoLuong() != null ? ct.getSoLuong() : 0;
            tongSoSanPham += sl;
            BigDecimal donGiaLichSu = ct.getDonGia() != null ? ct.getDonGia() : BigDecimal.ZERO;
            SanPham sp = ct.getSanPham();
            chiTietResponses.add(DonHangResponse.ChiTietDonHangResponse.builder()
                    .id(ct.getId())
                    .sanPhamId(sp != null ? sp.getId() : null)
                    .tenSanPham(sp != null ? sp.getTenSanPham() : "Sản phẩm")
                    .donViTinh(sp != null ? sp.getDonViTinh() : "Gói")
                    .duongDanAnh(sp != null ? sp.getDuongDanAnh() : null)
                    .soLuong(sl)
                    .donGia(donGiaLichSu)
                    .thanhTien(donGiaLichSu.multiply(BigDecimal.valueOf(sl)))
                    .soLuongTonHienTai(sp != null && sp.getSoLuongTon() != null ? sp.getSoLuongTon() : 0)
                    .trangThaiSanPhamHienTai(sp != null ? sp.getTrangThai() : null)
                    .build());
        }

        NguoiDung nd = d.getNguoiDung();
        HoSoNhanNuoi hs = d.getHoSoNhanNuoi();
        ThuCung tc = null;
        LocalDateTime ngayHen = null;
        java.util.UUID phieuBanGiaoId = null;
        String trangThaiBanGiaoThuCung = null;
        String trangThaiHoSoNhanNuoi = null;
        if (hs != null) {
            trangThaiHoSoNhanNuoi = hs.getTrangThai() != null ? hs.getTrangThai().name() : null;
            tc = hs.getThuCung() != null ? hs.getThuCung()
                    : (hs.getBaiDang() != null ? hs.getBaiDang().getThuCung() : null);
            Optional<PhieuBanGiao> pbg = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hs.getId());
            if (pbg.isPresent()) {
                ngayHen = pbg.get().getNgayHen();
                phieuBanGiaoId = pbg.get().getId();
                trangThaiBanGiaoThuCung = pbg.get().getTrangThai() != null ? pbg.get().getTrangThai().name() : null;
            } else if (hs.getTrangThai() != null && "DA_BAN_GIAO".equals(hs.getTrangThai().name())) {
                trangThaiBanGiaoThuCung = "DA_BAN_GIAO";
            } else if (hs.getTrangThai() != null && "DA_HUY".equals(hs.getTrangThai().name())) {
                trangThaiBanGiaoThuCung = "DA_HUY";
            } else {
                trangThaiBanGiaoThuCung = "CHO_BAN_GIAO";
            }
        }

        LoaiDonHang resolvedType = d.getLoaiDonHang() != null
                ? d.getLoaiDonHang()
                : (hs != null
                        ? LoaiDonHang.MUA_KEM_NHAN_NUOI
                        : LoaiDonHang.DON_LE);

        boolean canChonPhuongAnXuLy = hs != null
                && hs.getTrangThai() != null
                && "DA_HUY".equals(hs.getTrangThai().name())
                && resolvedType == LoaiDonHang.MUA_KEM_NHAN_NUOI
                && d.getTrangThai() != com.example.petup.enums.TrangThaiDonHang.DA_GIAO
                && d.getTrangThai() != com.example.petup.enums.TrangThaiDonHang.DA_HUY;

        boolean isBankMethod = d.getPhuongThucThanhToan() == PhuongThucThanhToan.CHUYEN_KHOAN
                || d.getPhuongThucThanhToan() == PhuongThucThanhToan.VN_PAY;

        return DonHangResponse.builder()
                .id(d.getId())
                .nguoiDungId(nd != null ? nd.getId() : null)
                .tenNguoiDung(nd != null ? nd.getHoTen() : "Khách hàng")
                .soDienThoaiNguoiDung(nd != null ? nd.getSoDienThoai() : null)
                .emailNguoiDung(nd != null ? nd.getEmail() : null)
                .hoSoNhanNuoiId(hs != null ? hs.getId() : null)
                .trangThaiHoSoNhanNuoi(trangThaiHoSoNhanNuoi)
                .canChonPhuongAnXuLy(canChonPhuongAnXuLy)
                .phieuBanGiaoId(phieuBanGiaoId)
                .trangThaiBanGiaoThuCung(trangThaiBanGiaoThuCung)
                .tenThuCungNhanNuoi(tc != null ? tc.getTenThuCung() : null)
                .loaiThuCungNhanNuoi(tc != null ? tc.getLoai() : null)
                .hinhAnhThuCungNhanNuoi(tc != null ? tc.getHinhAnh() : null)
                .ngayHenBanGiaoThuCung(ngayHen)
                .ngayDat(d.getNgayDat())
                .tongSoSanPham(tongSoSanPham)
                .tongTien(d.getTongTien())
                .phiVanChuyen(BigDecimal.ZERO)
                .loaiDonHang(resolvedType)
                .phuongThucThanhToan(d.getPhuongThucThanhToan())
                .trangThaiThanhToan(d.getTrangThaiThanhToan())
                .phuongThucNhan(d.getPhuongThucNhan())
                .diaChiGiaoHang(d.getDiaChiGiaoHang() != null && !d.getDiaChiGiaoHang().isBlank()
                        ? d.getDiaChiGiaoHang()
                        : (nd != null ? nd.getDiaChi() : null))
                .trangThai(d.getTrangThai())
                .ghiChu(d.getGhiChu())
                .thoiGianThanhToan(d.getThoiGianThanhToan())
                .khachDaChuyenKhoan(Boolean.TRUE.equals(d.getKhachDaChuyenKhoan()))
                .anhMinhChungThanhToan(d.getAnhMinhChungThanhToan())
                .anhMinhChungGiaoHang(d.getAnhMinhChungGiaoHang())
                .thongTinChuyenKhoan(isBankMethod ? buildBankTransferInfo(d) : null)
                .chiTietDonHangs(chiTietResponses)
                .build();
    }
}
