package com.example.petup.repositories.impl;

import com.example.petup.entities.SanPham;
import com.example.petup.repositories.SanPhamRepositoryCustom;
import com.example.petup.utils.SpecificationUtils;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class SanPhamRepositoryCustomImpl implements SanPhamRepositoryCustom {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<String> findDistinctThuongHieu(Specification<SanPham> spec) {
        return SpecificationUtils.findDistinctNonBlankStrings(entityManager, SanPham.class, "thuongHieu", spec);
    }
}
