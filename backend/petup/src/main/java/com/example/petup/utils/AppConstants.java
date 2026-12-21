package com.example.petup.utils;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public class AppConstants {

    private AppConstants() {}

    // Pagination
    public static final int DEFAULT_PAGE_NUMBER = 0;
    public static final int DEFAULT_PAGE_SIZE = 10;
    public static final int MAX_PAGE_SIZE = 100;
    public static final String DEFAULT_SORT_BY = "id";
    public static final String DEFAULT_SORT_DIR = "asc";

    // API paths
    public static final String API_BASE = "/api";
    public static final String API_AUTH = API_BASE + "/auth";
    public static final String API_NGUOI_DUNG = API_BASE + "/nguoi-dung";
    public static final String API_SAN_PHAM = API_BASE + "/san-pham";
    public static final String API_THU_CUNG = API_BASE + "/thu-cung";
    public static final String API_DON_HANG = API_BASE + "/don-hang";
    public static final String API_GIO_HANG = API_BASE + "/gio-hang";
    public static final String API_BAI_DANG = API_BASE + "/bai-dang";
    public static final String API_HO_SO_NHAN_NUOI = API_BASE + "/ho-so-nhan-nuoi";
    public static final String API_TRO_CHUYEN = API_BASE + "/tro-chuyen";

    public static Pageable buildPageable(int page, int size, String sortBy, String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        return PageRequest.of(page, Math.min(size, MAX_PAGE_SIZE), sort);
    }
}
