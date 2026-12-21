package com.example.petup.enums;

/**
 * Trạng thái báo cáo sau nhận nuôi được tính động tại Backend theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
 * dựa trên ngay_nop và han_bao_cao — KHÔNG lưu xuống cột database.
 */
public enum TrangThaiBaoCao {
    CHUA_DEN_HAN,
    DEN_HAN,
    DA_NOP,
    QUA_HAN
}
