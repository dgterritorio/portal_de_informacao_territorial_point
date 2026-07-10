package pt.gov.dgt.point.rest.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import pt.gov.dgt.point.rest.dto.ErrorResponse;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(MockitoExtension.class)
@DisplayName("GlobalExceptionHandler Tests")
class GlobalExceptionHandlerTest {

    private GlobalExceptionHandler handler;

    @BeforeEach
    void setUp() {
        handler = new GlobalExceptionHandler();
    }

    @Nested
    @DisplayName("AccessDeniedException handling")
    class AccessDeniedTests {

        @Test
        @DisplayName("should return 403 Forbidden for AccessDeniedException")
        void shouldReturn403ForAccessDenied() {
            AccessDeniedException ex = new AccessDeniedException("Access is denied");

            ResponseEntity<ErrorResponse> response = handler.handleAccessDeniedException(ex);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getError()).isEqualTo("Forbidden");
            assertThat(response.getBody().getMessage()).isEqualTo("Access is denied");
        }
    }

    @Nested
    @DisplayName("AuthenticationException handling")
    class AuthenticationTests {

        @Test
        @DisplayName("should return 401 Unauthorized for AuthenticationException")
        void shouldReturn401ForAuthenticationFailure() {
            BadCredentialsException ex = new BadCredentialsException("Bad credentials");

            ResponseEntity<ErrorResponse> response = handler.handleAuthenticationException(ex);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getError()).isEqualTo("Unauthorized");
            assertThat(response.getBody().getMessage()).isEqualTo("Authentication is required");
        }
    }

    @Nested
    @DisplayName("IllegalArgumentException handling")
    class IllegalArgumentTests {

        @Test
        @DisplayName("should return 400 Bad Request for generic IllegalArgumentException")
        void shouldReturn400ForIllegalArgument() {
            IllegalArgumentException ex = new IllegalArgumentException("Invalid input");

            ResponseEntity<ErrorResponse> response = handler.handleIllegalArgumentException(ex);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getError()).isEqualTo("Bad Request");
            assertThat(response.getBody().getMessage()).isEqualTo("Invalid input");
        }

        @Test
        @DisplayName("should return 404 Not Found when message contains 'not found'")
        void shouldReturn404ForNotFound() {
            IllegalArgumentException ex = new IllegalArgumentException("Resource not found");

            ResponseEntity<ErrorResponse> response = handler.handleIllegalArgumentException(ex);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getError()).isEqualTo("Bad Request");
            assertThat(response.getBody().getMessage()).isEqualTo("Resource not found");
        }
    }

    @Nested
    @DisplayName("Generic Exception handling")
    class GenericExceptionTests {

        @Test
        @DisplayName("should return 500 Internal Server Error for unhandled exceptions")
        void shouldReturn500ForGenericException() {
            RuntimeException ex = new RuntimeException("Something broke");

            ResponseEntity<ErrorResponse> response = handler.handleGenericException(ex);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getError()).isEqualTo("Internal Server Error");
            assertThat(response.getBody().getMessage()).isEqualTo("An unexpected error occurred");
        }
    }
}
