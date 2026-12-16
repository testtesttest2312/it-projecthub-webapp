package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.UserCreateRequestDto;
import com.itprojecthub.backend.dto.UserDto;
import com.itprojecthub.backend.dto.UserUpdateRequestDto;
import com.itprojecthub.backend.exception.ApiException;
import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Role;
import com.itprojecthub.backend.repository.TenantRepository;
import com.itprojecthub.backend.repository.UserRepository;
import com.itprojecthub.backend.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;

    public UserService(
        UserRepository userRepository,
        TenantRepository tenantRepository,
        PasswordEncoder passwordEncoder,
        DtoMapper mapper
    ) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<UserDto> getUsersByTenant(UserPrincipal principal) {
        requireAdmin(principal);
        return userRepository.findByTenantIdOrderByCreatedAtAsc(principal.getTenantId()).stream()
            .map(mapper::toUserDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<UserDto> getAssignableUsersForTenant(UserPrincipal principal) {
        return userRepository.findByTenantIdAndActiveTrueOrderByNameAsc(principal.getTenantId())
            .stream()
            .map(mapper::toUserDto)
            .toList();
    }

    @Transactional
    public UserDto createUser(UserPrincipal principal, UserCreateRequestDto dto) {
        requireAdmin(principal);

        String targetTenantId = (dto.tenantId() == null || dto.tenantId().isBlank())
            ? principal.getTenantId()
            : dto.tenantId().trim();

        if (!targetTenantId.equals(principal.getTenantId())) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "CROSS_TENANT_FORBIDDEN",
                "Zugriff verweigert: Mandantenübergreifendes Anlegen von Konten ist nicht zulässig."
            );
        }

        if (!tenantRepository.existsById(targetTenantId)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_TENANT",
                "Der ausgewählte Mandant existiert nicht."
            );
        }

        String normalizedEmail = dto.email().trim().toLowerCase();
        String normalizedUsername = dto.username().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "EMAIL_EXISTS",
                "Ein Konto mit dieser E-Mail-Adresse existiert bereits."
            );
        }
        if (userRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "USERNAME_EXISTS",
                "Dieser Benutzername ist bereits vergeben."
            );
        }

        AppUser user = new AppUser(
            "usr-" + UUID.randomUUID().toString().substring(0, 8),
            targetTenantId,
            dto.fullName().trim(),
            normalizedUsername,
            normalizedEmail,
            passwordEncoder.encode(dto.password()),
            dto.role(),
            dto.active() == null || dto.active(),
            dto.jobTitle() != null && !dto.jobTitle().isBlank()
                ? dto.jobTitle().trim()
                : "IT-Consultant",
            Instant.now()
        );

        AppUser saved = userRepository.save(user);
        return mapper.toUserDto(saved);
    }

    @Transactional
    public UserDto updateUser(UserPrincipal principal, String userId, UserUpdateRequestDto dto) {
        requireAdmin(principal);

        AppUser existing = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "Benutzerkonto wurde nicht gefunden."
            ));

        if (!existing.getTenantId().equals(principal.getTenantId())) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "CROSS_TENANT_FORBIDDEN",
                "Zugriff verweigert: Mandantenübergreifende Bearbeitung ist nicht zulässig."
            );
        }

        if (userId.equals(principal.getId()) && Boolean.FALSE.equals(dto.active())) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "SELF_DEACTIVATION",
                "Sie können Ihr eigenes aktives Administrationskonto nicht deaktivieren."
            );
        }

        if (userId.equals(principal.getId()) && dto.role() != Role.ADMIN) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "SELF_ROLE_DEMOTION",
                "Sie können sich selbst nicht die Administrator-Rolle entziehen."
            );
        }

        String targetTenantId = (dto.tenantId() == null || dto.tenantId().isBlank())
            ? existing.getTenantId()
            : dto.tenantId().trim();

        if (!targetTenantId.equals(principal.getTenantId())) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "CROSS_TENANT_FORBIDDEN",
                "Zugriff verweigert: Mandantenübergreifende Verschiebung ist nicht zulässig."
            );
        }

        if (!tenantRepository.existsById(targetTenantId)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_TENANT",
                "Der ausgewählte Mandant existiert nicht."
            );
        }

        String normalizedEmail = dto.email().trim().toLowerCase();
        String normalizedUsername = dto.username().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, userId)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "EMAIL_EXISTS",
                "Diese E-Mail-Adresse wird bereits von einem anderen Konto verwendet."
            );
        }
        if (userRepository.existsByUsernameIgnoreCaseAndIdNot(normalizedUsername, userId)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "USERNAME_EXISTS",
                "Dieser Benutzername ist bereits vergeben."
            );
        }

        existing.setTenantId(targetTenantId);
        existing.setName(dto.fullName().trim());
        existing.setEmail(normalizedEmail);
        existing.setUsername(normalizedUsername);
        existing.setRole(dto.role());
        if (dto.jobTitle() != null && !dto.jobTitle().isBlank()) {
            existing.setJobTitle(dto.jobTitle().trim());
        }
        existing.setActive(dto.active());

        return mapper.toUserDto(userRepository.save(existing));
    }

    @Transactional
    public UserDto toggleUserActive(UserPrincipal principal, String userId) {
        requireAdmin(principal);

        AppUser existing = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "Benutzerkonto wurde nicht gefunden."
            ));

        if (!existing.getTenantId().equals(principal.getTenantId())) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "CROSS_TENANT_FORBIDDEN",
                "Zugriff verweigert: Mandantenübergreifende Bearbeitung ist nicht zulässig."
            );
        }

        if (userId.equals(principal.getId())) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "SELF_DEACTIVATION",
                "Sie können Ihr eigenes Administrationskonto nicht deaktivieren."
            );
        }

        existing.setActive(!existing.isActive());
        return mapper.toUserDto(userRepository.save(existing));
    }

    private void requireAdmin(UserPrincipal principal) {
        if (principal.getRole() != Role.ADMIN) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "Fehlende Berechtigung: Diese Aktion ist Administrator:innen vorbehalten."
            );
        }
    }
}
