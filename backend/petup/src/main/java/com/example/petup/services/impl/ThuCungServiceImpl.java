package com.example.petup.services.impl;

import com.example.petup.dtos.request.ThuCungRequest;
import com.example.petup.dtos.response.ThuCungResponse;
import com.example.petup.entities.BaiDangNhanNuoi;
import com.example.petup.entities.BaoCao;
import com.example.petup.entities.HinhAnhBaiDang;
import com.example.petup.entities.HoSoNhanNuoi;
import com.example.petup.entities.HoSoYTe;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.PhieuBanGiao;
import com.example.petup.entities.ThuCung;
import com.example.petup.enums.KetLuanKham;
import com.example.petup.enums.NhomTuoiThuCung;
import com.example.petup.enums.TinhTrangSucKhoeBaoCao;
import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.BaiDangNhanNuoiRepository;
import com.example.petup.repositories.BaoCaoRepository;
import com.example.petup.repositories.HinhAnhBaiDangRepository;
import com.example.petup.repositories.LichSuTiemChungRepository;
import com.example.petup.repositories.HoSoNhanNuoiRepository;
import com.example.petup.repositories.HoSoYTeRepository;
import com.example.petup.repositories.PhieuBanGiaoRepository;
import com.example.petup.repositories.ThuCungRepository;
import com.example.petup.services.ThuCungService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ThuCungServiceImpl implements ThuCungService {

    public static final String NGUON_TIEP_NHAN_MAC_DINH = "TRUNG_TAM_CUU_TRO";

    private final ThuCungRepository thuCungRepository;
    private final HoSoYTeRepository hoSoYTeRepository;
    private final BaiDangNhanNuoiRepository baiDangNhanNuoiRepository;
    private final HinhAnhBaiDangRepository hinhAnhBaiDangRepository;
    private final HoSoNhanNuoiRepository hoSoNhanNuoiRepository;
    private final PhieuBanGiaoRepository phieuBanGiaoRepository;
    private final BaoCaoRepository baoCaoRepository;
    private final LichSuTiemChungRepository lichSuTiemChungRepository;

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    @Transactional
    public void chuanHoaDuLieuNguonTiepNhan() {
        thuCungRepository.chuanHoaNguonTiepNhan();
    }

    private void validateNguonTiepNhan(String nguonTiepNhan) {
        if (nguonTiepNhan != null && !nguonTiepNhan.isBlank()
                && !NGUON_TIEP_NHAN_MAC_DINH.equalsIgnoreCase(nguonTiepNhan.trim())) {
            throw new BadRequestException(
                    "Trung tâm PetUp chỉ tiếp nhận thú cưng bị bỏ rơi thông qua hoạt động cứu trợ của trung tâm (TRUNG_TAM_CUU_TRO). Không tiếp nhận thú cưng từ chủ cũ.");
        }
    }

    @Override
    public List<ThuCungResponse> getAll() {
        return thuCungRepository.findByNgayXoaIsNull().stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<ThuCungResponse> getAllByTrangThaiIn(java.util.Collection<TrangThaiThuCung> trangThais) {
        return thuCungRepository.findByTrangThaiInAndNgayXoaIsNull(trangThais).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<String> getDistinctLoai() {
        return thuCungRepository.findDistinctLoai();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ThuCungResponse> getByTrangThai(TrangThaiThuCung trangThai) {
        Specification<ThuCung> spec = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(builder.isNull(root.get("ngayXoa")));
            predicates.add(builder.equal(root.get("trangThai"), trangThai));
            if (trangThai == TrangThaiThuCung.DANG_CHO_DANG_BAI && query != null) {
                var subquery = query.subquery(UUID.class);
                var postRoot = subquery.from(BaiDangNhanNuoi.class);
                subquery.select(postRoot.get("thuCung").get("id"))
                        .where(
                                builder.equal(postRoot.get("thuCung").get("id"), root.get("id")),
                                builder.isNull(postRoot.get("ngayXoa")),
                                builder.isTrue(postRoot.get("trangThai")));
                predicates.add(builder.not(builder.exists(subquery)));
            }
            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return thuCungRepository
                .findAll(spec,
                        org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC,
                                "ngayTao"))
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ThuCungResponse> getSanSangNhanNuoi() {
        return thuCungRepository.findDangTimChuCoBaiDangHienThi().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.Map<String, Long> getThongKeCongKhai() {
        long dangChamSoc = thuCungRepository.countByTrangThaiInAndNgayXoaIsNull(
                List.of(TrangThaiThuCung.DANG_DIEU_TRI, TrangThaiThuCung.CHO_KHAM, TrangThaiThuCung.CHO_KHAM_LAI));
        long daCoMaiAm = thuCungRepository.countByTrangThaiAndNgayXoaIsNull(TrangThaiThuCung.DA_DUOC_NHAN_NUOI);
        long dangTimChu = thuCungRepository.countDangTimChuCoBaiDangHienThi();
        java.util.Map<String, Long> stats = new java.util.LinkedHashMap<>();
        stats.put("dangChamSoc", dangChamSoc);
        stats.put("daCoMaiAm", daCoMaiAm);
        stats.put("dangTimChu", dangTimChu);
        return stats;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ThuCungResponse> searchNhanNuoi(String loai, String gioiTinh, NhomTuoiThuCung nhomTuoi,
            BigDecimal canNangToiThieu, BigDecimal canNangToiDa,
            String trangThaiSucKhoe, String keyword, Pageable pageable) {
        Specification<ThuCung> specification = (root, query, builder) -> {
            query.distinct(true);
            Join<ThuCung, BaiDangNhanNuoi> post = root.join("baiDangNhanNuois", JoinType.INNER);
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(builder.isNull(root.get("ngayXoa")));
            predicates.add(builder.equal(root.get("trangThai"), TrangThaiThuCung.DANG_CHO_NHAN_NUOI));
            predicates.add(builder.isTrue(post.get("trangThai")));
            predicates.add(builder.isNull(post.get("ngayXoa")));

            addContainsIgnoreCase(predicates, builder, root.get("loai"), canonicalFilterValue(loai));
            addContainsIgnoreCase(predicates, builder, root.get("gioiTinh"), canonicalFilterValue(gioiTinh));
            if (nhomTuoi != null)
                predicates.add(builder.equal(root.get("nhomTuoi"), nhomTuoi));
            if (canNangToiThieu != null)
                predicates.add(builder.greaterThanOrEqualTo(root.get("canNang"), canNangToiThieu));
            if (canNangToiDa != null)
                predicates.add(builder.lessThanOrEqualTo(root.get("canNang"), canNangToiDa));
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("tenThuCung")), pattern),
                        builder.like(builder.lower(root.get("diaChiCuuHo")), pattern)));
            }
            if (trangThaiSucKhoe != null && !trangThaiSucKhoe.isBlank()
                    && !"CHECKED".equalsIgnoreCase(trangThaiSucKhoe)) {
                predicates.add(builder.like(builder.lower(root.get("moTa")),
                        "%" + trangThaiSucKhoe.trim().toLowerCase() + "%"));
            }
            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return thuCungRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ThuCungResponse> filterAdmin(String keyword, String loai, String gioiTinh,
            NhomTuoiThuCung nhomTuoi, TrangThaiThuCung trangThai, String nguonTiepNhan,
            java.util.Collection<TrangThaiThuCung> phamViTrangThai, Pageable pageable) {
        Specification<ThuCung> specification = (root, query, builder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(builder.isNull(root.get("ngayXoa")));
            if (phamViTrangThai != null) {
                predicates.add(root.get("trangThai").in(phamViTrangThai));
            }

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, root.get("id"),
                    root.get("tenThuCung"), root.get("loai"), root.get("diaChiCuuHo"));

            addContainsIgnoreCase(predicates, builder, root.get("loai"), canonicalFilterValue(loai));
            addContainsIgnoreCase(predicates, builder, root.get("gioiTinh"), canonicalFilterValue(gioiTinh));
            if (nhomTuoi != null) {
                predicates.add(builder.equal(root.get("nhomTuoi"), nhomTuoi));
            }
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            if (nguonTiepNhan != null && !nguonTiepNhan.isBlank()) {
                validateNguonTiepNhan(nguonTiepNhan);
                predicates.add(builder.equal(
                        builder.upper(root.get("nguonTiepNhan")),
                        NGUON_TIEP_NHAN_MAC_DINH));
            }
            if (query != null && !Long.class.equals(query.getResultType())
                    && !long.class.equals(query.getResultType())) {
                var hiddenPostSub = query.subquery(UUID.class);
                var hiddenPostRoot = hiddenPostSub.from(BaiDangNhanNuoi.class);
                hiddenPostSub.select(hiddenPostRoot.get("id")).where(
                        builder.equal(hiddenPostRoot.get("thuCung"), root),
                        builder.isNull(hiddenPostRoot.get("ngayXoa")),
                        builder.equal(hiddenPostRoot.get("trangThai"), false));

                var activePostSub = query.subquery(UUID.class);
                var activePostRoot = activePostSub.from(BaiDangNhanNuoi.class);
                activePostSub.select(activePostRoot.get("id")).where(
                        builder.equal(activePostRoot.get("thuCung"), root),
                        builder.isNull(activePostRoot.get("ngayXoa")),
                        builder.equal(activePostRoot.get("trangThai"), true));

                var readyWithHiddenPost = builder.and(
                        builder.equal(root.get("trangThai"), TrangThaiThuCung.DANG_CHO_NHAN_NUOI),
                        builder.exists(hiddenPostSub),
                        builder.not(builder.exists(activePostSub)));

                var priorityRank = builder.<Integer>selectCase()
                        .when(builder.equal(root.get("trangThai"), TrangThaiThuCung.DANG_CHO_DANG_BAI), 0)
                        .when(readyWithHiddenPost, 0)
                        .otherwise(1);

                var orders = new java.util.ArrayList<jakarta.persistence.criteria.Order>();
                orders.add(builder.asc(priorityRank));
                if (pageable != null && pageable.getSort().isSorted()) {
                    for (org.springframework.data.domain.Sort.Order sortOrder : pageable.getSort()) {
                        orders.add(sortOrder.isAscending()
                                ? builder.asc(root.get(sortOrder.getProperty()))
                                : builder.desc(root.get(sortOrder.getProperty())));
                    }
                } else {
                    orders.add(builder.desc(root.get("ngayTao")));
                }
                query.orderBy(orders);
            }
            return builder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return thuCungRepository
                .findAll(specification, com.example.petup.utils.SpecificationUtils.withoutSort(pageable))
                .map(this::toResponse);
    }

    private void addContainsIgnoreCase(List<jakarta.persistence.criteria.Predicate> predicates,
            jakarta.persistence.criteria.CriteriaBuilder builder,
            jakarta.persistence.criteria.Expression<String> field, String value) {
        if (value != null && !value.isBlank()) {
            predicates.add(builder.like(builder.lower(field), "%" + value.trim().toLowerCase() + "%"));
        }
    }

    private String canonicalFilterValue(String value) {
        if (value == null)
            return null;
        return switch (value.trim().toUpperCase(java.util.Locale.ROOT)) {
            case "CHO" -> "Chó";
            case "MEO" -> "Mèo";
            case "DUC" -> "Đực";
            case "CAI" -> "Cái";
            default -> value;
        };
    }

    @Override
    public ThuCungResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public ThuCungResponse create(ThuCungRequest request) {
        // Business Rule: Thú cưng mới tiếp nhận không mặc nhiên đủ điều kiện nhận nuôi
        TrangThaiThuCung initialStatus = request.getTrangThai();
        if (initialStatus == TrangThaiThuCung.DANG_CHO_DANG_BAI
                || initialStatus == TrangThaiThuCung.DANG_CHO_NHAN_NUOI
                || initialStatus == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
            throw new BadRequestException(
                    "Thú cưng mới tiếp nhận phải qua kiểm tra sức khỏe của bác sĩ thú y trước khi đủ điều kiện nhận nuôi.");
        }
        if (initialStatus == null) {
            initialStatus = TrangThaiThuCung.CHO_KHAM;
        }

        // Kiểm tra nguồn tiếp nhận: không cho phép tiếp nhận từ chủ cũ hoặc nguồn không
        // hợp lệ
        validateNguonTiepNhan(request.getNguonTiepNhan());

        ThuCung thuCung = ThuCung.builder()
                .tenThuCung(request.getTenThuCung())
                .loai(request.getLoai())
                .gioiTinh(request.getGioiTinh())
                .nhomTuoi(request.getNhomTuoi())
                .canNang(request.getCanNang())
                .moTa(request.getMoTa())
                .hinhAnh(request.getHinhAnh())
                .diaChiCuuHo(request.getDiaChiCuuHo())
                .nguonTiepNhan(NGUON_TIEP_NHAN_MAC_DINH)
                .ngayTiepNhan(request.getNgayTiepNhan() != null ? request.getNgayTiepNhan() : java.time.LocalDate.now())
                .trangThai(initialStatus)
                .ngayTao(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();
        return toResponse(thuCungRepository.save(thuCung));
    }

    @Override
    @Transactional
    public ThuCungResponse update(UUID id, ThuCungRequest request) {
        ThuCung thuCung = findById(id);

        // Kiểm tra nguồn tiếp nhận: không cho phép thay đổi sang chủ cũ hoặc nguồn
        // không hợp lệ
        validateNguonTiepNhan(request.getNguonTiepNhan());
        thuCung.setNguonTiepNhan(NGUON_TIEP_NHAN_MAC_DINH);

        if (request.getTenThuCung() != null)
            thuCung.setTenThuCung(request.getTenThuCung());
        if (request.getLoai() != null)
            thuCung.setLoai(request.getLoai());
        if (request.getGioiTinh() != null)
            thuCung.setGioiTinh(request.getGioiTinh());
        if (request.getNhomTuoi() != null)
            thuCung.setNhomTuoi(request.getNhomTuoi());
        if (request.getCanNang() != null)
            thuCung.setCanNang(request.getCanNang());
        if (request.getMoTa() != null)
            thuCung.setMoTa(request.getMoTa());
        String oldHinhAnh = thuCung.getHinhAnh();
        if (request.getHinhAnh() != null) {
            String newHinhAnh = request.getHinhAnh().trim();
            thuCung.setHinhAnh(newHinhAnh);
            if (!newHinhAnh.isEmpty() && !newHinhAnh.equals(oldHinhAnh != null ? oldHinhAnh.trim() : "")) {
                dongBoAnhDaiDienBaiDang(id, newHinhAnh);
            }
        }
        if (request.getDiaChiCuuHo() != null)
            thuCung.setDiaChiCuuHo(request.getDiaChiCuuHo());
        if (request.getNgayTiepNhan() != null)
            thuCung.setNgayTiepNhan(request.getNgayTiepNhan());

        // Business Rule: Không cho phép chuyển sang trạng thái đủ điều kiện nếu chưa có
        // kết
        // luận sức khỏe hợp lệ
        if (request.getTrangThai() != null && request.getTrangThai() != thuCung.getTrangThai()) {
            if (request.getTrangThai() == TrangThaiThuCung.CHO_KHAM_LAI
                    && thuCung.getTrangThai() != TrangThaiThuCung.DANG_CHO_DANG_BAI
                    && thuCung.getTrangThai() != TrangThaiThuCung.DANG_CHO_NHAN_NUOI) {
                throw new BadRequestException(
                        "Chỉ có thể yêu cầu khám lại cho thú cưng đang ở trạng thái Chờ đăng bài hoặc Chờ nhận nuôi.");
            }
            if (request.getTrangThai() == TrangThaiThuCung.DANG_CHO_DANG_BAI
                    || request.getTrangThai() == TrangThaiThuCung.DANG_CHO_NHAN_NUOI) {
                boolean daKham = hoSoYTeRepository.findByThuCungId(id).stream()
                        .anyMatch(h -> Boolean.TRUE.equals(h.getDuDieuKienNhanNuoi()));
                if (!daKham) {
                    throw new BadRequestException(
                            "Không thể chuyển sang trạng thái ĐANG CHỜ NHẬN NUÔI vì thú cưng chưa có hồ sơ y tế đạt chuẩn của bác sĩ.");
                }
            }

            // Business Rule: Nếu thú cưng không còn đủ điều kiện (đang điều trị, mất, tạm
            // ngừng, chờ khám / chờ khám lại), tự động ẩn bài đăng liên quan
            if (request.getTrangThai() == TrangThaiThuCung.DANG_DIEU_TRI
                    || request.getTrangThai() == TrangThaiThuCung.DA_MAT
                    || request.getTrangThai() == TrangThaiThuCung.TAM_NGUNG_NHAN_NUOI
                    || request.getTrangThai() == TrangThaiThuCung.CHO_KHAM
                    || request.getTrangThai() == TrangThaiThuCung.CHO_KHAM_LAI) {
                List<BaiDangNhanNuoi> postsOfPet = baiDangNhanNuoiRepository
                        .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(id);
                for (BaiDangNhanNuoi p : postsOfPet) {
                    if (!Boolean.FALSE.equals(p.getTrangThai())) {
                        p.setTrangThai(false);
                        p.setNgayCapNhat(LocalDateTime.now());
                        baiDangNhanNuoiRepository.save(p);
                    }
                }
            }

            thuCung.setTrangThai(request.getTrangThai());
        }

        thuCung.setNgayCapNhat(LocalDateTime.now());
        return toResponse(thuCungRepository.save(thuCung));
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        ThuCung thuCung = findById(id);
        thuCung.setNgayXoa(LocalDateTime.now());
        thuCung.setTrangThai(TrangThaiThuCung.TAM_NGUNG_NHAN_NUOI);
        thuCungRepository.save(thuCung);

        // Ẩn tất cả bài đăng liên quan
        List<BaiDangNhanNuoi> activePosts = baiDangNhanNuoiRepository.findByThuCungIdAndTrangThaiAndNgayXoaIsNull(id,
                true);
        for (BaiDangNhanNuoi p : activePosts) {
            p.setTrangThai(false);
            p.setNgayXoa(LocalDateTime.now());
            baiDangNhanNuoiRepository.save(p);
        }
    }

    private void dongBoAnhDaiDienBaiDang(UUID thuCungId, String newCoverUrl) {
        if (thuCungId == null || newCoverUrl == null || newCoverUrl.isBlank()
                || baiDangNhanNuoiRepository == null || hinhAnhBaiDangRepository == null) {
            return;
        }
        List<BaiDangNhanNuoi> posts = baiDangNhanNuoiRepository
                .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(thuCungId);
        for (BaiDangNhanNuoi post : posts) {
            List<HinhAnhBaiDang> oldImages = hinhAnhBaiDangRepository
                    .findByBaiDangIdOrderByLaAnhDaiDienDescThuTuAsc(post.getId());
            java.util.LinkedHashSet<String> orderedUrls = new java.util.LinkedHashSet<>();
            orderedUrls.add(newCoverUrl);
            for (HinhAnhBaiDang img : oldImages) {
                if (img.getDuongDanAnh() != null && !img.getDuongDanAnh().isBlank()) {
                    orderedUrls.add(img.getDuongDanAnh().trim());
                }
            }
            if (!oldImages.isEmpty()) {
                hinhAnhBaiDangRepository.deleteAllInBatch(oldImages);
            }
            List<HinhAnhBaiDang> updated = new java.util.ArrayList<>();
            int order = 1;
            for (String url : orderedUrls) {
                updated.add(HinhAnhBaiDang.builder()
                        .baiDang(post)
                        .duongDanAnh(url)
                        .laAnhDaiDien(order == 1)
                        .thuTu(order)
                        .build());
                order++;
            }
            hinhAnhBaiDangRepository.saveAllAndFlush(updated);
        }
    }

    private ThuCung findById(UUID id) {
        return thuCungRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ThuCung", "id", id));
    }

    public ThuCungResponse toResponse(ThuCung t) {
        UUID nguoiNhanNuoiId = null;
        String tenNguoiNhanNuoi = null;
        String sdtNguoiNhanNuoi = null;
        String emailNguoiNhanNuoi = null;
        String diaChiNguoiNhanNuoi = null;
        LocalDateTime ngayBanGiao = null;

        java.time.LocalDate ngayMat = null;
        String lyDoMat = null;
        String nguonXacNhanMat = null;
        String tenNguoiXacNhanMat = null;
        LocalDateTime ngayXacNhanMat = null;
        LocalDateTime ngayDangBai = null;
        String resolvedHinhAnh = t.getHinhAnh();

        if (t.getId() != null && baiDangNhanNuoiRepository != null) {
            List<BaiDangNhanNuoi> postsOfPet = baiDangNhanNuoiRepository
                    .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(t.getId());
            BaiDangNhanNuoi primaryPost = postsOfPet.stream()
                    .filter(p -> Boolean.TRUE.equals(p.getTrangThai()))
                    .findFirst()
                    .orElseGet(() -> postsOfPet.stream().findFirst().orElse(null));
            ngayDangBai = postsOfPet.stream()
                    .filter(p -> Boolean.TRUE.equals(p.getTrangThai()) && p.getNgayDang() != null)
                    .map(BaiDangNhanNuoi::getNgayDang)
                    .findFirst()
                    .orElseGet(() -> postsOfPet.stream()
                            .map(BaiDangNhanNuoi::getNgayDang)
                            .filter(java.util.Objects::nonNull)
                            .findFirst()
                            .orElse(null));
            if (primaryPost != null && hinhAnhBaiDangRepository != null) {
                List<HinhAnhBaiDang> postImages = hinhAnhBaiDangRepository
                        .findByBaiDangIdOrderByLaAnhDaiDienDescThuTuAsc(primaryPost.getId());
                if (!postImages.isEmpty() && postImages.get(0).getDuongDanAnh() != null
                        && !postImages.get(0).getDuongDanAnh().isBlank()) {
                    resolvedHinhAnh = postImages.get(0).getDuongDanAnh().trim();
                }
            }
        }

        List<ThuCungResponse.MuiTiemTomTat> danhSachTiemChung = java.util.Collections.emptyList();
        if (t.getId() != null && lichSuTiemChungRepository != null) {
            danhSachTiemChung = lichSuTiemChungRepository.findByThuCungId(t.getId()).stream()
                    .sorted(java.util.Comparator.comparing(
                            com.example.petup.entities.LichSuTiemChung::getNgayTiem,
                            java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder())))
                    .map(ls -> ThuCungResponse.MuiTiemTomTat.builder()
                            .id(ls.getId())
                            .vacXinId(ls.getVacXin() != null ? ls.getVacXin().getId() : null)
                            .tenVacXin(ls.getVacXin() != null && ls.getVacXin().getTenVacXin() != null
                                    ? ls.getVacXin().getTenVacXin()
                                    : "Vắc xin")
                            .ngayTiem(ls.getNgayTiem())
                            .ghiChu(ls.getGhiChu())
                            .build())
                    .collect(Collectors.toList());
        }

        boolean needExtraInfo = t.getId() != null
                && (t.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI || t.getTrangThai() == TrangThaiThuCung.DA_MAT);

        if (needExtraInfo) {
            // Tìm hồ sơ nhận nuôi đã bàn giao thông qua bài đăng của thú cưng
            HoSoNhanNuoi handedOverApp = null;
            if (hoSoNhanNuoiRepository != null) {
                java.util.List<HoSoNhanNuoi> candidates = hoSoNhanNuoiRepository.findByBaiDangThuCungId(t.getId());
                handedOverApp = candidates.stream()
                        .filter(hs -> hs.getTrangThai() == TrangThaiNhanNuoi.DA_BAN_GIAO)
                        .max(java.util.Comparator.comparing(
                                hs -> hs.getNgayGui() != null ? hs.getNgayGui() : LocalDateTime.MIN))
                        .orElse(null);
            }

            if (handedOverApp != null) {
                NguoiDung adopter = handedOverApp.getNguoiDung();
                if (adopter != null) {
                    nguoiNhanNuoiId = adopter.getId();
                    tenNguoiNhanNuoi = adopter.getHoTen();
                    sdtNguoiNhanNuoi = adopter.getSoDienThoai();
                    emailNguoiNhanNuoi = adopter.getEmail();
                    diaChiNguoiNhanNuoi = adopter.getDiaChi();
                }

                if (phieuBanGiaoRepository != null) {
                    ngayBanGiao = phieuBanGiaoRepository.findByHoSoNhanNuoiId(handedOverApp.getId())
                            .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                            .map(PhieuBanGiao::getNgayBanGiao)
                            .orElse(null);
                }

                // Nếu bé đã mất sau khi nhận nuôi -> lấy ngày mất, nguyên nhân mất và người xác nhận từ báo cáo
                if (t.getTrangThai() == TrangThaiThuCung.DA_MAT && baoCaoRepository != null) {
                    List<BaoCao> reports = baoCaoRepository.findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(handedOverApp.getId());
                    BaoCao deceasedReport = reports.stream()
                            .filter(bc -> bc.getTinhTrangSucKhoe() == TinhTrangSucKhoeBaoCao.QUA_DOI
                                    && bc.getDanhGiaBaoCaos() != null && !bc.getDanhGiaBaoCaos().isEmpty())
                            .findFirst()
                            .orElseGet(() -> reports.stream()
                                    .filter(bc -> bc.getTinhTrangSucKhoe() == TinhTrangSucKhoeBaoCao.QUA_DOI && bc.getNgayNop() != null)
                                    .findFirst()
                                    .orElse(null));
                    if (deceasedReport != null) {
                        ngayMat = deceasedReport.getNgayThuCungMat();
                        lyDoMat = deceasedReport.getNguyenNhanMat();
                        nguonXacNhanMat = deceasedReport.getLanBaoCao() != null
                                ? "Báo cáo sau nhận nuôi (Kỳ " + deceasedReport.getLanBaoCao() + ")"
                                : "Báo cáo sau nhận nuôi";
                        if (deceasedReport.getDanhGiaBaoCaos() != null && !deceasedReport.getDanhGiaBaoCaos().isEmpty()) {
                            com.example.petup.entities.DanhGiaBaoCao latestReview = deceasedReport.getDanhGiaBaoCaos().stream()
                                    .max(java.util.Comparator.comparing(
                                            dg -> dg.getNgayDanhGia() != null ? dg.getNgayDanhGia() : LocalDateTime.MIN))
                                    .orElse(deceasedReport.getDanhGiaBaoCaos().get(deceasedReport.getDanhGiaBaoCaos().size() - 1));
                            if (latestReview != null) {
                                tenNguoiXacNhanMat = latestReview.getNguoiNhanXet() != null
                                        ? latestReview.getNguoiNhanXet().getHoTen()
                                        : null;
                                ngayXacNhanMat = latestReview.getNgayDanhGia();
                            }
                        }
                    }
                }
            }

            // Nếu bé mất tại trung tâm (chưa có từ báo cáo) -> lấy lý do từ hồ sơ y tế kết luận DA_MAT
            if (t.getTrangThai() == TrangThaiThuCung.DA_MAT && lyDoMat == null && hoSoYTeRepository != null) {
                HoSoYTe deceasedMedical = hoSoYTeRepository.findByThuCungId(t.getId()).stream()
                        .filter(h -> h.getKetLuan() == KetLuanKham.DA_MAT)
                        .max(java.util.Comparator.comparing(
                                h -> h.getNgayKiemTra() != null ? h.getNgayKiemTra() : LocalDateTime.MIN))
                        .orElse(null);
                if (deceasedMedical != null) {
                    if (deceasedMedical.getNgayKiemTra() != null) {
                        ngayMat = deceasedMedical.getNgayKiemTra().toLocalDate();
                    }
                    String benhLy = deceasedMedical.getBenhLy() != null ? deceasedMedical.getBenhLy().trim() : "";
                    String ghiChu = deceasedMedical.getGhiChu() != null ? deceasedMedical.getGhiChu().trim() : "";
                    if (!benhLy.isEmpty() && !ghiChu.isEmpty() && !benhLy.equalsIgnoreCase(ghiChu)) {
                        lyDoMat = benhLy + " — " + ghiChu;
                    } else if (!ghiChu.isEmpty()) {
                        lyDoMat = ghiChu;
                    } else if (!benhLy.isEmpty()) {
                        lyDoMat = benhLy;
                    } else if (deceasedMedical.getTinhTrangSucKhoe() != null && !deceasedMedical.getTinhTrangSucKhoe().isBlank()) {
                        lyDoMat = deceasedMedical.getTinhTrangSucKhoe().trim();
                    }
                    nguonXacNhanMat = "Hồ sơ y tế tại trung tâm";
                    tenNguoiXacNhanMat = deceasedMedical.getBacSi() != null ? deceasedMedical.getBacSi().getHoTen() : null;
                    ngayXacNhanMat = deceasedMedical.getNgayKiemTra();
                }
            }
        }

        return ThuCungResponse.builder()
                .id(t.getId())
                .tenThuCung(t.getTenThuCung())
                .loai(t.getLoai())
                .gioiTinh(t.getGioiTinh())
                .nhomTuoi(t.getNhomTuoi())
                .canNang(t.getCanNang())
                .moTa(t.getMoTa())
                .hinhAnh(resolvedHinhAnh)
                .diaChiCuuHo(t.getDiaChiCuuHo())
                .nguonTiepNhan(NGUON_TIEP_NHAN_MAC_DINH)
                .ngayTiepNhan(t.getNgayTiepNhan())
                .ngayDangBai(ngayDangBai)
                .trangThai(t.getTrangThai())
                .ngayTao(t.getNgayTao())
                .ngayCapNhat(t.getNgayCapNhat())
                .nguoiNhanNuoiId(nguoiNhanNuoiId)
                .tenNguoiNhanNuoi(tenNguoiNhanNuoi)
                .sdtNguoiNhanNuoi(sdtNguoiNhanNuoi)
                .emailNguoiNhanNuoi(emailNguoiNhanNuoi)
                .diaChiNguoiNhanNuoi(diaChiNguoiNhanNuoi)
                .ngayBanGiao(ngayBanGiao)
                .ngayMat(ngayMat)
                .lyDoMat(lyDoMat)
                .nguonXacNhanMat(nguonXacNhanMat)
                .tenNguoiXacNhanMat(tenNguoiXacNhanMat)
                .ngayXacNhanMat(ngayXacNhanMat)
                .danhSachTiemChung(danhSachTiemChung)
                .build();
    }
}
