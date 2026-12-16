package com.itprojecthub.backend.controller;

import com.itprojecthub.backend.dto.AuthSessionDto;
import com.itprojecthub.backend.security.UserPrincipal;
import com.itprojecthub.backend.service.SeedDataService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/demo")
public class DemoController {

    private final SeedDataService seedDataService;

    public DemoController(SeedDataService seedDataService) {
        this.seedDataService = seedDataService;
    }

    @PostMapping("/reset")
    public ResponseEntity<AuthSessionDto> resetDemoData(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(seedDataService.resetDemoData(principal));
    }
}
