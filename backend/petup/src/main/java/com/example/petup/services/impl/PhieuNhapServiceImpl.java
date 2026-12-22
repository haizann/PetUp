package com.example.petup.services.impl;

import com.example.petup.dtos.request.PhieuNhapRequest;
import com.example.petup.dtos.response.PhieuNhapResponse;
import com.example.petup.entities.ChiTietPhieuNhap;
import com.example.petup.entities.DanhMucSanPham;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.NhaCungCap;
import com.example.petup.entities.PhieuNhap;
import com.example.petup.entities.SanPham;
import com.example.petup.enums.TrangThaiPhieuNhap;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.ChiTietPhieuNhapRepository;
import com.example.petup.repositories.DanhMucSanPhamRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.repositories.NhaCungCapRepository;
import com.example.petup.repositories.PhieuNhapRepository;
import com.example.petup.repositories.SanPhamRepository;
import com.example.petup.services.PhieuNhapService;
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
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PhieuNhapServiceImpl implements PhieuNhapService {

    private final PhieuNhapRepository phieuNhapRepository;
    private final ChiTietPhieuNhapRepository chiTietRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final SanPhamRepository sanPhamRepository;
    private final DanhMucSanPhamRepository danhMucRepository;
    private final NhaCungCapRepository nhaCungCapRepository;

    @Override
    @Transactional
    public PhieuNhapResponse tao(UUID nhanVienId, PhieuNhapRequest request) {
        NguoiDung nhanVien = nguoiDungRepository.findById(nhanVienId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nhanVienId));

        NhaCungCap nhaCungCap = resolveNhaCungCapForImport(request);
        if (request.getChiTietPhieuNhaps() == null || request.getChiTietPhieuNhaps().isEmpty()) {
            throw new BadRequestException("Phiếu nhập phải có ít nhất một sản phẩm");
        }

        TrangThaiPhieuNhap targetStatus = request.getTrangThai() != null
                ? request.getTrangThai()
                : TrangThaiPhieuNhap.DA_HOAN_THANH;
        boolean isDraft = targetStatus == TrangThaiPhieuNhap.BAN_NHAP;

        PhieuNhap phieuNhap = PhieuNhap.builder()
                .nhanVien(nhanVien)
                .ngayNhap(LocalDateTime.now())
                .tongTien(BigDecimal.ZERO)
                .nhaCungCap(nhaCungCap)
                .trangThai(targetStatus)
                .ghiChu(request.getGhiChu())
                .build();

        PhieuNhap saved = phieuNhapRepository.save(phieuNhap);
        BigDecimal tongTien = saveImportDetails(saved, request.getChiTietPhieuNhaps(), isDraft);

        saved.setTongTien(tongTien);
        return toResponse(phieuNhapRepository.save(saved));
    }

    @Override
    @Transactional
    public PhieuNhapResponse capNhat(UUID id, PhieuNhapRequest request) {
        PhieuNhap phieu = findById(id);
        if (phieu.getTrangThai() != TrangThaiPhieuNhap.BAN_NHAP) {
            throw new BadRequestException("Chỉ có thể chỉnh sửa phiếu nhập đang ở trạng thái BẢN NHÁP");
        }

        NhaCungCap nhaCungCap = resolveNhaCungCapForImport(request);
        if (request.getChiTietPhieuNhaps() == null || request.getChiTietPhieuNhaps().isEmpty()) {
            throw new BadRequestException("Phiếu nhập phải có ít nhất một sản phẩm");
        }

        TrangThaiPhieuNhap targetStatus = request.getTrangThai() != null
                ? request.getTrangThai()
                : TrangThaiPhieuNhap.BAN_NHAP;
        boolean isDraft = targetStatus == TrangThaiPhieuNhap.BAN_NHAP;

        phieu.setNhaCungCap(nhaCungCap);
        phieu.setGhiChu(request.getGhiChu());
        phieu.setTrangThai(targetStatus);
        if (!isDraft) {
            phieu.setNgayNhap(LocalDateTime.now());
        }

        List<ChiTietPhieuNhap> oldItems = chiTietRepository.findByPhieuNhapId(id);
        if (oldItems != null && !oldItems.isEmpty()) {
            chiTietRepository.deleteAll(oldItems);
            chiTietRepository.flush();
        }

        BigDecimal tongTien = saveImportDetails(phieu, request.getChiTietPhieuNhaps(), isDraft);
        phieu.setTongTien(tongTien);
        return toResponse(phieuNhapRepository.save(phieu));
    }

    private BigDecimal saveImportDetails(PhieuNhap saved, List<PhieuNhapRequest.ChiTietPhieuNhapRequest> detailRequests,
            boolean isDraft) {
        BigDecimal tongTien = BigDecimal.ZERO;
        java.util.Set<UUID> seenProductIds = new java.util.HashSet<>();
        java.util.Set<String> seenNewProductNames = new java.util.HashSet<>();

        for (PhieuNhapRequest.ChiTietPhieuNhapRequest item : detailRequests) {
            if (item.getSoLuong() == null || item.getSoLuong() <= 0) {
                throw new BadRequestException("Số lượng nhập từng sản phẩm phải lớn hơn 0");
            }
            if (item.getDonGiaNhap() == null || item.getDonGiaNhap().compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Đơn giá nhập phải lớn hơn hoặc bằng 0");
            }

            if (item.getSanPhamId() != null) {
                if (!seenProductIds.add(item.getSanPhamId())) {
                    throw new BadRequestException("Không được chọn trùng sản phẩm trong cùng một phiếu nhập kho");
                }
            } else if (item.getTenSanPham() != null && !item.getTenSanPham().trim().isEmpty()) {
                String normalizedName = item.getTenSanPham().trim().toLowerCase(java.util.Locale.ROOT);
                if (!seenNewProductNames.add(normalizedName)) {
                    throw new BadRequestException(
                            "Không được nhập trùng tên sản phẩm mới trong cùng một phiếu nhập kho: "
                                    + item.getTenSanPham().trim());
                }
            }

            int soLuongNhap = item.getSoLuong();
            BigDecimal donGiaNhap = item.getDonGiaNhap();
            SanPham sp;

            if (item.getSanPhamId() != null) {
                sp = sanPhamRepository.findById(item.getSanPhamId())
                        .orElseThrow(() -> new ResourceNotFoundException("SanPham", "id", item.getSanPhamId()));

                // Chỉ cập nhật tồn kho & giá vốn bình quân khi phiếu ở trạng thái DA_HOAN_THANH.
                // Nếu là BAN_NHAP thì giữ nguyên toàn bộ thông tin bên sản phẩm.
                if (!isDraft) {
                    capNhatTonKhoVaGiaVonBinhQuan(sp, soLuongNhap, donGiaNhap);
                }
            } else {
                if (isDraft) {
                    throw new BadRequestException(
                            "Bản nháp chỉ áp dụng cho sản phẩm đã có trong hệ thống. Vui lòng tạo sản phẩm trước hoặc chọn \"Lưu & Hoàn thành\" khi nhập sản phẩm mới.");
                }
                // Trường hợp 2: Sản phẩm mới chưa tồn tại -> Tạo mới khi hoàn thành phiếu nhập
                if (item.getTenSanPham() == null || item.getTenSanPham().trim().isEmpty()) {
                    throw new BadRequestException("Phải chọn sản phẩm đã tồn tại hoặc nhập tên sản phẩm mới");
                }
                if (item.getDanhMucId() == null) {
                    throw new BadRequestException("Phải chọn danh mục cho sản phẩm mới: " + item.getTenSanPham());
                }
                if (item.getGiaBan() == null || item.getGiaBan().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new BadRequestException(
                            "Phải thiết lập giá bán hợp lệ cho sản phẩm mới (không lấy đơn giá nhập làm giá bán)");
                }

                DanhMucSanPham danhMuc = danhMucRepository != null
                        ? danhMucRepository.findById(item.getDanhMucId())
                                .orElseThrow(() -> new ResourceNotFoundException("DanhMucSanPham", "id",
                                        item.getDanhMucId()))
                        : null;

                SanPham newSp = SanPham.builder()
                        .danhMuc(danhMuc)
                        .tenSanPham(item.getTenSanPham().trim())
                        .moTa(item.getMoTa())
                        .thuongHieu(item.getThuongHieu())
                        .xuatXu(item.getXuatXu())
                        .giaVon(donGiaNhap)
                        .giaBan(item.getGiaBan())
                        .phanTramGiam(BigDecimal.ZERO)
                        .soLuongTon(soLuongNhap)
                        .donViTinh(item.getDonViTinh() != null && !item.getDonViTinh().trim().isEmpty()
                                ? item.getDonViTinh().trim()
                                : "Cái")
                        .trangThai(TrangThaiSanPham.DANG_BAN)
                        .duongDanAnh(item.getDuongDanAnh())
                        .ngayTao(LocalDateTime.now())
                        .ngayCapNhat(LocalDateTime.now())
                        .build();

                sp = sanPhamRepository.save(newSp);
            }

            BigDecimal thanhTien = donGiaNhap.multiply(BigDecimal.valueOf(soLuongNhap));
            tongTien = tongTien.add(thanhTien);

            ChiTietPhieuNhap ct = ChiTietPhieuNhap.builder()
                    .phieuNhap(saved)
                    .sanPham(sp)
                    .soLuong(soLuongNhap)
                    .donGiaNhap(donGiaNhap)
                    .build();
            chiTietRepository.save(ct);
        }

        return tongTien;
    }

    /**
     * Tính giá vốn bình quân gia quyền và cập nhật tồn kho cho sản phẩm đã tồn tại:
     * gia_von_moi = ((so_luong_ton_cu * gia_von_cu) + (so_luong_nhap *
     * don_gia_nhap)) / (so_luong_ton_cu + so_luong_nhap)
     */
    private void capNhatTonKhoVaGiaVonBinhQuan(SanPham sp, int soLuongNhap, BigDecimal donGiaNhap) {
        int soLuongTonCu = (sp.getSoLuongTon() != null && sp.getSoLuongTon() > 0) ? sp.getSoLuongTon() : 0;
        BigDecimal giaVonCu = (sp.getGiaVon() != null && sp.getGiaVon().compareTo(BigDecimal.ZERO) > 0)
                ? sp.getGiaVon()
                : BigDecimal.ZERO;

        int soLuongTonMoi = soLuongTonCu + soLuongNhap;
        BigDecimal giaVonMoi;

        if (soLuongTonCu <= 0) {
            // Nếu sản phẩm chưa có tồn kho hoặc tồn kho bằng 0, giá vốn mới bằng đơn giá
            // nhập lần này
            giaVonMoi = donGiaNhap;
        } else {
            // Không làm tròn giá vốn trước khi tính toán; nhân chính xác bằng BigDecimal
            // rồi chia ở bước cuối
            BigDecimal tongGiaTriCu = giaVonCu.multiply(BigDecimal.valueOf(soLuongTonCu));
            BigDecimal tongGiaTriNhap = donGiaNhap.multiply(BigDecimal.valueOf(soLuongNhap));
            BigDecimal tongSoLuongMoi = BigDecimal.valueOf(soLuongTonMoi);

            giaVonMoi = tongGiaTriCu.add(tongGiaTriNhap)
                    .divide(tongSoLuongMoi, 2, RoundingMode.HALF_UP);
        }

        sp.setSoLuongTon(soLuongTonMoi);
        sp.setGiaVon(giaVonMoi);
        sp.setNgayCapNhat(LocalDateTime.now());
        // Giữ nguyên sp.getGiaBan()

        if (sp.getTrangThai() == TrangThaiSanPham.HET_HANG && soLuongTonMoi > 0) {
            sp.setTrangThai(TrangThaiSanPham.DANG_BAN);
        }
        sanPhamRepository.save(sp);
    }

    @Override
    @Transactional
    public PhieuNhapResponse hoanThanh(UUID id) {
        PhieuNhap phieu = findById(id);
        if (phieu.getTrangThai() == TrangThaiPhieuNhap.DA_HOAN_THANH) {
            throw new BadRequestException(
                    "Phiếu nhập này đã hoàn thành và đã cập nhật tồn kho trước đó, không cho phép cập nhật tồn kho hai lần");
        }
        if (phieu.getTrangThai() != TrangThaiPhieuNhap.BAN_NHAP) {
            throw new BadRequestException("Chỉ có thể hoàn thành phiếu nhập ở trạng thái BẢN NHÁP");
        }

        List<ChiTietPhieuNhap> items = chiTietRepository.findByPhieuNhapId(id);
        if (items == null || items.isEmpty()) {
            throw new BadRequestException("Bản nháp phiếu nhập chưa có sản phẩm nào để hoàn thành");
        }
        for (ChiTietPhieuNhap ct : items) {
            SanPham sp = ct.getSanPham();
            if (sp != null && ct.getSoLuong() != null && ct.getSoLuong() > 0 && ct.getDonGiaNhap() != null) {
                capNhatTonKhoVaGiaVonBinhQuan(sp, ct.getSoLuong(), ct.getDonGiaNhap());
            }
        }

        phieu.setNgayNhap(LocalDateTime.now());
        phieu.setTrangThai(TrangThaiPhieuNhap.DA_HOAN_THANH);
        return toResponse(phieuNhapRepository.save(phieu));
    }

    @Override
    @Transactional
    public void xoa(UUID id) {
        PhieuNhap phieu = findById(id);
        if (phieu.getTrangThai() == TrangThaiPhieuNhap.DA_HOAN_THANH) {
            throw new BadRequestException("Không thể xóa phiếu nhập đã hoàn thành để bảo toàn lịch sử tồn kho");
        }
        List<ChiTietPhieuNhap> items = chiTietRepository.findByPhieuNhapId(id);
        if (items != null && !items.isEmpty()) {
            chiTietRepository.deleteAll(items);
        }
        phieuNhapRepository.delete(phieu);
    }

    @Override
    @Transactional(readOnly = true)
    public PhieuNhapResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhieuNhapResponse> getAll() {
        return phieuNhapRepository.findAll().stream()
                .sorted((a, b) -> {
                    if (a.getNgayNhap() == null && b.getNgayNhap() == null)
                        return 0;
                    if (a.getNgayNhap() == null)
                        return 1;
                    if (b.getNgayNhap() == null)
                        return -1;
                    return b.getNgayNhap().compareTo(a.getNgayNhap());
                })
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctNhaCungCap() {
        List<String> fromTable = nhaCungCapRepository.findAllByOrderByTenNhaCungCapAsc().stream()
                .map(NhaCungCap::getTenNhaCungCap)
                .filter(name -> name != null && !name.isBlank())
                .collect(Collectors.toList());
        if (!fromTable.isEmpty()) {
            return fromTable;
        }
        return phieuNhapRepository.findDistinctNhaCungCap(null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhieuNhapResponse> getByTrangThai(TrangThaiPhieuNhap trangThai) {
        return phieuNhapRepository.findByTrangThai(trangThai).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PhieuNhapResponse> filter(String keyword, TrangThaiPhieuNhap trangThai, LocalDate tuNgay, LocalDate denNgay, Pageable pageable) {
        Specification<PhieuNhap> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();

            if (keyword != null && !keyword.isBlank()) {
                String trimmed = keyword.trim();
                String pattern = "%" + trimmed.toLowerCase() + "%";
                Join<PhieuNhap, NguoiDung> nhanVienJoin = root.join("nhanVien", JoinType.LEFT);
                Join<PhieuNhap, NhaCungCap> nhaCungCapJoin = root.join("nhaCungCap", JoinType.LEFT);
                var keywordPredicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
                keywordPredicates.add(builder.like(builder.lower(nhaCungCapJoin.get("tenNhaCungCap")), pattern));
                keywordPredicates.add(builder.like(builder.lower(nhaCungCapJoin.get("soDienThoai")), pattern));
                keywordPredicates.add(builder.like(builder.lower(nhanVienJoin.get("hoTen")), pattern));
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
            if (tuNgay != null) {
                predicates.add(builder.greaterThanOrEqualTo(root.get("ngayNhap"), tuNgay.atStartOfDay()));
            }
            if (denNgay != null) {
                predicates.add(builder.lessThan(root.get("ngayNhap"), denNgay.plusDays(1).atStartOfDay()));
            }

            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return phieuNhapRepository.findAll(specification, pageable).map(this::toResponse);
    }

    private NhaCungCap resolveNhaCungCapForImport(PhieuNhapRequest request) {
        if (request.getNhaCungCapId() != null) {
            NhaCungCap ncc = nhaCungCapRepository.findById(request.getNhaCungCapId())
                    .orElseThrow(() -> new ResourceNotFoundException("NhaCungCap", "id", request.getNhaCungCapId()));
            if (!Boolean.TRUE.equals(ncc.getTrangThai())) {
                throw new BadRequestException("Nhà cung cấp \"" + ncc.getTenNhaCungCap() + "\" hiện đã ngừng hoạt động");
            }
            return ncc;
        }
        if (request.getNhaCungCap() != null && !request.getNhaCungCap().trim().isEmpty()) {
            String trimmedName = request.getNhaCungCap().trim();
            return nhaCungCapRepository.findFirstByTenNhaCungCapIgnoreCase(trimmedName)
                    .map(ncc -> {
                        if (!Boolean.TRUE.equals(ncc.getTrangThai())) {
                            throw new BadRequestException("Nhà cung cấp \"" + ncc.getTenNhaCungCap() + "\" hiện đã ngừng hoạt động");
                        }
                        return ncc;
                    })
                    .orElseGet(() -> nhaCungCapRepository.save(NhaCungCap.builder()
                            .tenNhaCungCap(trimmedName)
                            .trangThai(true)
                            .build()));
        }
        throw new BadRequestException("Vui lòng chọn nhà cung cấp cho phiếu nhập");
    }

    private PhieuNhap findById(UUID id) {
        return phieuNhapRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PhieuNhap", "id", id));
    }

    private PhieuNhapResponse toResponse(PhieuNhap p) {
        List<ChiTietPhieuNhap> items = chiTietRepository.findByPhieuNhapId(p.getId());
        List<PhieuNhapResponse.ChiTietPhieuNhapResponse> itemResponses = items.stream().map(ct -> {
            BigDecimal donGiaNhap = ct.getDonGiaNhap() != null ? ct.getDonGiaNhap() : BigDecimal.ZERO;
            int soLuong = ct.getSoLuong() != null ? ct.getSoLuong() : 0;
            BigDecimal thanhTien = donGiaNhap.multiply(BigDecimal.valueOf(soLuong));
            return PhieuNhapResponse.ChiTietPhieuNhapResponse.builder()
                    .id(ct.getId())
                    .sanPhamId(ct.getSanPham() != null ? ct.getSanPham().getId() : null)
                    .tenSanPham(ct.getSanPham() != null ? ct.getSanPham().getTenSanPham() : null)
                    .soLuong(soLuong)
                    .donGiaNhap(donGiaNhap)
                    .thanhTien(thanhTien)
                    .build();
        }).collect(Collectors.toList());

        NhaCungCap ncc = p.getNhaCungCap();
        String tenNcc = ncc != null ? ncc.getTenNhaCungCap() : null;

        return PhieuNhapResponse.builder()
                .id(p.getId())
                .nhanVienId(p.getNhanVien() != null ? p.getNhanVien().getId() : null)
                .tenNhanVien(p.getNhanVien() != null ? p.getNhanVien().getHoTen() : null)
                .ngayNhap(p.getNgayNhap())
                .tongTien(p.getTongTien())
                .nhaCungCapId(ncc != null ? ncc.getId() : null)
                .tenNhaCungCap(tenNcc)
                .soDienThoaiNhaCungCap(ncc != null ? ncc.getSoDienThoai() : null)
                .nhaCungCap(tenNcc)
                .trangThai(p.getTrangThai())
                .ghiChu(p.getGhiChu())
                .chiTietPhieuNhaps(itemResponses)
                .build();
    }
}
