package com.itprojecthub.backend.controller;

import com.itprojecthub.backend.dto.UserCreateRequestDto;
import com.itprojecthub.backend.dto.UserDto;
import com.itprojecthub.backend.dto.UserUpdateRequestDto;
import com.itprojecthub.backend.security.UserPrincipal;
import com.itprojecthub.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserDto>> listUsers(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getUsersByTenant(principal));
    }

    @PostMapping
    public ResponseEntity<UserDto> createUser(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody UserCreateRequestDto request
    ) {
        UserDto created = userService.createUser(principal, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserDto> updateUser(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody UserUpdateRequestDto request
    ) {
        return ResponseEntity.ok(userService.updateUser(principal, id, request));
    }

    @PatchMapping("/{id}/toggle-active")
    public ResponseEntity<UserDto> toggleUserActive(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id
    ) {
        return ResponseEntity.ok(userService.toggleUserActive(principal, id));
    }
}
