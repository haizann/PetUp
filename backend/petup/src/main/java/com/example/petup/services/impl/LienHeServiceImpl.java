package com.example.petup.services.impl;

import com.example.petup.dtos.request.LienHeRequest;
import com.example.petup.dtos.response.LienHeResponse;
import com.example.petup.entities.LienHe;
import com.example.petup.entities.NguoiDung;
import com.example.petup.enums.TrangThaiLienHe;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.LienHeRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.services.LienHeService;
import com.example.petup.utils.SpecificationUtils;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LienHeServiceImpl implements LienHeService {

    private final LienHeRepository lienHeRepository;
    private final NguoiDungRepository nguoiDungRepository;

    @Override
    @Transactional
    public LienHeResponse guiLienHe(UUID nguoiDungId, LienHeRequest request) {
        if (request == null) {
            throw new BadRequestException("Thông tin liên hệ không hợp lệ");
        }
        String hoTen = request.getHoTen() != null ? request.getHoTen().trim() : "";
        String email = request.getEmail() != null ? request.getEmail().trim() : "";
        String soDienThoai = request.getSoDienThoai() != null ? request.getSoDienThoai().trim() : null;
        String noiDung = request.getNoiDung() != null ? request.getNoiDung().trim() : "";

        if (hoTen.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập họ và tên");
        }
        if (email.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập email");
        }
        if (noiDung.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập nội dung cần liên hệ");
        }

        NguoiDung nguoiDung = nguoiDungId != null
                ? nguoiDungRepository.findById(nguoiDungId).orElse(null)
                : null;

        LienHe lienHe = LienHe.builder()
                .nguoiDung(nguoiDung)
                .hoTen(hoTen)
                .email(email)
                .soDienThoai(soDienThoai != null && !soDienThoai.isEmpty() ? soDienThoai : null)
                .noiDung(noiDung)
                .trangThai(TrangThaiLienHe.CHUA_XU_LY)
                .ngayGui(LocalDateTime.now())
                .build();

        return toResponse(lienHeRepository.save(lienHe));
    }

    @Override
    public List<LienHeResponse> getAll() {
        return lienHeRepository.findAllByOrderByNgayGuiDesc().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public Page<LienHeResponse> filter(String keyword, TrangThaiLienHe trangThai, Pageable pageable) {
        Specification<LienHe> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null,
                    root.get("hoTen"), root.get("email"), root.get("soDienThoai"), root.get("noiDung"));
            if (trangThai != null) {
                predicates.add(builder.equal(root.get("trangThai"), trangThai));
            }
            SpecificationUtils.applyPriorityStatusOrder(
                    root, query, builder, "trangThai", TrangThaiLienHe.CHUA_XU_LY, pageable, "ngayGui");
            return builder.and(predicates.toArray(new Predicate[0]));
        };

        return lienHeRepository
                .findAll(specification, SpecificationUtils.withoutSort(pageable))
                .map(this::toResponse);
    }

    @Override
    public LienHeResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    @Override
    @Transactional
    public LienHeResponse capNhatXuLy(UUID id, TrangThaiLienHe trangThai, String ghiChuPhanHoi, UUID nguoiXuLyId) {
        LienHe lienHe = findById(id);

        TrangThaiLienHe targetStatus = trangThai != null ? trangThai : TrangThaiLienHe.DA_XU_LY;
        lienHe.setTrangThai(targetStatus);

        if (ghiChuPhanHoi != null) {
            String trimmed = ghiChuPhanHoi.trim();
            lienHe.setGhiChuPhanHoi(trimmed.isEmpty() ? null : trimmed);
        }

        if (targetStatus == TrangThaiLienHe.DA_XU_LY) {
            lienHe.setNgayXuLy(LocalDateTime.now());
            if (nguoiXuLyId != null) {
                NguoiDung staff = nguoiDungRepository.findById(nguoiXuLyId).orElse(null);
                lienHe.setNguoiXuLy(staff);
            }
        } else {
            lienHe.setNgayXuLy(null);
            lienHe.setNguoiXuLy(null);
        }

        return toResponse(lienHeRepository.save(lienHe));
    }

    @Override
    @Transactional
    public void xoa(UUID id) {
        LienHe lienHe = findById(id);
        lienHeRepository.delete(lienHe);
    }

    @Override
    public long countChuaXuLy() {
        return lienHeRepository.countByTrangThai(TrangThaiLienHe.CHUA_XU_LY);
    }

    private LienHe findById(UUID id) {
        return lienHeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("LienHe", "id", id));
    }

    private LienHeResponse toResponse(LienHe lh) {
        return LienHeResponse.builder()
                .id(lh.getId())
                .nguoiDungId(lh.getNguoiDung() != null ? lh.getNguoiDung().getId() : null)
                .hoTen(lh.getHoTen())
                .email(lh.getEmail())
                .soDienThoai(lh.getSoDienThoai())
                .noiDung(lh.getNoiDung())
                .trangThai(lh.getTrangThai())
                .ghiChuPhanHoi(lh.getGhiChuPhanHoi())
                .nguoiXuLyId(lh.getNguoiXuLy() != null ? lh.getNguoiXuLy().getId() : null)
                .tenNguoiXuLy(lh.getNguoiXuLy() != null ? lh.getNguoiXuLy().getHoTen() : null)
                .ngayGui(lh.getNgayGui())
                .ngayXuLy(lh.getNgayXuLy())
                .build();
    }
}
