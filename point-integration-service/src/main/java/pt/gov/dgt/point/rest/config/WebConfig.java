package pt.gov.dgt.point.rest.config;

import lombok.RequiredArgsConstructor;
import org.apache.hc.client5.http.classic.HttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.client5.http.io.HttpClientConnectionManager;
import org.apache.hc.client5.http.ssl.SSLConnectionSocketFactory;
import org.apache.hc.core5.ssl.SSLContextBuilder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor;
import pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor;

import javax.net.ssl.SSLContext;

/**
 * Web configuration for CORS support, RestTemplate bean, and interceptors.
 * Allows the point-data-viz frontend and backoffice to communicate with this REST API.
 */
@Configuration
@EnableAsync
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private static final Logger logger = LoggerFactory.getLogger(WebConfig.class);
    public static final String[] ALLOWED_METHODS = {"GET", "POST", "PUT", "DELETE", "OPTIONS"};
    public static final String PATH_PATTERN = "/api/**";

    private final ApiMetricsInterceptor apiMetricsInterceptor;
    private final SecurityMetricsInterceptor securityMetricsInterceptor;

    @Value("${cors.allowed-origins}")
    private String[] allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping(PATH_PATTERN)
            .allowedOrigins(allowedOrigins)
            .allowedMethods(ALLOWED_METHODS)
                .allowedHeaders("*")
                .exposedHeaders("Authorization")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // API metrics interceptor
        registry.addInterceptor(apiMetricsInterceptor)
                .addPathPatterns(PATH_PATTERN);

        // Security metrics interceptor (monitors failed logins, suspicious IPs, errors)
        registry.addInterceptor(securityMetricsInterceptor)
                .addPathPatterns(PATH_PATTERN);
    }

    @Bean
    public RestTemplate restTemplate() {
        try {
            // Create SSL context that trusts all certificates
            SSLContext sslContext = SSLContextBuilder
                    .create()
                    .loadTrustMaterial((chain, authType) -> true) // Trust all certificates
                    .build();

            // Create SSL connection socket factory
            SSLConnectionSocketFactory sslSocketFactory = new SSLConnectionSocketFactory(
                    sslContext,
                    (hostname, session) -> true // Accept all hostnames
            );

            // Create connection manager with SSL support
            HttpClientConnectionManager connectionManager = PoolingHttpClientConnectionManagerBuilder
                    .create()
                    .setSSLSocketFactory(sslSocketFactory)
                    .build();

            // Create HTTP client with custom SSL configuration
            // Disable automatic cookie management so that manually-set Cookie headers
            // (e.g. CSRF double-submit cookies for SAS Viya) pass through untouched.
            // Apache HC5's RequestAddCookies interceptor would otherwise overwrite
            // or conflict with explicit Cookie headers set via Spring's HttpHeaders.
            HttpClient httpClient = HttpClients.custom()
                    .setConnectionManager(connectionManager)
                    .disableCookieManagement()
                    .build();

            // Create request factory with custom HTTP client
            HttpComponentsClientHttpRequestFactory requestFactory =
                    new HttpComponentsClientHttpRequestFactory(httpClient);
            requestFactory.setConnectTimeout(5000);
            requestFactory.setConnectionRequestTimeout(5000);
            // Allow up to 150 s for slow upstream responses (e.g. Ollama LLM on /ask).
            // This is intentionally shorter than nginx's proxy_read_timeout (180 s)
            // so Spring fails cleanly before nginx drops the connection.
            requestFactory.setReadTimeout(150_000);

            RestTemplate restTemplate = new RestTemplate(requestFactory);

            // Configure message converters to handle UTF-8 encoding properly
            restTemplate.getMessageConverters().stream()
                .filter(converter -> converter instanceof org.springframework.http.converter.StringHttpMessageConverter)
                .forEach(converter -> {
                    ((org.springframework.http.converter.StringHttpMessageConverter) converter)
                        .setDefaultCharset(java.nio.charset.StandardCharsets.UTF_8);
                });

            logger.info("RestTemplate configured with SSL trust-all certificate validation and UTF-8 encoding");
            return restTemplate;

        } catch (Exception e) {
            logger.error("Failed to configure RestTemplate with SSL support, using default configuration", e);
            return new RestTemplate();
        }
    }
}

