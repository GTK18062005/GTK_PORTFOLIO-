package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.AdditionalProjectEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

@Profile("supabase")
public interface AdditionalProjectRepository extends JpaRepository<AdditionalProjectEntity, String> {
    List<AdditionalProjectEntity> findAllByOrderBySortOrderAsc();
}
