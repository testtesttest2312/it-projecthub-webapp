package com.itprojecthub.backend.repository;

import com.itprojecthub.backend.model.Tenant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TenantRepository extends JpaRepository<Tenant, String> {
}
