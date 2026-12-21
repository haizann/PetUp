package com.example.petup.services.impl;

import com.example.petup.dtos.request.PhieuBanGiaoRequest;
import com.example.petup.dtos.response.DonHangResponse;
import com.example.petup.dtos.response.PhieuBanGiaoResponse;
import com.example.petup.entities.*;
import com.example.petup.enums.TrangThaiBanGiao;
import com.example.petup.enums.TrangThaiDonHang;
import com.example.petup.enums.TrangThaiNhanNuoi;
import com.example.petup.enums.TrangThaiThuCung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.*;
import com.example.petup.services.BaoCaoService;
import com.example.petup.services.PhieuBanGiaoService;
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
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PhieuBanGiaoServiceImpl implements PhieuBanGiaoService {

    private final PhieuBanGiaoRepository phieuBanGiaoRepository;
    private final HoSoNhanNuoiRepository hoSoRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final ThuCungRepository thuCungRepository;
    private final BaiDangNhanNuoiRepository baiDangRepository;
    private final DonHangRepository donHangRepository;
    private final DonHangMapper donHangMapper;
    private final BaoCaoService baoCaoService;

    @Override
    @Transactional
    public PhieuBanGiaoResponse taoPhieu(UUID nguoiBanGiaoId, PhieuBanGiaoRequest request) {
        if (request == null || request.getHoSoNhanNuoiId() == null) {
            throw new BadRequestException("Phải chọn hồ sơ nhận nuôi để hẹn lịch!");
        }
        HoSoNhanNuoi hoSo = hoSoRepository.findById(request.getHoSoNhanNuoiId())
                .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", request.getHoSoNhanNuoiId()));

        if (hoSo.getTrangThai() != TrangThaiNhanNuoi.DA_DUYET) {
            throw new BadRequestException("Chỉ có thể lập phiếu bàn giao cho hồ sơ đã được duyệt");
        }

        ThuCung tc = resolveThuCung(hoSo);
        if (tc == null || tc.getNgayXoa() != null) {
            throw new BadRequestException("Thú cưng không tồn tại hoặc đã bị xóa");
        }
        if (tc.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
            throw new BadRequestException("Thú cưng này đã được bàn giao cho người nhận nuôi khác!");
        }
        if (tc.getTrangThai() == TrangThaiThuCung.DA_MAT) {
            throw new BadRequestException("Thú cưng đã mất, không thể hẹn lịch bàn giao");
        }

        LocalDateTime ngayHen = request.getNgayHen() != null ? request.getNgayHen() : LocalDateTime.now().plusDays(1);
        String ghiChuHen = request.getGhiChuHen() != null ? request.getGhiChuHen().trim()
                : (request.getGhiChu() != null ? request.getGhiChu().trim() : null);

        NguoiDung nguoiBanGiao = nguoiBanGiaoId != null
                ? nguoiDungRepository.findById(nguoiBanGiaoId).orElse(null)
                : null;

        PhieuBanGiao phieu = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId())
                .orElseGet(() -> PhieuBanGiao.builder()
                        .hoSoNhanNuoi(hoSo)
                        .trangThai(TrangThaiBanGiao.CHO_BAN_GIAO)
                        .build());

        if (phieu.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO) {
            throw new BadRequestException("Phiếu bàn giao này đã hoàn tất bàn giao thực tế!");
        }

        phieu.setNgayHen(ngayHen);
        phieu.setGhiChu(ghiChuHen);
        if (request.getDuongDanAnh() != null && !request.getDuongDanAnh().trim().isEmpty()) {
            phieu.setDuongDanAnh(request.getDuongDanAnh().trim());
        }
        phieu.setTrangThai(TrangThaiBanGiao.CHO_BAN_GIAO);
        if (nguoiBanGiao != null) {
            phieu.setNguoiBanGiao(nguoiBanGiao);
        }

        return toResponse(phieuBanGiaoRepository.save(phieu), hoSo);
    }

    @Override
    @Transactional
    public PhieuBanGiaoResponse capNhatLichHen(UUID id, UUID nguoiBanGiaoId, PhieuBanGiaoRequest request) {
        Optional<PhieuBanGiao> byPhieuId = phieuBanGiaoRepository.findById(id);
        HoSoNhanNuoi hoSo;
        if (byPhieuId.isPresent()) {
            hoSo = byPhieuId.get().getHoSoNhanNuoi();
        } else {
            hoSo = hoSoRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", id));
        }
        request.setHoSoNhanNuoiId(hoSo.getId());
        return taoPhieu(nguoiBanGiaoId, request);
    }

    @Override
    @Transactional
    public PhieuBanGiaoResponse xacNhanBanGiaoTheoHoSo(UUID nguoiBanGiaoId, PhieuBanGiaoRequest request) {
        if (request == null || request.getHoSoNhanNuoiId() == null) {
            throw new BadRequestException("Vui lòng chọn đơn nhận nuôi cần xác nhận bàn giao!");
        }
        String ghiChuBanGiao = request.getGhiChuBanGiao() != null ? request.getGhiChuBanGiao() : request.getGhiChu();
        return xacNhanBanGiao(
                request.getHoSoNhanNuoiId(),
                nguoiBanGiaoId,
                request.getNgayBanGiaoThucTe(),
                request.getDuongDanAnh(),
                request.getAnhBanGiaoSanPham(),
                ghiChuBanGiao);
    }

    @Override
    @Transactional
    public PhieuBanGiaoResponse xacNhanBanGiao(UUID id, UUID nguoiBanGiaoId, String duongDanAnh, String ghiChu) {
        return xacNhanBanGiao(id, nguoiBanGiaoId, LocalDateTime.now(), duongDanAnh, null, ghiChu);
    }

    @Override
    @Transactional
    public PhieuBanGiaoResponse xacNhanBanGiao(UUID idOrHoSoId, UUID nguoiBanGiaoId, LocalDateTime ngayBanGiaoThucTe,
            String duongDanAnh, String ghiChuBanGiao) {
        return xacNhanBanGiao(idOrHoSoId, nguoiBanGiaoId, ngayBanGiaoThucTe, duongDanAnh, null, ghiChuBanGiao);
    }

    @Override
    @Transactional
    public PhieuBanGiaoResponse xacNhanBanGiao(UUID idOrHoSoId, UUID nguoiBanGiaoId, LocalDateTime ngayBanGiaoThucTe,
            String duongDanAnh, String anhBanGiaoSanPham, String ghiChuBanGiao) {
        // Hỗ trợ tìm theo phieuBanGiaoId hoặc hoSoNhanNuoiId
        Optional<PhieuBanGiao> phieuOpt = phieuBanGiaoRepository.findById(idOrHoSoId);
        HoSoNhanNuoi hoSo;
        PhieuBanGiao phieu;

        if (phieuOpt.isPresent()) {
            phieu = phieuOpt.get();
            hoSo = phieu.getHoSoNhanNuoi();
            if (hoSo == null) {
                throw new BadRequestException("Phiếu bàn giao không liên kết với đơn nhận nuôi hợp lệ!");
            }
        } else {
            hoSo = hoSoRepository.findById(idOrHoSoId)
                    .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi / PhieuBanGiao", "id", idOrHoSoId));
            phieu = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId())
                    .orElseGet(() -> PhieuBanGiao.builder()
                            .hoSoNhanNuoi(hoSo)
                            .ngayHen(LocalDateTime.now())
                            .trangThai(TrangThaiBanGiao.CHO_BAN_GIAO)
                            .build());
        }

        // 1. Kiểm tra trạng thái phiếu bàn giao & đơn nhận nuôi
        if (hoSo.getTrangThai() == TrangThaiNhanNuoi.DA_BAN_GIAO
                || phieu.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO) {
            throw new BadRequestException("Đơn nhận nuôi này đã hoàn tất bàn giao trước đó!");
        }

        if (phieu.getTrangThai() != TrangThaiBanGiao.CHO_BAN_GIAO) {
            throw new BadRequestException("Phiếu bàn giao không ở trạng thái chờ bàn giao");
        }

        if (hoSo.getTrangThai() != TrangThaiNhanNuoi.DA_DUYET) {
            throw new BadRequestException("Không cho phép xác nhận bàn giao vì đơn nhận nuôi chưa được duyệt!");
        }

        // 2. Kiểm tra thú cưng không bị bàn giao trùng lặp 2 lần
        ThuCung tc = resolveThuCung(hoSo);
        if (tc == null || tc.getNgayXoa() != null) {
            throw new BadRequestException("Thú cưng không tồn tại hoặc đã bị xóa!");
        }
        if (tc.getTrangThai() == TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
            throw new BadRequestException(
                    "Thú cưng này đã được bàn giao cho người nhận nuôi, không cho phép bàn giao trùng lặp hai lần!");
        }
        if (tc.getTrangThai() == TrangThaiThuCung.DA_MAT) {
            throw new BadRequestException("Thú cưng đã mất, không thể thực hiện bàn giao!");
        }

        NguoiDung nguoiBanGiao = nguoiBanGiaoId != null
                ? nguoiDungRepository.findById(nguoiBanGiaoId)
                        .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiBanGiaoId))
                : null;

        LocalDateTime thoiDiemBanGiaoThucTe = ngayBanGiaoThucTe != null ? ngayBanGiaoThucTe : LocalDateTime.now();
        String trimmedNote = (ghiChuBanGiao != null && !ghiChuBanGiao.trim().isEmpty()) ? ghiChuBanGiao.trim() : null;
        String trimmedProductPhoto = (anhBanGiaoSanPham != null && !anhBanGiaoSanPham.trim().isEmpty())
                ? anhBanGiaoSanPham.trim()
                : null;

        // 3. Cập nhật phiếu bàn giao thú cưng sang TrangThaiBanGiao.DA_BAN_GIAO
        // (Đơn hàng mua kèm được xử lý độc lập tại Quản lý Đơn hàng bởi NHAN_VIEN_CUA_HANG / QUAN_LY)
        phieu.setTrangThai(TrangThaiBanGiao.DA_BAN_GIAO);
        phieu.setNgayBanGiao(thoiDiemBanGiaoThucTe);
        if (nguoiBanGiao != null) {
            phieu.setNguoiBanGiao(nguoiBanGiao);
        }
        if (duongDanAnh != null && !duongDanAnh.trim().isEmpty()) {
            phieu.setDuongDanAnh(duongDanAnh.trim());
        }
        if (trimmedProductPhoto != null) {
            phieu.setAnhBanGiaoSanPham(trimmedProductPhoto);
        }
        if (trimmedNote != null) {
            phieu.setGhiChu(trimmedNote);
        }
        PhieuBanGiao savedPhieu = phieuBanGiaoRepository.save(phieu);

        // 4. Cập nhật đơn nhận nuôi sang TrangThaiNhanNuoi.DA_BAN_GIAO
        hoSo.setTrangThai(TrangThaiNhanNuoi.DA_BAN_GIAO);
        hoSoRepository.save(hoSo);

        // Tự động tạo 3 kỳ báo cáo sau nhận nuôi (30, 60, 90 ngày tính từ ngày bàn giao
        // thực tế)
        baoCaoService.khoiTaoBaKyBaoCao(hoSo, thoiDiemBanGiaoThucTe);

        // 5. Cập nhật thú cưng sang TrangThaiThuCung.DA_DUOC_NHAN_NUOI
        tc.setTrangThai(TrangThaiThuCung.DA_DUOC_NHAN_NUOI);
        thuCungRepository.save(tc);

        // 6. Đóng bài đăng nhận nuôi và tự động từ chối các hồ sơ đang chờ khác của
        // cùng thú cưng
        if (hoSo.getBaiDang() != null) {
            BaiDangNhanNuoi baiDang = hoSo.getBaiDang();
            baiDang.setTrangThai(false);
            baiDangRepository.save(baiDang);

            List<HoSoNhanNuoi> otherApps = hoSoRepository.findByBaiDangIdAndTrangThaiIn(
                    baiDang.getId(),
                    List.of(TrangThaiNhanNuoi.CHO_DUYET, TrangThaiNhanNuoi.DA_DUYET));
            if (otherApps != null) {
                for (HoSoNhanNuoi other : otherApps) {
                    if (!other.getId().equals(hoSo.getId())) {
                        other.setTrangThai(TrangThaiNhanNuoi.TU_CHOI);
                        other.setLyDoHuy((other.getLyDoHuy() != null ? other.getLyDoHuy() + " | " : "")
                                + "Thú cưng đã được bàn giao cho người nhận nuôi khác.");
                        hoSoRepository.save(other);
                    }
                }
            }
        }

        return toResponse(savedPhieu, hoSo);
    }

    @Override
    @Transactional
    public PhieuBanGiaoResponse huyPhieu(UUID idOrHoSoId, UUID nguoiBanGiaoId, String lyDoHuy) {
        Optional<PhieuBanGiao> phieuOpt = phieuBanGiaoRepository.findById(idOrHoSoId);
        HoSoNhanNuoi hoSo;
        PhieuBanGiao phieu;

        if (phieuOpt.isPresent()) {
            phieu = phieuOpt.get();
            hoSo = phieu.getHoSoNhanNuoi();
        } else {
            hoSo = hoSoRepository.findById(idOrHoSoId)
                    .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi / PhieuBanGiao", "id", idOrHoSoId));
            phieu = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSo.getId()).orElse(null);
        }

        if ((phieu != null && phieu.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO)
                || (hoSo != null && hoSo.getTrangThai() == TrangThaiNhanNuoi.DA_BAN_GIAO)) {
            throw new BadRequestException("Không thể hủy phiếu đã hoàn tất bàn giao thực tế");
        }
        if ((phieu != null && phieu.getTrangThai() == TrangThaiBanGiao.DA_HUY)
                || (hoSo != null && hoSo.getTrangThai() == TrangThaiNhanNuoi.DA_HUY)) {
            throw new BadRequestException("Đơn nhận nuôi / phiếu bàn giao này đã được hủy trước đó");
        }

        String reason = lyDoHuy != null ? lyDoHuy.trim() : "";
        if (reason.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập lý do hủy đơn / hủy bàn giao!");
        }

        NguoiDung nguoiHuy = null;
        if (nguoiBanGiaoId != null) {
            nguoiHuy = nguoiDungRepository.findById(nguoiBanGiaoId)
                    .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiBanGiaoId));
        }

        // 1. Nếu đã có phiếu bàn giao thì chuyển trạng thái sang DA_HUY (không tạo mới nếu chưa hẹn lịch,
        //    không ghi đè phieu_ban_giao.ghi_chu — lý do hủy chỉ lưu ở ho_so_nhan_nuoi.ly_do_huy)
        PhieuBanGiao savedPhieu = null;
        if (phieu != null) {
            phieu.setTrangThai(TrangThaiBanGiao.DA_HUY);
            savedPhieu = phieuBanGiaoRepository.save(phieu);
        }

        // 2. Cập nhật trạng thái hồ sơ nhận nuôi sang DA_HUY và lưu lý do hủy vào ho_so_nhan_nuoi.ly_do_huy
        if (hoSo != null) {
            hoSo.setTrangThai(TrangThaiNhanNuoi.DA_HUY);
            hoSo.setLyDoHuy(reason);
            if (nguoiHuy != null) {
                hoSo.setNguoiDuyet(nguoiHuy);
            }
            hoSoRepository.save(hoSo);

            // 3. Mở lại bài đăng nhận nuôi và trả trạng thái thú cưng về DANG_CHO_NHAN_NUOI
            ThuCung tc = resolveThuCung(hoSo);
            if (tc != null
                    && tc.getNgayXoa() == null
                    && tc.getTrangThai() != TrangThaiThuCung.DA_MAT
                    && tc.getTrangThai() != TrangThaiThuCung.DA_DUOC_NHAN_NUOI) {
                tc.setTrangThai(TrangThaiThuCung.DANG_CHO_NHAN_NUOI);
                thuCungRepository.save(tc);

                BaiDangNhanNuoi baiDang = hoSo.getBaiDang();
                if (baiDang != null && baiDang.getNgayXoa() == null) {
                    baiDang.setTrangThai(true);
                    baiDang.setNgayCapNhat(LocalDateTime.now());
                    baiDangRepository.save(baiDang);
                } else if (tc.getId() != null) {
                    List<BaiDangNhanNuoi> petPosts = baiDangRepository
                            .findByThuCungIdAndNgayXoaIsNullOrderByNgayDangDesc(tc.getId());
                    if (!petPosts.isEmpty()) {
                        BaiDangNhanNuoi latestPost = petPosts.get(0);
                        latestPost.setTrangThai(true);
                        latestPost.setNgayCapNhat(LocalDateTime.now());
                        baiDangRepository.save(latestPost);
                    }
                }
            }
        }

        return toResponse(savedPhieu, hoSo);
    }

    @Override
    @Transactional(readOnly = true)
    public PhieuBanGiaoResponse getById(UUID id) {
        PhieuBanGiao p = findById(id);
        return toResponse(p, p.getHoSoNhanNuoi());
    }

    @Override
    @Transactional(readOnly = true)
    public PhieuBanGiaoResponse getByHoSo(UUID hoSoId) {
        Optional<PhieuBanGiao> phieuOpt = phieuBanGiaoRepository.findByHoSoNhanNuoiId(hoSoId);
        if (phieuOpt.isPresent()) {
            PhieuBanGiao phieu = phieuOpt.get();
            return toResponse(phieu, phieu.getHoSoNhanNuoi());
        }
        HoSoNhanNuoi hoSo = hoSoRepository.findById(hoSoId)
                .orElseThrow(() -> new ResourceNotFoundException("HoSoNhanNuoi", "id", hoSoId));
        return toResponse(null, hoSo);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhieuBanGiaoResponse> getByNguoiNhan(UUID nguoiDungId) {
        List<PhieuBanGiao> phieus = phieuBanGiaoRepository.findByHoSoNhanNuoiNguoiDungId(nguoiDungId);
        List<PhieuBanGiaoResponse> responses = phieus.stream()
                .map(p -> toResponse(p, p.getHoSoNhanNuoi()))
                .collect(Collectors.toList());
        responses.sort((a, b) -> {
            LocalDateTime tA = a.getNgayHen() != null ? a.getNgayHen() : a.getNgayBanGiaoThucTe();
            LocalDateTime tB = b.getNgayHen() != null ? b.getNgayHen() : b.getNgayBanGiaoThucTe();
            if (tA == null && tB == null)
                return 0;
            if (tA == null)
                return 1;
            if (tB == null)
                return -1;
            return tB.compareTo(tA);
        });
        return responses;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PhieuBanGiaoResponse> filterAdmin(String keyword, TrangThaiBanGiao trangThai, Pageable pageable) {
        Specification<PhieuBanGiao> specification = (root, query, builder) -> {
            Join<PhieuBanGiao, HoSoNhanNuoi> hoSoJoin = root.join("hoSoNhanNuoi", JoinType.LEFT);
            Join<HoSoNhanNuoi, ThuCung> thuCungJoin = hoSoJoin.join("thuCung", JoinType.LEFT);
            Join<HoSoNhanNuoi, NguoiDung> nguoiDungJoin = hoSoJoin.join("nguoiDung", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, root.get("id"),
                    thuCungJoin.get("tenThuCung"),
                    nguoiDungJoin.get("hoTen"),
                    nguoiDungJoin.get("soDienThoai"));

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return phieuBanGiaoRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PhieuBanGiaoResponse> filterCuaToi(UUID nguoiDungId, TrangThaiBanGiao trangThai, String tab,
            Pageable pageable) {
        Specification<PhieuBanGiao> specification = (root, query, builder) -> {
            Join<PhieuBanGiao, HoSoNhanNuoi> hoSoJoin = root.join("hoSoNhanNuoi", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(hoSoJoin.get("nguoiDung").get("id"), nguoiDungId));

            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            if (tab != null && !tab.isBlank() && !"ALL".equalsIgnoreCase(tab.trim())) {
                switch (tab.trim().toUpperCase(Locale.ROOT)) {
                    case "UPCOMING" ->
                        predicates.add(builder.equal(root.get("trangThai"), TrangThaiBanGiao.CHO_BAN_GIAO));
                    case "PAST" -> predicates.add(builder.equal(root.get("trangThai"), TrangThaiBanGiao.DA_BAN_GIAO));
                    case "CANCELLED" -> predicates.add(builder.equal(root.get("trangThai"), TrangThaiBanGiao.DA_HUY));
                    default -> {
                    }
                }
            }
            com.example.petup.utils.SpecificationUtils.applyPriorityStatusOrder(
                    root, query, builder, "trangThai", TrangThaiBanGiao.CHO_BAN_GIAO, pageable, "ngayHen");
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return phieuBanGiaoRepository
                .findAll(specification, com.example.petup.utils.SpecificationUtils.withoutSort(pageable))
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhieuBanGiaoResponse> getAll() {
        // Lấy tất cả đơn đã được duyệt (DA_DUYET) hoặc đã bàn giao (DA_BAN_GIAO) kèm
        // phiếu bàn giao
        List<HoSoNhanNuoi> allHoSos = hoSoRepository.findAll();
        List<PhieuBanGiao> allPhieus = phieuBanGiaoRepository.findAll();
        Map<UUID, PhieuBanGiao> phieuByHoSoId = new HashMap<>();
        for (PhieuBanGiao p : allPhieus) {
            if (p.getHoSoNhanNuoi() != null) {
                phieuByHoSoId.put(p.getHoSoNhanNuoi().getId(), p);
            }
        }

        List<PhieuBanGiaoResponse> results = new ArrayList<>();
        for (HoSoNhanNuoi hs : allHoSos) {
            TrangThaiNhanNuoi st = hs.getTrangThai();
            if (st == TrangThaiNhanNuoi.DA_DUYET
                    || st == TrangThaiNhanNuoi.DA_BAN_GIAO
                    || phieuByHoSoId.containsKey(hs.getId())) {
                PhieuBanGiao p = phieuByHoSoId.get(hs.getId());
                results.add(toResponse(p, hs));
            }
        }

        // Sắp xếp ưu tiên: 1. Đơn DA_DUYET đã có phiếu hẹn (CHO_BAN_GIAO, ngayHen !=
        // null) -> 2. Đơn DA_DUYET chưa hẹn -> 3. DA_BAN_GIAO
        results.sort((a, b) -> {
            int rankA = priorityRank(a);
            int rankB = priorityRank(b);
            if (rankA != rankB) {
                return Integer.compare(rankA, rankB);
            }
            if (a.getNgayHen() != null && b.getNgayHen() != null) {
                return a.getNgayHen().compareTo(b.getNgayHen());
            }
            return 0;
        });

        return results;
    }

    private int priorityRank(PhieuBanGiaoResponse item) {
        if (item.getTrangThai() == TrangThaiBanGiao.DA_HUY
                || item.getTrangThaiHoSo() == TrangThaiNhanNuoi.DA_HUY) {
            return 4;
        }
        if (item.getTrangThai() == TrangThaiBanGiao.DA_BAN_GIAO
                || item.getTrangThaiHoSo() == TrangThaiNhanNuoi.DA_BAN_GIAO) {
            return 3;
        }
        if (item.getNgayHen() != null && item.getTrangThai() == TrangThaiBanGiao.CHO_BAN_GIAO) {
            return 1;
        }
        return 2;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhieuBanGiaoResponse> getByTrangThai(TrangThaiBanGiao trangThai) {
        return phieuBanGiaoRepository.findByTrangThai(trangThai).stream()
                .map(p -> toResponse(p, p.getHoSoNhanNuoi()))
                .collect(Collectors.toList());
    }

    private PhieuBanGiao findById(UUID id) {
        return phieuBanGiaoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PhieuBanGiao", "id", id));
    }

    private ThuCung resolveThuCung(HoSoNhanNuoi hs) {
        if (hs == null)
            return null;
        if (hs.getThuCung() != null)
            return hs.getThuCung();
        if (hs.getBaiDang() != null)
            return hs.getBaiDang().getThuCung();
        return null;
    }

    private PhieuBanGiaoResponse toResponse(PhieuBanGiao p) {
        return p == null ? null : toResponse(p, p.getHoSoNhanNuoi());
    }

    private PhieuBanGiaoResponse toResponse(PhieuBanGiao p, HoSoNhanNuoi hs) {
        NguoiDung nguoiNhan = (hs != null) ? hs.getNguoiDung() : null;
        ThuCung tc = resolveThuCung(hs);

        TrangThaiBanGiao trangThaiBanGiao;
        if (p != null && p.getTrangThai() != null) {
            trangThaiBanGiao = p.getTrangThai();
        } else if (hs != null && hs.getTrangThai() == TrangThaiNhanNuoi.DA_BAN_GIAO) {
            trangThaiBanGiao = TrangThaiBanGiao.DA_BAN_GIAO;
        } else if (hs != null && hs.getTrangThai() == TrangThaiNhanNuoi.DA_HUY) {
            trangThaiBanGiao = TrangThaiBanGiao.DA_HUY;
        } else {
            trangThaiBanGiao = TrangThaiBanGiao.CHO_BAN_GIAO;
        }

        LocalDateTime ngayHen = p != null ? p.getNgayHen() : null;
        // Chỉ trả về ngày bàn giao thực tế khi trạng thái đã xác nhận DA_BAN_GIAO
        LocalDateTime ngayBanGiaoThucTe = (p != null && trangThaiBanGiao == TrangThaiBanGiao.DA_BAN_GIAO)
                ? p.getNgayBanGiao()
                : null;
        String ghiChu = p != null ? p.getGhiChu() : null;
        String ghiChuBanGiao = (p != null && trangThaiBanGiao == TrangThaiBanGiao.DA_BAN_GIAO)
                ? p.getGhiChu()
                : null;
        String lyDoHuyHoSo = hs != null ? hs.getLyDoHuy() : null;
        boolean isCancelled = trangThaiBanGiao == TrangThaiBanGiao.DA_HUY
                || (hs != null && hs.getTrangThai() == TrangThaiNhanNuoi.DA_HUY);
        String lyDoHuy = isCancelled ? lyDoHuyHoSo : null;

        NguoiDung nguoiDuyetEntity = hs != null ? hs.getNguoiDuyet() : null;
        NguoiDung nguoiBanGiaoEntity = p != null ? p.getNguoiBanGiao() : null;
        NguoiDung nguoiHuyEntity = isCancelled
                ? (nguoiDuyetEntity != null ? nguoiDuyetEntity : nguoiBanGiaoEntity)
                : null;

        List<DonHangResponse> donHangDiKem = (hs != null && hs.getId() != null)
                ? donHangRepository.findByHoSoNhanNuoiIdOrderByNgayDatDesc(hs.getId())
                        .stream()
                        .filter(o -> o.getTrangThai() != TrangThaiDonHang.DA_HUY)
                        .map(donHangMapper::toResponse)
                        .collect(Collectors.toList())
                : Collections.emptyList();

        return PhieuBanGiaoResponse.builder()
                .id(p != null ? p.getId() : (hs != null ? hs.getId() : null))
                .hoSoNhanNuoiId(hs != null ? hs.getId() : null)
                .trangThaiHoSo(hs != null ? hs.getTrangThai() : null)
                .nguoiNhanId(nguoiNhan != null ? nguoiNhan.getId() : null)
                .tenNguoiNhan(nguoiNhan != null ? nguoiNhan.getHoTen() : null)
                .soDienThoaiNguoiNhan(nguoiNhan != null ? nguoiNhan.getSoDienThoai() : null)
                .emailNguoiNhan(nguoiNhan != null ? nguoiNhan.getEmail() : null)
                .diaChiNguoiNhan(nguoiNhan != null ? nguoiNhan.getDiaChi() : null)
                .thuCungId(tc != null ? tc.getId() : null)
                .tenThuCung(tc != null ? tc.getTenThuCung() : null)
                .loaiThuCung(tc != null ? tc.getLoai() : null)
                .gioiTinhThuCung(tc != null ? tc.getGioiTinh() : null)
                .nhomTuoiThuCung(tc != null && tc.getNhomTuoi() != null ? tc.getNhomTuoi().name() : null)
                .canNangThuCung(tc != null ? tc.getCanNang() : null)
                .hinhAnhThuCung(tc != null ? tc.getHinhAnh() : null)
                .trangThaiThuCung(tc != null && tc.getTrangThai() != null ? tc.getTrangThai().name() : null)
                .ngayHen(ngayHen)
                .ghiChuHen(ghiChu)
                .ngayBanGiao(ngayBanGiaoThucTe)
                .ngayBanGiaoThucTe(ngayBanGiaoThucTe)
                .trangThai(trangThaiBanGiao)
                .nguoiBanGiaoId(nguoiBanGiaoEntity != null ? nguoiBanGiaoEntity.getId() : null)
                .tenNguoiBanGiao(nguoiBanGiaoEntity != null ? nguoiBanGiaoEntity.getHoTen() : null)
                .nguoiHuyId(nguoiHuyEntity != null ? nguoiHuyEntity.getId() : null)
                .tenNguoiHuy(nguoiHuyEntity != null ? nguoiHuyEntity.getHoTen() : null)
                .tenNguoiDuyet(nguoiDuyetEntity != null ? nguoiDuyetEntity.getHoTen() : null)
                .duongDanAnh(p != null ? p.getDuongDanAnh() : null)
                .anhBanGiaoSanPham(p != null ? p.getAnhBanGiaoSanPham() : null)
                .ghiChu(ghiChu)
                .ghiChuBanGiao(ghiChuBanGiao)
                .lyDoHuy(lyDoHuy)
                .donHangDiKem(donHangDiKem)
                .build();
    }
}
