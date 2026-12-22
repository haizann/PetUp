package com.example.petup.services.impl;

import com.example.petup.dtos.request.HoSoYTeRequest;
import com.example.petup.dtos.response.HoSoYTeResponse;
import com.example.petup.entities.BaiDangNhanNuoi;
import com.example.petup.entities.HoSoYTe;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.ThuCung;
import com.example.petup.enums.KetLuanKham;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.enums.VaiTro;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.BaiDangNhanNuoiRepository;
import com.example.petup.repositories.HoSoYTeRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.repositories.ThuCungRepository;
import com.example.petup.services.HoSoYTeService;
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
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HoSoYTeServiceImpl implements HoSoYTeService {

    private final HoSoYTeRepository hoSoYTeRepository;
    private final ThuCungRepository thuCungRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final BaiDangNhanNuoiRepository baiDangNhanNuoiRepository;

    @Override
    @Transactional
    public HoSoYTeResponse taoHoSo(UUID bacSiId, HoSoYTeRequest request) {
        ThuCung thuCung = thuCungRepository.findById(request.getThuCungId())
                .orElseThrow(() -> new ResourceNotFoundException("ThuCung", "id", request.getThuCungId()));

        // Quy tắc: Thú cưng đã mất không thể tiếp tục khám hay tạo hồ sơ mới
        if (thuCung.getTrangThai() == TrangThaiThuCung.DA_MAT) {
            throw new BadRequestException(
                    "Thú cưng đã được xác nhận đã mất, không thể tiếp tục khám hay tạo hồ sơ y tế mới.");
        }

        // Quy tắc: Chỉ bác sĩ thú y được tạo hồ sơ y tế
        NguoiDung bacSi = null;
        if (bacSiId != null) {
            bacSi = nguoiDungRepository.findById(bacSiId)
                    .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", bacSiId));
            if (bacSi.getVaiTro() != VaiTro.BAC_SI_THU_Y) {
                throw new BadRequestException("Chỉ bác sĩ thú y mới có quyền tạo hồ sơ y tế!");
            }
        }

        KetLuanKham ketLuan = request.getKetLuan();
        if (ketLuan == null) {
            throw new BadRequestException("Kết luận khám là bắt buộc!");
        }

        LocalDateTime ngayKiemTra = LocalDateTime.now();

        // Quy tắc: Khi kết luận DA_MAT, phải ghi nhận nguyên nhân và thời điểm xác nhận
        if (ketLuan == KetLuanKham.DA_MAT) {
            boolean coNguyenNhan = (request.getGhiChu() != null && !request.getGhiChu().trim().isEmpty())
                    || (request.getBenhLy() != null && !request.getBenhLy().trim().isEmpty())
                    || (request.getTinhTrangSucKhoe() != null && !request.getTinhTrangSucKhoe().trim().isEmpty());
            if (!coNguyenNhan) {
                throw new BadRequestException(
                        "Khi kết luận thú cưng đã mất (DA_MAT), phải ghi nhận rõ nguyên nhân trong phần ghi chú, bệnh lý hoặc tình trạng sức khỏe!");
            }
        }

        boolean duDk = (ketLuan != KetLuanKham.DA_MAT)
                && ((ketLuan == KetLuanKham.DU_DIEU_KIEN) || Boolean.TRUE.equals(request.getDuDieuKienNhanNuoi()));
        if (duDk) {
            ketLuan = KetLuanKham.DU_DIEU_KIEN;
        }

        String resolvedImages = resolveDuongDanAnh(request.getDuongDanAnh(), request.getHinhAnhs());
        if (resolvedImages == null) {
            throw new BadRequestException("Vui lòng tải lên ít nhất 1 hình ảnh khám sức khỏe!");
        }

        HoSoYTe hoSo = HoSoYTe.builder()
                .thuCung(thuCung)
                .bacSi(bacSi)
                .canNang(request.getCanNang())
                .tinhTrangSucKhoe(request.getTinhTrangSucKhoe())
                .benhLy(request.getBenhLy())
                .ketLuan(ketLuan)
                .duDieuKienNhanNuoi(duDk)
                .ngayKiemTra(ngayKiemTra)
                .duongDanAnh(resolvedImages)
                .ghiChu(request.getGhiChu())
                .build();

        HoSoYTe savedHoSo = hoSoYTeRepository.saveAndFlush(hoSo);

        // Khi bác sĩ tạo hồ sơ khám mới, luôn đồng bộ trạng thái thú cưng và bài đăng
        // theo kết luận vừa khám
        dongBoThuCungTheoHoSoMoiNhat(thuCung, savedHoSo);

        return toResponse(savedHoSo);
    }

    @Override
    @Transactional
    public HoSoYTeResponse capNhat(UUID id, UUID bacSiId, HoSoYTeRequest request) {
        HoSoYTe hoSo = findById(id);
        ThuCung thuCung = hoSo.getThuCung();

        // Quy tắc: Chỉ bác sĩ thú y được chỉnh sửa hồ sơ y tế
        if (bacSiId != null) {
            NguoiDung bacSi = nguoiDungRepository.findById(bacSiId)
                    .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", bacSiId));
            if (bacSi.getVaiTro() != VaiTro.BAC_SI_THU_Y) {
                throw new BadRequestException("Chỉ bác sĩ thú y mới có quyền chỉnh sửa hồ sơ y tế!");
            }
        }

        // Quy tắc: Không được tự động thay đổi DA_MAT khi chỉnh sửa một hồ sơ khám cũ
        if (thuCung != null && thuCung.getTrangThai() == TrangThaiThuCung.DA_MAT) {
            if (request.getKetLuan() != null && request.getKetLuan() != KetLuanKham.DA_MAT) {
                throw new BadRequestException(
                        "Thú cưng đã được xác nhận đã mất, không thể thay đổi sang kết luận khác!");
            }
        }

        if (request.getCanNang() != null)
            hoSo.setCanNang(request.getCanNang());
        if (request.getTinhTrangSucKhoe() != null)
            hoSo.setTinhTrangSucKhoe(request.getTinhTrangSucKhoe());
        if (request.getBenhLy() != null)
            hoSo.setBenhLy(request.getBenhLy());

        if (request.getKetLuan() != null) {
            KetLuanKham newKetLuan = request.getKetLuan();
            if (newKetLuan == KetLuanKham.DA_MAT) {
                boolean coNguyenNhan = (request.getGhiChu() != null && !request.getGhiChu().trim().isEmpty())
                        || (request.getBenhLy() != null && !request.getBenhLy().trim().isEmpty())
                        || (hoSo.getGhiChu() != null && !hoSo.getGhiChu().trim().isEmpty())
                        || (hoSo.getBenhLy() != null && !hoSo.getBenhLy().trim().isEmpty());
                if (!coNguyenNhan) {
                    throw new BadRequestException(
                            "Khi kết luận thú cưng đã mất (DA_MAT), phải ghi nhận rõ nguyên nhân tử vong trong phần ghi chú hoặc bệnh lý!");
                }
            }
            hoSo.setKetLuan(newKetLuan);
            hoSo.setDuDieuKienNhanNuoi(newKetLuan == KetLuanKham.DU_DIEU_KIEN);
        }

        if (request.getNgayKiemTra() != null)
            hoSo.setNgayKiemTra(request.getNgayKiemTra());
        if (request.getDuongDanAnh() != null || request.getHinhAnhs() != null) {
            hoSo.setDuongDanAnh(resolveDuongDanAnh(request.getDuongDanAnh(), request.getHinhAnhs()));
        }
        if (request.getGhiChu() != null)
            hoSo.setGhiChu(request.getGhiChu());

        HoSoYTe updatedHoSo = hoSoYTeRepository.save(hoSo);

        // Quy tắc: Không cho phép chỉnh sửa hồ sơ khám cũ làm ghi đè thông tin hiện tại
        // nếu hồ sơ đó không phải hồ sơ mới nhất
        // Quy tắc: Khi cập nhật hồ sơ khám mới, sử dụng hồ sơ mới nhất để đồng bộ
        // THU_CUNG
        Optional<HoSoYTe> newestOpt = hoSoYTeRepository.findTopByThuCungIdOrderByNgayKiemTraDesc(thuCung.getId());
        if (newestOpt.isPresent() && newestOpt.get().getId().equals(updatedHoSo.getId())) {
            dongBoThuCungTheoHoSoMoiNhat(thuCung, updatedHoSo);
        }

        return toResponse(updatedHoSo);
    }

    @Override
    @Transactional
    public HoSoYTeResponse capNhat(UUID id, HoSoYTeRequest request) {
        return capNhat(id, null, request);
    }

    private void dongBoThuCungTheoHoSoMoiNhat(ThuCung thuCung, HoSoYTe newestRecord) {
        if (thuCung == null || newestRecord == null)
            return;

        // Quy tắc đồng bộ:
        // DU_DIEU_KIEN → Nếu thú cưng đã có bài đăng nhận nuôi sẵn (chưa bị xóa) thì mở
        // lại bài đăng đó và chuyển thú cưng về DANG_CHO_NHAN_NUOI;
        // nếu chưa có bài đăng nào thì chuyển sang DANG_CHO_DANG_BAI.
        // CAN_DIEU_TRI → DANG_DIEU_TRI (ẩn bài đăng)
        // CAN_CHAM_SOC → DANG_DIEU_TRI (ẩn bài đăng)
        // DA_MAT → DA_MAT (ẩn bài đăng)
        if (newestRecord.getKetLuan() != null) {
            switch (newestRecord.getKetLuan()) {
                case DU_DIEU_KIEN -> {
                    boolean daMoLaiBaiDang = moLaiBaiDangNhanNuoiNeuCoSan(thuCung.getId());
                    if (daMoLaiBaiDang) {
                        thuCung.setTrangThai(TrangThaiThuCung.DANG_CHO_NHAN_NUOI);
                    } else {
                        thuCung.setTrangThai(TrangThaiThuCung.DANG_CHO_DANG_BAI);
                    }
                }
                case CAN_DIEU_TRI -> {
                    thuCung.setTrangThai(TrangThaiThuCung.DANG_DIEU_TRI);
                    // Đang điều trị: tự động ẩn bài đăng nhận nuôi
                    anBaiDangNhanNuoiActive(thuCung.getId());
                }
                case CAN_CHAM_SOC -> {
                    thuCung.setTrangThai(TrangThaiThuCung.DANG_DIEU_TRI);
                    anBaiDangNhanNuoiActive(thuCung.getId());
                }
                case DA_MAT -> {
                    thuCung.setTrangThai(TrangThaiThuCung.DA_MAT);
                    // Thú cưng đã mất: tự động ẩn tất cả bài đăng nhận nuôi active
                    anBaiDangNhanNuoiActive(thuCung.getId());
                }
            }
        }

        // Cập nhật cân nặng trong THU_CUNG theo cân nặng mới nhất trong HO_SO_Y_TE
        if (newestRecord.getCanNang() != null) {
            thuCung.setCanNang(newestRecord.getCanNang());
        }

        thuCung.setNgayCapNhat(LocalDateTime.now());
        thuCungRepository.save(thuCung);
    }

    private void anBaiDangNhanNuoiActive(UUID thuCungId) {
        List<BaiDangNhanNuoi> posts = baiDangNhanNuoiRepository
                .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(thuCungId);
        for (BaiDangNhanNuoi p : posts) {
            if (!Boolean.FALSE.equals(p.getTrangThai())) {
                p.setTrangThai(false);
                p.setNgayCapNhat(LocalDateTime.now());
                baiDangNhanNuoiRepository.save(p);
            }
        }
    }

    private boolean moLaiBaiDangNhanNuoiNeuCoSan(UUID thuCungId) {
        List<BaiDangNhanNuoi> existingPosts = baiDangNhanNuoiRepository
                .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(thuCungId);
        if (existingPosts == null || existingPosts.isEmpty()) {
            return false;
        }

    // Mở lại bài đăng gần nhất của thú cưng (và đảm bảo các bản ghi cũ hơn nếu có
    // không bị trùng active)
        BaiDangNhanNuoi latestPost = existingPosts.get(0);
        latestPost.setTrangThai(true);
        latestPost.setNgayCapNhat(LocalDateTime.now());
        baiDangNhanNuoiRepository.save(latestPost);

        for (int i = 1; i < existingPosts.size(); i++) {
            BaiDangNhanNuoi older = existingPosts.get(i);
            if (Boolean.TRUE.equals(older.getTrangThai())) {
                older.setTrangThai(false);
                older.setNgayCapNhat(LocalDateTime.now());
                baiDangNhanNuoiRepository.save(older);
            }
        }
        return true;
    }

    @Override
    public HoSoYTeResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    public List<HoSoYTeResponse> getByThuCung(UUID thuCungId) {
        return hoSoYTeRepository.findByThuCungIdOrderByNgayKiemTraDesc(thuCungId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<HoSoYTeResponse> getByBacSi(UUID bacSiId) {
        return hoSoYTeRepository.findByBacSiId(bacSiId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<HoSoYTeResponse> getAll() {
        return hoSoYTeRepository.findAll().stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<HoSoYTeResponse> filter(String keyword, KetLuanKham ketLuan, Boolean duDieuKien, Pageable pageable) {
        Specification<HoSoYTe> specification = (root, query, builder) -> {
            Join<HoSoYTe, ThuCung> thuCungJoin = root.join("thuCung", JoinType.LEFT);
            Join<HoSoYTe, NguoiDung> bacSiJoin = root.join("bacSi", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null,
                    thuCungJoin.get("tenThuCung"),
                    root.get("tinhTrangSucKhoe"),
                    root.get("benhLy"),
                    bacSiJoin.get("hoTen"));

            if (ketLuan != null) {
                predicates.add(builder.equal(root.get("ketLuan"), ketLuan));
            }
            if (duDieuKien != null) {
                predicates.add(builder.equal(root.get("duDieuKienNhanNuoi"), duDieuKien));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return hoSoYTeRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    @Transactional
    public void xoa(UUID id) {
        HoSoYTe hoSo = findById(id);
        hoSoYTeRepository.delete(hoSo);
    }

    private HoSoYTe findById(UUID id) {
        return hoSoYTeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("HoSoYTe", "id", id));
    }

    private String resolveDuongDanAnh(String rawDuongDanAnh, List<String> hinhAnhs) {
        java.util.LinkedHashSet<String> urls = new java.util.LinkedHashSet<>();
        if (hinhAnhs != null) {
            for (String url : hinhAnhs) {
                if (url != null && !url.trim().isEmpty()) {
                    urls.add(url.trim());
                }
            }
        }
        if (urls.isEmpty() && rawDuongDanAnh != null && !rawDuongDanAnh.trim().isEmpty()) {
            for (String part : rawDuongDanAnh.split(",")) {
                String trimmed = part.trim();
                if (!trimmed.isEmpty()) {
                    urls.add(trimmed);
                }
            }
        }
        return urls.isEmpty() ? null : String.join(",", urls);
    }

    private List<String> parseHinhAnhs(String rawDuongDanAnh) {
        if (rawDuongDanAnh == null || rawDuongDanAnh.trim().isEmpty()) {
            return java.util.Collections.emptyList();
        }
        List<String> list = new java.util.ArrayList<>();
        for (String part : rawDuongDanAnh.split(",")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty()) {
                list.add(trimmed);
            }
        }
        return list;
    }

    private HoSoYTeResponse toResponse(HoSoYTe h) {
        List<String> hinhAnhs = parseHinhAnhs(h.getDuongDanAnh());
        return HoSoYTeResponse.builder()
                .id(h.getId())
                .thuCungId(h.getThuCung() != null ? h.getThuCung().getId() : null)
                .tenThuCung(h.getThuCung() != null ? h.getThuCung().getTenThuCung() : null)
                .bacSiId(h.getBacSi() != null ? h.getBacSi().getId() : null)
                .tenBacSi(h.getBacSi() != null ? h.getBacSi().getHoTen() : null)
                .canNang(h.getCanNang())
                .tinhTrangSucKhoe(h.getTinhTrangSucKhoe())
                .benhLy(h.getBenhLy())
                .ketLuan(h.getKetLuan())
                .duDieuKienNhanNuoi(h.getDuDieuKienNhanNuoi())
                .ngayKiemTra(h.getNgayKiemTra())
                .duongDanAnh(h.getDuongDanAnh())
                .hinhAnhs(hinhAnhs)
                .ghiChu(h.getGhiChu())
                .build();
    }
}
