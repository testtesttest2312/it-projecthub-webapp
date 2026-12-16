package com.itprojecthub.backend.controller;

import com.itprojecthub.backend.dto.TenantDto;
import com.itprojecthub.backend.security.UserPrincipal;
import com.itprojecthub.backend.service.TenantService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tenants")
public class TenantController {

    private final TenantService tenantService;

    public TenantController(TenantService tenantService) {
        this.tenantService = tenantService;
    }

    @GetMapping
    public ResponseEntity<List<TenantDto>> listTenants(
        @AuthenticationPrincipal UserPrincipal currentPrincipal
    ) {
        List<TenantDto> result = tenantService.getTenantsForUser(currentPrincipal);
        return ResponseEntity.ok(result);
    }
}
