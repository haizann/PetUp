package com.example.petup.repositories;

import com.example.petup.entities.PhieuNhap;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

public interface PhieuNhapRepositoryCustom {
    List<String> findDistinctNhaCungCap(Specification<PhieuNhap> spec);
}
