package com.itprojecthub.backend.repository;

import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<AppUser, String> {

    @Query("SELECT u FROM AppUser u WHERE LOWER(u.email) = LOWER(:identifier) OR LOWER(u.username) = LOWER(:identifier)")
    Optional<AppUser> findByEmailOrUsernameIgnoreCase(@Param("identifier") String identifier);

    Optional<AppUser> findFirstByRoleAndActiveTrueOrderByCreatedAtAsc(Role role);

    List<AppUser> findByTenantIdOrderByCreatedAtAsc(String tenantId);

    List<AppUser> findByTenantIdAndActiveTrueOrderByNameAsc(String tenantId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, String id);

    boolean existsByUsernameIgnoreCaseAndIdNot(String username, String id);
}
