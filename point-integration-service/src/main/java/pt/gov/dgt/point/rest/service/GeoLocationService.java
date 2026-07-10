package pt.gov.dgt.point.rest.service;

import com.maxmind.geoip2.DatabaseReader;
import com.maxmind.geoip2.exception.GeoIp2Exception;
import com.maxmind.geoip2.model.CityResponse;
import com.maxmind.geoip2.record.*;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.dto.GeoLocationDto;

import java.io.File;
import java.io.IOException;
import java.net.InetAddress;

/**
 * Service for IP-to-geolocation lookups using MaxMind GeoLite2 database.
 * Provides geographic information (country, region, city, coordinates) from IP addresses.
 */
@Service
@Slf4j
public class GeoLocationService {

    @Value("${geolocation.maxmind.database-path:/opt/geoip/GeoLite2-City.mmdb}")
    private String databasePath;

    @Value("${geolocation.enabled:true}")
    private boolean enabled;

    private DatabaseReader reader;

    /**
     * Initialize the MaxMind database reader on service startup.
     */
    @PostConstruct
    public void init() {
        if (!enabled) {
            log.info("Geolocation service is disabled");
            return;
        }

        try {
            File database = new File(databasePath);
            if (!database.exists()) {
                log.warn("GeoLite2 database not found at: {}. Geolocation will be disabled. " +
                        "Download from https://dev.maxmind.com/geoip/geolite2-free-geolocation-data", 
                        databasePath);
                enabled = false;
                return;
            }

            reader = new DatabaseReader.Builder(database).build();
            log.info("GeoLite2 database loaded successfully from: {}", databasePath);
        } catch (IOException e) {
            log.error("Failed to load GeoLite2 database: {}. Geolocation will be disabled.", e.getMessage());
            enabled = false;
        }
    }

    /**
     * Close the database reader on service shutdown.
     */
    @PreDestroy
    public void cleanup() {
        if (reader != null) {
            try {
                reader.close();
                log.info("GeoLite2 database reader closed");
            } catch (IOException e) {
                log.error("Error closing GeoLite2 database reader: {}", e.getMessage());
            }
        }
    }

    /**
     * Get geolocation information from an IP address.
     *
     * @param ipAddress the IP address to lookup
     * @return GeoLocationDto with location data, or null if lookup fails
     */
    public GeoLocationDto getLocation(String ipAddress) {
        if (!enabled || reader == null) {
            return null;
        }

        if (ipAddress == null || ipAddress.isEmpty()) {
            return null;
        }

        // Skip private/local IP addresses
        if (isPrivateOrLocalIp(ipAddress)) {
            log.debug("Skipping geolocation for private/local IP: {}", ipAddress);
            return null;
        }

        try {
            InetAddress inetAddress = InetAddress.getByName(ipAddress);
            CityResponse response = reader.city(inetAddress);

            return buildGeoLocationDto(response);
        } catch (IOException | GeoIp2Exception e) {
            log.debug("Failed to get geolocation for IP {}: {}", ipAddress, e.getMessage());
            return null;
        }
    }

    /**
     * Build GeoLocationDto from MaxMind CityResponse.
     */
    private GeoLocationDto buildGeoLocationDto(CityResponse response) {
        Country country = response.getCountry();
        Subdivision subdivision = response.getMostSpecificSubdivision();
        City city = response.getCity();
        Location location = response.getLocation();
        Postal postal = response.getPostal();

        return GeoLocationDto.builder()
                .country(country.getName())
                .countryCode(country.getIsoCode())
                .region(subdivision.getName())
                .city(city.getName())
                .latitude(location.getLatitude())
                .longitude(location.getLongitude())
                .postalCode(postal.getCode())
                .timeZone(location.getTimeZone())
                .build();
    }

    /**
     * Check if IP address is private or local (not geolocatable).
     */
    private boolean isPrivateOrLocalIp(String ipAddress) {
        if (ipAddress == null) {
            return true;
        }

        // Common local/private patterns
        return ipAddress.startsWith("127.") ||
               ipAddress.startsWith("10.") ||
               ipAddress.startsWith("192.168.") ||
               ipAddress.startsWith("172.16.") ||
               ipAddress.startsWith("172.17.") ||
               ipAddress.startsWith("172.18.") ||
               ipAddress.startsWith("172.19.") ||
               ipAddress.startsWith("172.2") ||
               ipAddress.startsWith("172.30.") ||
               ipAddress.startsWith("172.31.") ||
               ipAddress.equals("::1") ||
               ipAddress.equals("0:0:0:0:0:0:0:1") ||
               ipAddress.equals("localhost");
    }

    /**
     * Check if geolocation service is enabled and ready.
     */
    public boolean isEnabled() {
        return enabled && reader != null;
    }
}

