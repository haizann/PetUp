package com.example.petup.services.impl;

import com.example.petup.entities.DonHang;
import com.example.petup.entities.HoSoNhanNuoi;
import com.example.petup.entities.PhieuBanGiao;
import com.example.petup.entities.ThuCung;
import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.enums.TrangThaiDonHang;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.DonHangRepository;
import com.example.petup.repositories.HoSoNhanNuoiRepository;
import com.example.petup.repositories.PhieuBanGiaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class AdoptionBundleValidator {

    private final HoSoNhanNuoiRepository hoSoNhanNuoiRepository;
    private final PhieuBanGiaoRepository phieuBanGiaoRepository;
    private final DonHangRepository donHangRepository;

    public HoSoNhanNuoi validateEligibleForBundle(UUID nguoiDungId, UUID hoSoNhanNuoiId) {
        if (hoSoNhanNuoiId == null) {
            throw new BadRequestException("Vui lòng chọn đơn đăng ký nhận nuôi đã được duyệt để mua sản phẩm đi kèm.");
        }

        HoSoNhanNuoi hoSo = hoSoNhanNuoiRepository.findById(hoSoNhanNuoiId)
                .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", hoSoNhanNuoiId));

        if (hoSo.getNguoiDung() == null || !hoSo.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new BadRequestException("Đơn đăng ký nhận nuôi này không thuộc tài khoản của bạn.");
        }

        if (hoSo.getTrangThai() == TrangThaiNhanNuoi.DA_BAN_GIAO) {
            throw new BadRequestException(
                    "Đơn nhận nuôi này đã hoàn tất bàn giao thú cưng, không thể tạo đơn mua kèm mới.");
        }
        if (hoSo.getTrangThai() == TrangThaiNhanNuoi.TU_CHOI) {
            throw new BadRequestException("Đơn nhận nuôi đã bị từ chối, không thể mua sản phẩm đi kèm.");
        }
        if (hoSo.getTrangThai() != TrangThaiNhanNuoi.DA_DUYET) {
            throw new BadRequestException(
                    "Chỉ cho phép mua sản phẩm đi kèm sau khi đơn đăng ký nhận nuôi đã được duyệt (DA_DUYET).");
        }

        Optional<PhieuBanGiao> phieuBanGiao = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSoNhanNuoiId);
        if (phieuBanGiao.isPresent() && phieuBanGiao.get().getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO) {
            throw new BadRequestException(
                    "Thú cưng của đơn nhận nuôi này đã được bàn giao, không thể tạo đơn mua kèm mới.");
        }

        ThuCung thuCung = hoSo.getThuCung() != null
                ? hoSo.getThuCung()
                : (hoSo.getBaiDang() != null ? hoSo.getBaiDang().getThuCung() : null);

        if (thuCung == null || thuCung.getNgayXoa() != null) {
            throw new BadRequestException("Không tìm thấy thông tin thú cưng hợp lệ của đơn nhận nuôi.");
        }
        if (thuCung.getTrangThai() == TrangThaiThuCung.DA_MAT
                || thuCung.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
            throw new BadRequestException("Thú cưng này hiện không còn đủ điều kiện tạo đơn mua sản phẩm đi kèm.");
        }

        List<DonHang> activeBundleOrders = donHangRepository.findByHoSoNhanNuoiIdAndTrangThaiNot(
                hoSoNhanNuoiId, TrangThaiDonHang.DA_HUY);
        if (!activeBundleOrders.isEmpty()) {
            throw new BadRequestException(
                    "Đơn đăng ký nhận nuôi này đã có một đơn mua sản phẩm đi kèm đang xử lý. Vui lòng xem trong chi tiết đơn hàng của bạn.");
        }

        return hoSo;
    }
}
