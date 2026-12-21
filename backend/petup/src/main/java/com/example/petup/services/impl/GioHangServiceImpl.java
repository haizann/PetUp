package com.example.petup.services.impl;

import com.example.petup.dtos.request.ThemGioHangRequest;
import com.example.petup.dtos.response.GioHangResponse;
import com.example.petup.entities.ChiTietGioHang;
import com.example.petup.entities.GioHang;
import com.example.petup.entities.NguoiDung;
import com.example.petup.entities.SanPham;
import com.example.petup.enums.TrangThaiSanPham;
import com.example.petup.exceptions.BadRequestException;
import com.example.petup.exceptions.ResourceNotFoundException;
import com.example.petup.repositories.ChiTietGioHangRepository;
import com.example.petup.repositories.GioHangRepository;
import com.example.petup.repositories.NguoiDungRepository;
import com.example.petup.repositories.SanPhamRepository;
import com.example.petup.services.GioHangService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GioHangServiceImpl implements GioHangService {

    private final GioHangRepository gioHangRepository;
    private final ChiTietGioHangRepository chiTietGioHangRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final SanPhamRepository sanPhamRepository;

    @Override
    @Transactional(readOnly = true)
    public GioHangResponse getGioHang(UUID nguoiDungId) {
        GioHang gioHang = getOrCreateGioHang(nguoiDungId);
        return toResponse(gioHang);
    }

    @Override
    @Transactional
    public GioHangResponse themVaoGioHang(UUID nguoiDungId, ThemGioHangRequest request) {
        if (request.getSoLuong() == null || request.getSoLuong() <= 0) {
            throw new BadRequestException("Số lượng thêm vào giỏ phải lớn hơn 0");
        }
        GioHang gioHang = getOrCreateGioHang(nguoiDungId);
        SanPham sanPham = sanPhamRepository.findById(request.getSanPhamId())
                .orElseThrow(() -> new ResourceNotFoundException("SanPham", "id", request.getSanPhamId()));

        if (sanPham.getNgayXoa() != null || sanPham.getTrangThai() == TrangThaiSanPham.NGUNG_BAN) {
            throw new BadRequestException("Sản phẩm \"" + sanPham.getTenSanPham() + "\" hiện đã ngừng kinh doanh");
        }
        int tonKho = sanPham.getSoLuongTon() != null ? sanPham.getSoLuongTon() : 0;
        if (tonKho <= 0 || sanPham.getTrangThai() == TrangThaiSanPham.HET_HANG) {
            throw new BadRequestException("Sản phẩm \"" + sanPham.getTenSanPham() + "\" hiện đã hết hàng");
        }

        Optional<ChiTietGioHang> existing = chiTietGioHangRepository
                .findByGioHangIdAndSanPhamId(gioHang.getId(), sanPham.getId());

        if (existing.isPresent()) {
            ChiTietGioHang ct = existing.get();
            int tongMoi = ct.getSoLuong() + request.getSoLuong();
            if (tongMoi > tonKho) {
                throw new BadRequestException(
                        "Số lượng trong giỏ vượt quá tồn kho hiện có (Tồn kho còn: " + tonKho + " "
                                + (sanPham.getDonViTinh() != null ? sanPham.getDonViTinh() : "sản phẩm") + ")");
            }
            ct.setSoLuong(tongMoi);
            chiTietGioHangRepository.save(ct);
        } else {
            if (request.getSoLuong() > tonKho) {
                throw new BadRequestException(
                        "Sản phẩm không đủ số lượng trong kho (Tồn kho còn: " + tonKho + ")");
            }
            ChiTietGioHang ct = ChiTietGioHang.builder()
                    .gioHang(gioHang)
                    .sanPham(sanPham)
                    .soLuong(request.getSoLuong())
                    .ngayThem(LocalDateTime.now())
                    .build();
            chiTietGioHangRepository.save(ct);
        }

        gioHang.setNgayCapNhat(LocalDateTime.now());
        gioHangRepository.save(gioHang);
        return toResponse(gioHangRepository.findById(gioHang.getId()).orElse(gioHang));
    }

    @Override
    @Transactional
    public GioHangResponse capNhatSoLuong(UUID nguoiDungId, UUID chiTietId, int soLuong) {
        ChiTietGioHang ct = chiTietGioHangRepository.findById(chiTietId)
                .orElseThrow(() -> new ResourceNotFoundException("ChiTietGioHang", "id", chiTietId));

        if (ct.getGioHang() == null || !ct.getGioHang().getNguoiDung().getId().equals(nguoiDungId)) {
            throw new BadRequestException("Bạn không có quyền cập nhật giỏ hàng của người dùng khác");
        }

        if (soLuong <= 0) {
            chiTietGioHangRepository.delete(ct);
        } else {
            SanPham sp = ct.getSanPham();
            if (sp.getNgayXoa() != null || sp.getTrangThai() == TrangThaiSanPham.NGUNG_BAN) {
                throw new BadRequestException("Sản phẩm \"" + sp.getTenSanPham() + "\" đã ngừng kinh doanh");
            }
            int tonKho = sp.getSoLuongTon() != null ? sp.getSoLuongTon() : 0;
            if (soLuong > tonKho) {
                throw new BadRequestException(
                        "Số lượng yêu cầu vượt quá tồn kho hiện tại (Tồn kho còn: " + tonKho + ")");
            }
            ct.setSoLuong(soLuong);
            chiTietGioHangRepository.save(ct);
        }
        return getGioHang(nguoiDungId);
    }

    @Override
    @Transactional
    public void xoaKhoiGioHang(UUID nguoiDungId, UUID chiTietId) {
        ChiTietGioHang ct = chiTietGioHangRepository.findById(chiTietId)
                .orElseThrow(() -> new ResourceNotFoundException("ChiTietGioHang", "id", chiTietId));
        if (ct.getGioHang() == null || !ct.getGioHang().getNguoiDung().getId().equals(nguoiDungId)) {
            throw new BadRequestException("Bạn không có quyền xóa sản phẩm trong giỏ hàng của người khác");
        }
        chiTietGioHangRepository.delete(ct);
    }

    @Override
    @Transactional
    public void xoaTatCa(UUID nguoiDungId) {
        GioHang gioHang = getOrCreateGioHang(nguoiDungId);
        chiTietGioHangRepository.deleteByGioHangId(gioHang.getId());
    }

    private GioHang getOrCreateGioHang(UUID nguoiDungId) {
        return gioHangRepository.findByNguoiDungId(nguoiDungId).orElseGet(() -> {
            NguoiDung nguoiDung = nguoiDungRepository.findById(nguoiDungId)
                    .orElseThrow(() -> new ResourceNotFoundException("NguoiDung", "id", nguoiDungId));
            GioHang newCart = GioHang.builder()
                    .nguoiDung(nguoiDung)
                    .ngayTao(LocalDateTime.now())
                    .ngayCapNhat(LocalDateTime.now())
                    .build();
            return gioHangRepository.save(newCart);
        });
    }

    private GioHangResponse toResponse(GioHang gioHang) {
        List<ChiTietGioHang> items = chiTietGioHangRepository.findByGioHangId(gioHang.getId());

        List<GioHangResponse.ChiTietGioHangResponse> chiTietResponses = items.stream().map(ct -> {
            SanPham sp = ct.getSanPham();
            BigDecimal giaBan = sp.getGiaBan() != null ? sp.getGiaBan() : BigDecimal.ZERO;
            BigDecimal phanTramGiam = sp.getPhanTramGiam() != null ? sp.getPhanTramGiam() : BigDecimal.ZERO;
            BigDecimal giaSauGiam = giaBan;
            if (phanTramGiam.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal discount = giaBan.multiply(phanTramGiam).divide(BigDecimal.valueOf(100), 2,
                        RoundingMode.HALF_UP);
                giaSauGiam = giaBan.subtract(discount).max(BigDecimal.ZERO);
            }
            BigDecimal thanhTien = giaSauGiam.multiply(BigDecimal.valueOf(ct.getSoLuong()));

            return GioHangResponse.ChiTietGioHangResponse.builder()
                    .id(ct.getId())
                    .sanPhamId(sp.getId())
                    .tenSanPham(sp.getTenSanPham())
                    .donViTinh(sp.getDonViTinh())
                    .duongDanAnh(sp.getDuongDanAnh())
                    .giaBan(giaBan)
                    .phanTramGiam(phanTramGiam)
                    .giaSauGiam(giaSauGiam)
                    .soLuong(ct.getSoLuong())
                    .soLuongTon(sp.getSoLuongTon() != null ? sp.getSoLuongTon() : 0)
                    .trangThaiSanPham(sp.getTrangThai())
                    .thanhTien(thanhTien)
                    .ngayThem(ct.getNgayThem())
                    .build();
        }).collect(Collectors.toList());

        BigDecimal tongTien = chiTietResponses.stream()
                .map(GioHangResponse.ChiTietGioHangResponse::getThanhTien)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int tongSoLuong = chiTietResponses.stream()
                .mapToInt(GioHangResponse.ChiTietGioHangResponse::getSoLuong).sum();

        return GioHangResponse.builder()
                .id(gioHang.getId())
                .nguoiDungId(gioHang.getNguoiDung().getId())
                .chiTietGioHangs(chiTietResponses)
                .tongTien(tongTien)
                .tongSoLuong(tongSoLuong)
                .ngayCapNhat(gioHang.getNgayCapNhat())
                .build();
    }
}
