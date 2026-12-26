package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.ChatLogEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface ChatLogRepository extends JpaRepository<ChatLogEntity, String> {
    List<ChatLogEntity> findTop50ByOrderByCreatedAtDesc();
}

