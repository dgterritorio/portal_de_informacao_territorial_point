package pt.gov.dgt.point.rest.config;

import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.jsontype.BasicPolymorphicTypeValidator;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

/**
 * Redis cache configuration
 */
@Configuration
@EnableCaching
public class RedisCacheConfig {

  /**
   * Configure in-memory cache manager for local development Used when spring.cache.type=simple (default for local profile)
   */
  @Bean("cacheManager")
  @ConditionalOnProperty(value = "spring.cache.type", havingValue = "simple", matchIfMissing = true)
  public CacheManager simpleCacheManager() {
    return new ConcurrentMapCacheManager(
        "snigSuggest",
        "snigVocabularies",
        "snigSearch",
        "snigCategories",
        "ogcProxy",
        "ootu-indicators",
        "ootu-years",
        "ootu-locations",
        "ootu-aggregate",
        "ootu-info",
        "ootu-ai",
        "cms-content",
        "mapaPointPool"
    );
  }

  /**
   * Configure Redis cache manager with JSON serialization Cache entries expire after 1 hour Only enabled when spring.cache.type=redis
   */
  @Bean("cacheManager")
  @ConditionalOnProperty(value = "spring.cache.type", havingValue = "redis")
  public CacheManager redisCacheManager(RedisConnectionFactory connectionFactory) {
    // Configure ObjectMapper for JSON serialization with type information
    ObjectMapper objectMapper = new ObjectMapper();
    objectMapper.activateDefaultTyping(
        BasicPolymorphicTypeValidator.builder()
            .allowIfBaseType(Object.class)
            .build(),
        ObjectMapper.DefaultTyping.NON_FINAL,
        JsonTypeInfo.As.PROPERTY
    );

    // Create JSON serializer
    GenericJackson2JsonRedisSerializer jsonSerializer =
        new GenericJackson2JsonRedisSerializer(objectMapper);

    // Configure Redis cache with TTL and serialization
    RedisCacheConfiguration cacheConfig = RedisCacheConfiguration.defaultCacheConfig()
        .entryTtl(Duration.ofHours(1)) // Cache for 1 hour
        .serializeKeysWith(
            RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer())
        )
        .serializeValuesWith(
            RedisSerializationContext.SerializationPair.fromSerializer(jsonSerializer)
        )
        .disableCachingNullValues(); // Don't cache null values

    // Per-cache serializer for ootu-* caches.
    //
    // The ootu-* caches store typed Java records (OotuIndicatorsResponse, etc.).
    // Java records are implicitly `final`, so Jackson's NON_FINAL defaulting does NOT
    // embed @class metadata for them; deserialization would return a LinkedHashMap and
    // Spring's cache aspect would fail with a ClassCastException.
    //
    // Using DefaultTyping.EVERYTHING ensures @class is embedded for every serialized
    // value — including final/record types — so round-trip deserialization is lossless.
    // The scope is contained to the ootu-* caches only; all other caches continue to
    // use the NON_FINAL serializer configured above.
    ObjectMapper ootuObjectMapper = new ObjectMapper();
    ootuObjectMapper.activateDefaultTyping(
        BasicPolymorphicTypeValidator.builder()
            .allowIfBaseType(Object.class)
            .build(),
        ObjectMapper.DefaultTyping.EVERYTHING,
        JsonTypeInfo.As.PROPERTY
    );
    GenericJackson2JsonRedisSerializer ootuSerializer =
        new GenericJackson2JsonRedisSerializer(ootuObjectMapper);

    RedisCacheConfiguration ootuCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
        .entryTtl(Duration.ofHours(1))
        .serializeKeysWith(
            RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer())
        )
        .serializeValuesWith(
            RedisSerializationContext.SerializationPair.fromSerializer(ootuSerializer)
        )
        .disableCachingNullValues();

    // MAPA point pool cache — 7-hour TTL (exceeds 6h warmup schedule to prevent cache gaps)
    // Uses ootuSerializer (EVERYTHING typing) because MapaPointItem is a record with double[] bbox
    RedisCacheConfiguration mapaPointPoolCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
        .entryTtl(Duration.ofHours(7))
        .serializeKeysWith(
            RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer())
        )
        .serializeValuesWith(
            RedisSerializationContext.SerializationPair.fromSerializer(ootuSerializer)
        )
        .disableCachingNullValues();

    // SNIG category facets change infrequently — cache for 6 hours instead of the default 1 hour
    RedisCacheConfiguration snigCategoriesCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
        .entryTtl(Duration.ofHours(6))
        .serializeKeysWith(
            RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer())
        )
        .serializeValuesWith(
            RedisSerializationContext.SerializationPair.fromSerializer(jsonSerializer)
        )
        .disableCachingNullValues();

    Map<String, RedisCacheConfiguration> cacheConfigs = new HashMap<>();
    cacheConfigs.put("ootu-indicators", ootuCacheConfig);
    cacheConfigs.put("ootu-years",      ootuCacheConfig);
    cacheConfigs.put("ootu-locations",  ootuCacheConfig);
    cacheConfigs.put("ootu-aggregate",  ootuCacheConfig);
    cacheConfigs.put("ootu-info",       ootuCacheConfig);
    cacheConfigs.put("ootu-ai",         ootuCacheConfig);
    cacheConfigs.put("mapaPointPool", mapaPointPoolCacheConfig);
    cacheConfigs.put("snigCategories",  snigCategoriesCacheConfig);

    // Build and return cache manager
    return RedisCacheManager.builder(connectionFactory)
        .cacheDefaults(cacheConfig)
        .withInitialCacheConfigurations(cacheConfigs)
        .transactionAware()
        .build();
  }

}

