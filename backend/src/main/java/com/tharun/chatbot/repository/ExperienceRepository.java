package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.ExperienceEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface ExperienceRepository extends JpaRepository<ExperienceEntity, String> {
    List<ExperienceEntity> findAllByOrderBySortOrderAsc();
}
