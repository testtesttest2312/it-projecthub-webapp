package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.AuthSessionDto;
import com.itprojecthub.backend.dto.DemoLoginRequestDto;
import com.itprojecthub.backend.dto.LoginRequestDto;
import com.itprojecthub.backend.exception.ApiException;
import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Tenant;
import com.itprojecthub.backend.repository.TenantRepository;
import com.itprojecthub.backend.repository.UserRepository;
import com.itprojecthub.backend.security.JwtService;
import com.itprojecthub.backend.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final DtoMapper mapper;

    public AuthService(
        UserRepository userRepository,
        TenantRepository tenantRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        DtoMapper mapper
    ) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public AuthSessionDto login(LoginRequestDto request) {
        String identifier = request.identifier().trim();
        AppUser user = userRepository.findByEmailOrUsernameIgnoreCase(identifier)
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Ungültige Anmeldedaten. Bitte prüfen Sie E-Mail/Benutzername und Passwort."
            ));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Ungültige Anmeldedaten. Bitte prüfen Sie E-Mail/Benutzername und Passwort."
            );
        }

        if (!user.isActive()) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "ACCOUNT_DEACTIVATED",
                "Dieses Benutzerkonto ist deaktiviert. Bitte wenden Sie sich an Ihre Administration."
            );
        }

        return buildSession(user);
    }

    @Transactional(readOnly = true)
    public AuthSessionDto loginDemo(DemoLoginRequestDto request) {
        AppUser user = userRepository.findFirstByRoleAndActiveTrueOrderByCreatedAtAsc(request.role())
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "DEMO_USER_UNAVAILABLE",
                "Für diese Rolle ist aktuell kein aktives Demo-Konto verfügbar."
            ));
        return buildSession(user);
    }

    @Transactional(readOnly = true)
    public AuthSessionDto getCurrentSession(UserPrincipal principal) {
        AppUser user = userRepository.findById(principal.getId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "USER_NOT_FOUND",
                "Benutzerkonto nicht gefunden."
            ));
        if (!user.isActive()) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "ACCOUNT_DEACTIVATED",
                "Ihr Benutzerkonto wurde deaktiviert."
            );
        }
        return buildSession(user);
    }

    public AuthSessionDto buildSession(AppUser user) {
        Tenant tenant = tenantRepository.findById(user.getTenantId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "TENANT_NOT_FOUND",
                "Mandant des Benutzerkontos nicht gefunden."
            ));
        String token = jwtService.generateToken(user);
        return new AuthSessionDto(token, mapper.toUserDto(user), mapper.toTenantDto(tenant));
    }
}
