package com.example.petup.services.impl;

import com.example.petup.dtos.request.BankTransferConfirmRequest;
import com.example.petup.dtos.request.BundleOrderRequest;
import com.example.petup.dtos.request.DonHangRequest;
import com.example.petup.dtos.request.NcbPaymentRequest;
import com.example.petup.dtos.request.XuLyDonKemRequest;
import com.example.petup.dtos.response.DonHangResponse;
import com.example.petup.entities.*;
import com.example.petup.enums.LoaiDonHang;
import com.example.petup.enums.PhuongThucNhan;
import com.example.petup.enums.PhuongThucThanhToan;
import com.example.petup.enums.TrangThaiDonHang;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.enums.TrangThaiThanhToan;
import com.example.petup.exceptions.AccessDeniedException;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.*;
import com.example.petup.services.DonHangService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DonHangServiceImpl implements DonHangService {

    private static final String STORE_PICKUP_ADDRESS = "Nhận trực tiếp tại Cửa hàng / Trung tâm Cứu trợ PetUp Đà Nẵng (cùng thú cưng nhận nuôi)";

    private final DonHangRepository donHangRepository;
    private final ChiTietDonHangRepository chiTietDonHangRepository;
    private final ChiTietGioHangRepository chiTietGioHangRepository;
    private final GioHangRepository gioHangRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final SanPhamRepository sanPhamRepository;
    private final HoSoNhanNuoiRepository hoSoNhanNuoiRepository;
    private final AdoptionBundleValidator adoptionBundleValidator;
    private final DonHangMapper donHangMapper;

    @Override
    @Transactional
    public DonHangResponse taoTuGioHang(UUID nguoiDungId, DonHangRequest request) {
        NguoiDung nguoiDung = loadActiveUser(nguoiDungId);

        boolean isDirectBuyNow = request.getItems() != null && !request.getItems().isEmpty();
        GioHang gioHang = null;
        List<ChiTietGioHang> cartItemsToRemove = List.of();
        Map<UUID, Integer> requestedQtyByProduct = new LinkedHashMap<>();

        if (isDirectBuyNow) {
            // Mua ngay trực tiếp: chỉ tạo đơn cho đúng sản phẩm & số lượng được chọn, không
            // đụng giỏ hàng
            for (DonHangRequest.DirectItemRequest item : request.getItems()) {
                if (item.getSanPhamId() == null || item.getSoLuong() == null || item.getSoLuong() <= 0) {
                    throw new BadRequestException("Sản phẩm hoặc số lượng đặt mua không hợp lệ");
                }
                requestedQtyByProduct.merge(item.getSanPhamId(), item.getSoLuong(), Integer::sum);
            }
            if (requestedQtyByProduct.isEmpty()) {
                throw new BadRequestException("Vui lòng chọn ít nhất một sản phẩm để đặt hàng");
            }
        } else {
            gioHang = gioHangRepository.findByNguoiDungId(nguoiDungId)
                    .orElseThrow(() -> new BadRequestException("Giỏ hàng của bạn đang trống"));

            List<ChiTietGioHang> allCartItems = chiTietGioHangRepository.findByGioHangId(gioHang.getId());
            if (allCartItems.isEmpty()) {
                throw new BadRequestException("Giỏ hàng của bạn đang trống");
            }

            if (request.getChiTietGioHangIds() != null && !request.getChiTietGioHangIds().isEmpty()) {
                cartItemsToRemove = allCartItems.stream()
                        .filter(ct -> request.getChiTietGioHangIds().contains(ct.getId()))
                        .collect(Collectors.toList());
                if (cartItemsToRemove.isEmpty()) {
                    throw new BadRequestException("Không tìm thấy sản phẩm đã chọn trong giỏ hàng của bạn");
                }
            } else {
                cartItemsToRemove = allCartItems;
            }

            for (ChiTietGioHang ct : cartItemsToRemove) {
                if (ct.getSanPham() == null || ct.getSanPham().getId() == null
                        || ct.getSoLuong() == null || ct.getSoLuong() <= 0) {
                    throw new BadRequestException("Dữ liệu sản phẩm trong giỏ hàng không hợp lệ");
                }
                requestedQtyByProduct.merge(ct.getSanPham().getId(), ct.getSoLuong(), Integer::sum);
            }
        }

        // Đơn mua riêng lẻ LUÔN là DON_LE, mặc định GIAO_HANG_TAN_NOI và
        // ho_so_nhan_nuoi_id = NULL
        // (Đơn mua sản phẩm đi kèm nhận nuôi được tạo riêng qua endpoint POST
        // /api/don-hang/mua-kem)
        String finalAddress = request.getDiaChiGiaoHang() != null ? request.getDiaChiGiaoHang().trim() : "";
        if (finalAddress.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập địa chỉ giao hàng");
        }

        // Thanh toán qua ngân hàng (VN_PAY / NCB): bắt buộc hoàn tất xác thực thanh toán trước khi tạo đơn
        boolean isBankPayment = request.getPhuongThucThanhToan() == PhuongThucThanhToan.VN_PAY;
        if (isBankPayment) {
            if (request.getNcbPayment() == null) {
                throw new BadRequestException("Đơn hàng thanh toán ngân hàng chỉ được tạo sau khi hoàn tất thanh toán NCB.");
            }
            validateNcbPayment(request.getNcbPayment());
        }

        String baseNote = request.getGhiChu() != null ? request.getGhiChu().trim() : null;
        String finalNote = isBankPayment
                ? ((baseNote != null && !baseNote.isBlank() ? baseNote + " | " : "") + "[Thanh toán NCB thành công]")
                : baseNote;

        DonHang donHang = DonHang.builder()
                .nguoiDung(nguoiDung)
                .hoSoNhanNuoi(null)
                .ngayDat(LocalDateTime.now())
                .phuongThucThanhToan(request.getPhuongThucThanhToan())
                .trangThaiThanhToan(isBankPayment ? TrangThaiThanhToan.DA_THANH_TOAN : TrangThaiThanhToan.CHUA_THANH_TOAN)
                .thoiGianThanhToan(isBankPayment ? LocalDateTime.now() : null)
                .phuongThucNhan(PhuongThucNhan.GIAO_HANG_TAN_NOI)
                .loaiDonHang(LoaiDonHang.DON_LE)
                .diaChiGiaoHang(finalAddress)
                .trangThai(TrangThaiDonHang.CHO_XAC_NHAN)
                .ghiChu(finalNote)
                .khachDaChuyenKhoan(isBankPayment)
                .build();

        DonHang saved = donHangRepository.save(donHang);

        BigDecimal tongTien = processAndDeductOrderItems(saved, requestedQtyByProduct);
        saved.setTongTien(tongTien);
        saved = donHangRepository.save(saved);

        if (!isDirectBuyNow) {
            if (request.getChiTietGioHangIds() != null && !request.getChiTietGioHangIds().isEmpty()) {
                chiTietGioHangRepository.deleteAll(cartItemsToRemove);
            } else {
                chiTietGioHangRepository.deleteByGioHangId(gioHang.getId());
            }
        }

        return donHangMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public DonHangResponse taoDonMuaKem(UUID nguoiDungId, BundleOrderRequest request) {
        NguoiDung nguoiDung = loadActiveUser(nguoiDungId);
        HoSoNhanNuoi linkedHoSo = adoptionBundleValidator.validateEligibleForBundle(
                nguoiDungId, request.getHoSoNhanNuoiId());

        Map<UUID, Integer> mergedItems = new LinkedHashMap<>();
        for (BundleOrderRequest.BundleItemRequest item : request.getItems()) {
            if (item.getSanPhamId() == null || item.getSoLuong() == null || item.getSoLuong() <= 0) {
                throw new BadRequestException("Sản phẩm hoặc số lượng mua kèm không hợp lệ");
            }
            mergedItems.merge(item.getSanPhamId(), item.getSoLuong(), Integer::sum);
        }
        if (mergedItems.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn ít nhất một sản phẩm để mua kèm thú cưng");
        }

        // Thanh toán qua ngân hàng (VN_PAY / NCB): bắt buộc hoàn tất xác thực thanh toán trước khi tạo đơn
        boolean isBankPayment = request.getPhuongThucThanhToan() == PhuongThucThanhToan.VN_PAY;
        if (isBankPayment) {
            if (request.getNcbPayment() == null) {
                throw new BadRequestException("Đơn mua kèm thanh toán ngân hàng chỉ được tạo sau khi hoàn tất thanh toán NCB.");
            }
            validateNcbPayment(request.getNcbPayment());
        }

        String baseNote = request.getGhiChu() != null ? request.getGhiChu().trim() : null;
        String finalNote = isBankPayment
                ? ((baseNote != null && !baseNote.isBlank() ? baseNote + " | " : "") + "[Thanh toán NCB thành công]")
                : baseNote;

        // Đơn mua kèm LUÔN nhận trực tiếp tại cửa hàng/trung tâm cùng thú cưng, không
        // giao hàng tận nhà
        DonHang donHang = DonHang.builder()
                .nguoiDung(nguoiDung)
                .hoSoNhanNuoi(linkedHoSo)
                .ngayDat(LocalDateTime.now())
                .phuongThucThanhToan(request.getPhuongThucThanhToan())
                .trangThaiThanhToan(isBankPayment ? TrangThaiThanhToan.DA_THANH_TOAN : TrangThaiThanhToan.CHUA_THANH_TOAN)
                .thoiGianThanhToan(isBankPayment ? LocalDateTime.now() : null)
                .phuongThucNhan(PhuongThucNhan.NHAN_TAI_CUA_HANG)
                .loaiDonHang(LoaiDonHang.MUA_KEM_NHAN_NUOI)
                .diaChiGiaoHang(STORE_PICKUP_ADDRESS)
                .trangThai(TrangThaiDonHang.CHO_XAC_NHAN)
                .ghiChu(finalNote)
                .khachDaChuyenKhoan(isBankPayment)
                .build();

        DonHang saved = donHangRepository.save(donHang);

        BigDecimal tongTien = processAndDeductOrderItems(saved, mergedItems);
        saved.setTongTien(tongTien);
        saved = donHangRepository.save(saved);

        return donHangMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DonHangResponse> getByNguoiDung(UUID nguoiDungId) {
        return donHangRepository.findByNguoiDungIdOrderByNgayDatDesc(nguoiDungId)
                .stream().map(donHangMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DonHangResponse> getByHoSoNhanNuoi(UUID hoSoNhanNuoiId, UUID currentUserId, boolean isStaff) {
        HoSoNhanNuoi hoSo = hoSoNhanNuoiRepository.findById(hoSoNhanNuoiId)
                .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", hoSoNhanNuoiId));

        if (!isStaff && (hoSo.getNguoiDung() == null || !hoSo.getNguoiDung().getId().equals(currentUserId))) {
            throw new AccessDeniedException("Bạn không có quyền xem đơn mua kèm của hồ sơ nhận nuôi này");
        }

        return donHangRepository.findByHoSoNhanNuoiIdOrderByNgayDatDesc(hoSoNhanNuoiId)
                .stream().map(donHangMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DonHangResponse> getAll() {
        return donHangRepository.findAll().stream()
                .sorted((a, b) -> {
                    if (a.getNgayDat() == null && b.getNgayDat() == null)
                        return 0;
                    if (a.getNgayDat() == null)
                        return 1;
                    if (b.getNgayDat() == null)
                        return -1;
                    return b.getNgayDat().compareTo(a.getNgayDat());
                })
                .map(donHangMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DonHangResponse> getByTrangThai(TrangThaiDonHang trangThai) {
        return donHangRepository.findByTrangThai(trangThai).stream()
                .map(donHangMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DonHangResponse> filterAdmin(String keyword, TrangThaiDonHang trangThai,
            TrangThaiThanhToan trangThaiThanhToan, PhuongThucNhan phuongThucNhan,
            LocalDate tuNgay, LocalDate denNgay, Pageable pageable) {
        Specification<DonHang> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();

            if (keyword != null && !keyword.isBlank()) {
                String trimmed = keyword.trim();
                String pattern = "%" + trimmed.toLowerCase() + "%";
                Join<DonHang, NguoiDung> nguoiDungJoin = root.join("nguoiDung", JoinType.LEFT);
                var keywordPredicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
                keywordPredicates.add(builder.like(builder.lower(nguoiDungJoin.get("hoTen")), pattern));
                keywordPredicates.add(builder.like(builder.lower(nguoiDungJoin.get("soDienThoai")), pattern));
                keywordPredicates.add(builder.like(builder.lower(root.get("diaChiGiaoHang")), pattern));
                keywordPredicates.add(builder.like(builder.lower(root.get("ghiChu")), pattern));
                keywordPredicates.add(builder.like(builder.lower(root.get("id").as(String.class)), pattern));
                try {
                    UUID uuid = UUID.fromString(trimmed);
                    keywordPredicates.add(builder.equal(root.get("id"), uuid));
                } catch (IllegalArgumentException ignored) {
                }
                predicates.add(builder.or(keywordPredicates.toArray(new jakarta.persistence.criteria.Predicate[0])));
            }

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            if (trangThaiThanhToan != null) {
                predicates.add(builder.equal(root.get("trangThaiThanhToan"), trangThaiThanhToan));
            }
            if (phuongThucNhan != null) {
                predicates.add(builder.equal(root.get("phuongThucNhan"), phuongThucNhan));
            }
            if (tuNgay != null) {
                predicates.add(builder.greaterThanOrEqualTo(root.get("ngayDat"), tuNgay.atStartOfDay()));
            }
            if (denNgay != null) {
                predicates.add(builder.lessThan(root.get("ngayDat"), denNgay.plusDays(1).atStartOfDay()));
            }

            com.example.petup.utils.SpecificationUtils.applyPriorityStatusOrder(
                    root, query, builder, "trangThai", TrangThaiDonHang.CHO_XAC_NHAN, pageable, "ngayDat");
            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return donHangRepository
                .findAll(specification, com.example.petup.utils.SpecificationUtils.withoutSort(pageable))
                .map(donHangMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DonHangResponse> filterCuaToi(UUID nguoiDungId, String keyword, TrangThaiDonHang trangThai,
            Pageable pageable) {
        Specification<DonHang> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(builder.equal(root.get("nguoiDung").get("id"), nguoiDungId));

            if (keyword != null && !keyword.isBlank()) {
                String trimmed = keyword.trim();
                String pattern = "%" + trimmed.toLowerCase() + "%";
                Join<DonHang, HoSoNhanNuoi> hoSoJoin = root.join("hoSoNhanNuoi", JoinType.LEFT);
                Join<HoSoNhanNuoi, ThuCung> thuCungJoin = hoSoJoin.join("thuCung", JoinType.LEFT);

                var chiTietSub = query.subquery(UUID.class);
                var chiTietRoot = chiTietSub.from(ChiTietDonHang.class);
                Join<ChiTietDonHang, SanPham> sanPhamJoin = chiTietRoot.join("sanPham", JoinType.LEFT);
                chiTietSub.select(chiTietRoot.get("id")).where(
                        builder.equal(chiTietRoot.get("donHang"), root),
                        builder.like(builder.lower(sanPhamJoin.get("tenSanPham")), pattern));

                var keywordPredicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
                keywordPredicates.add(builder.like(builder.lower(root.get("id").as(String.class)), pattern));
                keywordPredicates.add(builder.exists(chiTietSub));
                keywordPredicates.add(builder.like(builder.lower(thuCungJoin.get("tenThuCung")), pattern));
                try {
                    UUID uuid = UUID.fromString(trimmed);
                    keywordPredicates.add(builder.equal(root.get("id"), uuid));
                } catch (IllegalArgumentException ignored) {
                }
                predicates.add(builder.or(keywordPredicates.toArray(new jakarta.persistence.criteria.Predicate[0])));
            }

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }

            com.example.petup.utils.SpecificationUtils.applyPriorityStatusOrder(
                    root, query, builder, "trangThai", TrangThaiDonHang.DANG_CHUAN_BI, pageable, "ngayDat");
            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return donHangRepository
                .findAll(specification, com.example.petup.utils.SpecificationUtils.withoutSort(pageable))
                .map(donHangMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public DonHangResponse getById(UUID id) {
        return donHangMapper.toResponse(findById(id));
    }

    @Override
    @Transactional(readOnly = true)
    public DonHangResponse.BankTransferInfo getBankTransferInfo(UUID id, UUID currentUserId, boolean isStaff) {
        DonHang donHang = findById(id);
        if (!isStaff && (donHang.getNguoiDung() == null || !donHang.getNguoiDung().getId().equals(currentUserId))) {
            throw new AccessDeniedException("Bạn không có quyền xem thông tin thanh toán của đơn hàng này");
        }
        return donHangMapper.buildBankTransferInfo(donHang);
    }

    @Override
    @Transactional
    public DonHangResponse xacNhanDaChuyenKhoan(UUID id, UUID nguoiDungId, BankTransferConfirmRequest request) {
        DonHang donHang = findById(id);
        if (donHang.getNguoiDung() == null || !donHang.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new AccessDeniedException("Bạn không có quyền xác nhận chuyển khoản cho đơn hàng của người khác");
        }
        if (donHang.getTrangThai() == TrangThaiDonHang.DA_HUY) {
            throw new BadRequestException("Đơn hàng đã bị hủy, không thể xác nhận chuyển khoản");
        }
        if (donHang.getTrangThaiThanhToan() == TrangThaiThanhToan.DA_THANH_TOAN) {
            throw new BadRequestException("Đơn hàng này đã được xác nhận thanh toán trước đó");
        }
        if (donHang.getPhuongThucThanhToan() != PhuongThucThanhToan.CHUYEN_KHOAN
                && donHang.getPhuongThucThanhToan() != PhuongThucThanhToan.VN_PAY) {
            throw new BadRequestException("Đơn hàng này không sử dụng phương thức thanh toán chuyển khoản ngân hàng");
        }

        donHang.setKhachDaChuyenKhoan(true);
        if (request != null && request.getAnhMinhChungThanhToan() != null
                && !request.getAnhMinhChungThanhToan().isBlank()) {
            donHang.setAnhMinhChungThanhToan(request.getAnhMinhChungThanhToan().trim());
        }
        if (request != null && request.getGhiChuThanhToan() != null && !request.getGhiChuThanhToan().isBlank()) {
            String prev = donHang.getGhiChu() != null && !donHang.getGhiChu().isBlank()
                    ? donHang.getGhiChu() + " | "
                    : "";
            donHang.setGhiChu(prev + "[Xác nhận CK: " + request.getGhiChuThanhToan().trim() + "]");
        }

        return donHangMapper.toResponse(donHangRepository.save(donHang));
    }

    @Override
    @Transactional
    public DonHangResponse thanhToanNcbSandbox(UUID id, UUID nguoiDungId, NcbPaymentRequest request) {
        DonHang donHang = findById(id);
        if (donHang.getNguoiDung() == null || !donHang.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new AccessDeniedException("Bạn không có quyền thanh toán cho đơn hàng của người khác");
        }
        if (donHang.getTrangThai() == TrangThaiDonHang.DA_HUY) {
            throw new BadRequestException("Đơn hàng đã bị hủy, không thể tiến hành thanh toán");
        }
        if (donHang.getTrangThaiThanhToan() == TrangThaiThanhToan.DA_THANH_TOAN) {
            throw new BadRequestException("Đơn hàng này đã được thanh toán thành công trước đó");
        }

        validateNcbPayment(request);

        donHang.setPhuongThucThanhToan(PhuongThucThanhToan.VN_PAY);
        donHang.setTrangThaiThanhToan(TrangThaiThanhToan.DA_THANH_TOAN);
        donHang.setThoiGianThanhToan(LocalDateTime.now());
        donHang.setKhachDaChuyenKhoan(true);

        String prevNote = donHang.getGhiChu() != null && !donHang.getGhiChu().isBlank()
                ? donHang.getGhiChu() + " | "
                : "";
        donHang.setGhiChu(prevNote + "[Thanh toán NCB thành công]");

        return donHangMapper.toResponse(donHangRepository.save(donHang));
    }

    private void validateNcbPayment(NcbPaymentRequest request) {
        if (request == null) {
            throw new BadRequestException("Thiếu thông tin thanh toán ngân hàng NCB.");
        }
        String cleanedCard = request.getSoThe() != null ? request.getSoThe().replaceAll("[\\s-]", "").trim() : "";
        String cleanedHolder = request.getTenChuThe() != null
                ? request.getTenChuThe().trim().replaceAll("\\s+", " ").toUpperCase()
                : "";
        String cleanedIssueDate = request.getNgayPhatHanh() != null ? request.getNgayPhatHanh().trim() : "";
        String cleanedOtp = request.getMaOtp() != null ? request.getMaOtp().trim() : "";

        if (!cleanedCard.matches("^970419\\d{10,13}$")) {
            throw new BadRequestException("Số thẻ NCB không hợp lệ. Vui lòng kiểm tra lại số thẻ nội địa NCB.");
        }
        if (cleanedHolder.length() < 2) {
            throw new BadRequestException("Vui lòng nhập tên chủ thẻ hợp lệ.");
        }
        if (!cleanedIssueDate.matches("^(0[1-9]|1[0-2])/\\d{2}$")) {
            throw new BadRequestException("Ngày phát hành không đúng định dạng MM/YY.");
        }
        if (!cleanedOtp.matches("^\\d{6}$")) {
            throw new BadRequestException("Mã xác thực OTP phải gồm 6 chữ số.");
        }
    }

    @Override
    @Transactional
    public DonHangResponse capNhatTrangThai(UUID id, TrangThaiDonHang trangThai) {
        return capNhatTrangThai(id, trangThai, null);
    }

    @Override
    @Transactional
    public DonHangResponse capNhatTrangThai(UUID id, TrangThaiDonHang trangThai, String anhMinhChungGiaoHang) {
        if (trangThai == null) {
            throw new BadRequestException("Trạng thái đơn hàng không hợp lệ");
        }

        DonHang donHang = findById(id);
        TrangThaiDonHang current = donHang.getTrangThai();

        if (current == TrangThaiDonHang.DA_GIAO) {
            throw new BadRequestException("Đơn hàng đã được giao thành công, không thể thay đổi trạng thái nữa");
        }
        if (current == TrangThaiDonHang.DA_HUY) {
            throw new BadRequestException("Đơn hàng đã bị hủy, không thể thay đổi trạng thái");
        }
        if (current == trangThai) {
            if (anhMinhChungGiaoHang != null && !anhMinhChungGiaoHang.trim().isEmpty()) {
                donHang.setAnhMinhChungGiaoHang(anhMinhChungGiaoHang.trim());
                return donHangMapper.toResponse(donHangRepository.save(donHang));
            }
            return donHangMapper.toResponse(donHang);
        }

        if (trangThai != TrangThaiDonHang.DA_HUY && isWaitingCustomerDecision(donHang)) {
            throw new BadRequestException(
                    "Đơn nhận nuôi liên kết đã bị hủy. Vui lòng chờ khách hàng chọn phương án xử lý đơn hàng!");
        }

        validateStatusTransition(donHang, current, trangThai);

        if (trangThai == TrangThaiDonHang.DA_GIAO) {
            String trimmedProof = (anhMinhChungGiaoHang != null && !anhMinhChungGiaoHang.trim().isEmpty())
                    ? anhMinhChungGiaoHang.trim()
                    : (donHang.getAnhMinhChungGiaoHang() != null && !donHang.getAnhMinhChungGiaoHang().trim().isEmpty()
                            ? donHang.getAnhMinhChungGiaoHang().trim()
                            : null);
            if (trimmedProof == null) {
                throw new BadRequestException(
                        "Vui lòng tải lên ảnh minh chứng giao hàng trước khi xác nhận Đã giao!");
            }
            donHang.setAnhMinhChungGiaoHang(trimmedProof);
        } else if (anhMinhChungGiaoHang != null && !anhMinhChungGiaoHang.trim().isEmpty()) {
            donHang.setAnhMinhChungGiaoHang(anhMinhChungGiaoHang.trim());
        }

        if (trangThai == TrangThaiDonHang.DA_HUY) {
            restoreInventory(id);
            if (donHang.getTrangThaiThanhToan() == TrangThaiThanhToan.DA_THANH_TOAN) {
                donHang.setTrangThaiThanhToan(TrangThaiThanhToan.DA_HOAN_TIEN);
            }
        }

        donHang.setTrangThai(trangThai);

        if (trangThai == TrangThaiDonHang.DA_GIAO
                && donHang.getPhuongThucThanhToan() == PhuongThucThanhToan.TIEN_MAT) {
            donHang.setTrangThaiThanhToan(TrangThaiThanhToan.DA_THANH_TOAN);
            donHang.setThoiGianThanhToan(LocalDateTime.now());
        }
        return donHangMapper.toResponse(donHangRepository.save(donHang));
    }

    private boolean isWaitingCustomerDecision(DonHang donHang) {
        if (donHang == null) return false;
        HoSoNhanNuoi hs = donHang.getHoSoNhanNuoi();
        return hs != null
                && hs.getTrangThai() == TrangThaiNhanNuoi.DA_HUY
                && donHang.getLoaiDonHang() == LoaiDonHang.MUA_KEM_NHAN_NUOI
                && donHang.getTrangThai() != TrangThaiDonHang.DA_GIAO
                && donHang.getTrangThai() != TrangThaiDonHang.DA_HUY;
    }

    private boolean isPickupOrder(DonHang donHang) {
        return donHang.getPhuongThucNhan() == PhuongThucNhan.NHAN_TAI_CUA_HANG
                || donHang.getLoaiDonHang() == LoaiDonHang.MUA_KEM_NHAN_NUOI;
    }

    private void validateStatusTransition(DonHang donHang, TrangThaiDonHang current, TrangThaiDonHang next) {
        if (current == null) {
            return;
        }
        boolean pickup = isPickupOrder(donHang);
        switch (current) {
            case CHO_XAC_NHAN:
                if (next != TrangThaiDonHang.DANG_CHUAN_BI && next != TrangThaiDonHang.DA_HUY) {
                    throw new BadRequestException(
                            "Đơn hàng đang ở trạng thái Chờ xác nhận, chỉ có thể xác nhận sang Đang chuẩn bị hoặc Hủy đơn");
                }
                break;
            case DANG_CHUAN_BI:
                if (pickup) {
                    if (next != TrangThaiDonHang.CHO_GIAO && next != TrangThaiDonHang.DA_HUY) {
                        throw new BadRequestException(
                                "Đơn nhận tại cửa hàng đang chuẩn bị chỉ có thể chuyển sang Chờ bàn giao hoặc Hủy đơn, không thể quay lại trạng thái trước");
                    }
                } else {
                    if (next != TrangThaiDonHang.DANG_GIAO && next != TrangThaiDonHang.DA_HUY) {
                        throw new BadRequestException(
                                "Đơn giao hàng tận nơi đang chuẩn bị chỉ có thể chuyển sang Đang giao hoặc Hủy đơn, không thể quay lại trạng thái trước");
                    }
                }
                break;
            case CHO_GIAO:
                if (!pickup) {
                    throw new BadRequestException("Trạng thái Chờ bàn giao chỉ áp dụng cho đơn nhận tại cửa hàng");
                }
                if (next != TrangThaiDonHang.DA_GIAO && next != TrangThaiDonHang.DA_HUY) {
                    throw new BadRequestException(
                            "Đơn hàng đang ở trạng thái Chờ bàn giao, chỉ có thể xác nhận Đã giao hoặc Hủy đơn, không thể quay lại trạng thái trước");
                }
                break;
            case DANG_GIAO:
                if (next != TrangThaiDonHang.DA_GIAO && next != TrangThaiDonHang.DA_HUY) {
                    throw new BadRequestException(
                            "Đơn hàng đang được giao, chỉ có thể xác nhận Đã giao hoặc Hủy đơn, không thể quay lại trạng thái trước");
                }
                break;
            case DA_GIAO:
                throw new BadRequestException("Đơn hàng đã được giao thành công, không thể thay đổi trạng thái nữa");
            case DA_HUY:
                throw new BadRequestException("Đơn hàng đã bị hủy, không thể thay đổi trạng thái");
        }
    }

    @Override
    @Transactional
    public DonHangResponse capNhatGiaoHang(UUID id, TrangThaiDonHang trangThai, String diaChiGiaoHang, String ghiChu) {
        return capNhatGiaoHang(id, trangThai, diaChiGiaoHang, ghiChu, null);
    }

    @Override
    @Transactional
    public DonHangResponse capNhatGiaoHang(UUID id, TrangThaiDonHang trangThai, String diaChiGiaoHang, String ghiChu,
            String anhMinhChungGiaoHang) {
        DonHang donHang = findById(id);
        if (diaChiGiaoHang != null && !diaChiGiaoHang.trim().isEmpty()) {
            donHang.setDiaChiGiaoHang(diaChiGiaoHang.trim());
        }
        if (ghiChu != null) {
            donHang.setGhiChu(ghiChu.trim());
        }
        if (anhMinhChungGiaoHang != null && !anhMinhChungGiaoHang.trim().isEmpty()) {
            donHang.setAnhMinhChungGiaoHang(anhMinhChungGiaoHang.trim());
        }
        if (trangThai != null && trangThai != donHang.getTrangThai()) {
            return capNhatTrangThai(id, trangThai, anhMinhChungGiaoHang);
        }
        return donHangMapper.toResponse(donHangRepository.save(donHang));
    }

    @Override
    @Transactional
    public DonHangResponse capNhatTrangThaiThanhToan(UUID id, TrangThaiThanhToan trangThaiThanhToan) {
        DonHang donHang = findById(id);
        donHang.setTrangThaiThanhToan(trangThaiThanhToan);
        if (trangThaiThanhToan == TrangThaiThanhToan.DA_THANH_TOAN) {
            donHang.setThoiGianThanhToan(LocalDateTime.now());
            donHang.setKhachDaChuyenKhoan(true);
        } else if (trangThaiThanhToan == TrangThaiThanhToan.CHUA_THANH_TOAN) {
            donHang.setThoiGianThanhToan(null);
        }
        return donHangMapper.toResponse(donHangRepository.save(donHang));
    }

    @Override
    @Transactional
    public void huy(UUID id, UUID nguoiDungId) {
        huy(id, nguoiDungId, null);
    }

    @Override
    @Transactional
    public void huy(UUID id, UUID nguoiDungId, String lyDoHuy) {
        DonHang donHang = findById(id);

        if (!donHang.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new BadRequestException("Bạn không có quyền hủy đơn hàng này");
        }
        if (donHang.getTrangThai() == TrangThaiDonHang.DA_GIAO) {
            throw new BadRequestException("Đơn hàng đã giao thành công, không thể hủy đơn");
        }
        if (donHang.getTrangThai() == TrangThaiDonHang.DA_HUY) {
            throw new BadRequestException("Đơn hàng này đã bị hủy trước đó");
        }
        if (donHang.getTrangThai() != TrangThaiDonHang.CHO_XAC_NHAN
                && donHang.getTrangThai() != TrangThaiDonHang.DANG_CHUAN_BI) {
            throw new BadRequestException("Chỉ có thể hủy đơn khi đang chờ xác nhận hoặc đang chuẩn bị hàng");
        }

        restoreInventory(id);

        donHang.setTrangThai(TrangThaiDonHang.DA_HUY);
        if (lyDoHuy != null && !lyDoHuy.trim().isEmpty()) {
            String prev = donHang.getGhiChu() != null && !donHang.getGhiChu().isBlank()
                    ? donHang.getGhiChu() + " | "
                    : "";
            donHang.setGhiChu(prev + "[Lý do hủy đơn: " + lyDoHuy.trim() + "]");
        }
        if (donHang.getTrangThaiThanhToan() == TrangThaiThanhToan.DA_THANH_TOAN) {
            donHang.setTrangThaiThanhToan(TrangThaiThanhToan.DA_HOAN_TIEN);
        }
        donHangRepository.save(donHang);
    }

    @Override
    @Transactional
    public DonHangResponse xuLyDonKemSauHuyNhanNuoi(UUID donHangId, UUID nguoiDungId, XuLyDonKemRequest request) {
        if (request == null || request.getHanhDong() == null || request.getHanhDong().trim().isEmpty()) {
            throw new BadRequestException("Vui lòng chọn phương án xử lý đơn hàng!");
        }

        DonHang donHang = findById(donHangId);
        if (donHang.getNguoiDung() == null || !donHang.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new AccessDeniedException("Bạn chỉ có quyền xử lý đơn hàng thuộc tài khoản của chính mình!");
        }

        if (!isWaitingCustomerDecision(donHang)) {
            throw new BadRequestException(
                    "Đơn hàng này không thuộc diện chờ chọn phương án xử lý sau khi hủy đơn nhận nuôi!");
        }

        String hanhDong = request.getHanhDong().trim().toUpperCase();
        String prevNote = (donHang.getGhiChu() != null && !donHang.getGhiChu().isBlank())
                ? donHang.getGhiChu().trim() + " | "
                : "";

        switch (hanhDong) {
            case "HUY_DON": {
                restoreInventory(donHang.getId());
                donHang.setTrangThai(TrangThaiDonHang.DA_HUY);
                donHang.setLoaiDonHang(LoaiDonHang.DON_LE);
                donHang.setHoSoNhanNuoi(null);
                if (donHang.getTrangThaiThanhToan() == TrangThaiThanhToan.DA_THANH_TOAN) {
                    donHang.setTrangThaiThanhToan(TrangThaiThanhToan.DA_HOAN_TIEN);
                }
                String lyDo = (request.getLyDoHuy() != null && !request.getLyDoHuy().trim().isEmpty())
                        ? request.getLyDoHuy().trim()
                        : "Khách hàng chọn hủy đơn sau khi đơn nhận nuôi bị hủy";
                donHang.setGhiChu(prevNote + "[Lý do hủy đơn: " + lyDo + "]");
                return donHangMapper.toResponse(donHangRepository.save(donHang));
            }
            case "NHAN_TAI_CUA_HANG": {
                donHang.setLoaiDonHang(LoaiDonHang.DON_LE);
                donHang.setHoSoNhanNuoi(null);
                donHang.setPhuongThucNhan(PhuongThucNhan.NHAN_TAI_CUA_HANG);
                donHang.setDiaChiGiaoHang("Nhận trực tiếp tại cửa hàng PetUp Đà Nẵng");
                donHang.setGhiChu(prevNote + "[Chuyển sang đơn lẻ · Nhận tại cửa hàng sau khi hủy đơn nhận nuôi]");
                return donHangMapper.toResponse(donHangRepository.save(donHang));
            }
            case "GIAO_HANG_TAN_NOI": {
                NguoiDung nd = donHang.getNguoiDung();
                String tenNhan = (request.getTenNguoiNhan() != null && !request.getTenNguoiNhan().trim().isEmpty())
                        ? request.getTenNguoiNhan().trim()
                        : (nd != null && nd.getHoTen() != null ? nd.getHoTen().trim() : "");
                String sdtNhan = (request.getSoDienThoai() != null && !request.getSoDienThoai().trim().isEmpty())
                        ? request.getSoDienThoai().trim()
                        : (nd != null && nd.getSoDienThoai() != null ? nd.getSoDienThoai().trim() : "");
                String diaChiNhan = (request.getDiaChiGiaoHang() != null && !request.getDiaChiGiaoHang().trim().isEmpty())
                        ? request.getDiaChiGiaoHang().trim()
                        : (nd != null && nd.getDiaChi() != null ? nd.getDiaChi().trim() : "");

                if (tenNhan.isEmpty()) {
                    throw new BadRequestException("Vui lòng nhập họ tên người nhận hàng!");
                }
                if (sdtNhan.isEmpty()) {
                    throw new BadRequestException("Vui lòng nhập số điện thoại người nhận hàng!");
                }
                String cleanedPhone = sdtNhan.replaceAll("[\\s.-]", "");
                if (!cleanedPhone.matches("^(0|\\+84)\\d{9,10}$")) {
                    throw new BadRequestException("Số điện thoại người nhận không hợp lệ!");
                }
                if (diaChiNhan.isEmpty()) {
                    throw new BadRequestException("Vui lòng nhập địa chỉ giao hàng tận nơi!");
                }

                // Cập nhật bổ sung vào hồ sơ người dùng nếu đang thiếu
                if (nd != null) {
                    boolean changed = false;
                    if (nd.getHoTen() == null || nd.getHoTen().isBlank()) {
                        nd.setHoTen(tenNhan);
                        changed = true;
                    }
                    if (nd.getSoDienThoai() == null || nd.getSoDienThoai().isBlank()) {
                        nd.setSoDienThoai(sdtNhan);
                        changed = true;
                    }
                    if (nd.getDiaChi() == null || nd.getDiaChi().isBlank()) {
                        nd.setDiaChi(diaChiNhan);
                        changed = true;
                    }
                    if (changed) {
                        nguoiDungRepository.save(nd);
                    }
                }

                donHang.setLoaiDonHang(LoaiDonHang.DON_LE);
                donHang.setHoSoNhanNuoi(null);
                donHang.setPhuongThucNhan(PhuongThucNhan.GIAO_HANG_TAN_NOI);
                donHang.setDiaChiGiaoHang(diaChiNhan);
                // Nếu đơn đang ở CHO_GIAO (chờ nhận tại cửa hàng), chuyển về DANG_CHUAN_BI để giao vận chuyển
                if (donHang.getTrangThai() == TrangThaiDonHang.CHO_GIAO) {
                    donHang.setTrangThai(TrangThaiDonHang.DANG_CHUAN_BI);
                }
                donHang.setGhiChu(prevNote + "[Chuyển sang đơn lẻ · Giao hàng tận nơi | Người nhận: "
                        + tenNhan + " - SĐT: " + sdtNhan + "]");
                return donHangMapper.toResponse(donHangRepository.save(donHang));
            }
            default:
                throw new BadRequestException(
                        "Phương án xử lý không hợp lệ. Chỉ chấp nhận HUY_DON, NHAN_TAI_CUA_HANG hoặc GIAO_HANG_TAN_NOI.");
        }
    }

    private NguoiDung loadActiveUser(UUID nguoiDungId) {
        NguoiDung nguoiDung = nguoiDungRepository.findById(nguoiDungId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDungId));
        if (nguoiDung.getNgayXoa() != null || !Boolean.TRUE.equals(nguoiDung.getTrangThai())) {
            throw new BadRequestException("Tài khoản người dùng đã bị khóa hoặc không còn hoạt động");
        }
        return nguoiDung;
    }

    private BigDecimal processAndDeductOrderItems(DonHang savedOrder, Map<UUID, Integer> qtyByProductId) {
        BigDecimal tongTien = BigDecimal.ZERO;

        for (Map.Entry<UUID, Integer> entry : qtyByProductId.entrySet()) {
            UUID sanPhamId = entry.getKey();
            int soLuong = entry.getValue();

            SanPham sp = sanPhamRepository.findById(sanPhamId)
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy sản phẩm trong hệ thống"));

            if (sp.getNgayXoa() != null || sp.getTrangThai() == TrangThaiSanPham.NGUNG_BAN) {
                throw new BadRequestException("Sản phẩm \"" + sp.getTenSanPham() + "\" hiện đã ngừng kinh doanh");
            }
            if (soLuong <= 0) {
                throw new BadRequestException(
                        "Số lượng đặt hàng không hợp lệ cho sản phẩm \"" + sp.getTenSanPham() + "\"");
            }
            int tonHienTai = sp.getSoLuongTon() != null ? sp.getSoLuongTon() : 0;
            if (tonHienTai <= 0 || sp.getTrangThai() == TrangThaiSanPham.HET_HANG) {
                throw new BadRequestException("Sản phẩm \"" + sp.getTenSanPham() + "\" hiện đã hết hàng");
            }
            if (tonHienTai < soLuong) {
                throw new BadRequestException(
                        "Sản phẩm \"" + sp.getTenSanPham() + "\" không đủ số lượng tồn kho (còn: " + tonHienTai + ")");
            }

            BigDecimal giaBan = sp.getGiaBan() != null ? sp.getGiaBan() : BigDecimal.ZERO;
            BigDecimal donGia = giaBan;
            if (sp.getPhanTramGiam() != null && sp.getPhanTramGiam().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal discount = giaBan.multiply(sp.getPhanTramGiam())
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                donGia = giaBan.subtract(discount).max(BigDecimal.ZERO);
            }
            BigDecimal thanhTien = donGia.multiply(BigDecimal.valueOf(soLuong));
            tongTien = tongTien.add(thanhTien);

            ChiTietDonHang ctDh = ChiTietDonHang.builder()
                    .donHang(savedOrder)
                    .sanPham(sp)
                    .soLuong(soLuong)
                    .donGia(donGia)
                    .build();
            chiTietDonHangRepository.save(ctDh);

            int tonMoi = tonHienTai - soLuong;
            sp.setSoLuongTon(tonMoi);
            if (tonMoi == 0) {
                sp.setTrangThai(TrangThaiSanPham.HET_HANG);
            }
            sanPhamRepository.save(sp);
        }

        return tongTien;
    }

    private void restoreInventory(UUID donHangId) {
        List<ChiTietDonHang> chiTiet = chiTietDonHangRepository.findByDonHangId(donHangId);
        for (ChiTietDonHang ct : chiTiet) {
            SanPham sp = ct.getSanPham();
            int tonCu = sp.getSoLuongTon() != null ? sp.getSoLuongTon() : 0;
            sp.setSoLuongTon(tonCu + ct.getSoLuong());
            if (sp.getTrangThai() == TrangThaiSanPham.HET_HANG && sp.getSoLuongTon() > 0) {
                sp.setTrangThai(TrangThaiSanPham.DANG_BAN);
            }
            sanPhamRepository.save(sp);
        }
    }

    private DonHang findById(UUID id) {
        return donHangRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("DonHang", "id", id));
    }
}
