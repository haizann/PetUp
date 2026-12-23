package com.example.petup.services.impl;

import com.example.petup.dtos.request.BaoCaoRequest;
import com.example.petup.dtos.request.DanhGiaBaoCaoRequest;
import com.example.petup.dtos.response.BaoCaoResponse;
import com.example.petup.entities.*;
import com.example.petup.enums.TinhTrangSucKhoeBaoCao;
import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.enums.TrangThaiBaoCao;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.BaoCaoRepository;
import com.example.petup.repositories.DanhGiaBaoCaoRepository;
import com.example.petup.repositories.HinhAnhBaoCaoRepository;
import com.example.petup.repositories.HoSoNhanNuoiRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.repositories.PhieuBanGiaoRepository;
import com.example.petup.repositories.ThuCungRepository;
import com.example.petup.services.BaoCaoService;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BaoCaoServiceImpl implements BaoCaoService {

    private static final int SO_KY_BAO_CAO = 3;
    private static final long SO_NGAY_MOI_KY = 30L;
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final BaoCaoRepository baoCaoRepository;
    private final HoSoNhanNuoiRepository hoSoRepository;
    private final DanhGiaBaoCaoRepository danhGiaRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final PhieuBanGiaoRepository phieuBanGiaoRepository;
    private final HinhAnhBaoCaoRepository hinhAnhBaoCaoRepository;
    private final ThuCungRepository thuCungRepository;

    @EventListener(ApplicationReadyEvent.class)
    @Order(Ordered.LOWEST_PRECEDENCE)
    @Transactional
    public void dongBoTatCaKyBaoCaoKhiKhoiDong() {
        List<PhieuBanGiao> daBanGiaos = phieuBanGiaoRepository.findByTrangThai(TrangThaiBanGiao.DA_BAN_GIAO);
        for (PhieuBanGiao phieu : daBanGiaos) {
            if (phieu.getHoSoNhanNuoi() != null && phieu.getNgayBanGiao() != null) {
                khoiTaoBaKyBaoCao(phieu.getHoSoNhanNuoi(), phieu.getNgayBanGiao());
            }
        }
    }

    /**
     * Khởi tạo sẵn đúng 3 kỳ báo cáo (lần 1, 2, 3) với han_bao_cao = ngày bàn giao
     * + 30, + 60, + 90 ngày.
     * Không lưu trạng thái xuống Database — trạng thái luôn được tính động khi trả
     * dữ liệu.
     */
    @Override
    @Transactional
    public void khoiTaoBaKyBaoCao(HoSoNhanNuoi hoSo, LocalDateTime ngayBanGiaoThucTe) {
        if (hoSo == null || hoSo.getId() == null || ngayBanGiaoThucTe == null) {
            return;
        }

        List<BaoCao> existing = baoCaoRepository.findByHoSoNhanNuoiId(hoSo.getId());
        existing.sort((a, b) -> {
            if (a.getLanBaoCao() != null && b.getLanBaoCao() != null) {
                return Integer.compare(a.getLanBaoCao(), b.getLanBaoCao());
            }
            if (a.getLanBaoCao() != null)
                return -1;
            if (b.getLanBaoCao() != null)
                return 1;
            if (a.getNgayNop() != null && b.getNgayNop() != null) {
                return a.getNgayNop().compareTo(b.getNgayNop());
            }
            return 0;
        });

        Set<Integer> usedPeriods = new HashSet<>();
        for (BaoCao bc : existing) {
            if (bc.getLanBaoCao() != null && bc.getLanBaoCao() >= 1 && bc.getLanBaoCao() <= SO_KY_BAO_CAO) {
                usedPeriods.add(bc.getLanBaoCao());
            }
        }

        // Chuẩn hóa an toàn các bản ghi cũ thiếu lan_bao_cao hoặc han_bao_cao (không
        // làm mất nội dung/ảnh/ngay_nop)
        for (BaoCao bc : existing) {
            if (bc.getLanBaoCao() == null || bc.getLanBaoCao() < 1 || bc.getLanBaoCao() > SO_KY_BAO_CAO) {
                Integer assignedLan = null;
                for (int lan = 1; lan <= SO_KY_BAO_CAO; lan++) {
                    if (!usedPeriods.contains(lan)) {
                        assignedLan = lan;
                        usedPeriods.add(lan);
                        break;
                    }
                }
                if (assignedLan != null) {
                    bc.setLanBaoCao(assignedLan);
                    if (bc.getHanBaoCao() == null) {
                        bc.setHanBaoCao(ngayBanGiaoThucTe.plusDays(SO_NGAY_MOI_KY * assignedLan));
                    }
                    baoCaoRepository.save(bc);
                }
            } else if (bc.getHanBaoCao() == null) {
                bc.setHanBaoCao(ngayBanGiaoThucTe.plusDays(SO_NGAY_MOI_KY * bc.getLanBaoCao()));
                baoCaoRepository.save(bc);
            }
        }

        // Tạo đủ 3 bản ghi kỳ 1, 2, 3 (+30, +60, +90 ngày) nếu chưa tồn tại
        for (int lan = 1; lan <= SO_KY_BAO_CAO; lan++) {
            if (!usedPeriods.contains(lan)) {
                LocalDateTime han = ngayBanGiaoThucTe.plusDays(SO_NGAY_MOI_KY * lan);
                BaoCao newPeriod = BaoCao.builder()
                        .hoSoNhanNuoi(hoSo)
                        .lanBaoCao(lan)
                        .hanBaoCao(han)
                        .ngayNop(null)
                        .build();
                baoCaoRepository.save(newPeriod);
            }
        }
    }

    /**
     * Tính trạng thái động dựa trên ngay_nop, han_bao_cao và ngày hiện tại theo múi
     * giờ Việt Nam (Asia/Ho_Chi_Minh).
     * Ưu tiên kiểm tra ngay_nop trước khi xét thời hạn:
     * 1. ngay_nop != null -> DA_NOP
     * 2. todayVN < han_bao_cao.toLocalDate() -> CHUA_DEN_HAN
     * 3. todayVN == han_bao_cao.toLocalDate() -> DEN_HAN
     * 4. todayVN > han_bao_cao.toLocalDate() -> QUA_HAN
     */
    public TrangThaiBaoCao tinhTrangThaiDong(BaoCao b, LocalDate todayVN) {
        if (b == null) {
            return TrangThaiBaoCao.CHUA_DEN_HAN;
        }
        return tinhTrangThaiDong(b.getNgayNop(), b.getHanBaoCao(), todayVN);
    }

    public TrangThaiBaoCao tinhTrangThaiDong(LocalDateTime ngayNop, LocalDateTime hanBaoCao, LocalDate todayVN) {
        // Ưu tiên kiểm tra ngay_nop trước khi xét thời hạn
        if (ngayNop != null) {
            return TrangThaiBaoCao.DA_NOP;
        }
        if (hanBaoCao == null) {
            return TrangThaiBaoCao.CHUA_DEN_HAN;
        }
        LocalDate currentVNDate = todayVN != null ? todayVN : LocalDate.now(VN_ZONE);
        LocalDate dueDate = hanBaoCao.toLocalDate();
        if (currentVNDate.isBefore(dueDate)) {
            return TrangThaiBaoCao.CHUA_DEN_HAN;
        }
        if (currentVNDate.isEqual(dueDate)) {
            return TrangThaiBaoCao.DEN_HAN;
        }
        return TrangThaiBaoCao.QUA_HAN;
    }

    private void dongBoBaKyChoHoSoNeuDaBanGiao(HoSoNhanNuoi hoSo) {
        if (hoSo == null || hoSo.getId() == null)
            return;
        phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId())
                .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO && p.getNgayBanGiao() != null)
                .ifPresent(p -> khoiTaoBaKyBaoCao(hoSo, p.getNgayBanGiao()));
    }

    @Override
    @Transactional
    public BaoCaoResponse taoBaoCao(UUID nguoiDungId, BaoCaoRequest request) {
        HoSoNhanNuoi hoSo = hoSoRepository.findById(request.getHoSoNhanNuoiId())
                .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", request.getHoSoNhanNuoiId()));

        if (hoSo.getNguoiDung() == null || !hoSo.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new BadRequestException("Bạn chỉ có thể gửi báo cáo cho hồ sơ nhận nuôi của chính mình");
        }

        if (hoSo.getTrangThai() != TrangThaiNhanNuoi.DA_BAN_GIAO) {
            throw new BadRequestException(
                    "Hồ sơ nhận nuôi chưa được bàn giao thực tế, chưa thể gửi báo cáo sau nhận nuôi");
        }

        PhieuBanGiao phieu = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId())
                .orElseThrow(() -> new BadRequestException("Không tìm thấy phiếu bàn giao thực tế cho hồ sơ này"));

        if (phieu.getTrangThai() != TrangThaiBanGiao.DA_BAN_GIAO || phieu.getNgayBanGiao() == null) {
            throw new BadRequestException("Thú cưng chưa hoàn tất thủ tục bàn giao thực tế");
        }

        TinhTrangSucKhoeBaoCao sucKhoe = request.getTinhTrangSucKhoe();
        if (sucKhoe == null) {
            throw new BadRequestException(
                    "Vui lòng chọn tình trạng sức khỏe của thú cưng (Khỏe mạnh, Ổn định, Cần theo dõi hoặc Qua đời)");
        }

        LocalDate todayVN = LocalDate.now(VN_ZONE);
        if (sucKhoe == TinhTrangSucKhoeBaoCao.QUA_DOI) {
            if (request.getNgayThuCungMat() == null) {
                throw new BadRequestException("Vui lòng nhập ngày thú cưng mất");
            }
            if (request.getNgayThuCungMat().isAfter(todayVN)) {
                throw new BadRequestException("Ngày thú cưng mất không thể lớn hơn ngày hiện tại");
            }
            if (phieu.getNgayBanGiao() != null
                    && request.getNgayThuCungMat().isBefore(phieu.getNgayBanGiao().toLocalDate())) {
                throw new BadRequestException("Ngày thú cưng mất không thể trước ngày bàn giao thú cưng");
            }
            if (request.getNguyenNhanMat() == null || request.getNguyenNhanMat().trim().isEmpty()) {
                throw new BadRequestException("Vui lòng nhập nguyên nhân thú cưng mất");
            }
        } else {
            boolean hasContent = request.getNoiDungChamSoc() != null && !request.getNoiDungChamSoc().trim().isEmpty();
            if (!hasContent) {
                throw new BadRequestException("Vui lòng nhập nội dung chăm sóc hiện tại của thú cưng");
            }
        }

        // Đảm bảo 3 kỳ báo cáo (+30, +60, +90 ngày) đã được khởi tạo cho phiếu bàn giao
        // này
        khoiTaoBaKyBaoCao(hoSo, phieu.getNgayBanGiao());

        List<BaoCao> kyBaoCaos = baoCaoRepository.findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(hoSo.getId());

        boolean daXacNhanMatTruocDo = kyBaoCaos.stream()
                .anyMatch(b -> b.getNgayNop() != null
                        && b.getTinhTrangSucKhoe() == TinhTrangSucKhoeBaoCao.QUA_DOI
                        && isDaXacNhan(b));
        if (daXacNhanMatTruocDo) {
            throw new BadRequestException(
                    "Kỳ báo cáo trước đã được quản lý xác nhận thú cưng đã mất, các kỳ tiếp theo đã bị khóa");
        }

        if (request.getLanBaoCao() != null && (request.getLanBaoCao() < 1 || request.getLanBaoCao() > SO_KY_BAO_CAO)) {
            throw new BadRequestException("Kỳ báo cáo không hợp lệ. Hệ thống chỉ quy định 3 lần báo cáo (Lần 1, 2, 3)");
        }

        BaoCao targetKy;
        if (request.getBaoCaoId() != null) {
            targetKy = kyBaoCaos.stream()
                    .filter(b -> b.getId().equals(request.getBaoCaoId()))
                    .findFirst()
                    .orElseThrow(() -> new BadRequestException("Kỳ báo cáo không thuộc hồ sơ nhận nuôi này"));
        } else if (request.getLanBaoCao() != null) {
            targetKy = kyBaoCaos.stream()
                    .filter(b -> request.getLanBaoCao().equals(b.getLanBaoCao()))
                    .findFirst()
                    .orElseThrow(
                            () -> new BadRequestException("Không tìm thấy kỳ báo cáo lần " + request.getLanBaoCao()));
        } else {
            // Ưu tiên chọn kỳ báo cáo chưa bị khóa, đến hạn (DEN_HAN) hoặc quá hạn
            // (QUA_HAN) mà chưa nộp
            targetKy = kyBaoCaos.stream()
                    .filter(b -> !Boolean.TRUE.equals(b.getDaKhoa()))
                    .filter(b -> b.getLanBaoCao() != null && b.getLanBaoCao() >= 1 && b.getLanBaoCao() <= SO_KY_BAO_CAO)
                    .filter(b -> {
                        TrangThaiBaoCao st = tinhTrangThaiDong(b, todayVN);
                        return st == TrangThaiBaoCao.DEN_HAN || st == TrangThaiBaoCao.QUA_HAN;
                    })
                    .findFirst()
                    .orElseGet(() -> kyBaoCaos.stream()
                            .filter(b -> !Boolean.TRUE.equals(b.getDaKhoa()))
                            .filter(b -> b.getLanBaoCao() != null && b.getLanBaoCao() >= 1
                                    && b.getLanBaoCao() <= SO_KY_BAO_CAO)
                            .filter(b -> tinhTrangThaiDong(b, todayVN) != TrangThaiBaoCao.DA_NOP)
                            .findFirst()
                            .orElse(null));
        }

        if (targetKy == null) {
            throw new BadRequestException(
                    "Bạn đã hoàn thành đủ 3 lần báo cáo sau nhận nuôi (không thể gửi báo cáo lần thứ 4)");
        }

        if (Boolean.TRUE.equals(targetKy.getDaKhoa())) {
            throw new BadRequestException("Kỳ báo cáo này đã bị khóa sau khi báo cáo trước được quản lý xác nhận");
        }

        if (targetKy.getLanBaoCao() == null || targetKy.getLanBaoCao() < 1 || targetKy.getLanBaoCao() > SO_KY_BAO_CAO) {
            throw new BadRequestException("Kỳ báo cáo không hợp lệ (chỉ áp dụng cho 3 kỳ báo cáo đầu tiên)");
        }

        // Tính trạng thái động dựa trên ngay_nop, han_bao_cao và thời gian Việt Nam
        // hiện tại
        TrangThaiBaoCao realTimeStatus = tinhTrangThaiDong(targetKy, todayVN);

        if (realTimeStatus == TrangThaiBaoCao.DA_NOP) {
            throw new BadRequestException(
                    "Báo cáo lần " + targetKy.getLanBaoCao() + " đã được nộp trước đó, không thể gửi lại");
        }

        if (realTimeStatus == TrangThaiBaoCao.CHUA_DEN_HAN) {
            throw new BadRequestException("Báo cáo này chưa đến hạn. Bạn có thể gửi báo cáo vào ngày đến hạn.");
        }

        // Gom danh sách ảnh minh chứng (hỗ trợ nhiều ảnh, vẫn tương thích ngược với
        // hinhAnh đơn)
        List<String> normalizedImages = new ArrayList<>();
        if (request.getHinhAnhs() != null) {
            for (String url : request.getHinhAnhs()) {
                if (url != null && !url.trim().isEmpty()) {
                    String trimmed = url.trim();
                    if (!normalizedImages.contains(trimmed)) {
                        normalizedImages.add(trimmed);
                    }
                }
            }
        }
        if (normalizedImages.isEmpty() && request.getHinhAnh() != null && !request.getHinhAnh().trim().isEmpty()) {
            normalizedImages.add(request.getHinhAnh().trim());
        }

        // Cập nhật trực tiếp vào bản ghi kỳ đã được tạo sẵn, giữ nguyên lan_bao_cao và
        // han_bao_cao. Chưa xác nhận và chưa khóa các kỳ sau cho tới khi quản lý xác nhận
        targetKy.setNgayNop(LocalDateTime.now(VN_ZONE));
        targetKy.setTinhTrangSucKhoe(sucKhoe);
        targetKy.setGhiChu(trimOrNull(request.getGhiChu()));
        targetKy.setDaKhoa(false);

        if (sucKhoe == TinhTrangSucKhoeBaoCao.QUA_DOI) {
            targetKy.setNgayThuCungMat(request.getNgayThuCungMat());
            targetKy.setNguyenNhanMat(request.getNguyenNhanMat().trim());
            targetKy.setCanNang(null);
            targetKy.setTinhTrangAnUong(null);
            targetKy.setTinhTrangSinhHoat(null);
            targetKy.setTinhTrangBenhLy(null);
            targetKy.setNoiDungChamSoc(trimOrNull(request.getNoiDungChamSoc()));
        } else {
            targetKy.setNgayThuCungMat(null);
            targetKy.setNguyenNhanMat(null);
            targetKy.setCanNang(request.getCanNang());
            targetKy.setTinhTrangAnUong(trimOrNull(request.getTinhTrangAnUong()));
            targetKy.setTinhTrangSinhHoat(trimOrNull(request.getTinhTrangSinhHoat()));
            targetKy.setTinhTrangBenhLy(trimOrNull(request.getTinhTrangBenhLy()));
            targetKy.setNoiDungChamSoc(trimOrNull(request.getNoiDungChamSoc()));
        }

        BaoCao saved = baoCaoRepository.save(targetKy);

        if (hinhAnhBaoCaoRepository != null && saved != null && saved.getId() != null) {
            hinhAnhBaoCaoRepository.deleteByBaoCaoId(saved.getId());
            if (!normalizedImages.isEmpty()) {
                List<HinhAnhBaoCao> imageEntities = new ArrayList<>();
                for (int i = 0; i < normalizedImages.size(); i++) {
                    imageEntities.add(HinhAnhBaoCao.builder()
                            .baoCao(saved)
                            .duongDanAnh(normalizedImages.get(i))
                            .thuTu(i + 1)
                            .build());
                }
                hinhAnhBaoCaoRepository.saveAll(imageEntities);
            }
        }

        return toResponse(saved != null ? saved : targetKy, todayVN, normalizedImages);
    }

    private String trimOrNull(String value) {
        if (value == null)
            return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @Override
    @Transactional(readOnly = true)
    public BaoCaoResponse getById(UUID id) {
        BaoCao b = findById(id);
        return toResponse(b, LocalDate.now(VN_ZONE));
    }

    @Override
    @Transactional
    public List<BaoCaoResponse> getByHoSo(UUID hoSoId) {
        hoSoRepository.findById(hoSoId).ifPresent(this::dongBoBaKyChoHoSoNeuDaBanGiao);
        List<BaoCao> list = baoCaoRepository.findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(hoSoId);
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        list.sort(Comparator.comparing(b -> b.getLanBaoCao() != null ? b.getLanBaoCao() : 99));
        return list.stream().map(b -> toResponse(b, todayVN)).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public List<BaoCaoResponse> getByNguoiDung(UUID nguoiDungId) {
        List<PhieuBanGiao> userPhieus = phieuBanGiaoRepository.findByHoSoNhanNuoiNguoiDungId(nguoiDungId);
        for (PhieuBanGiao p : userPhieus) {
            if (p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO && p.getHoSoNhanNuoi() != null
                    && p.getNgayBanGiao() != null) {
                khoiTaoBaKyBaoCao(p.getHoSoNhanNuoi(), p.getNgayBanGiao());
            }
        }
        List<BaoCao> list = baoCaoRepository.findByHoSoNhanNuoiNguoiDungId(nguoiDungId);
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        list.sort((a, b) -> {
            int lanA = a.getLanBaoCao() != null ? a.getLanBaoCao() : 99;
            int lanB = b.getLanBaoCao() != null ? b.getLanBaoCao() : 99;
            return Integer.compare(lanA, lanB);
        });
        return list.stream().map(b -> toResponse(b, todayVN)).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public List<BaoCaoResponse> getAll() {
        dongBoTatCaKyBaoCaoKhiKhoiDong();
        List<BaoCao> all = baoCaoRepository.findAll();
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        return all.stream()
                .sorted((a, b) -> {
                    int lanA = a.getLanBaoCao() != null ? a.getLanBaoCao() : 99;
                    int lanB = b.getLanBaoCao() != null ? b.getLanBaoCao() : 99;
                    return Integer.compare(lanA, lanB);
                })
                .map(b -> toResponse(b, todayVN))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public Page<BaoCaoResponse> filterAdmin(String keyword, Boolean daDanhGia, TrangThaiBaoCao trangThai,
            Pageable pageable) {
        dongBoTatCaKyBaoCaoKhiKhoiDong();
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        Specification<BaoCao> specification = (root, query, builder) -> {
            Join<BaoCao, HoSoNhanNuoi> hoSoJoin = root.join("hoSoNhanNuoi", JoinType.LEFT);
            Join<HoSoNhanNuoi, BaiDangNhanNuoi> baiDangJoin = hoSoJoin.join("baiDang", JoinType.LEFT);
            Join<BaiDangNhanNuoi, ThuCung> thuCungJoin = baiDangJoin.join("thuCung", JoinType.LEFT);
            Join<HoSoNhanNuoi, NguoiDung> nguoiDungJoin = hoSoJoin.join("nguoiDung", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null,
                    thuCungJoin.get("tenThuCung"),
                    nguoiDungJoin.get("hoTen"),
                    root.get("tinhTrangSucKhoe").as(String.class),
                    root.get("nguyenNhanMat"),
                    root.get("noiDungChamSoc"));

            if (Boolean.TRUE.equals(daDanhGia)) {
                predicates.add(builder.isNotEmpty(root.get("danhGiaBaoCaos")));
            } else if (Boolean.FALSE.equals(daDanhGia)) {
                predicates.add(builder.isEmpty(root.get("danhGiaBaoCaos")));
            }

            addDynamicStatusPredicate(predicates, root, builder, trangThai, todayVN);
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        Page<BaoCao> page = baoCaoRepository.findAll(specification, pageable);
        return page.map(b -> toResponse(b, todayVN));
    }

    @Override
    @Transactional
    public Page<BaoCaoResponse> filterCuaToi(UUID nguoiDungId, UUID hoSoNhanNuoiId, TrangThaiBaoCao trangThai,
            Pageable pageable) {
        if (hoSoNhanNuoiId != null) {
            hoSoRepository.findById(hoSoNhanNuoiId).ifPresent(this::dongBoBaKyChoHoSoNeuDaBanGiao);
        } else {
            List<PhieuBanGiao> userPhieus = phieuBanGiaoRepository.findByHoSoNhanNuoiNguoiDungId(nguoiDungId);
            for (PhieuBanGiao p : userPhieus) {
                if (p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO && p.getHoSoNhanNuoi() != null
                        && p.getNgayBanGiao() != null) {
                    khoiTaoBaKyBaoCao(p.getHoSoNhanNuoi(), p.getNgayBanGiao());
                }
            }
        }
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        Specification<BaoCao> specification = (root, query, builder) -> {
            Join<BaoCao, HoSoNhanNuoi> hoSoJoin = root.join("hoSoNhanNuoi", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(hoSoJoin.get("nguoiDung").get("id"), nguoiDungId));

            if (hoSoNhanNuoiId != null) {
                predicates.add(builder.equal(hoSoJoin.get("id"), hoSoNhanNuoiId));
            }
            addDynamicStatusPredicate(predicates, root, builder, trangThai, todayVN);
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        Page<BaoCao> page = baoCaoRepository.findAll(specification, pageable);
        return page.map(b -> toResponse(b, todayVN));
    }

    private void addDynamicStatusPredicate(
            List<Predicate> predicates,
            Root<BaoCao> root,
            CriteriaBuilder builder,
            TrangThaiBaoCao trangThai,
            LocalDate todayVN) {
        if (trangThai == null)
            return;
        LocalDateTime startOfToday = todayVN.atStartOfDay();
        LocalDateTime startOfTomorrow = todayVN.plusDays(1).atStartOfDay();
        switch (trangThai) {
            case DA_NOP -> predicates.add(builder.isNotNull(root.get("ngayNop")));
            case CHUA_DEN_HAN -> predicates.add(builder.and(
                    builder.isNull(root.get("ngayNop")),
                    builder.or(
                            builder.isNull(root.get("hanBaoCao")),
                            builder.greaterThanOrEqualTo(root.get("hanBaoCao"), startOfTomorrow))));
            case DEN_HAN -> predicates.add(builder.and(
                    builder.isNull(root.get("ngayNop")),
                    builder.greaterThanOrEqualTo(root.get("hanBaoCao"), startOfToday),
                    builder.lessThan(root.get("hanBaoCao"), startOfTomorrow)));
            case QUA_HAN -> predicates.add(builder.and(
                    builder.isNull(root.get("ngayNop")),
                    builder.lessThan(root.get("hanBaoCao"), startOfToday)));
        }
    }

    @Override
    @Transactional
    public BaoCaoResponse danhGiaBaoCao(UUID baoCaoId, UUID nguoiDanhGiaId, DanhGiaBaoCaoRequest request) {
        if (request == null || request.getSoSao() == null || request.getSoSao() < 1 || request.getSoSao() > 5) {
            throw new BadRequestException("Số sao đánh giá phải từ 1 đến 5 sao");
        }
        BaoCao baoCao = findById(baoCaoId);
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        if (tinhTrangThaiDong(baoCao, todayVN) != TrangThaiBaoCao.DA_NOP) {
            throw new BadRequestException("Chỉ có thể đánh giá kỳ báo cáo khi người nhận nuôi đã nộp báo cáo");
        }
        NguoiDung nguoiDanhGia = nguoiDungRepository.findById(nguoiDanhGiaId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDanhGiaId));

        List<DanhGiaBaoCao> existingList = danhGiaRepository.findByBaoCaoId(baoCaoId);
        DanhGiaBaoCao danhGia;
        if (existingList != null && !existingList.isEmpty()) {
            danhGia = existingList.get(0);
            danhGia.setNguoiNhanXet(nguoiDanhGia);
            danhGia.setSoSao(request.getSoSao());
            danhGia.setNhanXet(request.getNhanXet() != null ? request.getNhanXet().trim() : null);
            danhGia.setNgayDanhGia(LocalDateTime.now(VN_ZONE));
            if (existingList.size() > 1) {
                danhGiaRepository.deleteAll(existingList.subList(1, existingList.size()));
            }
        } else {
            danhGia = DanhGiaBaoCao.builder()
                    .baoCao(baoCao)
                    .nguoiNhanXet(nguoiDanhGia)
                    .soSao(request.getSoSao())
                    .nhanXet(request.getNhanXet() != null ? request.getNhanXet().trim() : null)
                    .ngayDanhGia(LocalDateTime.now(VN_ZONE))
                    .build();
        }

        danhGiaRepository.saveAndFlush(danhGia);
        if (baoCao.getDanhGiaBaoCaos() != null && !baoCao.getDanhGiaBaoCaos().contains(danhGia)) {
            baoCao.getDanhGiaBaoCaos().add(danhGia);
        }
        BaoCao confirmed = xacNhanVaKhoaKySauNeuMat(baoCao);
        return toResponse(confirmed != null ? confirmed : baoCao, todayVN);
    }

    @Override
    @Transactional
    public BaoCaoResponse xacNhanBaoCao(UUID baoCaoId, UUID nguoiXacNhanId) {
        BaoCao baoCao = findById(baoCaoId);
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        if (tinhTrangThaiDong(baoCao, todayVN) != TrangThaiBaoCao.DA_NOP) {
            throw new BadRequestException("Chỉ có thể xác nhận khi người nhận nuôi đã nộp báo cáo");
        }
        NguoiDung nguoiXacNhan = nguoiDungRepository.findById(nguoiXacNhanId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiXacNhanId));

        LocalDateTime nowVN = LocalDateTime.now(VN_ZONE);
        List<DanhGiaBaoCao> existingList = danhGiaRepository != null
                ? danhGiaRepository.findByBaoCaoId(baoCaoId)
                : Collections.emptyList();
        DanhGiaBaoCao danhGia;
        if (existingList != null && !existingList.isEmpty()) {
            danhGia = existingList.get(0);
            danhGia.setNguoiNhanXet(nguoiXacNhan);
            danhGia.setNgayDanhGia(nowVN);
        } else {
            danhGia = DanhGiaBaoCao.builder()
                    .baoCao(baoCao)
                    .nguoiNhanXet(nguoiXacNhan)
                    .ngayDanhGia(nowVN)
                    .build();
        }
        if (danhGiaRepository != null) {
            danhGiaRepository.saveAndFlush(danhGia);
        }
        if (baoCao.getDanhGiaBaoCaos() != null && !baoCao.getDanhGiaBaoCaos().contains(danhGia)) {
            baoCao.getDanhGiaBaoCaos().add(danhGia);
        }

        BaoCao saved = xacNhanVaKhoaKySauNeuMat(baoCao);
        return toResponse(saved != null ? saved : baoCao, todayVN);
    }

    private boolean isDaXacNhan(BaoCao baoCao) {
        if (baoCao == null) {
            return false;
        }
        if (danhGiaRepository != null && baoCao.getId() != null) {
            List<DanhGiaBaoCao> reviews = danhGiaRepository.findByBaoCaoId(baoCao.getId());
            if (reviews != null && !reviews.isEmpty()) {
                return true;
            }
        }
        return baoCao.getDanhGiaBaoCaos() != null && !baoCao.getDanhGiaBaoCaos().isEmpty();
    }

    private BaoCao xacNhanVaKhoaKySauNeuMat(BaoCao baoCao) {
        BaoCao saved = baoCaoRepository.save(baoCao);

        // Nếu quản lý xác nhận báo cáo thú cưng đã mất -> khóa toàn bộ các kỳ báo cáo
        // sau (da_khoa = true)
        // và cập nhật trạng thái thú cưng sang DA_MAT
        if (baoCao.getTinhTrangSucKhoe() == TinhTrangSucKhoeBaoCao.QUA_DOI && baoCao.getHoSoNhanNuoi() != null) {
            HoSoNhanNuoi hoSo = baoCao.getHoSoNhanNuoi();
            List<BaoCao> allPeriods = baoCaoRepository.findByHoSoNhanNuoiIdOrderByLanBaoCaoAsc(hoSo.getId());
            Integer currentLan = baoCao.getLanBaoCao();
            for (BaoCao other : allPeriods) {
                boolean isLaterPeriod = currentLan != null && other.getLanBaoCao() != null
                        && other.getLanBaoCao() > currentLan;
                if (isLaterPeriod && other.getNgayNop() == null && !Boolean.TRUE.equals(other.getDaKhoa())) {
                    other.setDaKhoa(true);
                    baoCaoRepository.save(other);
                }
            }

            ThuCung thuCung = hoSo.getBaiDang() != null ? hoSo.getBaiDang().getThuCung() : null;
            if (thuCung != null && thuCung.getTrangThai() != TrangThaiThuCung.DA_MAT) {
                thuCung.setTrangThai(TrangThaiThuCung.DA_MAT);
                if (thuCungRepository != null) {
                    thuCungRepository.save(thuCung);
                }
            }
        }
        return saved != null ? saved : baoCao;
    }

    private BaoCao findById(UUID id) {
        return baoCaoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("BaoCao", "id", id));
    }

    private BaoCaoResponse toResponse(BaoCao b, LocalDate todayVN) {
        return toResponse(b, todayVN, null);
    }

    private BaoCaoResponse toResponse(BaoCao b, LocalDate todayVN, List<String> overrideImages) {
        HoSoNhanNuoi hs = b.getHoSoNhanNuoi();
        NguoiDung nguoiNhan = (hs != null) ? hs.getNguoiDung() : null;
        ThuCung tc = (hs != null && hs.getBaiDang() != null) ? hs.getBaiDang().getThuCung() : null;

        LocalDateTime ngayBanGiaoThucTe = null;
        if (hs != null && phieuBanGiaoRepository != null) {
            ngayBanGiaoThucTe = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hs.getId())
                    .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                    .map(PhieuBanGiao::getNgayBanGiao)
                    .orElse(null);
        }

        LocalDateTime hanBaoCao = b.getHanBaoCao();
        if (hanBaoCao == null && ngayBanGiaoThucTe != null && b.getLanBaoCao() != null) {
            hanBaoCao = ngayBanGiaoThucTe.plusDays(SO_NGAY_MOI_KY * b.getLanBaoCao());
        }

        // Luôn tính trạng thái động mỗi khi lấy dữ liệu báo cáo từ API
        TrangThaiBaoCao trangThai = tinhTrangThaiDong(b.getNgayNop(), hanBaoCao, todayVN);

        List<String> hinhAnhs = new ArrayList<>();
        if (overrideImages != null) {
            hinhAnhs.addAll(overrideImages);
        } else {
            if (hinhAnhBaoCaoRepository != null && b.getId() != null) {
                List<HinhAnhBaoCao> imgRows = hinhAnhBaoCaoRepository.findByBaoCaoIdOrderByThuTuAsc(b.getId());
                if (imgRows != null) {
                    for (HinhAnhBaoCao img : imgRows) {
                        if (img.getDuongDanAnh() != null && !img.getDuongDanAnh().trim().isEmpty()) {
                            hinhAnhs.add(img.getDuongDanAnh().trim());
                        }
                    }
                }
            }
        }
        String primaryImage = hinhAnhs.isEmpty() ? null : hinhAnhs.get(0);

        List<DanhGiaBaoCao> danhGias = danhGiaRepository != null
                ? danhGiaRepository.findByBaoCaoId(b.getId())
                : Collections.emptyList();
        if ((danhGias == null || danhGias.isEmpty()) && b.getDanhGiaBaoCaos() != null
                && !b.getDanhGiaBaoCaos().isEmpty()) {
            danhGias = b.getDanhGiaBaoCaos();
        }
        List<BaoCaoResponse.DanhGiaResponse> danhGiaResponses = danhGias.stream()
                .map(dg -> BaoCaoResponse.DanhGiaResponse.builder()
                        .id(dg.getId())
                        .nguoiNhanXetId(dg.getNguoiNhanXet() != null ? dg.getNguoiNhanXet().getId() : null)
                        .tenNguoiNhanXet(dg.getNguoiNhanXet() != null ? dg.getNguoiNhanXet().getHoTen() : null)
                        .soSao(dg.getSoSao())
                        .nhanXet(dg.getNhanXet())
                        .ngayDanhGia(dg.getNgayDanhGia())
                        .build())
                .collect(Collectors.toList());

        boolean daDanhGia = !danhGiaResponses.isEmpty();
        String trangThaiXuLy = daDanhGia
                ? "DA_DANH_GIA"
                : (trangThai == TrangThaiBaoCao.DA_NOP ? "CHO_PHAN_HOI" : trangThai.name());
        BaoCaoResponse.DanhGiaResponse latestDanhGia = daDanhGia ? danhGiaResponses.get(danhGiaResponses.size() - 1)
                : null;

        return BaoCaoResponse.builder()
                .id(b.getId())
                .hoSoNhanNuoiId(hs != null ? hs.getId() : null)
                .lanBaoCao(b.getLanBaoCao())
                .hanBaoCao(hanBaoCao)
                .trangThai(trangThai)
                .nguoiNhanNuoiId(nguoiNhan != null ? nguoiNhan.getId() : null)
                .tenNguoiNhanNuoi(nguoiNhan != null ? nguoiNhan.getHoTen() : null)
                .thuCungId(tc != null ? tc.getId() : null)
                .tenThuCung(tc != null ? tc.getTenThuCung() : null)
                .loaiThuCung(tc != null ? tc.getLoai() : null)
                .gioiTinhThuCung(tc != null ? tc.getGioiTinh() : null)
                .nhomTuoiThuCung(tc != null && tc.getNhomTuoi() != null ? tc.getNhomTuoi().name() : null)
                .hinhAnhThuCung(tc != null ? tc.getHinhAnh() : null)
                .ngayBanGiaoThucTe(ngayBanGiaoThucTe)
                .hanTheoDoi(
                        ngayBanGiaoThucTe != null ? ngayBanGiaoThucTe.plusDays(SO_NGAY_MOI_KY * SO_KY_BAO_CAO) : null)
                .ngayNop(b.getNgayNop())
                .canNang(b.getCanNang())
                .tinhTrangSucKhoe(b.getTinhTrangSucKhoe())
                .ngayThuCungMat(b.getNgayThuCungMat())
                .nguyenNhanMat(b.getNguyenNhanMat())
                .tinhTrangAnUong(b.getTinhTrangAnUong())
                .tinhTrangSinhHoat(b.getTinhTrangSinhHoat())
                .tinhTrangBenhLy(b.getTinhTrangBenhLy())
                .noiDungChamSoc(b.getNoiDungChamSoc())
                .hinhAnh(primaryImage)
                .hinhAnhs(hinhAnhs)
                .ghiChu(b.getGhiChu())
                .daXacNhan(daDanhGia)
                .daKhoa(Boolean.TRUE.equals(b.getDaKhoa()))
                .ngayXacNhan(latestDanhGia != null ? latestDanhGia.getNgayDanhGia() : null)
                .tenNguoiXacNhan(latestDanhGia != null ? latestDanhGia.getTenNguoiNhanXet() : null)
                .trangThaiXuLy(trangThaiXuLy)
                .daDanhGia(daDanhGia)
                .soSaoDanhGia(latestDanhGia != null ? latestDanhGia.getSoSao() : null)
                .nhanXetTrungTam(latestDanhGia != null ? latestDanhGia.getNhanXet() : null)
                .tenNguoiDanhGia(latestDanhGia != null ? latestDanhGia.getTenNguoiNhanXet() : null)
                .ngayDanhGia(latestDanhGia != null ? latestDanhGia.getNgayDanhGia() : null)
                .danhGias(danhGiaResponses)
                .build();
    }
}
