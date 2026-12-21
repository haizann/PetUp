package com.example.petup.services.impl;

import com.example.petup.dtos.request.SanPhamRequest;
import com.example.petup.dtos.response.SanPhamResponse;
import com.example.petup.entities.DanhMucSanPham;
import com.example.petup.entities.SanPham;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.DanhMucSanPhamRepository;
import com.example.petup.repositories.SanPhamRepository;
import com.example.petup.services.SanPhamService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SanPhamServiceImpl implements SanPhamService {

    private final SanPhamRepository sanPhamRepository;
    private final DanhMucSanPhamRepository danhMucRepository;

    @Override
    public List<SanPhamResponse> getAll() {
        return sanPhamRepository.findByNgayXoaIsNull().stream()
                .sorted((a, b) -> {
                    if (a.getNgayTao() == null && b.getNgayTao() == null)
                        return 0;
                    if (a.getNgayTao() == null)
                        return 1;
                    if (b.getNgayTao() == null)
                        return -1;
                    return b.getNgayTao().compareTo(a.getNgayTao());
                })
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<String> getDistinctThuongHieu() {
        Specification<SanPham> spec = Specification
                .where(com.example.petup.utils.SpecificationUtils.<SanPham>notDeleted())
                .and(com.example.petup.utils.SpecificationUtils.hasNonBlankField("thuongHieu"));
        return sanPhamRepository.findDistinctThuongHieu(spec);
    }

    @Override
    public List<SanPhamResponse> getByTrangThai(TrangThaiSanPham trangThai) {
        return sanPhamRepository.findByTrangThai(trangThai).stream()
                .filter(s -> s.getNgayXoa() == null)
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<SanPhamResponse> getByDanhMuc(UUID danhMucId) {
        return sanPhamRepository.findByDanhMucId(danhMucId).stream()
                .filter(s -> s.getNgayXoa() == null && s.getTrangThai() != TrangThaiSanPham.NGUNG_BAN)
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<SanPhamResponse> search(String keyword) {
        return sanPhamRepository.findByTenSanPhamContainingIgnoreCase(keyword).stream()
                .filter(s -> s.getNgayXoa() == null && s.getTrangThai() != TrangThaiSanPham.NGUNG_BAN)
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public Page<SanPhamResponse> searchPublic(String keyword, UUID danhMucId, String thuongHieu, BigDecimal giaToiThieu,
            BigDecimal giaToiDa, Boolean dangGiamGia, Boolean conHang, Pageable pageable) {
        Specification<SanPham> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(builder.isNull(root.get("ngayXoa")));
            predicates.add(builder.notEqual(root.get("trangThai"), TrangThaiSanPham.NGUNG_BAN));

            if (Boolean.TRUE.equals(conHang)) {
                predicates.add(builder.equal(root.get("trangThai"), TrangThaiSanPham.DANG_BAN));
                predicates.add(builder.greaterThan(root.get("soLuongTon"), 0));
            } else if (Boolean.FALSE.equals(conHang)) {
                predicates.add(builder.or(
                        builder.lessThanOrEqualTo(root.get("soLuongTon"), 0),
                        builder.equal(root.get("trangThai"), TrangThaiSanPham.HET_HANG)));
            }

            if (danhMucId != null)
                predicates.add(builder.equal(root.get("danhMuc").get("id"), danhMucId));
            if (thuongHieu != null && !thuongHieu.isBlank() && !"ALL".equalsIgnoreCase(thuongHieu)) {
                predicates.add(builder.equal(root.get("thuongHieu"), thuongHieu.trim()));
            }
            if (giaToiThieu != null)
                predicates.add(builder.greaterThanOrEqualTo(root.get("giaBan"), giaToiThieu));
            if (giaToiDa != null)
                predicates.add(builder.lessThanOrEqualTo(root.get("giaBan"), giaToiDa));
            if (Boolean.TRUE.equals(dangGiamGia)) {
                predicates.add(builder.greaterThan(root.get("phanTramGiam"), BigDecimal.ZERO));
            }
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("tenSanPham")), pattern),
                        builder.like(builder.lower(root.get("thuongHieu")), pattern),
                        builder.like(builder.lower(root.get("moTa")), pattern)));
            }
            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return sanPhamRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<SanPhamResponse> searchAdmin(String keyword, UUID danhMucId, TrangThaiSanPham trangThai,
            String tonKhoTrangThai, Boolean sapHetHang, Boolean dangGiamGia,
            BigDecimal giaToiThieu, BigDecimal giaToiDa, Pageable pageable) {
        Specification<SanPham> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(builder.isNull(root.get("ngayXoa")));

            if (keyword != null && !keyword.isBlank()) {
                String trimmed = keyword.trim();
                String pattern = "%" + trimmed.toLowerCase() + "%";
                var keywordPredicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
                keywordPredicates.add(builder.like(builder.lower(root.get("tenSanPham")), pattern));
                keywordPredicates.add(builder.like(builder.lower(root.get("thuongHieu")), pattern));
                keywordPredicates.add(builder.like(builder.lower(root.get("id").as(String.class)), pattern));
                try {
                    UUID uuid = UUID.fromString(trimmed);
                    keywordPredicates.add(builder.equal(root.get("id"), uuid));
                } catch (IllegalArgumentException ignored) {
                }
                predicates.add(builder.or(keywordPredicates.toArray(new jakarta.persistence.criteria.Predicate[0])));
            }

            if (danhMucId != null) {
                predicates.add(builder.equal(root.get("danhMuc").get("id"), danhMucId));
            }
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }

            if (tonKhoTrangThai != null && !tonKhoTrangThai.isBlank()) {
                String status = tonKhoTrangThai.trim().toUpperCase();
                if ("CON_HANG".equals(status)) {
                    predicates.add(builder.greaterThan(root.get("soLuongTon"), 0));
                } else if ("SAP_HET".equals(status)) {
                    predicates.add(builder.greaterThan(root.get("soLuongTon"), 0));
                    predicates.add(builder.lessThan(root.get("soLuongTon"), 10));
                } else if ("HET_HANG".equals(status)) {
                    predicates.add(builder.or(
                            builder.lessThanOrEqualTo(root.get("soLuongTon"), 0),
                            builder.isNull(root.get("soLuongTon"))));
                }
            }

            if (Boolean.TRUE.equals(sapHetHang)) {
                predicates.add(builder.greaterThan(root.get("soLuongTon"), 0));
                predicates.add(builder.lessThan(root.get("soLuongTon"), 10));
            }

            if (Boolean.TRUE.equals(dangGiamGia)) {
                predicates.add(builder.greaterThan(root.get("phanTramGiam"), BigDecimal.ZERO));
            } else if (Boolean.FALSE.equals(dangGiamGia)) {
                predicates.add(builder.or(
                        builder.equal(root.get("phanTramGiam"), BigDecimal.ZERO),
                        builder.isNull(root.get("phanTramGiam"))));
            }

            if (giaToiThieu != null) {
                predicates.add(builder.greaterThanOrEqualTo(root.get("giaBan"), giaToiThieu));
            }
            if (giaToiDa != null) {
                predicates.add(builder.lessThanOrEqualTo(root.get("giaBan"), giaToiDa));
            }

            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return sanPhamRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    public SanPhamResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public SanPhamResponse create(SanPhamRequest request) {
        if (request.getGiaBan() == null || request.getGiaBan().compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Giá bán sản phẩm không hợp lệ");
        }
        if (request.getGiaVon() != null && request.getGiaVon().compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Giá vốn sản phẩm không được âm");
        }
        if (request.getPhanTramGiam() != null && (request.getPhanTramGiam().compareTo(BigDecimal.ZERO) < 0
                || request.getPhanTramGiam().compareTo(BigDecimal.valueOf(100)) > 0)) {
            throw new BadRequestException("Phần trăm giảm giá phải từ 0% đến 100%");
        }
        if (request.getSoLuongTon() != null && request.getSoLuongTon() < 0) {
            throw new BadRequestException("Số lượng tồn kho không được âm");
        }

        DanhMucSanPham danhMuc = danhMucRepository.findById(request.getDanhMucId())
                .orElseThrow(() -> new ResourceNotFoundException("DanhMucSanPham", "id", request.getDanhMucId()));

        SanPham sanPham = SanPham.builder()
                .danhMuc(danhMuc)
                .tenSanPham(request.getTenSanPham())
                .moTa(request.getMoTa())
                .thuongHieu(request.getThuongHieu())
                .xuatXu(request.getXuatXu())
                .giaVon(request.getGiaVon() != null ? request.getGiaVon() : BigDecimal.ZERO)
                .giaBan(request.getGiaBan())
                .phanTramGiam(request.getPhanTramGiam() != null ? request.getPhanTramGiam() : BigDecimal.ZERO)
                .soLuongTon(request.getSoLuongTon() != null ? request.getSoLuongTon() : 0)
                .donViTinh(request.getDonViTinh())
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : TrangThaiSanPham.DANG_BAN)
                .duongDanAnh(request.getDuongDanAnh())
                .ngayTao(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();

        return toResponse(sanPhamRepository.save(sanPham));
    }

    @Override
    @Transactional
    public SanPhamResponse update(UUID id, SanPhamRequest request) {
        SanPham sanPham = findById(id);

        if (request.getDanhMucId() != null) {
            DanhMucSanPham danhMuc = danhMucRepository.findById(request.getDanhMucId())
                    .orElseThrow(() -> new ResourceNotFoundException("DanhMucSanPham", "id", request.getDanhMucId()));
            sanPham.setDanhMuc(danhMuc);
        }
        if (request.getTenSanPham() != null)
            sanPham.setTenSanPham(request.getTenSanPham());
        if (request.getMoTa() != null)
            sanPham.setMoTa(request.getMoTa());
        if (request.getThuongHieu() != null)
            sanPham.setThuongHieu(request.getThuongHieu());
        if (request.getXuatXu() != null)
            sanPham.setXuatXu(request.getXuatXu());
        if (request.getGiaBan() != null) {
            if (request.getGiaBan().compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Giá bán sản phẩm không hợp lệ");
            }
            sanPham.setGiaBan(request.getGiaBan());
        }
        if (request.getPhanTramGiam() != null) {
            if (request.getPhanTramGiam().compareTo(BigDecimal.ZERO) < 0
                    || request.getPhanTramGiam().compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new BadRequestException("Phần trăm giảm giá phải từ 0% đến 100%");
            }
            sanPham.setPhanTramGiam(request.getPhanTramGiam());
        }
        // Lưu ý: Không cho phép chỉnh sửa tùy tiện soLuongTon và giaVon trong form
        // chỉnh sửa sản phẩm thông thường.
        // Tồn kho và giá vốn chỉ cập nhật qua Nhập kho, Bán hàng/Hủy đơn hoặc API Điều
        // chỉnh kho được phân quyền.
        if (request.getDonViTinh() != null)
            sanPham.setDonViTinh(request.getDonViTinh());
        if (request.getTrangThai() != null)
            sanPham.setTrangThai(request.getTrangThai());
        if (request.getDuongDanAnh() != null)
            sanPham.setDuongDanAnh(request.getDuongDanAnh());

        sanPham.setNgayCapNhat(LocalDateTime.now());
        return toResponse(sanPhamRepository.save(sanPham));
    }

    @Override
    @Transactional
    public SanPhamResponse dieuChinhKho(UUID id, Integer soLuongTon, BigDecimal giaVon) {
        SanPham sanPham = findById(id);
        if (soLuongTon != null) {
            if (soLuongTon < 0) {
                throw new BadRequestException("Số lượng tồn kho không được âm");
            }
            sanPham.setSoLuongTon(soLuongTon);
            if (soLuongTon == 0 && sanPham.getTrangThai() == TrangThaiSanPham.DANG_BAN) {
                sanPham.setTrangThai(TrangThaiSanPham.HET_HANG);
            } else if (soLuongTon > 0 && sanPham.getTrangThai() == TrangThaiSanPham.HET_HANG) {
                sanPham.setTrangThai(TrangThaiSanPham.DANG_BAN);
            }
        }
        if (giaVon != null) {
            if (giaVon.compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Giá vốn sản phẩm không được âm");
            }
            sanPham.setGiaVon(giaVon);
        }
        sanPham.setNgayCapNhat(LocalDateTime.now());
        return toResponse(sanPhamRepository.save(sanPham));
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        SanPham sanPham = findById(id);
        sanPham.setNgayXoa(LocalDateTime.now());
        sanPham.setTrangThai(TrangThaiSanPham.NGUNG_BAN);
        sanPhamRepository.save(sanPham);
    }

    private SanPham findById(UUID id) {
        return sanPhamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SanPham", "id", id));
    }

public SanPhamResponse toResponse(SanPham s) {
        BigDecimal giaBan = s.getGiaBan() != null ? s.getGiaBan() : BigDecimal.ZERO;
        BigDecimal phanTramGiam = s.getPhanTramGiam() != null ? s.getPhanTramGiam() : BigDecimal.ZERO;
        BigDecimal giaSauGiam = giaBan;
        if (phanTramGiam.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal discount = giaBan.multiply(phanTramGiam).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
            giaSauGiam = giaBan.subtract(discount).max(BigDecimal.ZERO);
        }
        return SanPhamResponse.builder()
                .id(s.getId())
                .danhMucId(s.getDanhMuc() != null ? s.getDanhMuc().getId() : null)
                .tenDanhMuc(s.getDanhMuc() != null ? s.getDanhMuc().getTenDanhMuc() : null)
                .tenSanPham(s.getTenSanPham()).moTa(s.getMoTa())
                .thuongHieu(s.getThuongHieu()).xuatXu(s.getXuatXu())
                .giaVon(s.getGiaVon() != null ? s.getGiaVon() : BigDecimal.ZERO)
                .giaBan(giaBan)
                .phanTramGiam(phanTramGiam).giaSauGiam(giaSauGiam)
                .soLuongTon(s.getSoLuongTon() != null ? s.getSoLuongTon() : 0).donViTinh(s.getDonViTinh())
                .trangThai(s.getTrangThai()).duongDanAnh(s.getDuongDanAnh())
                .ngayTao(s.getNgayTao()).ngayCapNhat(s.getNgayCapNhat())
                .build();
    }
}
