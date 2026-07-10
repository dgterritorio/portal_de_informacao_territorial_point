# Autenticação.Gov Keycloak Identity Provider

Custom Keycloak Identity Provider SPI for integrating with Autenticação.Gov OAuth2 implicit flow.

## Overview

This custom provider enables Keycloak to authenticate users via Autenticação.Gov (Portuguese government authentication service) using the OAuth2 implicit flow (`response_type=token`), which is not supported by Keycloak's built-in OIDC provider.

## Why a Custom Provider?

Autenticação.Gov's OAuth2 implementation:
- Uses **implicit flow** with `response_type=token`
- Returns the `access_token` directly in the URL fragment
- Does **not** support the authorization code flow (`response_type=code`)
- Does **not** provide a token endpoint for exchanging authorization codes

Keycloak's built-in OIDC provider:
- Expects authorization code flow with `response_type=code`
- Requires a token endpoint to exchange codes for tokens
- Cannot handle tokens returned in URL fragments

## Features

- ✅ OAuth2 implicit flow support (`response_type=token`)
- ✅ JavaScript-based token extraction from URL fragment
- ✅ UserInfo endpoint integration
- ✅ Custom attribute mapping (NIF, Nome Completo, etc.)
- ✅ Configurable via Keycloak Admin Console
- ✅ Support for both preprod and production environments

## Building

```bash
cd point-infra/keycloak/autenticacao-gov-provider
mvn clean package
```

This will create `target/autenticacao-gov-provider.jar`.

## Installation

### Option 1: Docker Volume Mount (Development)

Add to your `docker-compose.services.yml`:

```yaml
keycloak:
  volumes:
    - ./point-infra/keycloak/autenticacao-gov-provider/target/autenticacao-gov-provider.jar:/opt/keycloak/providers/autenticacao-gov-provider.jar:ro
```

Then restart Keycloak:

```bash
docker compose -f docker-compose.services.yml restart keycloak
```

### Option 2: Copy to Keycloak Container

```bash
# Build the JAR
mvn clean package

# Copy to running Keycloak container
docker cp target/autenticacao-gov-provider.jar point-keycloak:/opt/keycloak/providers/

# Restart Keycloak
docker compose -f docker-compose.services.yml restart keycloak
```

### Option 3: Custom Keycloak Docker Image

Create a custom Dockerfile:

```dockerfile
FROM quay.io/keycloak/keycloak:26.0.7

COPY target/autenticacao-gov-provider.jar /opt/keycloak/providers/
```

## Configuration

1. **Access Keycloak Admin Console**: https://localhost/auth/admin
2. **Select Realm**: Choose `point-backoffice` (or your target realm)
3. **Add Identity Provider**:
   - Navigate to: **Identity Providers** → **Add provider**
   - Select: **Autenticação.Gov**

4. **Configure Settings**:

   | Field | Value (Preprod) | Value (Production) |
   |-------|----------------|-------------------|
   | Authorization URL | `https://preprod.autenticacao.gov.pt/oauth/authorize` | `https://www.autenticacao.gov.pt/oauth/authorize` |
   | UserInfo URL | `https://preprod.autenticacao.gov.pt/oauth/userinfo` | `https://www.autenticacao.gov.pt/oauth/userinfo` |
   | Logout URL | `https://preprod.autenticacao.gov.pt/oauth/logout` | `https://www.autenticacao.gov.pt/oauth/logout` |
   | Client ID | `[YOUR_CLIENT_ID]` | `[YOUR_CLIENT_ID]` |
   | Client Secret | `[YOUR_CLIENT_SECRET]` | `[YOUR_CLIENT_SECRET]` |
   | Default Scopes | `openid profile http://interop.gov.pt/MDC/Cidadao/NIC` | Same |

5. **Advanced Settings**:
   - **Store Tokens**: ON
   - **Trust Email**: ON
   - **First Login Flow**: `first broker login`
   - **Sync Mode**: IMPORT

## Attribute Mapping

The provider automatically extracts the following attributes:

| Attribute | Claim | Keycloak User Attribute |
|-----------|-------|------------------------|
| Username | `sub` | `username` |
| Email | `email` | `email` |
| First Name | `given_name` | `firstName` |
| Last Name | `family_name` | `lastName` |
| Full Name | `name` | - |
| NIF | `http://interop.gov.pt/MDC/Cidadao/NIC` | `nif` |
| Nome Completo | `http://interop.gov.pt/MDC/Cidadao/NomeCompleto` | `nomeCompleto` |

## Testing

1. Navigate to your application (e.g., `https://localhost:3001`)
2. Click "Login"
3. Select "Autenticação.Gov"
4. Authenticate using:
   - **Cartão de Cidadão** (with card reader)
   - **Chave Móvel Digital** (mobile phone + PIN)
5. Verify user is created in Keycloak with correct attributes

## Troubleshooting

### Provider not appearing in dropdown

Check Keycloak logs:
```bash
docker compose -f docker-compose.services.yml logs keycloak | grep -i autenticacao
```

Verify JAR is in providers directory:
```bash
docker exec point-keycloak ls -la /opt/keycloak/providers/
```

### Authentication fails

Enable debug logging in Keycloak:
```bash
docker exec point-keycloak /opt/keycloak/bin/kc.sh start-dev --log-level=DEBUG
```

Check for errors in the logs related to `AutenticacaoGovIdentityProvider`.

## Development

### Project Structure

```
autenticacao-gov-provider/
├── pom.xml
├── README.md
└── src/main/
    ├── java/pt/gov/dgt/point/keycloak/broker/autenticacaogov/
    │   ├── AutenticacaoGovIdentityProvider.java
    │   ├── AutenticacaoGovIdentityProviderConfig.java
    │   ├── AutenticacaoGovIdentityProviderFactory.java
    │   └── AutenticacaoGovEndpoint.java
    └── resources/META-INF/services/
        └── org.keycloak.broker.provider.IdentityProviderFactory
```

### Key Classes

- **AutenticacaoGovIdentityProvider**: Main provider implementation
- **AutenticacaoGovIdentityProviderConfig**: Configuration model
- **AutenticacaoGovIdentityProviderFactory**: SPI factory
- **AutenticacaoGovEndpoint**: Callback endpoint handler

## References

- [Autenticação.Gov Documentation](https://github.com/amagovpt/doc-AUTENTICACAO)
- [Keycloak SPI Documentation](https://www.keycloak.org/docs/latest/server_development/)
- [OAuth2 Implicit Flow](https://datatracker.ietf.org/doc/html/rfc6749#section-4.2)

