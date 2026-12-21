package com.example.petup.services.impl;

import com.example.petup.dtos.request.HoSoNhanNuoiRequest;
import com.example.petup.dtos.request.PhieuBanGiaoRequest;
import com.example.petup.dtos.response.HoSoNhanNuoiResponse;
import com.example.petup.dtos.response.PhieuKhaoSatDetailResponse;
import com.example.petup.entities.BaiDangNhanNuoi;
import com.example.petup.entities.CauHoiKhaoSat;
import com.example.petup.entities.CauTraLoiKhaoSat;
import com.example.petup.entities.HoSoNhanNuoi;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.PhieuBanGiao;
import com.example.petup.entities.PhieuKhaoSat;
import com.example.petup.entities.ThuCung;
import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.BaiDangNhanNuoiRepository;
import com.example.petup.repositories.CauHoiKhaoSatRepository;
import com.example.petup.repositories.CauTraLoiKhaoSatRepository;
import com.example.petup.repositories.HoSoNhanNuoiRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.repositories.PhieuBanGiaoRepository;
import com.example.petup.repositories.PhieuKhaoSatRepository;
import com.example.petup.repositories.ThuCungRepository;
import com.example.petup.services.HoSoNhanNuoiService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HoSoNhanNuoiServiceImpl implements HoSoNhanNuoiService {

    private final HoSoNhanNuoiRepository hoSoRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final BaiDangNhanNuoiRepository baiDangRepository;
    private final ThuCungRepository thuCungRepository;
    private final CauHoiKhaoSatRepository cauHoiKhaoSatRepository;
    private final PhieuKhaoSatRepository phieuKhaoSatRepository;
    private final CauTraLoiKhaoSatRepository cauTraLoiKhaoSatRepository;
    private final PhieuBanGiaoRepository phieuBanGiaoRepository;

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    @Transactional
    public void dongBoHoSoDaDuyetKhiKhoiDong() {
        List<HoSoNhanNuoi> approvedList = hoSoRepository.findByTrangThai(TrangThaiNhanNuoi.DA_DUYET);
        for (HoSoNhanNuoi approved : approvedList) {
            dongBoTuChoiDonKhacVaAnBaiDangKhiDuyet(approved, approved.getNguoiDuyet());
        }
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse taoHoSo(UUID nguoiDungId, HoSoNhanNuoiRequest request) {
        NguoiDung nguoiDung = nguoiDungRepository.findById(nguoiDungId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDungId));

        if (nguoiDung.getNgayXoa() != null || !Boolean.TRUE.equals(nguoiDung.getTrangThai())) {
            throw new BadRequestException("Tài khoản người dùng đã bị khóa hoặc không còn hoạt động");
        }

        // Cập nhật thông tin liên hệ của người đăng ký nếu có chỉnh sửa trên biểu mẫu
        boolean updatedApplicantInfo = false;
        if (request.getHoTen() != null) {
            String trimmedName = request.getHoTen().trim();
            if (trimmedName.isEmpty()) {
                throw new BadRequestException("Họ và tên người đăng ký không được để trống");
            }
            if (!trimmedName.equals(nguoiDung.getHoTen())) {
                nguoiDung.setHoTen(trimmedName);
                updatedApplicantInfo = true;
            }
        }
        if (request.getSoDienThoai() != null) {
            String trimmedPhone = request.getSoDienThoai().trim();
            if (trimmedPhone.isEmpty()) {
                throw new BadRequestException("Số điện thoại người đăng ký không được để trống");
            }
            String normalizedPhone = trimmedPhone.replaceAll("[\\s.-]", "");
            if (!normalizedPhone.matches("^(0|\\+84)[0-9]{9,10}$")) {
                throw new BadRequestException("Số điện thoại không hợp lệ");
            }
            if (!trimmedPhone.equals(nguoiDung.getSoDienThoai())) {
                nguoiDung.setSoDienThoai(trimmedPhone);
                updatedApplicantInfo = true;
            }
        }
        if (request.getDiaChi() != null) {
            String trimmedAddress = request.getDiaChi().trim();
            if (trimmedAddress.isEmpty()) {
                throw new BadRequestException("Địa chỉ người đăng ký không được để trống");
            }
            if (!trimmedAddress.equals(nguoiDung.getDiaChi())) {
                nguoiDung.setDiaChi(trimmedAddress);
                updatedApplicantInfo = true;
            }
        }
        if (updatedApplicantInfo) {
            nguoiDung = nguoiDungRepository.save(nguoiDung);
        }

        BaiDangNhanNuoi baiDang = baiDangRepository.findById(request.getBaiDangId())
                .orElseThrow(() -> new ResourceNotFoundException("BaiDangNhanNuoi", "id", request.getBaiDangId()));

        if (Boolean.FALSE.equals(baiDang.getTrangThai()) || baiDang.getNgayXoa() != null) {
            throw new BadRequestException("Bài đăng nhận nuôi này hiện không còn nhận hồ sơ");
        }

        if (baiDang.getThuCung() == null) {
            throw new BadRequestException("Bài đăng nhận nuôi chưa liên kết thú cưng hợp lệ");
        }

        UUID thuCungId = baiDang.getThuCung().getId();
        List<TrangThaiNhanNuoi> rejectedStatuses = List.of(TrangThaiNhanNuoi.TU_CHOI);
        if (hoSoRepository.existsByNguoiDungIdAndThuCungIdAndTrangThaiIn(nguoiDungId, thuCungId, rejectedStatuses)
                || hoSoRepository.existsByNguoiDungIdAndBaiDangThuCungIdAndTrangThaiIn(nguoiDungId, thuCungId,
                        rejectedStatuses)
                || !hoSoRepository.findByNguoiDungIdAndBaiDangIdAndTrangThaiIn(
                        nguoiDungId, baiDang.getId(), rejectedStatuses).isEmpty()) {
            throw new BadRequestException(
                    "Hồ sơ đăng ký nhận nuôi thú cưng này của bạn đã bị từ chối nên không thể tiếp tục đăng ký.");
        }

        // Chỉ chặn các hồ sơ đang xử lý / đã duyệt / đã bàn giao; hồ sơ DA_HUY vẫn được
        // tiếp tục đăng ký lại
        List<TrangThaiNhanNuoi> activeStatuses = List.of(
                TrangThaiNhanNuoi.CHO_DUYET,
                TrangThaiNhanNuoi.DA_DUYET,
                TrangThaiNhanNuoi.DA_BAN_GIAO);
        if (hoSoRepository.existsByNguoiDungIdAndThuCungIdAndTrangThaiIn(nguoiDungId, thuCungId, activeStatuses)
                || hoSoRepository.existsByNguoiDungIdAndBaiDangThuCungIdAndTrangThaiIn(nguoiDungId, thuCungId,
                        activeStatuses)
                || !hoSoRepository.findByNguoiDungIdAndBaiDangIdAndTrangThaiIn(
                        nguoiDungId, baiDang.getId(), activeStatuses).isEmpty()) {
            throw duplicateApplicationException();
        }

        if (baiDang.getThuCung().getNgayXoa() != null
                || baiDang.getThuCung().getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI
                || baiDang.getThuCung().getTrangThai() == TrangThaiThuCung.DA_MAT) {
            throw new BadRequestException("Thú cưng này hiện không còn khả dụng để nhận nuôi");
        }

        // Kiểm tra câu hỏi khảo sát bắt buộc
        List<com.example.petup.entities.CauHoiKhaoSat> requiredQuestions = cauHoiKhaoSatRepository
                .findByTrangThaiOrderByThuTuAsc(true).stream()
                .filter(q -> Boolean.TRUE.equals(q.getBatBuoc()) && q.getNgayXoa() == null)
                .collect(Collectors.toList());

        if (!requiredQuestions.isEmpty()) {
            if (request.getKhaoSats() == null || request.getKhaoSats().isEmpty()) {
                throw new BadRequestException("Vui lòng hoàn thành các câu hỏi khảo sát bắt buộc trước khi gửi hồ sơ!");
            }
            for (com.example.petup.entities.CauHoiKhaoSat q : requiredQuestions) {
                boolean answered = request.getKhaoSats().stream().anyMatch(
                        ans -> ans.getCauHoiId() != null && ans.getCauHoiId().equals(q.getId())
                                && ans.getCauTraLoi() != null && !ans.getCauTraLoi().trim().isEmpty());
                if (!answered) {
                    throw new BadRequestException("Câu hỏi khảo sát bắt buộc chưa được trả lời: " + q.getNoiDung());
                }
            }
        }

        // Kiểm tra câu hỏi bắt buộc ảnh minh chứng
        List<com.example.petup.entities.CauHoiKhaoSat> requiredImageQuestions = cauHoiKhaoSatRepository
                .findByTrangThaiOrderByThuTuAsc(true).stream()
                .filter(q -> Boolean.TRUE.equals(q.getBatBuocMinhChung()) && q.getNgayXoa() == null)
                .collect(Collectors.toList());

        if (!requiredImageQuestions.isEmpty()) {
            if (request.getKhaoSats() == null || request.getKhaoSats().isEmpty()) {
                throw new BadRequestException("Vui lòng tải ảnh minh chứng cho các câu hỏi khảo sát bắt buộc!");
            }
            for (com.example.petup.entities.CauHoiKhaoSat q : requiredImageQuestions) {
                boolean hasValidImage = request.getKhaoSats().stream().anyMatch(
                        ans -> ans.getCauHoiId() != null && ans.getCauHoiId().equals(q.getId())
                                && ans.getDuongDanAnh() != null && !ans.getDuongDanAnh().trim().isEmpty()
                                && isValidUploadedProofImage(ans.getDuongDanAnh().trim()));
                if (!hasValidImage) {
                    throw new BadRequestException("Vui lòng tải ảnh minh chứng hợp lệ cho câu hỏi: " + q.getNoiDung());
                }
            }
        }

        // Kiểm tra đường dẫn ảnh minh chứng gửi kèm phải là ảnh đã tải lên hệ thống
        if (request.getKhaoSats() != null) {
            for (HoSoNhanNuoiRequest.CauTraLoiRequest ans : request.getKhaoSats()) {
                if (ans.getDuongDanAnh() != null && !ans.getDuongDanAnh().trim().isEmpty()) {
                    if (!isValidUploadedProofImage(ans.getDuongDanAnh().trim())) {
                        throw new BadRequestException(
                                "Đường dẫn ảnh minh chứng không hợp lệ. Vui lòng tải tập tin ảnh trực tiếp qua hệ thống!");
                    }
                }
            }
        }

        HoSoNhanNuoi hoSo = HoSoNhanNuoi.builder()
                .nguoiDung(nguoiDung)
                .baiDang(baiDang)
                .thuCung(baiDang.getThuCung())
                .lyDo(request.getLyDo())
                .trangThai(TrangThaiNhanNuoi.CHO_DUYET)
                .ngayGui(LocalDateTime.now())
                .build();

        HoSoNhanNuoi saved;
        try {
            saved = hoSoRepository.saveAndFlush(hoSo);
        } catch (DataIntegrityViolationException exception) {
            throw duplicateApplicationException();
        }

        // Lưu câu trả lời khảo sát nếu có
        if (request.getKhaoSats() != null && !request.getKhaoSats().isEmpty()) {
            com.example.petup.entities.PhieuKhaoSat phieuKhaoSat = com.example.petup.entities.PhieuKhaoSat.builder()
                    .hoSoNhanNuoi(saved)
                    .ngayHoanThanh(LocalDateTime.now())
                    .build();
            phieuKhaoSatRepository.save(phieuKhaoSat);

            for (HoSoNhanNuoiRequest.CauTraLoiRequest ans : request.getKhaoSats()) {
                boolean hasText = ans.getCauTraLoi() != null && !ans.getCauTraLoi().trim().isEmpty();
                boolean hasImg = ans.getDuongDanAnh() != null && !ans.getDuongDanAnh().trim().isEmpty();
                if (ans.getCauHoiId() != null && (hasText || hasImg)) {
                    com.example.petup.entities.CauHoiKhaoSat ch = cauHoiKhaoSatRepository.findById(ans.getCauHoiId())
                            .orElse(null);
                    if (ch != null) {
                        String normalizedImg = hasImg ? normalizeUploadedProofPath(ans.getDuongDanAnh().trim()) : null;
                        com.example.petup.entities.CauTraLoiKhaoSat ctl = com.example.petup.entities.CauTraLoiKhaoSat
                                .builder()
                                .phieuKhaoSat(phieuKhaoSat)
                                .cauHoi(ch)
                                .cauTraLoi(hasText ? ans.getCauTraLoi().trim() : null)
                                .duongDanAnh(normalizedImg)
                                .build();
                        cauTraLoiKhaoSatRepository.save(ctl);
                    }
                }
            }
        }

        return toResponse(saved);
    }

    private boolean isValidUploadedProofImage(String rawUrl) {
        String normalized = normalizeUploadedProofPath(rawUrl);
        if (normalized == null || !normalized.startsWith("/uploads/")) {
            return false;
        }
        String fileName = normalized.substring("/uploads/".length());
        if (fileName.isEmpty() || fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
            return false;
        }
        java.nio.file.Path p1 = java.nio.file.Paths.get("uploads", fileName);
        java.nio.file.Path p2 = java.nio.file.Paths.get("./uploads", fileName);
        try {
            if (java.nio.file.Files.exists(p1) && java.nio.file.Files.size(p1) > 0)
                return true;
            if (java.nio.file.Files.exists(p2) && java.nio.file.Files.size(p2) > 0)
                return true;
        } catch (java.io.IOException ignored) {
        }
        return false;
    }

    private String normalizeUploadedProofPath(String rawUrl) {
        if (rawUrl == null)
            return null;
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty())
            return null;
        int idx = trimmed.indexOf("/uploads/");
        if (idx >= 0) {
            String prefix = trimmed.substring(0, idx);
            if (prefix.isEmpty() || prefix.startsWith("http://localhost") || prefix.startsWith("http://127.0.0.1")) {
                return trimmed.substring(idx);
            }
        }
        return null;
    }

    private BadRequestException duplicateApplicationException() {
        return new BadRequestException(
                "Bạn đã có một hồ sơ nhận nuôi đang trong tiến trình xử lý cho bài đăng này. "
                        + "Bạn đã gửi yêu cầu nhận nuôi thú cưng này trước đó. "
                        + "Mỗi người chỉ được đăng ký một lần cho mỗi bé.");
    }

    @Override
    public List<HoSoNhanNuoiResponse> getByNguoiDung(UUID nguoiDungId) {
        return hoSoRepository.findByNguoiDungId(nguoiDungId).stream()
                .sorted((a, b) -> {
                    if (a.getNgayGui() == null && b.getNgayGui() == null)
                        return 0;
                    if (a.getNgayGui() == null)
                        return 1;
                    if (b.getNgayGui() == null)
                        return -1;
                    return b.getNgayGui().compareTo(a.getNgayGui());
                })
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<HoSoNhanNuoiResponse> getAll() {
        return hoSoRepository.findAll().stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<HoSoNhanNuoiResponse> filterAdmin(String keyword, TrangThaiNhanNuoi trangThai, Pageable pageable) {
        Specification<HoSoNhanNuoi> specification = (root, query, builder) -> {
            Join<HoSoNhanNuoi, ThuCung> thuCungJoin = root.join("thuCung", JoinType.LEFT);
            Join<HoSoNhanNuoi, NguoiDung> nguoiDungJoin = root.join("nguoiDung", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, root.get("id"),
                    thuCungJoin.get("tenThuCung"),
                    nguoiDungJoin.get("hoTen"),
                    nguoiDungJoin.get("email"),
                    nguoiDungJoin.get("soDienThoai"));

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            com.example.petup.utils.SpecificationUtils.applyPriorityStatusOrder(
                    root, query, builder, "trangThai", TrangThaiNhanNuoi.CHO_DUYET, pageable, "ngayGui");
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return hoSoRepository
                .findAll(specification, com.example.petup.utils.SpecificationUtils.withoutSort(pageable))
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<HoSoNhanNuoiResponse> filterCuaToi(UUID nguoiDungId, String keyword, TrangThaiNhanNuoi trangThai,
            Pageable pageable) {
        Specification<HoSoNhanNuoi> specification = (root, query, builder) -> {
            Join<HoSoNhanNuoi, ThuCung> thuCungJoin = root.join("thuCung", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(root.get("nguoiDung").get("id"), nguoiDungId));

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, root.get("id"),
                    thuCungJoin.get("tenThuCung"),
                    thuCungJoin.get("loai"));

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            com.example.petup.utils.SpecificationUtils.applyPriorityStatusOrder(
                    root, query, builder, "trangThai", TrangThaiNhanNuoi.DA_DUYET, pageable, "ngayGui");
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return hoSoRepository
                .findAll(specification, com.example.petup.utils.SpecificationUtils.withoutSort(pageable))
                .map(this::toResponse);
    }

    @Override
    public List<HoSoNhanNuoiResponse> getByTrangThai(TrangThaiNhanNuoi trangThai) {
        return hoSoRepository.findByTrangThai(trangThai).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<HoSoNhanNuoiResponse> getByBaiDang(UUID baiDangId) {
        return hoSoRepository.findByBaiDangId(baiDangId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public HoSoNhanNuoiResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional(readOnly = true)
    public PhieuKhaoSatDetailResponse getChiTietPhieuKhaoSat(UUID id) {
        HoSoNhanNuoi hoSo = findById(id);

        NguoiDung nd = hoSo.getNguoiDung();
        PhieuKhaoSatDetailResponse.NguoiDangKyInfo nguoiDangKy = nd != null
                ? PhieuKhaoSatDetailResponse.NguoiDangKyInfo.builder()
                        .id(nd.getId())
                        .hoTen(nd.getHoTen())
                        .soDienThoai(nd.getSoDienThoai())
                        .email(nd.getEmail())
                        .diaChi(nd.getDiaChi())
                        .build()
                : null;

        ThuCung tc = hoSo.getThuCung() != null ? hoSo.getThuCung()
                : (hoSo.getBaiDang() != null ? hoSo.getBaiDang().getThuCung() : null);

        PhieuKhaoSatDetailResponse.ThuCungInfo thuCung = tc != null
                ? PhieuKhaoSatDetailResponse.ThuCungInfo.builder()
                        .id(tc.getId())
                        .tenThuCung(tc.getTenThuCung())
                        .loai(tc.getLoai())
                        .gioiTinh(tc.getGioiTinh())
                        .nhomTuoi(tc.getNhomTuoi() != null ? tc.getNhomTuoi().name() : null)
                        .canNang(tc.getCanNang())
                        .hinhAnh(tc.getHinhAnh())
                        .diaChiCuuHo(tc.getDiaChiCuuHo())
                        .trangThai(tc.getTrangThai() != null ? tc.getTrangThai().name() : null)
                        .build()
                : null;

        List<PhieuKhaoSat> pksList = phieuKhaoSatRepository.findByHoSoNhanNuoiIdOrderByNgayHoanThanhDesc(id);

        List<PhieuKhaoSatDetailResponse.CauHoiTraLoiItem> danhSachKhaoSat = new java.util.ArrayList<>();
        boolean coPhieuKhaoSat = false;
        LocalDateTime ngayHoanThanh = null;
        UUID pksId = null;

        if (pksList != null && !pksList.isEmpty()) {
            PhieuKhaoSat pks = pksList.get(0);
            coPhieuKhaoSat = true;
            pksId = pks.getId();
            ngayHoanThanh = pks.getNgayHoanThanh();

            List<CauTraLoiKhaoSat> answers = cauTraLoiKhaoSatRepository.findByPhieuKhaoSatId(pks.getId());
            java.util.Map<UUID, CauTraLoiKhaoSat> answerMap = new java.util.HashMap<>();
            for (CauTraLoiKhaoSat a : answers) {
                if (a.getCauHoi() != null) {
                    answerMap.put(a.getCauHoi().getId(), a);
                }
            }

            // Kết hợp câu hỏi đang hoạt động và các câu hỏi lịch sử đã có câu trả lời trong
            // phiếu này
            java.util.Map<UUID, CauHoiKhaoSat> questionMap = new java.util.LinkedHashMap<>();
            for (CauHoiKhaoSat q : cauHoiKhaoSatRepository.findByTrangThaiOrderByThuTuAsc(true)) {
                if (q.getNgayXoa() == null) {
                    questionMap.put(q.getId(), q);
                }
            }
            for (CauTraLoiKhaoSat a : answers) {
                if (a.getCauHoi() != null) {
                    questionMap.put(a.getCauHoi().getId(), a.getCauHoi());
                }
            }

            List<CauHoiKhaoSat> mergedQuestions = new java.util.ArrayList<>(questionMap.values());
            mergedQuestions.sort(
                    java.util.Comparator.comparingInt(q -> q.getThuTu() != null ? q.getThuTu() : Integer.MAX_VALUE));

            for (CauHoiKhaoSat q : mergedQuestions) {
                CauTraLoiKhaoSat ansObj = answerMap.get(q.getId());
                String ans = ansObj != null ? ansObj.getCauTraLoi() : null;
                String imgUrl = (ansObj != null && ansObj.getDuongDanAnh() != null
                        && !ansObj.getDuongDanAnh().trim().isEmpty())
                                ? ansObj.getDuongDanAnh().trim()
                                : null;
                boolean daTraLoi = (ans != null && !ans.trim().isEmpty()) || imgUrl != null;

                danhSachKhaoSat.add(PhieuKhaoSatDetailResponse.CauHoiTraLoiItem.builder()
                        .cauHoiId(q.getId())
                        .thuTu(q.getThuTu())
                        .noiDungCauHoi(q.getNoiDung())
                        .loaiCauHoi(CauHoiKhaoSatServiceImpl.extractBaseType(q.getLoaiCauHoi()))
                        .batBuoc(Boolean.TRUE.equals(q.getBatBuoc()))
                        .batBuocMinhChung(Boolean.TRUE.equals(q.getBatBuocMinhChung()))
                        .cauTraLoi(ans != null && !ans.trim().isEmpty() ? ans.trim() : null)
                        .duongDanAnh(imgUrl)
                        .daTraLoi(daTraLoi)
                        .build());
            }
        }

        java.util.Optional<PhieuBanGiao> pbgOpt = phieuBanGiaoRepository != null
                ? phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId())
                : java.util.Optional.empty();
        UUID phieuBanGiaoId = pbgOpt.map(PhieuBanGiao::getId).orElse(null);
        String trangThaiBanGiao = pbgOpt.map(PhieuBanGiao::getTrangThai).map(Enum::name).orElse(null);
        LocalDateTime ngayHen = pbgOpt.map(PhieuBanGiao::getNgayHen).orElse(null);
        String ghiChuHen = pbgOpt.map(PhieuBanGiao::getGhiChu).orElse(null);
        LocalDateTime ngayBanGiaoThucTe = pbgOpt
                .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                .map(PhieuBanGiao::getNgayBanGiao)
                .orElse(null);
        String ghiChuBanGiao = pbgOpt
                .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                .map(PhieuBanGiao::getGhiChu)
                .orElse(null);
        String duongDanAnhBanGiao = pbgOpt
                .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                .map(PhieuBanGiao::getDuongDanAnh)
                .orElse(null);
        String tenNguoiBanGiao = pbgOpt
                .map(PhieuBanGiao::getNguoiBanGiao)
                .map(NguoiDung::getHoTen)
                .orElse(null);

        return PhieuKhaoSatDetailResponse.builder()
                .hoSoId(hoSo.getId())
                .hoSoNhanNuoiId(hoSo.getId())
                .phieuKhaoSatId(pksId)
                .ngayHoanThanh(ngayHoanThanh)
                .trangThaiHoSo(hoSo.getTrangThai() != null ? hoSo.getTrangThai().name() : null)
                .lyDoNhanNuoi(hoSo.getLyDo())
                .lyDoHuy(hoSo.getLyDoHuy())
                .ngayGui(hoSo.getNgayGui())
                .ngayDuyet(hoSo.getNgayDuyet())
                .tenNguoiDuyet(hoSo.getNguoiDuyet() != null ? hoSo.getNguoiDuyet().getHoTen() : null)
                .phieuBanGiaoId(phieuBanGiaoId)
                .trangThaiBanGiao(trangThaiBanGiao)
                .ngayHen(ngayHen)
                .ghiChuHen(ghiChuHen)
                .ngayBanGiaoThucTe(ngayBanGiaoThucTe)
                .ghiChuBanGiao(ghiChuBanGiao)
                .duongDanAnhBanGiao(duongDanAnhBanGiao)
                .tenNguoiBanGiao(tenNguoiBanGiao)
                .nguoiDangKy(nguoiDangKy)
                .thuCung(thuCung)
                .coPhieuKhaoSat(coPhieuKhaoSat)
                .danhSachKhaoSat(danhSachKhaoSat)
                .cauHoiTraLoiList(danhSachKhaoSat)
                .build();
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse duyetHoSo(UUID id, UUID nguoiDuyetId, String lyDoHuy) {
        HoSoNhanNuoi hoSo = findById(id);
        if (hoSo.getTrangThai() != TrangThaiNhanNuoi.CHO_DUYET) {
            throw new BadRequestException(
                    "Chỉ có thể phê duyệt hồ sơ ở trạng thái CHO_DUYET");
        }

        NguoiDung nguoiDuyet = nguoiDungRepository.findById(nguoiDuyetId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDuyetId));

        hoSo.setTrangThai(TrangThaiNhanNuoi.DA_DUYET);
        hoSo.setNguoiDuyet(nguoiDuyet);
        hoSo.setNgayDuyet(LocalDateTime.now());
        hoSo.setLyDoHuy(null);

        // Lưu ý: KHÔNG cập nhật thú cưng thành DA_DUOC_NHAN_NUOI khi mới duyệt đơn
        ThuCung thuCung = hoSo.getThuCung() != null ? hoSo.getThuCung()
                : (hoSo.getBaiDang() != null ? hoSo.getBaiDang().getThuCung() : null);
        if (thuCung != null) {
            if (thuCung.getTrangThai() == TrangThaiThuCung.DA_MAT) {
                throw new BadRequestException("Thú cưng đã mất, không thể phê duyệt hồ sơ nhận nuôi!");
            }
            if (thuCung.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
                throw new BadRequestException("Thú cưng này đã được bàn giao cho người nhận nuôi khác!");
            }
        }

        HoSoNhanNuoi savedHoSo = hoSoRepository.save(hoSo);
        dongBoTuChoiDonKhacVaAnBaiDangKhiDuyet(savedHoSo, nguoiDuyet);
        return toResponse(savedHoSo);
    }

    /**
     * Khi phê duyệt 1 đơn đăng ký nhận nuôi:
     * 1. Tất cả các đơn còn lại của thú cưng đó tự động chuyển sang TU_CHOI.
     * 2. Bài đăng nhận nuôi của thú cưng đó tự động chuyển sang ẩn (trangThai =
     * false).
     */
    private void dongBoTuChoiDonKhacVaAnBaiDangKhiDuyet(HoSoNhanNuoi approvedHoSo, NguoiDung nguoiDuyet) {
        if (approvedHoSo == null)
            return;

        ThuCung thuCung = approvedHoSo.getThuCung() != null ? approvedHoSo.getThuCung()
                : (approvedHoSo.getBaiDang() != null ? approvedHoSo.getBaiDang().getThuCung() : null);
        BaiDangNhanNuoi baiDang = approvedHoSo.getBaiDang();

        // 1. Ẩn bài đăng của thú cưng đó
        if (baiDang != null && !Boolean.FALSE.equals(baiDang.getTrangThai())) {
            baiDang.setTrangThai(false);
            baiDang.setNgayCapNhat(LocalDateTime.now());
            baiDangRepository.save(baiDang);
        }
        if (thuCung != null && thuCung.getId() != null) {
            List<BaiDangNhanNuoi> petPosts = baiDangRepository
                    .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(thuCung.getId());
            for (BaiDangNhanNuoi post : petPosts) {
                if (!Boolean.FALSE.equals(post.getTrangThai())) {
                    post.setTrangThai(false);
                    post.setNgayCapNhat(LocalDateTime.now());
                    baiDangRepository.save(post);
                }
            }
        }

        // 2. Từ chối tất cả các đơn đăng ký nhận nuôi còn lại của cùng thú cưng / cùng
        // bài đăng
        java.util.Map<UUID, HoSoNhanNuoi> relatedAppsMap = new java.util.LinkedHashMap<>();
        if (baiDang != null && baiDang.getId() != null) {
            for (HoSoNhanNuoi app : hoSoRepository.findByBaiDangId(baiDang.getId())) {
                relatedAppsMap.put(app.getId(), app);
            }
        }
        if (thuCung != null && thuCung.getId() != null) {
            for (HoSoNhanNuoi app : hoSoRepository.findByThuCungId(thuCung.getId())) {
                relatedAppsMap.put(app.getId(), app);
            }
            for (HoSoNhanNuoi app : hoSoRepository.findByBaiDangThuCungId(thuCung.getId())) {
                relatedAppsMap.put(app.getId(), app);
            }
        }

        LocalDateTime now = LocalDateTime.now();
        for (HoSoNhanNuoi other : relatedAppsMap.values()) {
            if (other.getId().equals(approvedHoSo.getId())) {
                continue;
            }
            if (other.getTrangThai() != TrangThaiNhanNuoi.DA_BAN_GIAO
                    && other.getTrangThai() != TrangThaiNhanNuoi.TU_CHOI
                    && other.getTrangThai() != TrangThaiNhanNuoi.DA_HUY) {
                other.setTrangThai(TrangThaiNhanNuoi.TU_CHOI);
                if (nguoiDuyet != null) {
                    other.setNguoiDuyet(nguoiDuyet);
                }
                other.setNgayDuyet(now);
                String reason = "Thú cưng đã được phê duyệt nhận nuôi cho hồ sơ khác.";
                if (other.getLyDoHuy() == null || other.getLyDoHuy().isBlank()) {
                    other.setLyDoHuy(reason);
                } else if (!other.getLyDoHuy().contains(reason)) {
                    other.setLyDoHuy(other.getLyDoHuy() + " | " + reason);
                }
                hoSoRepository.save(other);
            }
        }
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse henLich(UUID id, UUID nhanVienId, PhieuBanGiaoRequest request) {
        HoSoNhanNuoi hoSo = findById(id);
        if (hoSo.getTrangThai() != TrangThaiNhanNuoi.DA_DUYET) {
            throw new BadRequestException(
                    "Chỉ có thể hẹn lịch hoặc điều chỉnh lịch hẹn cho đơn ở trạng thái DA_DUYET!");
        }

        if (request == null || request.getNgayHen() == null) {
            throw new BadRequestException("Vui lòng chọn ngày và giờ hẹn đến trung tâm!");
        }

        ThuCung tc = hoSo.getThuCung() != null ? hoSo.getThuCung()
                : (hoSo.getBaiDang() != null ? hoSo.getBaiDang().getThuCung() : null);
        if (tc == null || tc.getNgayXoa() != null) {
            throw new BadRequestException("Thú cưng không tồn tại hoặc đã bị xóa!");
        }
        if (tc.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
            throw new BadRequestException("Thú cưng này đã được bàn giao cho người nhận nuôi khác!");
        }
        if (tc.getTrangThai() == TrangThaiThuCung.DA_MAT) {
            throw new BadRequestException("Thú cưng đã mất, không thể hẹn lịch bàn giao!");
        }

        String ghiChuHen = request.getGhiChuHen() != null ? request.getGhiChuHen().trim()
                : (request.getGhiChu() != null ? request.getGhiChu().trim() : null);

        NguoiDung nhanVien = nhanVienId != null ? nguoiDungRepository.findById(nhanVienId).orElse(null) : null;

        PhieuBanGiao phieu = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId())
                .orElseGet(() -> PhieuBanGiao.builder()
                        .hoSoNhanNuoi(hoSo)
                        .trangThai(TrangThaiBanGiao.CHO_BAN_GIAO)
                        .build());

        if (phieu.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO) {
            throw new BadRequestException("Phiếu bàn giao này đã hoàn tất bàn giao thực tế, không thể đổi lịch hẹn!");
        }

        phieu.setNgayHen(request.getNgayHen());
        phieu.setGhiChu(ghiChuHen);
        phieu.setTrangThai(TrangThaiBanGiao.CHO_BAN_GIAO);
        if (nhanVien != null) {
            phieu.setNguoiBanGiao(nhanVien);
        }
        phieuBanGiaoRepository.save(phieu);

        return toResponse(hoSo);
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse tuChoiHoSo(UUID id, UUID nguoiDuyetId, String lyDoHuy) {
        HoSoNhanNuoi hoSo = findById(id);
        if (hoSo.getTrangThai() == TrangThaiNhanNuoi.DA_BAN_GIAO) {
            throw new BadRequestException("Không thể từ chối hồ sơ đã bàn giao thành công");
        }

        NguoiDung nguoiDuyet = nguoiDungRepository.findById(nguoiDuyetId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDuyetId));

        hoSo.setTrangThai(TrangThaiNhanNuoi.TU_CHOI);
        hoSo.setNguoiDuyet(nguoiDuyet);
        hoSo.setNgayDuyet(LocalDateTime.now());
        if (lyDoHuy != null) {
            hoSo.setLyDoHuy(lyDoHuy);
        }

        return toResponse(hoSoRepository.save(hoSo));
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse huyHoSo(UUID id, UUID nguoiHuyId, String lyDoHuy) {
        HoSoNhanNuoi hoSo = findById(id);
        TrangThaiNhanNuoi current = hoSo.getTrangThai();

        if (current == TrangThaiNhanNuoi.DA_BAN_GIAO) {
            throw new BadRequestException("Không thể hủy đơn đăng ký đã hoàn tất bàn giao thực tế!");
        }
        if (current == TrangThaiNhanNuoi.DA_HUY) {
            throw new BadRequestException("Đơn đăng ký nhận nuôi này đã được hủy trước đó!");
        }
        if (current != TrangThaiNhanNuoi.DA_DUYET) {
            throw new BadRequestException("Chỉ có thể hủy đơn đăng ký nhận nuôi sau khi đã duyệt hoặc đã hẹn lịch!");
        }

        String reason = lyDoHuy != null ? lyDoHuy.trim() : "";
        if (reason.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập lý do hủy đơn đăng ký nhận nuôi!");
        }

        java.util.Optional<PhieuBanGiao> existingPhieuOpt = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId());
        if (existingPhieuOpt.isPresent() && existingPhieuOpt.get().getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO) {
            throw new BadRequestException("Không thể hủy vì phiếu bàn giao đã hoàn tất bàn giao thực tế!");
        }

        NguoiDung nguoiHuy = nguoiHuyId != null
                ? nguoiDungRepository.findById(nguoiHuyId)
                        .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiHuyId))
                : null;

        // 1. Cập nhật đơn đăng ký sang DA_HUY và lưu lý do hủy vào
        // ho_so_nhan_nuoi.ly_do_huy
        hoSo.setTrangThai(TrangThaiNhanNuoi.DA_HUY);
        hoSo.setLyDoHuy(reason);
        if (nguoiHuy != null) {
            hoSo.setNguoiDuyet(nguoiHuy);
        }
        HoSoNhanNuoi savedHoSo = hoSoRepository.save(hoSo);

        // 2. Nếu đã hẹn lịch và đã có phiếu bàn giao thì chuyển trạng thái phiếu bàn
        // giao sang DA_HUY
        // (không tạo mới phiếu bàn giao nếu chưa hẹn lịch; lý do hủy chỉ lưu ở
        // ho_so_nhan_nuoi.ly_do_huy)
        if (existingPhieuOpt.isPresent()) {
            PhieuBanGiao phieu = existingPhieuOpt.get();
            phieu.setTrangThai(TrangThaiBanGiao.DA_HUY);
            phieuBanGiaoRepository.save(phieu);
        }

        // 3. Mở lại bài đăng nhận nuôi và đưa trạng thái thú cưng về DANG_CHO_NHAN_NUOI
        moLaiBaiDangVaThuCungKhiHuy(savedHoSo);

        return toResponse(savedHoSo);
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse huyHoSoCuaToi(UUID id, UUID nguoiDungId, String lyDoHuy) {
        HoSoNhanNuoi hoSo = findById(id);

        if (hoSo.getNguoiDung() == null || !hoSo.getNguoiDung().getId().equals(nguoiDungId)) {
            throw new BadRequestException("Bạn chỉ có thể hủy đơn đăng ký nhận nuôi thuộc tài khoản của chính mình!");
        }

        TrangThaiNhanNuoi current = hoSo.getTrangThai();
        if (current == TrangThaiNhanNuoi.DA_HUY) {
            throw new BadRequestException("Đơn đăng ký nhận nuôi này đã được hủy trước đó!");
        }
        if (current != TrangThaiNhanNuoi.CHO_DUYET) {
            throw new BadRequestException("Chỉ có thể hủy đơn đăng ký nhận nuôi khi đơn chưa được duyệt!");
        }

        String reason = lyDoHuy != null ? lyDoHuy.trim() : "";
        if (reason.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập lý do hủy đơn đăng ký nhận nuôi!");
        }

        hoSo.setTrangThai(TrangThaiNhanNuoi.DA_HUY);
        hoSo.setLyDoHuy(reason);
        hoSo.setNguoiDuyet(null);
        hoSo.setNgayDuyet(null);

        return toResponse(hoSoRepository.save(hoSo));
    }

    private void moLaiBaiDangVaThuCungKhiHuy(HoSoNhanNuoi hoSo) {
        if (hoSo == null)
            return;

        ThuCung thuCung = hoSo.getThuCung() != null ? hoSo.getThuCung()
                : (hoSo.getBaiDang() != null ? hoSo.getBaiDang().getThuCung() : null);

        if (thuCung != null
                && thuCung.getNgayXoa() == null
                && thuCung.getTrangThai() != TrangThaiThuCung.DA_MAT
                && thuCung.getTrangThai() != TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
            thuCung.setTrangThai(TrangThaiThuCung.DANG_CHO_NHAN_NUOI);
            thuCungRepository.save(thuCung);

            BaiDangNhanNuoi baiDang = hoSo.getBaiDang();
            if (baiDang != null && baiDang.getNgayXoa() == null) {
                baiDang.setTrangThai(true);
                baiDang.setNgayCapNhat(LocalDateTime.now());
                baiDangRepository.save(baiDang);
            } else if (thuCung.getId() != null) {
                List<BaiDangNhanNuoi> petPosts = baiDangRepository
                        .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(thuCung.getId());
                if (!petPosts.isEmpty()) {
                    BaiDangNhanNuoi latestPost = petPosts.get(0);
                    latestPost.setTrangThai(true);
                    latestPost.setNgayCapNhat(LocalDateTime.now());
                    baiDangRepository.save(latestPost);
                }
            }
        }
    }

    @Override
    @Transactional
    public HoSoNhanNuoiResponse capNhatTrangThai(UUID id, TrangThaiNhanNuoi trangThai, UUID nguoiDuyetId,
            String lyDoHuy) {
        HoSoNhanNuoi hoSo = findById(id);
        TrangThaiNhanNuoi current = hoSo.getTrangThai();

        if (current == TrangThaiNhanNuoi.DA_DUYET && trangThai == TrangThaiNhanNuoi.DA_HUY) {
            return huyHoSo(id, nguoiDuyetId, lyDoHuy);
        }

        if (current == TrangThaiNhanNuoi.DA_BAN_GIAO || current == TrangThaiNhanNuoi.TU_CHOI
                || current == TrangThaiNhanNuoi.DA_HUY) {
            throw new BadRequestException("Không thể thay đổi trạng thái của hồ sơ đã kết thúc (" + current + ")");
        }

        if (current == TrangThaiNhanNuoi.DA_DUYET && trangThai == TrangThaiNhanNuoi.CHO_DUYET) {
            throw new BadRequestException("Không thể chuyển hồ sơ đã duyệt về trạng thái chờ duyệt");
        }

        if (nguoiDuyetId != null) {
            NguoiDung nguoiDuyet = nguoiDungRepository.findById(nguoiDuyetId)
                    .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDuyetId));
            hoSo.setNguoiDuyet(nguoiDuyet);
        }
        hoSo.setTrangThai(trangThai);
        if (lyDoHuy != null) {
            hoSo.setLyDoHuy(lyDoHuy);
        }
        if (trangThai == TrangThaiNhanNuoi.DA_DUYET || trangThai == TrangThaiNhanNuoi.TU_CHOI) {
            hoSo.setNgayDuyet(LocalDateTime.now());
        }
        HoSoNhanNuoi savedHoSo = hoSoRepository.save(hoSo);
        if (trangThai == TrangThaiNhanNuoi.DA_DUYET) {
            dongBoTuChoiDonKhacVaAnBaiDangKhiDuyet(savedHoSo, hoSo.getNguoiDuyet());
        }
        return toResponse(savedHoSo);
    }

    private HoSoNhanNuoi findById(UUID id) {
        return hoSoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", id));
    }

    private HoSoNhanNuoiResponse toResponse(HoSoNhanNuoi h) {
        ThuCung tc = h.getThuCung() != null ? h.getThuCung()
                : (h.getBaiDang() != null ? h.getBaiDang().getThuCung() : null);

        java.util.Optional<PhieuBanGiao> pbgOpt = phieuBanGiaoRepository != null
                ? phieuBanGiaoRepository.findByHoSoNhanNuoiId(h.getId())
                : java.util.Optional.empty();
        UUID phieuBanGiaoId = pbgOpt.map(PhieuBanGiao::getId).orElse(null);
        TrangThaiBanGiao trangThaiBanGiao = pbgOpt.map(PhieuBanGiao::getTrangThai).orElse(null);
        LocalDateTime ngayHen = pbgOpt.map(PhieuBanGiao::getNgayHen).orElse(null);
        String ghiChuHen = pbgOpt.map(PhieuBanGiao::getGhiChu).orElse(null);
        LocalDateTime ngayBanGiaoThucTe = pbgOpt
                .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                .map(PhieuBanGiao::getNgayBanGiao)
                .orElse(null);
        String ghiChuBanGiao = pbgOpt.filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                .map(PhieuBanGiao::getGhiChu).orElse(null);
        String duongDanAnhBanGiao = pbgOpt
                .filter(p -> p.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                .map(PhieuBanGiao::getDuongDanAnh)
                .orElse(null);
        String tenNguoiBanGiao = pbgOpt
                .map(PhieuBanGiao::getNguoiBanGiao)
                .map(NguoiDung::getHoTen)
                .orElse(null);

        return HoSoNhanNuoiResponse.builder()
                .id(h.getId())
                .nguoiDungId(h.getNguoiDung() != null ? h.getNguoiDung().getId() : null)
                .tenNguoiDung(h.getNguoiDung() != null ? h.getNguoiDung().getHoTen() : null)
                .soDienThoaiNguoiDung(h.getNguoiDung() != null ? h.getNguoiDung().getSoDienThoai() : null)
                .emailNguoiDung(h.getNguoiDung() != null ? h.getNguoiDung().getEmail() : null)
                .diaChiNguoiDung(h.getNguoiDung() != null ? h.getNguoiDung().getDiaChi() : null)
                .baiDangId(h.getBaiDang() != null ? h.getBaiDang().getId() : null)
                .tieuDeBaiDang(h.getBaiDang() != null ? h.getBaiDang().getTieuDe() : null)
                .thuCungId(tc != null ? tc.getId() : null)
                .tenThuCung(tc != null ? tc.getTenThuCung() : null)
                .loaiThuCung(tc != null ? tc.getLoai() : null)
                .gioiTinhThuCung(tc != null ? tc.getGioiTinh() : null)
                .nhomTuoiThuCung(tc != null && tc.getNhomTuoi() != null ? tc.getNhomTuoi().name() : null)
                .canNangThuCung(tc != null ? tc.getCanNang() : null)
                .hinhAnhThuCung(tc != null ? tc.getHinhAnh() : null)
                .diaChiCuuHoThuCung(tc != null ? tc.getDiaChiCuuHo() : null)
                .moTaThuCung(tc != null ? tc.getMoTa() : null)
                .trangThaiThuCung(tc != null && tc.getTrangThai() != null ? tc.getTrangThai().name() : null)
                .lyDo(h.getLyDo())
                .trangThai(h.getTrangThai())
                .ngayGui(h.getNgayGui())
                .ngayDuyet(h.getNgayDuyet())
                .nguoiDuyetId(h.getNguoiDuyet() != null ? h.getNguoiDuyet().getId() : null)
                .tenNguoiDuyet(h.getNguoiDuyet() != null ? h.getNguoiDuyet().getHoTen() : null)
                .lyDoHuy(h.getLyDoHuy())
                .phieuBanGiaoId(phieuBanGiaoId)
                .trangThaiBanGiao(trangThaiBanGiao)
                .ngayHen(ngayHen)
                .ghiChuHen(ghiChuHen)
                .ngayBanGiaoThucTe(ngayBanGiaoThucTe)
                .ghiChuBanGiao(ghiChuBanGiao)
                .duongDanAnhBanGiao(duongDanAnhBanGiao)
                .tenNguoiBanGiao(tenNguoiBanGiao)
                .build();
    }
}
