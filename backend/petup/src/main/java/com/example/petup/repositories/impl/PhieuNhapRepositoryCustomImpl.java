package com.example.petup.repositories.impl;

import com.example.petup.entities.NhaCungCap;
import com.example.petup.entities.PhieuNhap;
import com.example.petup.repositories.PhieuNhapRepositoryCustom;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class PhieuNhapRepositoryCustomImpl implements PhieuNhapRepositoryCustom {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<String> findDistinctNhaCungCap(Specification<PhieuNhap> spec) {
        CriteriaBuilder builder = entityManager.getCriteriaBuilder();
        CriteriaQuery<String> query = builder.createQuery(String.class);
        Root<PhieuNhap> root = query.from(PhieuNhap.class);
        Join<PhieuNhap, NhaCungCap> nccJoin = root.join("nhaCungCap", JoinType.INNER);
        Path<String> namePath = nccJoin.get("tenNhaCungCap");

        query.select(namePath).distinct(true);
        Predicate nonBlank = builder.and(
                builder.isNotNull(namePath),
                builder.notEqual(builder.trim(namePath), ""));

        if (spec != null) {
            Predicate extra = spec.toPredicate(root, query, builder);
            query.where(extra != null ? builder.and(nonBlank, extra) : nonBlank);
        } else {
            query.where(nonBlank);
        }
        query.orderBy(builder.asc(namePath));
        return entityManager.createQuery(query).getResultList();
    }
}
