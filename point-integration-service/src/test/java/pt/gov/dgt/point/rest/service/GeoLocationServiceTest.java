package pt.gov.dgt.point.rest.service;

import com.maxmind.geoip2.DatabaseReader;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit tests for {@link GeoLocationService}.
 *
 * Note: The MaxMind DatabaseReader is hard to mock without a real .mmdb file,
 * so we focus on testing the service's configuration logic, private IP detection,
 * and disabled-state behavior using ReflectionTestUtils and a Mockito mock.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("GeoLocationService Tests")
class GeoLocationServiceTest {

    @Mock
    private DatabaseReader mockReader;

    private GeoLocationService geoLocationService;

    @BeforeEach
    void setUp() {
        geoLocationService = new GeoLocationService();
    }

    @Nested
    @DisplayName("isEnabled")
    class IsEnabledTests {

        @Test
        @DisplayName("Should return false when geolocation is disabled")
        void shouldReturnFalseWhenDisabled() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", false);

            // When
            boolean result = geoLocationService.isEnabled();

            // Then
            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("Should return false when enabled but reader is null")
        void shouldReturnFalseWhenReaderIsNull() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", null);

            // When
            boolean result = geoLocationService.isEnabled();

            // Then
            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("Should return true when enabled and reader is set")
        void shouldReturnTrueWhenEnabledAndReaderSet() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            boolean result = geoLocationService.isEnabled();

            // Then
            assertThat(result).isTrue();
        }
    }

    @Nested
    @DisplayName("getLocation")
    class GetLocationTests {

        @Test
        @DisplayName("Should return null when service is disabled")
        void shouldReturnNullWhenDisabled() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", false);

            // When
            var result = geoLocationService.getLocation("8.8.8.8");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null when reader is null")
        void shouldReturnNullWhenReaderIsNull() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", null);

            // When
            var result = geoLocationService.getLocation("8.8.8.8");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for null IP address")
        void shouldReturnNullForNullIpAddress() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation(null);

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for empty IP address")
        void shouldReturnNullForEmptyIpAddress() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for localhost IP")
        void shouldReturnNullForLocalhostIp() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("localhost");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for 127.0.0.1 loopback")
        void shouldReturnNullForLoopback() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("127.0.0.1");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for IPv6 loopback")
        void shouldReturnNullForIpv6Loopback() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("::1");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for 10.x private IP")
        void shouldReturnNullForPrivateIp10() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("10.0.0.1");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for 192.168.x private IP")
        void shouldReturnNullForPrivateIp192() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("192.168.1.1");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for 172.16.x private IP")
        void shouldReturnNullForPrivateIp172() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("172.16.0.1");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for 172.31.x private IP")
        void shouldReturnNullForPrivateIp172High() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("172.31.255.255");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("Should return null for 0:0:0:0:0:0:0:1 IPv6 loopback")
        void shouldReturnNullForExpandedIpv6Loopback() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "reader", mockReader);

            // When
            var result = geoLocationService.getLocation("0:0:0:0:0:0:0:1");

            // Then
            assertThat(result).isNull();
        }
    }

    @Nested
    @DisplayName("init")
    class InitTests {

        @Test
        @DisplayName("Should not load database when geolocation is disabled")
        void shouldNotLoadDatabaseWhenDisabled() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", false);

            // When
            geoLocationService.init();

            // Then - enabled should remain false
            assertThat(geoLocationService.isEnabled()).isFalse();
        }

        @Test
        @DisplayName("Should disable geolocation when database file not found")
        void shouldDisableWhenDatabaseNotFound() {
            // Given
            ReflectionTestUtils.setField(geoLocationService, "enabled", true);
            ReflectionTestUtils.setField(geoLocationService, "databasePath", "/nonexistent/path/GeoLite2-City.mmdb");

            // When
            geoLocationService.init();

            // Then - should be disabled because file doesn't exist
            assertThat(geoLocationService.isEnabled()).isFalse();
        }
    }
}