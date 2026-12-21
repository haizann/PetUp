package com.example.petup.services;

import com.example.petup.dtos.request.BankTransferConfirmRequest;
import com.example.petup.dtos.request.BundleOrderRequest;
import com.example.petup.dtos.request.DonHangRequest;
import com.example.petup.dtos.request.NcbPaymentRequest;
import com.example.petup.dtos.request.XuLyDonKemRequest;
import com.example.petup.dtos.response.DonHangResponse;
import com.example.petup.enums.PhuongThucNhan;
import com.example.petup.enums.TrangThaiDonHang;
import com.example.petup.enums.TrangThaiThanhToan;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface DonHangService {
    DonHangResponse taoTuGioHang(UUID nguoiDungId, DonHangRequest request);
    DonHangResponse taoDonMuaKem(UUID nguoiDungId, BundleOrderRequest request);
    List<DonHangResponse> getByNguoiDung(UUID nguoiDungId);
    List<DonHangResponse> getByHoSoNhanNuoi(UUID hoSoNhanNuoiId, UUID currentUserId, boolean isStaff);
    List<DonHangResponse> getAll();
    List<DonHangResponse> getByTrangThai(TrangThaiDonHang trangThai);
    Page<DonHangResponse> filterAdmin(String keyword, TrangThaiDonHang trangThai,
            TrangThaiThanhToan trangThaiThanhToan, PhuongThucNhan phuongThucNhan,
            LocalDate tuNgay, LocalDate denNgay, Pageable pageable);
    Page<DonHangResponse> filterCuaToi(UUID nguoiDungId, String keyword, TrangThaiDonHang trangThai, Pageable pageable);
    DonHangResponse getById(UUID id);
    DonHangResponse.BankTransferInfo getBankTransferInfo(UUID id, UUID currentUserId, boolean isStaff);
    DonHangResponse xacNhanDaChuyenKhoan(UUID id, UUID nguoiDungId, BankTransferConfirmRequest request);
    DonHangResponse thanhToanNcbSandbox(UUID id, UUID nguoiDungId, NcbPaymentRequest request);
    DonHangResponse capNhatTrangThai(UUID id, TrangThaiDonHang trangThai);
    DonHangResponse capNhatTrangThai(UUID id, TrangThaiDonHang trangThai, String anhMinhChungGiaoHang);
    DonHangResponse capNhatGiaoHang(UUID id, TrangThaiDonHang trangThai, String diaChiGiaoHang, String ghiChu);
    DonHangResponse capNhatGiaoHang(UUID id, TrangThaiDonHang trangThai, String diaChiGiaoHang, String ghiChu, String anhMinhChungGiaoHang);
    DonHangResponse capNhatTrangThaiThanhToan(UUID id, TrangThaiThanhToan trangThaiThanhToan);
    void huy(UUID id, UUID nguoiDungId);
    void huy(UUID id, UUID nguoiDungId, String lyDoHuy);
    DonHangResponse xuLyDonKemSauHuyNhanNuoi(UUID donHangId, UUID nguoiDungId, XuLyDonKemRequest request);
}
