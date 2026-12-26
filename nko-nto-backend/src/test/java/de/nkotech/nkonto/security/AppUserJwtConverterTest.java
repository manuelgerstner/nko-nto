package de.nkotech.nkonto.security;

import de.nkotech.nkonto.persistence.AppUserEntity;
import de.nkotech.nkonto.persistence.repository.AppUserRepository;
import de.nkotech.nkonto.security.models.AuthUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AppUserJwtConverterTest {

    private final AppUserRepository repository = mock(AppUserRepository.class);
    private final AppUserJwtConverter converter;

    AppUserJwtConverterTest() {
        SecurityProperties properties = new SecurityProperties();
        properties.setSuperAdmins(List.of("root@example.com"));
        converter = new AppUserJwtConverter(repository, properties);
    }

    @BeforeEach
    void noUserByDefault() {
        when(repository.findByAuthUid("sub-1")).thenReturn(Optional.empty());
    }

    @Test
    void mapsStandardClaims() {
        AuthUser user = (AuthUser) converter.convert(token("jane@example.com", true)).getPrincipal();

        assertThat(user.getUid()).isEqualTo("sub-1");
        assertThat(user.getEmail()).isEqualTo("jane@example.com");
        assertThat(user.isEmailVerified()).isTrue();
    }

    @Test
    void takesRolesFromDatabase() {
        assertThat(roles("jane@example.com", true)).isEmpty();

        givenRole("USER");
        assertThat(roles("jane@example.com", true)).containsExactly("ROLE_USER");

        givenRole("ADMIN");
        assertThat(roles("jane@example.com", true)).containsExactly("ROLE_ADMIN", "ROLE_USER");
    }

    @Test
    void superAdminRequiresVerifiedEmail() {
        givenRole("USER");

        assertThat(roles("Root@example.com", true)).contains("ROLE_ADMIN");
        assertThat(roles("root@example.com", false)).containsExactly("ROLE_USER");
    }

    private void givenRole(String role) {
        AppUserEntity entity = new AppUserEntity();
        entity.setRole(role);
        when(repository.findByAuthUid("sub-1")).thenReturn(Optional.of(entity));
    }

    private List<String> roles(String email, boolean verified) {
        return converter.convert(token(email, verified)).getAuthorities().stream()
            .map(GrantedAuthority::getAuthority).toList();
    }

    private Jwt token(String email, boolean verified) {
        return Jwt.withTokenValue("token").header("alg", "RS256")
            .subject("sub-1").claim("email", email).claim("email_verified", verified).build();
    }
}
