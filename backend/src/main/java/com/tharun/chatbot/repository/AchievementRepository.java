package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.AchievementEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface AchievementRepository extends JpaRepository<AchievementEntity, String> {
    List<AchievementEntity> findAllByOrderBySortOrderAsc();
}
