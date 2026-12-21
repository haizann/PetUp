package com.example.petup.services;

import com.example.petup.dtos.request.SanPhamRequest;
import com.example.petup.dtos.response.SanPhamResponse;
import com.example.petup.enums.TrangThaiSanPham;

import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface SanPhamService {
    List<SanPhamResponse> getAll();
    List<String> getDistinctThuongHieu();
    List<SanPhamResponse> getByTrangThai(TrangThaiSanPham trangThai);
    List<SanPhamResponse> getByDanhMuc(UUID danhMucId);
    List<SanPhamResponse> search(String keyword);
    Page<SanPhamResponse> searchPublic(String keyword, UUID danhMucId, String thuongHieu, BigDecimal giaToiThieu,
            BigDecimal giaToiDa, Boolean dangGiamGia, Boolean conHang, Pageable pageable);
    Page<SanPhamResponse> searchAdmin(String keyword, UUID danhMucId, TrangThaiSanPham trangThai,
            String tonKhoTrangThai, Boolean sapHetHang, Boolean dangGiamGia,
            BigDecimal giaToiThieu, BigDecimal giaToiDa, Pageable pageable);
    SanPhamResponse getById(UUID id);
    SanPhamResponse create(SanPhamRequest request);
    SanPhamResponse update(UUID id, SanPhamRequest request);
    SanPhamResponse dieuChinhKho(UUID id, Integer soLuongTon, BigDecimal giaVon);
    void delete(UUID id);
}
