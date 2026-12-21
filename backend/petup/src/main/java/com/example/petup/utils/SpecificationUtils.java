package com.example.petup.utils;

import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class SpecificationUtils {

    private SpecificationUtils() {
    }

    public static Pageable buildPageable(int page, int size, String sortBy, String sortDirection,
                                         String defaultSort, Set<String> allowedSorts) {
        return buildPageable(page, size, sortBy, sortDirection, defaultSort, allowedSorts, Map.of());
    }

    public static Pageable buildPageable(int page, int size, String sortBy, String sortDirection,
                                         String defaultSort, Set<String> allowedSorts,
                                         Map<String, String> sortAliases) {
        String mapped = sortBy != null && sortAliases.containsKey(sortBy)
                ? sortAliases.get(sortBy)
                : sortBy;
        String property = (mapped != null && allowedSorts.contains(mapped)) ? mapped : defaultSort;
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(direction, property));
    }

    public static String likePattern(String value) {
        return "%" + value.trim().toLowerCase(Locale.ROOT) + "%";
    }

    public static void addKeywordFilter(List<Predicate> predicates, CriteriaBuilder builder,
                                        String keyword, Path<UUID> uuidPath,
                                        Expression<String>... textFields) {
        if (keyword == null || keyword.isBlank()) {
            return;
        }
        String trimmed = keyword.trim();
        String pattern = likePattern(trimmed);
        List<Predicate> orPredicates = new ArrayList<>();
        for (Expression<String> field : textFields) {
            if (field != null) {
                orPredicates.add(builder.like(builder.lower(field), pattern));
            }
        }
        if (uuidPath != null) {
            try {
                UUID uuid = UUID.fromString(trimmed);
                orPredicates.add(builder.equal(uuidPath, uuid));
            } catch (IllegalArgumentException ignored) {
                orPredicates.add(builder.like(builder.lower(uuidPath.as(String.class)), pattern));
            }
        }
        if (!orPredicates.isEmpty()) {
            predicates.add(builder.or(orPredicates.toArray(new Predicate[0])));
        }
    }

    public static <T> Specification<T> notDeleted() {
        return (root, query, builder) -> builder.isNull(root.get("ngayXoa"));
    }

    public static <T> Specification<T> hasNonBlankField(String fieldName) {
        return (root, query, builder) -> builder.and(
                builder.isNotNull(root.get(fieldName)),
                builder.notEqual(builder.trim(root.get(fieldName)), "")
        );
    }

    public static <T> List<String> findDistinctNonBlankStrings(
            EntityManager entityManager,
            Class<T> entityClass,
            String fieldName,
            Specification<T> spec) {
        CriteriaBuilder builder = entityManager.getCriteriaBuilder();
        CriteriaQuery<String> query = builder.createQuery(String.class);
        Root<T> root = query.from(entityClass);

        Path<String> fieldPath = root.get(fieldName);
        query.select(fieldPath).distinct(true);

        if (spec != null) {
            Predicate predicate = spec.toPredicate(root, query, builder);
            if (predicate != null) {
                query.where(predicate);
            }
        }

        query.orderBy(builder.asc(fieldPath));
        return entityManager.createQuery(query).getResultList();
    }

    /**
     * Ưu tiên đưa các bản ghi có trường statusField == priorityValue lên đầu bảng,
     * sau đó giữ nguyên thứ tự sắp xếp của pageable (hoặc fallbackSortProperty DESC).
     */
    public static <T> void applyPriorityStatusOrder(
            Root<T> root,
            CriteriaQuery<?> query,
            CriteriaBuilder builder,
            String statusField,
            Object priorityValue,
            Pageable pageable,
            String fallbackSortProperty) {
        if (query == null || Long.class.equals(query.getResultType()) || long.class.equals(query.getResultType())) {
            return;
        }
        List<jakarta.persistence.criteria.Order> orders = new ArrayList<>();
        if (priorityValue != null) {
            Expression<Integer> priorityRank = builder.<Integer>selectCase()
                    .when(builder.equal(root.get(statusField), priorityValue), 0)
                    .otherwise(1);
            orders.add(builder.asc(priorityRank));
        }
        if (pageable != null && pageable.getSort().isSorted()) {
            for (Sort.Order sortOrder : pageable.getSort()) {
                orders.add(sortOrder.isAscending()
                        ? builder.asc(root.get(sortOrder.getProperty()))
                        : builder.desc(root.get(sortOrder.getProperty())));
            }
        } else if (fallbackSortProperty != null && !fallbackSortProperty.isBlank()) {
            orders.add(builder.desc(root.get(fallbackSortProperty)));
        }
        if (!orders.isEmpty()) {
            query.orderBy(orders);
        }
    }

    public static Pageable withoutSort(Pageable pageable) {
        if (pageable == null || pageable.isUnpaged()) {
            return pageable;
        }
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
    }
}
