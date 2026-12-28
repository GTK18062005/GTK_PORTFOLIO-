package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.ContactMessageEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

@Profile("supabase")
public interface ContactMessageRepository extends JpaRepository<ContactMessageEntity, String> {
    Page<ContactMessageEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByReadFalse();
}
