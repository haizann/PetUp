package com.example.petup.repositories;

import com.example.petup.entities.TinNhanChat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TinNhanChatRepository extends JpaRepository<TinNhanChat, UUID> {
    List<TinNhanChat> findByPhongChatIdOrderByNgayTaoAsc(UUID phongChatId);
}
