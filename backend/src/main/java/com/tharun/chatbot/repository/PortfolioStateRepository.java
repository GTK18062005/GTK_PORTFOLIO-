package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.PortfolioStateEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;

@Profile("supabase")
public interface PortfolioStateRepository extends JpaRepository<PortfolioStateEntity, String> {
}

