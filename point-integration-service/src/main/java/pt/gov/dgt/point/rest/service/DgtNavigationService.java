package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.dto.DgtNavItem;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fetches, translates and caches the DGT website navigation tree.
 * <p>
 * Two distinct URLs are configured:
 * <ul>
 *   <li>{@code dgt.home-url} — the page that is scraped to obtain the menu structure (e.g. the Contacts page, which exposes the full nav).</li>
 *   <li>{@code dgt.menu-base-url} — the site root prepended to relative menu hrefs so that links resolve to the correct destination
 *       instead of being appended to the scrape page path.</li>
 * </ul>
 * Portuguese items are obtained by scraping {@code dgt.home-url}. Non-Portuguese locales are produced by passing the scraped titles through
 * {@link TranslationPort} and are stored under their own cache key so that the translation API is called at most once per cache cycle per language.
 * <p>
 * Cache strategy (two layers, per language):
 * <ol>
 *   <li><b>Redis</b> – key {@code dgt::navigation::{lang}}, TTL configured via {@code dgt.navigation.cache-ttl-hours}
 *       (default as defined in application configuration; falls back to 48 hours if not set).</li>
 *   <li><b>In-memory</b> – {@link ConcurrentHashMap} keyed by language code.
 *       Acts as fallback when Redis is absent or unreachable.</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DgtNavigationService {

  private static final String CACHE_KEY_PREFIX = "dgt::navigation::";
  private static final String LANG_PT = "pt";
  private static final int CONNECT_TIMEOUT_MS = 10_000;

  @Value("${dgt.navigation.cache-ttl-hours:48}")
  private long cacheTtlHours;

  @Value("${dgt.home-url}")
  private String dgtHomeUrl;

  /**
   * Site root prepended to relative menu hrefs. Kept separate from {@link #dgtHomeUrl} because the scrape page
   * (e.g. {@code /Contactos}) carries a path segment that would otherwise corrupt resolved menu links.
   */
  @Value("${dgt.menu-base-url}")
  private String dgtMenuBaseUrl;

  @Value("#{'${dgt.supported-languages:pt,en}'.split(',')}")
  private List<String> supportedLanguages;

  /**
   * Top-level DGT menu item titles to hide from the portal header. Comma-separated, case-insensitive. Configurable via
   * {@code DGT_NAV_EXCLUDED_TITLES}.
   */
  @Value("#{'${dgt.navigation.excluded-titles:}'.split(',')}")
  private List<String> excludedTitles;

  private final TranslationPort translationPort;
  private final Optional<StringRedisTemplate> redisTemplate;
  private final ObjectMapper objectMapper;

  /**
   * Per-language in-memory fallback cache.
   */
  private final ConcurrentHashMap<String, List<DgtNavItem>> inMemoryCache = new ConcurrentHashMap<>();

  // ── Public API ────────────────────────────────────────────────────────────

  /**
   * Returns the full, unfiltered Portuguese navigation tree (admin use).
   */
  public List<DgtNavItem> getUnfilteredNavigation() {
    List<DgtNavItem> cached = inMemoryCache.getOrDefault(LANG_PT, List.of());
    return cached.isEmpty() ? buildAndCache(LANG_PT) : cached;
  }

  /**
   * Returns the navigation tree for the given language with exclusions applied.
   * <p>
   * Cache lookup order: Redis → in-memory → scrape (pt) + translate (other langs). Never throws; falls back to Portuguese on any translation
   * failure.
   *
   * @param lang BCP-47 base code, e.g. {@code "pt"}, {@code "en"}
   */
  public List<DgtNavItem> getNavigation(String lang) {
    String normLang = normalizeLang(lang);

    // 1. Try Redis
    if (redisTemplate.isPresent()) {
      try {
        String cached = redisTemplate.get().opsForValue().get(cacheKey(normLang));
        if (cached != null) {
          List<DgtNavItem> items = objectMapper.readValue(cached, new TypeReference<>() {
          });
          inMemoryCache.put(normLang, items);
          return applyExclusions(items);
        }
      } catch (Exception e) {
        log.warn("DGT nav: Redis read failed (lang={}) — {}", normLang, e.getMessage());
      }
    }

    // 2. In-memory fallback
    List<DgtNavItem> fromMem = inMemoryCache.getOrDefault(normLang, List.of());
      if (!fromMem.isEmpty()) {
          return applyExclusions(fromMem);
      }

    // 3. Build from scratch (scrape + optionally translate)
    return applyExclusions(buildAndCache(normLang));
  }

  // ── Exclusion filter ──────────────────────────────────────────────────────

  /**
   * Removes top-level items whose title matches any entry in {@code dgt.navigation.excluded-titles}.
   */
  List<DgtNavItem> applyExclusions(List<DgtNavItem> items) {
    List<String> active = excludedTitles.stream().map(String::strip).filter(s -> !s.isBlank()).toList();
      if (active.isEmpty()) {
          return items;
      }
    return items.stream()
        .filter(item -> active.stream()
            .noneMatch(ex -> ex.equalsIgnoreCase(item.title())))
        .toList();
  }

  /**
   * Forces a fresh scrape of PT items and re-translates all other supported languages that have been previously cached (i.e. were requested at least
   * once). Called by the scheduler every 6 h.
   */
  public List<DgtNavItem> refresh() {
    List<DgtNavItem> ptItems = buildAndCache(LANG_PT);
    for (String lang : supportedLanguages) {
        if (LANG_PT.equalsIgnoreCase(lang.trim())) {
            continue;
        }
      String normLang = lang.trim().toLowerCase();
      // Only refresh a language that callers have already requested
      boolean wasCached = inMemoryCache.containsKey(normLang)
          || hasCachedInRedis(normLang);
      if (wasCached) {
        translateAndCache(ptItems, normLang);
      }
    }
    return ptItems;
  }

  // ── Internal ──────────────────────────────────────────────────────────────

  @PostConstruct
  void warmCache() {
    log.info("DGT nav: warming PT navigation cache on startup");
    try {
      buildAndCache(LANG_PT);
    } catch (Exception e) {
      log.warn("DGT nav: startup warm-up failed — {}", e.getMessage());
    }
  }

  /**
   * Builds and caches navigation for {@code lang}. For Portuguese, scrapes the DGT site. For other languages, loads PT items first then translates.
   */
  private List<DgtNavItem> buildAndCache(String lang) {
    if (LANG_PT.equalsIgnoreCase(lang)) {
      return scrapeAndCache();
    }
    List<DgtNavItem> ptItems = inMemoryCache.getOrDefault(LANG_PT, List.of());
      if (ptItems.isEmpty()) {
          ptItems = scrapeAndCache();
      }
    return translateAndCache(ptItems, lang);
  }

  private List<DgtNavItem> scrapeAndCache() {
    try {
      List<DgtNavItem> items = scrape();
      if (!items.isEmpty()) {
        inMemoryCache.put(LANG_PT, items);
        writeToRedis(items, cacheKey(LANG_PT));
      }
      return items.isEmpty() ? inMemoryCache.getOrDefault(LANG_PT, List.of()) : items;
    } catch (Exception e) {
      log.warn("DGT nav: scrape failed — {} — returning last known value", e.getMessage());
      return inMemoryCache.getOrDefault(LANG_PT, List.of());
    }
  }

  private List<DgtNavItem> translateAndCache(List<DgtNavItem> ptItems, String targetLang) {
    try {
      List<DgtNavItem> translated = translateItems(ptItems, targetLang);
      inMemoryCache.put(targetLang, translated);
      writeToRedis(translated, cacheKey(targetLang));
      return translated;
    } catch (Exception e) {
      log.warn("DGT nav: translation to {} failed — caching PT fallback with short TTL — {}", targetLang, e.getMessage());
      // Cache the PT fallback under the target-lang key with a short TTL so that:
      // 1. Subsequent requests get a fast cache hit instead of retrying the translation API.
      // 2. The short TTL ensures a fresh translation attempt happens soon (30 min).
      writeToRedis(ptItems, cacheKey(targetLang), Duration.ofMinutes(30));
      inMemoryCache.put(targetLang, ptItems);
      return ptItems;
    }
  }

  /**
   * Translates all titles in the nav tree in a single batch API call, preserving the two-level structure and all URL values unchanged.
   */
  private List<DgtNavItem> translateItems(List<DgtNavItem> items, String targetLang) {
    // Collect all titles in depth-first order (roots first, then their children)
    List<String> allTitles = new ArrayList<>();
    for (DgtNavItem item : items) {
      allTitles.add(item.title());
      for (DgtNavItem child : item.children()) {
        allTitles.add(child.title());
      }
    }

    List<String> translated = translationPort.translateBatch(allTitles, targetLang);

    // Reconstruct tree with translated titles; URLs are never modified
    int idx = 0;
    List<DgtNavItem> result = new ArrayList<>(items.size());
    for (DgtNavItem item : items) {
      String rootTitle = idx < translated.size() ? translated.get(idx++) : item.title();
      List<DgtNavItem> children = new ArrayList<>(item.children().size());
      for (DgtNavItem child : item.children()) {
        String childTitle = idx < translated.size() ? translated.get(idx++) : child.title();
        children.add(DgtNavItem.leaf(childTitle, child.url()));
      }
      result.add(new DgtNavItem(rootTitle, item.url(), children));
    }
    log.info("DGT nav: translated {} items (+ children) to {}", result.size(), targetLang);
    return result;
  }

  private List<DgtNavItem> scrape() throws Exception {
    log.debug("DGT nav: fetching {}", dgtHomeUrl);
    Document doc = Jsoup.connect(dgtHomeUrl)
        .userAgent("Mozilla/5.0 (compatible; PoInT-nav-scraper/1.0)")
        .timeout(CONNECT_TIMEOUT_MS)
        .get();

    // Find the primary navigation — look for a <nav> containing a top-level <ul>
    // whose items link to /dgt, /atividades, etc.
    Element nav = doc.selectFirst("nav");
    if (nav == null) {
      log.warn("DGT nav: no <nav> element found in response");
      return List.of();
    }

    // Top-level <li> elements — immediate children of the first <ul> inside the nav
    Element topUl = nav.selectFirst("ul");
      if (topUl == null) {
          return List.of();
      }

    List<DgtNavItem> roots = new ArrayList<>();
    for (Element li : topUl.children()) {
        if (!"li".equalsIgnoreCase(li.tagName())) {
            continue;
        }

      Element anchor = li.selectFirst("> a");
        if (anchor == null) {
            continue;
        }

      String title = anchor.text().trim();
      String url = absoluteUrl(anchor.attr("href"));
        if (title.isBlank()) {
            continue;
        }

      // Collect tier-2 children from a nested <ul>
      List<DgtNavItem> children = new ArrayList<>();
      Element childUl = li.selectFirst("> ul");
      if (childUl != null) {
        for (Element childLi : childUl.children()) {
            if (!"li".equalsIgnoreCase(childLi.tagName())) {
                continue;
            }
          Element childAnchor = childLi.selectFirst("> a");
            if (childAnchor == null) {
                continue;
            }
          String childTitle = childAnchor.text().trim();
          String childUrl = absoluteUrl(childAnchor.attr("href"));
          if (!childTitle.isBlank()) {
            children.add(DgtNavItem.leaf(childTitle, childUrl));
          }
        }
      }
      roots.add(new DgtNavItem(title, url, children));
    }

    log.info("DGT nav: scraped {} top-level items", roots.size());
    return roots;
  }

  String absoluteUrl(String href) {
      if (href == null || href.isBlank() || href.startsWith("#")) {
          return dgtMenuBaseUrl;
      }
      if (href.startsWith("http")) {
          return href;
      }
    return dgtMenuBaseUrl + (href.startsWith("/") ? href : "/" + href);
  }

  private void writeToRedis(List<DgtNavItem> items, String key) {
    writeToRedis(items, key, Duration.ofHours(cacheTtlHours));
  }

  private void writeToRedis(List<DgtNavItem> items, String key, Duration ttl) {
      if (redisTemplate.isEmpty()) {
          return;
      }
    try {
      String json = objectMapper.writeValueAsString(items);
      redisTemplate.get().opsForValue().set(key, json, ttl);
      log.debug("DGT nav: wrote {} items to Redis key '{}' (TTL {})", items.size(), key, ttl);
    } catch (Exception e) {
      log.warn("DGT nav: Redis write failed (key={}) — {}", key, e.getMessage());
    }
  }

  private boolean hasCachedInRedis(String lang) {
      if (redisTemplate.isEmpty()) {
          return false;
      }
    try {
      return Boolean.TRUE.equals(redisTemplate.get().hasKey(cacheKey(lang)));
    } catch (Exception e) {
      return false;
    }
  }

  /**
   * Returns the Redis key for the given language, e.g. {@code "dgt::navigation::en"}.
   */
  private String cacheKey(String lang) {
    return CACHE_KEY_PREFIX + lang;
  }

  /**
   * Normalises a raw locale string to a supported BCP-47 base code. Examples: {@code "en-US"} → {@code "en"}, {@code "pt-PT"} → {@code "pt"},
   * {@code null} → {@code "pt"}. Falls back to {@code "pt"} for any unsupported language.
   */
  private String normalizeLang(String lang) {
      if (lang == null || lang.isBlank()) {
          return LANG_PT;
      }
    String base = lang.split("[-_]")[0].toLowerCase();
    return supportedLanguages.stream()
        .map(String::trim)
        .anyMatch(base::equals) ? base : LANG_PT;
  }
}

