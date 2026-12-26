package de.nkotech.nkonto.security;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Identity provider settings. Validated so that the application refuses to start
 * without them: a blank client ID would otherwise disable the audience check.
 */
@Data
@Validated
@ConfigurationProperties(prefix = "nkonto.auth")
public class AuthProperties {

    @NotBlank(message = "must be set (AUTH_ISSUER_URI)")
    private String issuerUri;

    @NotBlank(message = "must be set (AUTH_CLIENT_ID)")
    private String clientId;
}
