package com.itprojecthub.backend.repository;

import com.itprojecthub.backend.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, String> {

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.projectManager LEFT JOIN FETCH p.assignedMembers WHERE p.tenantId = :tenantId ORDER BY p.archived ASC, p.updatedAt DESC")
    List<Project> findAllByTenantIdWithRelations(@Param("tenantId") String tenantId);

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.projectManager LEFT JOIN FETCH p.assignedMembers m WHERE p.tenantId = :tenantId AND (p.projectManager.id = :userId OR m.id = :userId) ORDER BY p.archived ASC, p.updatedAt DESC")
    List<Project> findAssignedOrManagedByTenantIdAndUserId(
        @Param("tenantId") String tenantId,
        @Param("userId") String userId
    );

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.projectManager LEFT JOIN FETCH p.assignedMembers m WHERE p.tenantId = :tenantId AND m.id = :userId ORDER BY p.archived ASC, p.updatedAt DESC")
    List<Project> findByTenantIdAndMemberId(
        @Param("tenantId") String tenantId,
        @Param("userId") String userId
    );

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.projectManager LEFT JOIN FETCH p.assignedMembers WHERE p.id = :id AND p.tenantId = :tenantId")
    Optional<Project> findByIdAndTenantIdWithRelations(
        @Param("id") String id,
        @Param("tenantId") String tenantId
    );
}
