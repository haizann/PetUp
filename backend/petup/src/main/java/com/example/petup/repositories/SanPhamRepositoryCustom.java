package com.example.petup.repositories;

import com.example.petup.entities.SanPham;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

public interface SanPhamRepositoryCustom {
    List<String> findDistinctThuongHieu(Specification<SanPham> spec);
}
