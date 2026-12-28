package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.CertificationEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface CertificationRepository extends JpaRepository<CertificationEntity, String> {
    List<CertificationEntity> findAllByOrderBySortOrderAsc();
}
