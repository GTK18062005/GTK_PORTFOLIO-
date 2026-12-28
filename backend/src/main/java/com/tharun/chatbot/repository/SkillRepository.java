package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.SkillEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface SkillRepository extends JpaRepository<SkillEntity, String> {
    List<SkillEntity> findAllByOrderBySortOrderAsc();
    List<SkillEntity> findByCategoryIgnoreCaseOrderBySortOrderAsc(String category);
}
