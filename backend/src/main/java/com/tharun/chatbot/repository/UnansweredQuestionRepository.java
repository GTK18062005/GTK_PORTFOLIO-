package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.UnansweredQuestionEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface UnansweredQuestionRepository extends JpaRepository<UnansweredQuestionEntity, String> {
    List<UnansweredQuestionEntity> findTop100ByOrderByCreatedAtDesc();
}

