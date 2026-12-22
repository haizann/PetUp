package com.example.petup.services.impl;

import com.example.petup.dtos.request.DonUngHoRequest;
import com.example.petup.dtos.request.NcbPaymentRequest;
import com.example.petup.dtos.response.DonUngHoResponse;
import com.example.petup.entities.DonUngHo;
import com.example.petup.entities.NguoiDung;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.DonUngHoRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.services.DonUngHoService;
import com.example.petup.utils.ValidationUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DonUngHoServiceImpl implements DonUngHoService {

    private final DonUngHoRepository repository;
    private final NguoiDungRepository nguoiDungRepository;

    @Override
    @Transactional
    public DonUngHoResponse taoDonUngHo(UUID nguoiDungId, DonUngHoRequest request) {
        NguoiDung nguoiDung = null;
        if (nguoiDungId != null) {
            nguoiDung = nguoiDungRepository.findById(nguoiDungId).orElse(null);
        }

        // Kiểm tra loại ủng hộ: Tiền vs Hiện vật
        boolean isTien = request.getLoaiUngHo() == null || request.getLoaiUngHo().toUpperCase().contains("TIEN");
        String resolvedMethod = request.getPhuongThuc();
        String finalNote = request.getGhiChu() != null && !request.getGhiChu().isBlank()
                ? request.getGhiChu().trim()
                : null;

        if (isTien) {
            if (request.getSoTien() == null || request.getSoTien().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Số tiền ủng hộ phải lớn hơn 0");
            }
            if (resolvedMethod != null && (resolvedMethod.equalsIgnoreCase("TIEN_MAT")
                    || resolvedMethod.equalsIgnoreCase("TRUC_TIEP"))) {
                throw new BadRequestException("Quyên góp tiền chỉ hỗ trợ thanh toán qua Ngân hàng NCB");
            }
            resolvedMethod = "NCB";
            if (request.getNcbPayment() != null) {
                validateNcbPayment(request.getNcbPayment());
                finalNote = (finalNote != null ? finalNote + " | " : "") + "[Thanh toán quyên góp NCB thành công]";
            }
        } else {
            if (request.getNoiDungUngHo() == null || request.getNoiDungUngHo().trim().isEmpty()) {
                throw new BadRequestException("Mô tả hiện vật ủng hộ không được để trống");
            }
        }

        String normalizedPhone = ValidationUtils.normalizeAndValidatePhone(request.getSoDienThoai(), false);

        DonUngHo don = DonUngHo.builder()
                .nguoiDung(nguoiDung)
                .hoTen(request.getHoTen().trim())
                .soDienThoai(normalizedPhone)
                .loaiUngHo(request.getLoaiUngHo())
                .soTien(request.getSoTien())
                .noiDungUngHo(request.getNoiDungUngHo())
                .phuongThuc(resolvedMethod)
                .ngayUngHo(LocalDateTime.now())
                .ghiChu(finalNote)
                .build();

        return toResponse(repository.save(don));
    }

    @Override
    @Transactional
    public DonUngHoResponse taoDonUngHoQuanLy(UUID nguoiQuanLyId, DonUngHoRequest request) {
        NguoiDung nguoiQuanLy = nguoiDungRepository.findById(nguoiQuanLyId)
                .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiQuanLyId));

        String rawLoai = request.getLoaiUngHo() != null ? request.getLoaiUngHo().trim().toUpperCase() : "TIEN";
        boolean isHienVat = rawLoai.contains("HIEN_VAT");
        String resolvedLoai = isHienVat ? "HIEN_VAT" : "TIEN";

        BigDecimal resolvedSoTien = request.getSoTien();
        String resolvedMethod = request.getPhuongThuc() != null && !request.getPhuongThuc().isBlank()
                ? request.getPhuongThuc().trim().toUpperCase()
                : (isHienVat ? "TRUC_TIEP" : "TIEN_MAT");

        if (!isHienVat) {
            if (resolvedSoTien == null || resolvedSoTien.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Số tiền ủng hộ phải lớn hơn 0");
            }
        } else {
            if (request.getNoiDungUngHo() == null || request.getNoiDungUngHo().trim().isEmpty()) {
                throw new BadRequestException("Mô tả hiện vật ủng hộ không được để trống");
            }
            if (resolvedSoTien != null && resolvedSoTien.compareTo(BigDecimal.ZERO) <= 0) {
                resolvedSoTien = null;
            }
        }

        String normalizedPhone = ValidationUtils.normalizeAndValidatePhone(request.getSoDienThoai(), false);

        DonUngHo don = DonUngHo.builder()
                .nguoiDung(null)
                .hoTen(request.getHoTen().trim())
                .soDienThoai(normalizedPhone)
                .loaiUngHo(resolvedLoai)
                .soTien(resolvedSoTien)
                .noiDungUngHo(request.getNoiDungUngHo() != null && !request.getNoiDungUngHo().isBlank()
                        ? request.getNoiDungUngHo().trim()
                        : null)
                .phuongThuc(resolvedMethod)
                .nguoiXacNhan(nguoiQuanLy)
                .ngayUngHo(LocalDateTime.now())
                .ghiChu(request.getGhiChu() != null && !request.getGhiChu().isBlank()
                        ? request.getGhiChu().trim()
                        : null)
                .build();

        return toResponse(repository.save(don));
    }

    @Override
    @Transactional
    public DonUngHoResponse thanhToanNcb(UUID id, NcbPaymentRequest request) {
        DonUngHo don = findById(id);
        validateNcbPayment(request);

        don.setPhuongThuc("NCB");
        String prevNote = don.getGhiChu() != null && !don.getGhiChu().isBlank()
                ? don.getGhiChu() + " | "
                : "";
        don.setGhiChu(prevNote + "[Thanh toán quyên góp NCB thành công]");

        return toResponse(repository.save(don));
    }

    private void validateNcbPayment(NcbPaymentRequest request) {
        String cleanedCard = request.getSoThe().replaceAll("[\\s-]", "").trim();
        String cleanedHolder = request.getTenChuThe().trim().replaceAll("\\s+", " ").toUpperCase();
        String cleanedIssueDate = request.getNgayPhatHanh().trim();
        String cleanedOtp = request.getMaOtp().trim();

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
    public List<DonUngHoResponse> getCongKhai() {
        return getAll();
    }

    @Override
    public List<DonUngHoResponse> getByNguoiDung(UUID nguoiDungId) {
        return repository.findByNguoiDungId(nguoiDungId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<DonUngHoResponse> getAll() {
        return repository.findAll().stream()
                .sorted((a, b) -> {
                    if (a.getNgayUngHo() == null && b.getNgayUngHo() == null)
                        return 0;
                    if (a.getNgayUngHo() == null)
                        return 1;
                    if (b.getNgayUngHo() == null)
                        return -1;
                    return b.getNgayUngHo().compareTo(a.getNgayUngHo());
                })
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DonUngHoResponse> filter(String keyword, String loaiUngHo, Pageable pageable) {
        Specification<DonUngHo> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();

            com.example.petup.utils.SpecificationUtils.addKeywordFilter(
                    predicates, builder, keyword, null,
                    root.get("hoTen"), root.get("soDienThoai"), root.get("noiDungUngHo"));

            if (loaiUngHo != null && !loaiUngHo.isBlank()) {
                predicates.add(builder.like(
                        builder.lower(root.get("loaiUngHo")),
                        com.example.petup.utils.SpecificationUtils.likePattern(loaiUngHo)));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
        return repository.findAll(specification, pageable).map(this::toResponse);
    }

    @Override
    public DonUngHoResponse getById(UUID id) {
        return toResponse(findById(id));
    }

    private DonUngHo findById(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("DonUngHo", "id", id));
    }

    private DonUngHoResponse toResponse(DonUngHo d) {
        return DonUngHoResponse.builder()
                .id(d.getId())
                .nguoiDungId(d.getNguoiDung() != null ? d.getNguoiDung().getId() : null)
                .hoTen(d.getHoTen())
                .soDienThoai(d.getSoDienThoai())
                .loaiUngHo(d.getLoaiUngHo())
                .soTien(d.getSoTien())
                .noiDungUngHo(d.getNoiDungUngHo())
                .phuongThuc(d.getPhuongThuc())
                .nguoiXacNhanId(d.getNguoiXacNhan() != null ? d.getNguoiXacNhan().getId() : null)
                .tenNguoiXacNhan(d.getNguoiXacNhan() != null ? d.getNguoiXacNhan().getHoTen() : null)
                .ngayUngHo(d.getNgayUngHo())
                .ghiChu(d.getGhiChu())
                .build();
    }
}
