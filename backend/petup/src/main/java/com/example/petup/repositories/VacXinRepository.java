package com.example.petup.repositories;

import com.example.petup.entities.VacXin;
import com.example.petup.enums.LoaiDoiTuongVacXin;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface VacXinRepository extends JpaRepository<VacXin, UUID> {
    List<VacXin> findByDoiTuongIn(Collection<LoaiDoiTuongVacXin> doiTuongs);
}
