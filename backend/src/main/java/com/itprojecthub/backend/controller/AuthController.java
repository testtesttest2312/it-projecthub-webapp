package com.itprojecthub.backend.controller;

import com.itprojecthub.backend.dto.AuthSessionDto;
import com.itprojecthub.backend.dto.DemoLoginRequestDto;
import com.itprojecthub.backend.dto.LoginRequestDto;
import com.itprojecthub.backend.security.UserPrincipal;
import com.itprojecthub.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthSessionDto> login(@Valid @RequestBody LoginRequestDto request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/demo")
    public ResponseEntity<AuthSessionDto> loginDemo(
        @Valid @RequestBody DemoLoginRequestDto request
    ) {
        return ResponseEntity.ok(authService.loginDemo(request));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthSessionDto> getCurrentSession(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(authService.getCurrentSession(principal));
    }
}
