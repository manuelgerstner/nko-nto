package de.nkotech.nkonto.controller;

import de.nkotech.nkonto.persistence.AppUserEntity;
import de.nkotech.nkonto.persistence.CompanyEntity;
import de.nkotech.nkonto.persistence.InvitationEntity;
import de.nkotech.nkonto.persistence.repository.AppUserRepository;
import de.nkotech.nkonto.persistence.repository.CompanyRepository;
import de.nkotech.nkonto.security.SecurityService;
import de.nkotech.nkonto.security.models.AuthUser;
import de.nkotech.nkonto.service.InvitationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final SecurityService securityService;
    private final CompanyRepository companyRepository;
    private final AppUserRepository appUserRepository;
    private final InvitationService invitationService;

    public record RegisterRequest(@NotBlank String name, @NotBlank String companyName) {}

    public record RegisterInviteRequest(@NotBlank String name, @NotBlank String inviteToken) {}

    public record ProfileResponse(String uid, String name, String email, boolean admin) {}

    /** The signed-in user's application profile, or 404 if they have not registered yet. */
    @GetMapping("/me")
    public ProfileResponse me(Authentication authentication) {
        AppUserEntity appUser = appUserRepository.findByAuthUid(securityService.currentUid())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not registered"));
        boolean admin = authentication.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        return new ProfileResponse(appUser.getAuthUid(), appUser.getName(), appUser.getEmail(), admin);
    }

    @Transactional
    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterRequest req) {
        AuthUser currentUser = securityService.currentUser();
        String uid = currentUser.getUid();

        if (appUserRepository.findByAuthUid(uid).isPresent()) {
            return ResponseEntity.ok(Map.of("message", "already registered"));
        }

        CompanyEntity company = new CompanyEntity();
        company.setName(req.companyName());
        companyRepository.save(company);

        AppUserEntity appUser = new AppUserEntity();
        appUser.setAuthUid(uid);
        appUser.setCompany(company);
        appUser.setName(req.name());
        appUser.setEmail(currentUser.getEmail());
        appUser.setRole("ADMIN");
        appUserRepository.save(appUser);

        return ResponseEntity.ok(Map.of(
            "companyId", company.getId(),
            "userId", uid
        ));
    }

    @Transactional
    @PostMapping("/register-invite")
    public ResponseEntity<Map<String, Object>> registerWithInvite(@Valid @RequestBody RegisterInviteRequest req) {
        AuthUser currentUser = securityService.currentUser();
        String uid = currentUser.getUid();

        if (appUserRepository.findByAuthUid(uid).isPresent()) {
            return ResponseEntity.ok(Map.of("message", "already registered"));
        }

        InvitationEntity invitation = invitationService.consume(req.inviteToken(), uid);

        AppUserEntity appUser = new AppUserEntity();
        appUser.setAuthUid(uid);
        appUser.setCompany(invitation.getCompany());
        appUser.setName(req.name());
        appUser.setEmail(currentUser.getEmail());
        appUser.setRole("USER");
        appUserRepository.save(appUser);

        return ResponseEntity.ok(Map.of(
            "companyId", invitation.getCompany().getId(),
            "userId", uid
        ));
    }
}
