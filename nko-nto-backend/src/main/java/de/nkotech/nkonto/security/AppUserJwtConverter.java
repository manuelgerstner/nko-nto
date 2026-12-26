package de.nkotech.nkonto.security;

import de.nkotech.nkonto.persistence.AppUserEntity;
import de.nkotech.nkonto.persistence.repository.AppUserRepository;
import de.nkotech.nkonto.security.models.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Turns a verified OIDC ID token into the application's authentication.
 * Only standard claims are read, and roles come from the database, so nothing
 * here depends on a particular identity provider.
 */
@Component
@RequiredArgsConstructor
public class AppUserJwtConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final AppUserRepository appUserRepository;
    private final SecurityProperties securityProperties;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        AuthUser user = new AuthUser();
        user.setUid(jwt.getSubject());
        user.setName(jwt.getClaimAsString("name"));
        user.setEmail(jwt.getClaimAsString("email"));
        // Some providers send this claim as a string
        user.setEmailVerified(Boolean.parseBoolean(jwt.getClaimAsString("email_verified")));

        return new UsernamePasswordAuthenticationToken(user, jwt, authorities(user));
    }

    private List<SimpleGrantedAuthority> authorities(AuthUser user) {
        String role = isSuperAdmin(user)
            ? "ADMIN"
            : appUserRepository.findByAuthUid(user.getUid()).map(AppUserEntity::getRole).orElse(null);

        if ("ADMIN".equals(role)) {
            return List.of(new SimpleGrantedAuthority("ROLE_ADMIN"), new SimpleGrantedAuthority("ROLE_USER"));
        }
        if ("USER".equals(role)) {
            return List.of(new SimpleGrantedAuthority("ROLE_USER"));
        }
        return List.of();
    }

    private boolean isSuperAdmin(AuthUser user) {
        return user.isEmailVerified()
            && user.getEmail() != null
            && securityProperties.getSuperAdmins().stream().anyMatch(user.getEmail()::equalsIgnoreCase);
    }
}
