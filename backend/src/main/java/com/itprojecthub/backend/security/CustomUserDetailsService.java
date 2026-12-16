package com.itprojecthub.backend.security;

import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        AppUser user = userRepository.findByEmailOrUsernameIgnoreCase(identifier.trim())
            .orElseThrow(() -> new UsernameNotFoundException("Benutzerkonto nicht gefunden."));
        return new UserPrincipal(user);
    }

    @Transactional(readOnly = true)
    public UserPrincipal loadUserById(String userId) {
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new UsernameNotFoundException("Benutzerkonto nicht gefunden."));
        return new UserPrincipal(user);
    }
}
