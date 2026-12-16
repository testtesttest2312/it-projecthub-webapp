package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.TenantDto;
import com.itprojecthub.backend.model.Role;
import com.itprojecthub.backend.repository.TenantRepository;
import com.itprojecthub.backend.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TenantService {

    private final TenantRepository tenantRepository;
    private final DtoMapper mapper;

    public TenantService(TenantRepository tenantRepository, DtoMapper mapper) {
        this.tenantRepository = tenantRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<TenantDto> getTenantsForUser(UserPrincipal principal) {
        if (principal.getRole() == Role.ADMIN) {
            return tenantRepository.findAll().stream()
                .map(mapper::toTenantDto)
                .toList();
        }
        return tenantRepository.findById(principal.getTenantId())
            .map(mapper::toTenantDto)
            .stream()
            .toList();
    }
}
