package com.tharun.chatbot.repository;

import com.tharun.chatbot.entity.ProjectEntity;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

@Profile("supabase")
public interface ProjectRepository extends JpaRepository<ProjectEntity, String> {

    List<ProjectEntity> findAllByOrderBySortOrderAscUpdatedAtDesc();

    @Query("""
            SELECT p FROM ProjectEntity p
            WHERE (:category = '' OR LOWER(p.category) = LOWER(:category))
              AND (:search = '' OR LOWER(p.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.summary, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.techJson, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<ProjectEntity> searchProjects(
            @Param("category") String category,
            @Param("search") String search,
            Pageable pageable
    );
}
