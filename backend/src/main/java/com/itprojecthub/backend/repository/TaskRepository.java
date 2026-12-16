package com.itprojecthub.backend.repository;

import com.itprojecthub.backend.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, String> {

    @Query("SELECT t FROM Task t LEFT JOIN FETCH t.assignee JOIN FETCH t.project WHERE t.project.id = :projectId AND t.tenantId = :tenantId ORDER BY t.dueDate ASC")
    List<Task> findByProjectIdAndTenantIdWithRelations(
        @Param("projectId") String projectId,
        @Param("tenantId") String tenantId
    );

    @Query("SELECT t FROM Task t LEFT JOIN FETCH t.assignee JOIN FETCH t.project WHERE t.tenantId = :tenantId AND t.project.id IN :projectIds ORDER BY t.dueDate ASC")
    List<Task> findByTenantIdAndProjectIdInWithRelations(
        @Param("tenantId") String tenantId,
        @Param("projectIds") List<String> projectIds
    );

    @Query("SELECT t FROM Task t LEFT JOIN FETCH t.assignee JOIN FETCH t.project WHERE t.id = :id AND t.tenantId = :tenantId")
    Optional<Task> findByIdAndTenantIdWithRelations(
        @Param("id") String id,
        @Param("tenantId") String tenantId
    );
}
