-- Run once against an existing PetUp database before enabling schema validation.
-- Existing adoption history is preserved; only obsolete columns are removed.

UPDATE ho_so_nhan_nuoi h
JOIN bai_dang_nhan_nuoi b ON b.id = h.bai_dang_id
SET h.thu_cung_id = b.thu_cung_id
WHERE h.thu_cung_id IS NULL;

-- Preflight: this must return zero rows before the UNIQUE constraint is added.
SELECT nguoi_dung_id, thu_cung_id, COUNT(*) AS so_ho_so
FROM ho_so_nhan_nuoi
WHERE thu_cung_id IS NOT NULL
GROUP BY nguoi_dung_id, thu_cung_id
HAVING COUNT(*) > 1;

ALTER TABLE ho_so_nhan_nuoi
    MODIFY COLUMN nguoi_dung_id BINARY(16) NOT NULL,
    MODIFY COLUMN thu_cung_id BINARY(16) NOT NULL;

ALTER TABLE ho_so_nhan_nuoi
    ADD CONSTRAINT uk_ho_so_nguoi_dung_thu_cung
    UNIQUE (nguoi_dung_id, thu_cung_id);

ALTER TABLE ho_so_nhan_nuoi
    DROP COLUMN loai_nhan_nuoi,
    DROP COLUMN thoi_gian_nhan_nuoi;
