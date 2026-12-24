package com.example.petup.services.impl;

import com.example.petup.dtos.request.BaiDangNhanNuoiRequest;
import com.example.petup.dtos.response.BaiDangNhanNuoiResponse;
import com.example.petup.entities.BaiDangNhanNuoi;
import com.example.petup.entities.HinhAnhBaiDang;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.ThuCung;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.*;
import com.example.petup.services.BaiDangNhanNuoiService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BaiDangNhanNuoiServiceImpl implements BaiDangNhanNuoiService {

    private final BaiDangNhanNuoiRepository repository;
    private final ThuCungRepository thuCungRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final HinhAnhBaiDangRepository hinhAnhRepository;
    private final HoSoYTeRepository hoSoYTeRepository;

    @Override
    public List<BaiDangNhanNuoiResponse> getAll() {
        return repository.findByNgayXoaIsNull().stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<BaiDangNhanNuoiResponse> getAllActive() {
        return repository.findByTrangThai(true).stream()
                .filter(b -> b.getNgayXoa() == null
                        && b.getThuCung() != null
                        && b.getThuCung().getNgayXoa() == null
                        && b.getThuCung().getTrangThai() != TrangThaiThuCung.DA_DUOC_NHAN_NUOI
                        && b.getThuCung().getTrangThai() != TrangThaiThuCung.DA_MAT
                        && b.getThuCung().getTrangThai() != TrangThaiThuCung.DANG_DIEU_TRI
                        && b.getThuCung().getTrangThai() != TrangThaiThuCung.TAM_NGUNG_NHAN_NUOI
                        && b.getThuCung().getTrangThai() != TrangThaiThuCung.CHO_KHAM
                        && b.getThuCung().getTrangThai() != TrangThaiThuCung.CHO_KHAM_LAI)
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<BaiDangNhanNuoiResponse> filter(String keyword, Boolean trangThai, String loai, Pageable pageable) {
        Specification<BaiDangNhanNuoi> specification = (root, query, builder) -> {
            Join<BaiDangNhanNuoi, ThuCung> thuCungJoin = root.join("thuCung", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.isNull(root.get("ngayXoa")));

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null,
                    root.get("tieuDe"), root.get("noiDung"), thuCungJoin.get("tenThuCung"));

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            if (loai != null && !loai.isBlank()) {
                String canonicalLoai = switch (loai.trim().toUpperCase(Locale.ROOT)) {
                    case "CHO" -> "Chó";
                    case "MEO" -> "Mèo";
                    default -> loai.trim();
                };
                predicates.add(builder.like(
                        builder.lower(thuCungJoin.get("loai")),
                        com.example.petup.utils.SpecificationUtils.likePattern(canonicalLoai)));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return repository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    public List<BaiDangNhanNuoiResponse> getByNguoiDang(UUID nguoiDangId) {
        return repository.findByNguoiDangId(nguoiDangId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public BaiDangNhanNuoiResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public BaiDangNhanNuoiResponse create(UUID nguoiDangId, BaiDangNhanNuoiRequest request) {
        if (request == null || request.getThuCungId() == null) {
            throw new BadRequestException("Vui lòng chọn thú cưng để tạo bài đăng nhận nuôi");
        }
        if (request.getTieuDe() == null || request.getTieuDe().trim().isEmpty()) {
            throw new BadRequestException("Tiêu đề bài đăng không được để trống");
        }
        if (request.getNoiDung() == null || request.getNoiDung().trim().isEmpty()) {
            throw new BadRequestException("Nội dung bài đăng không được để trống");
        }

        NguoiDung nguoiDung = nguoiDungRepository.findById(nguoiDangId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDangId));
        ThuCung thuCung = thuCungRepository.findById(request.getThuCungId())
                .orElseThrow(() -> new BadRequestException("Thú cưng không tồn tại trong hệ thống"));

        if (thuCung.getNgayXoa() != null) {
            throw new BadRequestException("Thú cưng này không tồn tại hoặc đã bị xóa");
        }

        // Kiểm tra thú cưng có đang được liên kết với bài đăng nhận nuôi khác còn hiệu
        // lực hay không
        List<BaiDangNhanNuoi> activePosts = repository.findByThuCungIdAndTrangThaiAndNgayXoaIsNull(thuCung.getId(),
                true);
        if (!activePosts.isEmpty()) {
            throw new BadRequestException(
                    "Thú cưng này hiện đang được liên kết với một bài đăng nhận nuôi khác còn hiệu lực!");
        }

        // Chỉ cho phép tạo bài đăng đối với thú cưng có trạng thái DANG_CHO_DANG_BAI
        if (thuCung.getTrangThai() != TrangThaiThuCung.DANG_CHO_DANG_BAI) {
            if (thuCung.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
                throw new BadRequestException("Thú cưng này đã được nhận nuôi, không thể tạo bài đăng mới");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.DA_MAT) {
                throw new BadRequestException("Thú cưng đã mất, không thể tạo bài đăng");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.DANG_DIEU_TRI) {
                throw new BadRequestException(
                        "Thú cưng đang trong quá trình điều trị, chưa đủ điều kiện tạo bài đăng nhận nuôi");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.CHO_KHAM) {
                throw new BadRequestException(
                        "Thú cưng đang chờ khám sức khỏe, chưa đủ điều kiện tạo bài đăng nhận nuôi");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.CHO_KHAM_LAI) {
                throw new BadRequestException(
                        "Thú cưng đang chờ khám lại, chưa đủ điều kiện tạo bài đăng nhận nuôi");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.TAM_NGUNG_NHAN_NUOI) {
                throw new BadRequestException("Thú cưng đang tạm ngừng nhận nuôi, không thể tạo bài đăng");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.DANG_CHO_NHAN_NUOI) {
                throw new BadRequestException(
                        "Thú cưng này đang ở trạng thái chờ nhận nuôi (đã có bài đăng), không thể tạo bài đăng mới");
            }
            throw new BadRequestException(
                    "Chỉ có thể tạo bài đăng nhận nuôi cho thú cưng có trạng thái Đang chờ đăng bài (DANG_CHO_DANG_BAI)");
        }

        boolean publish = request.getTrangThai() != null ? request.getTrangThai() : true;

        BaiDangNhanNuoi baiDang = BaiDangNhanNuoi.builder()
                .nguoiDang(nguoiDung)
                .thuCung(thuCung)
                .tieuDe(request.getTieuDe().trim())
                .noiDung(request.getNoiDung().trim())
                .trangThai(publish)
                .ngayDang(LocalDateTime.now())
                .ngayCapNhat(LocalDateTime.now())
                .build();

        BaiDangNhanNuoi saved = repository.save(baiDang);

        List<String> hinhAnhs = request.getHinhAnhs();
        if (hinhAnhs == null || hinhAnhs.isEmpty()) {
            hinhAnhs = thuCung.getHinhAnh() != null
                    ? List.of(thuCung.getHinhAnh())
                    : List.of();
        }
        List<HinhAnhBaiDang> anhCanLuu = buildOrderedPostImages(saved, hinhAnhs);
        if (!anhCanLuu.isEmpty()) {
            hinhAnhRepository.saveAllAndFlush(anhCanLuu);
            thuCung.setHinhAnh(anhCanLuu.get(0).getDuongDanAnh());
            thuCung.setNgayCapNhat(LocalDateTime.now());
        }

        if (publish) {
            thuCung.setTrangThai(TrangThaiThuCung.DANG_CHO_NHAN_NUOI);
        }
        thuCungRepository.save(thuCung);

        return toResponse(saved);
    }

    @Override
    @Transactional
    public BaiDangNhanNuoiResponse update(UUID id, BaiDangNhanNuoiRequest request) {
        BaiDangNhanNuoi baiDang = findById(id);
        if (baiDang.getNgayXoa() != null) {
            throw new BadRequestException("Bài đăng nhận nuôi này đã bị xóa, không thể chỉnh sửa");
        }

        ThuCung linkedPet = baiDang.getThuCung();
        if (linkedPet == null || linkedPet.getNgayXoa() != null) {
            throw new BadRequestException("Thú cưng liên kết với bài đăng không tồn tại hoặc đã bị xóa, không thể chỉnh sửa");
        }
        if (linkedPet.getTrangThai() != TrangThaiThuCung.DANG_CHO_NHAN_NUOI) {
            throw new BadRequestException(
                    "Chỉ có thể sửa bài đăng nhận nuôi khi thú cưng đang ở trạng thái Chờ nhận nuôi (DANG_CHO_NHAN_NUOI)!");
        }

        // Tuyệt đối không cho phép thay đổi thú cưng liên kết khi sửa bài đăng
        if (request.getThuCungId() != null
                && !request.getThuCungId().equals(linkedPet.getId())) {
            throw new BadRequestException("Không được phép thay đổi thú cưng đang liên kết với bài đăng nhận nuôi");
        }

        if (request.getTieuDe() != null) {
            if (request.getTieuDe().trim().isEmpty()) {
                throw new BadRequestException("Tiêu đề bài đăng không được để trống");
            }
            baiDang.setTieuDe(request.getTieuDe().trim());
        }
        if (request.getNoiDung() != null) {
            if (request.getNoiDung().trim().isEmpty()) {
                throw new BadRequestException("Nội dung bài đăng không được để trống");
            }
            baiDang.setNoiDung(request.getNoiDung().trim());
        }

        if (request.getHinhAnhs() != null) {
            List<HinhAnhBaiDang> oldImages = hinhAnhRepository.findByBaiDangIdOrderByLaAnhDaiDienDescThuTuAsc(id);
            if (!oldImages.isEmpty()) {
                hinhAnhRepository.deleteAllInBatch(oldImages);
            }
            baiDang.getHinhAnhBaiDangs().clear();
            List<HinhAnhBaiDang> anhCanLuu = buildOrderedPostImages(baiDang, request.getHinhAnhs());
            if (!anhCanLuu.isEmpty()) {
                List<HinhAnhBaiDang> savedImgs = hinhAnhRepository.saveAllAndFlush(anhCanLuu);
                baiDang.getHinhAnhBaiDangs().addAll(savedImgs);
                // Đồng bộ ảnh đại diện (la_anh_dai_dien = true, thu_tu = 1) sang hồ sơ thú cưng
                linkedPet.setHinhAnh(savedImgs.get(0).getDuongDanAnh());
                linkedPet.setNgayCapNhat(LocalDateTime.now());
                thuCungRepository.save(linkedPet);
            }
        }

        if (request.getTrangThai() != null) {
            boolean newTrangThai = request.getTrangThai();
            boolean currentTrangThai = Boolean.TRUE.equals(baiDang.getTrangThai());
            if (newTrangThai && !currentTrangThai) {
                List<BaiDangNhanNuoi> existing = repository.findByThuCungIdAndTrangThaiAndNgayXoaIsNull(
                        linkedPet.getId(), true);
                if (existing.stream().anyMatch(p -> !p.getId().equals(id))) {
                    throw new BadRequestException("Thú cưng này đang có một bài đăng khác còn hiệu lực!");
                }
            }
            // Chỉ cập nhật trạng thái hiển thị của bài đăng, không thay đổi trạng thái nghiệp vụ của thú cưng
            baiDang.setTrangThai(newTrangThai);
        }

        baiDang.setNgayCapNhat(LocalDateTime.now());
        return toResponse(repository.save(baiDang));
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        BaiDangNhanNuoi baiDang = findById(id);
        baiDang.setNgayXoa(LocalDateTime.now());
        baiDang.setTrangThai(false);
        repository.save(baiDang);

        ThuCung tc = baiDang.getThuCung();
        if (tc != null && (tc.getTrangThai() == TrangThaiThuCung.DANG_CHO_NHAN_NUOI
                || tc.getTrangThai() == TrangThaiThuCung.DANG_CHO_DANG_BAI)) {
            List<BaiDangNhanNuoi> remaining = repository.findByThuCungIdAndTrangThaiAndNgayXoaIsNull(tc.getId(), true);
            if (remaining.isEmpty()) {
                tc.setTrangThai(TrangThaiThuCung.DANG_CHO_DANG_BAI);
                thuCungRepository.save(tc);
            }
        }
    }

    private BaiDangNhanNuoi findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("BaiDangNhanNuoi", "id", id));
    }

    private List<HinhAnhBaiDang> buildOrderedPostImages(BaiDangNhanNuoi baiDang, List<String> rawUrls) {
        List<HinhAnhBaiDang> result = new ArrayList<>();
        if (rawUrls == null || rawUrls.isEmpty()) {
            return result;
        }
        java.util.LinkedHashSet<String> uniqueUrls = new java.util.LinkedHashSet<>();
        for (String url : rawUrls) {
            if (url == null) continue;
            String trimmed = url.trim();
            if (!trimmed.isEmpty()) {
                uniqueUrls.add(trimmed);
            }
        }
        int order = 1;
        for (String url : uniqueUrls) {
            result.add(HinhAnhBaiDang.builder()
                    .baiDang(baiDang)
                    .duongDanAnh(url)
                    .laAnhDaiDien(order == 1)
                    .thuTu(order)
                    .build());
            order++;
        }
        return result;
    }

    private BaiDangNhanNuoiResponse toResponse(BaiDangNhanNuoi b) {
        List<String> hinhAnhs = hinhAnhRepository.findByBaiDangIdOrderByLaAnhDaiDienDescThuTuAsc(b.getId())
                .stream()
                .map(HinhAnhBaiDang::getDuongDanAnh)
                .filter(url -> url != null && !url.isBlank())
                .collect(Collectors.toList());
        // Bài đăng không có ảnh riêng thì dùng ảnh của thú cưng
        if (hinhAnhs.isEmpty() && b.getThuCung() != null && b.getThuCung().getHinhAnh() != null
                && !b.getThuCung().getHinhAnh().isBlank()) {
            hinhAnhs = List.of(b.getThuCung().getHinhAnh());
        }

        ThuCung tc = b.getThuCung();
        String coverImage = hinhAnhs.isEmpty() ? (tc != null ? tc.getHinhAnh() : null) : hinhAnhs.get(0);
        return BaiDangNhanNuoiResponse.builder()
                .hinhAnh(coverImage)
                .id(b.getId())
                .thuCungId(tc != null ? tc.getId() : null)
                .tenThuCung(tc != null ? tc.getTenThuCung() : null)
                .loaiThuCung(tc != null ? tc.getLoai() : null)
                .gioiTinhThuCung(tc != null ? tc.getGioiTinh() : null)
                .nhomTuoiThuCung(tc != null && tc.getNhomTuoi() != null ? tc.getNhomTuoi().name() : null)
                .canNangThuCung(tc != null ? tc.getCanNang() : null)
                .hinhAnhThuCung(coverImage)
                .trangThaiThuCung(tc != null && tc.getTrangThai() != null ? tc.getTrangThai().name() : null)
                .nguoiDangId(b.getNguoiDang() != null ? b.getNguoiDang().getId() : null)
                .tenNguoiDang(b.getNguoiDang() != null ? b.getNguoiDang().getHoTen() : null)
                .tieuDe(b.getTieuDe())
                .noiDung(b.getNoiDung())
                .trangThai(b.getTrangThai())
                .ngayDang(b.getNgayDang())
                .ngayCapNhat(b.getNgayCapNhat())
                .hinhAnhs(hinhAnhs)
                .build();
    }
}
