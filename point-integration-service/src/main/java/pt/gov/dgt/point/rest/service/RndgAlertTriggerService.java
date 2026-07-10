package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.entity.UserAlert;
import pt.gov.dgt.point.rest.entity.UserProfile;
import pt.gov.dgt.point.rest.repository.RndgCatalogEntryRepository;
import pt.gov.dgt.point.rest.repository.UserAlertRepository;
import pt.gov.dgt.point.rest.repository.UserProfileRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Matches newly changed RNDG catalog entries against user subscriptions
 * and triggers notifications via AlertNotificationService.
 */
@Service
@Slf4j
public class RndgAlertTriggerService {

    private final UserAlertRepository userAlertRepository;
    private final AlertNotificationService alertNotificationService;
    private final RndgCatalogEntryRepository catalogEntryRepository;
    private final UserProfileRepository userProfileRepository;
    private final RndgTemplateService rndgTemplateService;

    @Value("${frontend.base-url:https://localhost}")
    private String frontendBaseUrl;

    public RndgAlertTriggerService(UserAlertRepository userAlertRepository,
                                    AlertNotificationService alertNotificationService,
                                    RndgCatalogEntryRepository catalogEntryRepository,
                                    UserProfileRepository userProfileRepository,
                                    RndgTemplateService rndgTemplateService) {
        this.userAlertRepository = userAlertRepository;
        this.alertNotificationService = alertNotificationService;
        this.catalogEntryRepository = catalogEntryRepository;
        this.userProfileRepository = userProfileRepository;
        this.rndgTemplateService = rndgTemplateService;
    }

    // ── ISO 19115 topic category labels ──────────────────────────────────────

    private static final Map<String, String> TOPIC_LABELS_PT = Map.ofEntries(
        Map.entry("farming",                          "Agricultura"),
        Map.entry("biota",                            "Biota"),
        Map.entry("boundaries",                       "Limites"),
        Map.entry("climatologyMeteorologyAtmosphere", "Climatologia, Meteorologia e Atmosfera"),
        Map.entry("economy",                          "Economia"),
        Map.entry("elevation",                        "Altimetria"),
        Map.entry("environment",                      "Ambiente"),
        Map.entry("geoscientificInformation",         "Informação Geoscientífica"),
        Map.entry("health",                           "Saúde"),
        Map.entry("imageryBaseMapsEarthCover",        "Imagens / Mapas Base / Cobertura"),
        Map.entry("intelligenceMilitary",             "Defesa e Inteligência"),
        Map.entry("inlandWaters",                     "Águas Interiores"),
        Map.entry("location",                         "Localização"),
        Map.entry("oceans",                           "Oceanos"),
        Map.entry("planningCadastre",                 "Planeamento e Cadastro"),
        Map.entry("society",                          "Sociedade"),
        Map.entry("structure",                        "Construção e Estrutura"),
        Map.entry("transportation",                   "Transportes"),
        Map.entry("utilitiesCommunication",           "Utilidades e Comunicação")
    );

    private static final Map<String, String> TOPIC_LABELS_EN = Map.ofEntries(
        Map.entry("farming",                          "Farming"),
        Map.entry("biota",                            "Biota"),
        Map.entry("boundaries",                       "Boundaries"),
        Map.entry("climatologyMeteorologyAtmosphere", "Climatology, Meteorology, Atmosphere"),
        Map.entry("economy",                          "Economy"),
        Map.entry("elevation",                        "Elevation"),
        Map.entry("environment",                      "Environment"),
        Map.entry("geoscientificInformation",         "Geoscientific Information"),
        Map.entry("health",                           "Health"),
        Map.entry("imageryBaseMapsEarthCover",        "Imagery, Base Maps, Earth Cover"),
        Map.entry("intelligenceMilitary",             "Intelligence, Military"),
        Map.entry("inlandWaters",                     "Inland Waters"),
        Map.entry("location",                         "Location"),
        Map.entry("oceans",                           "Oceans"),
        Map.entry("planningCadastre",                 "Planning, Cadastre"),
        Map.entry("society",                          "Society"),
        Map.entry("structure",                        "Structure"),
        Map.entry("transportation",                   "Transportation"),
        Map.entry("utilitiesCommunication",           "Utilities, Communication")
    );

    private static final String CATALOG_URL =
            "https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search";

    private static final String CATALOG_CATEGORY_URL_TEMPLATE =
            CATALOG_URL + "#/search?facet.q=topicCat%2F{code}"
            + "&resultType=details&sortBy=updateDateOrd&fast=index"
            + "&_content_type=json&type=dataset%2Bor%2Bseries&from=1&to=20";

    /** Maximum number of category alerts held in memory at one time. */
    private static final int CATEGORY_ALERT_PAGE_SIZE = 500;

    /**
     * Sentinel passed to {@code IN ()} clauses when the corresponding collection is empty.
     * A null-character string can never appear in a real topic code or INSPIRE theme URI.
     */
    private static final Set<String> NO_MATCH = Set.of("\0");

    /**
     * Query the database for entries whose changeDate is strictly after {@code since}
     * and trigger matching alerts.
     * <p>
     * The scheduled poller no longer uses this method — it passes the list of
     * content-changed entries directly to {@link #triggerAlertsForChangedEntries}.
     * This method is kept for ad-hoc / administrative use only.
     * </p>
     *
     * @param since only entries with changeDate strictly after this date are considered;
     *              if null no entries are returned (avoids flooding on a blank slate)
     */
    public void triggerAlertsForEntriesChangedAfter(LocalDate since) {
        List<RndgCatalogEntry> changedEntries = since != null
                ? catalogEntryRepository.findByChangeDateAfter(since)
                : List.of();
        triggerAlertsForChangedEntries(changedEntries);
    }

    /**
     * For each changed catalog entry, find matching RNDG subscriptions and send notifications.
     * <p>
     * This method is intentionally <strong>not</strong> annotated with {@code @Transactional}
     * because it is an orchestrator: the only DB read ({@code findActiveRndgAlerts}) and every
     * write ({@code sendNotification}) each manage their own short-lived transaction. Wrapping
     * the whole method in a transaction — even a read-only one — would cause Spring's
     * {@code REQUIRED} propagation to make {@code sendNotification}'s {@code @Transactional}
     * join the outer transaction, which then fails with
     * "cannot execute INSERT in a read-only transaction".
     * </p>
     *
     * @param changedEntries entries that were inserted or updated during the last poll
     */
    public void triggerAlertsForChangedEntries(List<RndgCatalogEntry> changedEntries) {
        if (changedEntries.isEmpty()) {
            log.debug("No changed entries — nothing to trigger.");
            return;
        }

        // ── Pre-build entry lookup maps ──────────────────────────────────────
        // These are bounded by the poll batch size, never by the alert count.
        Map<String, RndgCatalogEntry> byUuid = changedEntries.stream()
                .collect(Collectors.toMap(RndgCatalogEntry::getUuid, e -> e));

        Map<String, Set<String>> topicCatsByUuid = HashMap.newHashMap(changedEntries.size() * 2);
        Map<String, Set<String>> themesByUuid    = HashMap.newHashMap(changedEntries.size() * 2);
        for (RndgCatalogEntry e : changedEntries) {
            topicCatsByUuid.put(e.getUuid(), tokenSet(e.getTopicCats()));
            themesByUuid.put(e.getUuid(),    tokenSet(e.getInspireThemeUris()));
        }

        // Distinct topic categories and theme URIs across all changed entries —
        // used to drive targeted DB queries instead of loading the full alert table.
        Set<String> changedTopicCats = topicCatsByUuid.values().stream()
                .flatMap(Collection::stream).collect(Collectors.toSet());
        Set<String> changedThemeUris = themesByUuid.values().stream()
                .flatMap(Collection::stream).collect(Collectors.toSet());

        log.info("Processing {} changed entries; distinct topicCats={}, themeUris={}",
                changedEntries.size(), changedTopicCats.size(), changedThemeUris.size());

        int triggered = 0;

        // ── 1. Per-record alerts ─────────────────────────────────────────────
        // Targeted IN query: only alerts watching one of the changed UUIDs are
        // fetched. Result size = |changedUuids| × per-record subscribers — small.
        List<UserAlert> perRecordAlerts =
                userAlertRepository.findActiveRndgAlertsByRndgEntryUuidIn(byUuid.keySet());
        if (!perRecordAlerts.isEmpty()) {
            Map<String, String> langByUserId = batchLoadLanguages(perRecordAlerts);
            for (UserAlert alert : perRecordAlerts) {
                RndgCatalogEntry entry = byUuid.get(alert.getRndgEntryUuid());
                if (entry != null) {
                    sendNotification(alert, entry, langByUserId.getOrDefault(alert.getUserId(), "pt"));
                    triggered++;
                }
            }
        }

        // ── 2. Wildcard category alerts ──────────────────────────────────────
        // No topicCat / inspireThemeUri filter — match every changed entry.
        // Paginated: at most CATEGORY_ALERT_PAGE_SIZE alerts reside in memory at
        // any time, regardless of how many wildcard subscribers exist.
        for (int page = 0; ; page++) {
            Page<UserAlert> p = userAlertRepository.findActiveWildcardCategoryAlerts(
                    PageRequest.of(page, CATEGORY_ALERT_PAGE_SIZE));
            if (p.isEmpty()) break;
            Map<String, String> langByUserId = batchLoadLanguages(p.getContent());
            for (UserAlert alert : p.getContent()) {
                sendCategoryNotification(alert, langByUserId.getOrDefault(alert.getUserId(), "pt"));
                triggered++;
            }
            if (!p.hasNext()) break;
        }

        // ── 3. Category-specific alerts ──────────────────────────────────────
        // DB pre-filters to alerts whose topicCat/inspireThemeUri intersects the
        // changed entries, so irrelevant subscriptions (e.g. "farming" when only
        // "environment" changed) are never loaded. Java then performs the
        // authoritative match check (DB may over-fetch when an alert has both
        // topicCat AND inspireThemeUri set, since the DB uses OR).
        // Skipped entirely when changed entries carry no topic/theme metadata.
        if (!changedTopicCats.isEmpty() || !changedThemeUris.isEmpty()) {
            Set<String> topicParam = changedTopicCats.isEmpty() ? NO_MATCH : changedTopicCats;
            Set<String> themeParam = changedThemeUris.isEmpty() ? NO_MATCH : changedThemeUris;
            for (int page = 0; ; page++) {
                Page<UserAlert> p = userAlertRepository.findActiveCategoryAlertsByTopicsOrThemes(
                        topicParam, themeParam, PageRequest.of(page, CATEGORY_ALERT_PAGE_SIZE));
                if (p.isEmpty()) break;
                Map<String, String> langByUserId = batchLoadLanguages(p.getContent());
                for (UserAlert alert : p.getContent()) {
                    for (RndgCatalogEntry entry : changedEntries) {
                        if (matchesCategory(alert, entry, topicCatsByUuid, themesByUuid)) {
                            sendCategoryNotification(alert, langByUserId.getOrDefault(alert.getUserId(), "pt"));
                            triggered++;
                            break;
                        }
                    }
                }
                if (!p.hasNext()) break;
            }
        }

        log.info("Triggered {} RNDG alert notifications.", triggered);
    }

    /**
     * Check whether a category-level alert matches an entry.
     * <ul>
     *   <li>If the subscription has no topicCat and no inspireThemeUri → wildcard (matches everything)</li>
     *   <li>If topicCat is set, the entry's token set must contain it (exact match)</li>
     *   <li>If inspireThemeUri is set, the entry's token set must contain it (exact match)</li>
     * </ul>
     * Uses pre-computed token sets for O(1) membership tests — avoids the
     * {@code String.contains()} false-positive bug (e.g. "land" matching "inlandWaters").
     */
    private boolean matchesCategory(UserAlert alert, RndgCatalogEntry entry,
                                    Map<String, Set<String>> topicCatsByUuid,
                                    Map<String, Set<String>> themesByUuid) {
        boolean topicMatch = true;
        boolean themeMatch = true;

        if (alert.getTopicCat() != null && !alert.getTopicCat().isBlank()) {
            topicMatch = topicCatsByUuid.getOrDefault(entry.getUuid(), Set.of())
                    .contains(alert.getTopicCat());
        }

        if (alert.getInspireThemeUri() != null && !alert.getInspireThemeUri().isBlank()) {
            themeMatch = themesByUuid.getOrDefault(entry.getUuid(), Set.of())
                    .contains(alert.getInspireThemeUri());
        }

        return topicMatch && themeMatch;
    }

    /**
     * Splits a comma-separated CSV string into a trimmed, deduplicated token set.
     * Returns an empty set for null or blank input.
     */
    private static Set<String> tokenSet(String csv) {
        if (csv == null || csv.isBlank()) return Set.of();
        String[] parts = csv.split(",");
        Set<String> set = HashSet.newHashSet(parts.length * 2);
        for (String part : parts) {
            String token = part.trim();
            if (!token.isEmpty()) set.add(token);
        }
        return set;
    }

    /**
     * Loads the preferred language for every user referenced in {@code alerts} in a
     * single {@code IN} query — eliminates the N+1 {@code preferredLang()} anti-pattern
     * that would otherwise fire one DB round-trip per alert.
     *
     * @param alerts the page of alerts whose owners' locales are needed
     * @return map of {@code userId → locale}; users with no profile are absent
     *         (callers should use {@code getOrDefault(userId, "pt")})
     */
    private Map<String, String> batchLoadLanguages(List<UserAlert> alerts) {
        Set<String> userIds = alerts.stream()
                .map(UserAlert::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (userIds.isEmpty()) return Map.of();
        return userProfileRepository.findByUserIdIn(userIds).stream()
                .collect(Collectors.toMap(
                        UserProfile::getUserId,
                        p -> p.getPreferredLanguage() != null ? p.getPreferredLanguage() : "pt"
                ));
    }

    /** Notification for a per-record subscription — renders one template per channel. */
    private void sendNotification(UserAlert alert, RndgCatalogEntry entry, String locale) {
        log.debug("Triggering per-record: {}", entry);
        String title  = displayTitle(entry);
        String subject = "en".equalsIgnoreCase(locale)
                ? "RNDG: Update — " + title
                : "RNDG: Atualização — " + title;

        Map<String, Object> model = new HashMap<>();
        model.put("locale",     locale);
        model.put("alertName",  alert.getName());
        model.put("title",      title);
        model.put("orgName",    entry.getOrgName());
        model.put("changeDate", String.valueOf(entry.getChangeDate()));
        model.put("snigUrl",    entry.getSnigUrl());
        model.put("fallback",   subject);

        // Build map deep link if WMS URL is available
        if (entry.getWmsUrl() != null && !entry.getWmsUrl().isBlank()) {
            String mapUrl = UriComponentsBuilder.fromHttpUrl(frontendBaseUrl)
                    .pathSegment("mapa")
                    .queryParam("bWmsUrl", entry.getWmsUrl())
                    .build()
                    .encode()
                    .toUriString();
            model.put("mapUrl", mapUrl);
        }

        dispatchPerChannel(alert, subject, model, "record_update");
    }

    /** Notification for a category-level subscription — renders one template per channel. */
    private void sendCategoryNotification(UserAlert alert, String locale) {
        String code   = alert.getTopicCat() != null && !alert.getTopicCat().isBlank()
                ? alert.getTopicCat() : "geral";
        String label  = categoryLabel(code, locale);
        String subject = "en".equalsIgnoreCase(locale)
                ? "RNDG: Updates in category — " + label
                : "RNDG: Actualizações na categoria — " + label;

        String catalogUrl = "geral".equals(code)
                ? CATALOG_URL
                : CATALOG_CATEGORY_URL_TEMPLATE.replace("{code}", code);

        Map<String, Object> model = new HashMap<>();
        model.put("locale",        locale);
        model.put("alertName",     alert.getName());
        model.put("categoryLabel", label);
        model.put("catalogUrl",    catalogUrl);
        model.put("fallback",      subject);

        dispatchPerChannel(alert, subject, model, "category_update");
    }

    /**
     * Iterates over the alert's notification channels, renders the FreeMarker template
     * for each channel, and delegates persistence to
     * {@link AlertNotificationService#sendNotificationToChannel}.
     */
    private void dispatchPerChannel(UserAlert alert, String subject,
                                    Map<String, Object> model, String templateName) {
        String[] channels = alert.getNotificationChannels().split(",");
        for (String ch : channels) {
            try {
                AlertNotification.NotificationChannel channel =
                        AlertNotification.NotificationChannel.valueOf(ch.trim());
                String content = rndgTemplateService.render(channel, templateName, model);
                alertNotificationService.sendNotificationToChannel(alert, channel, subject, content);
            } catch (IllegalArgumentException e) {
                log.error("Unknown notification channel '{}' on alert {}", ch.trim(), alert.getId());
            }
        }
    }

    /** Looks up the user's preferred language, defaulting to {@code "pt"}. */
    private String preferredLang(String userId) {
        return userProfileRepository.findByUserId(userId)
                .map(p -> p.getPreferredLanguage() != null ? p.getPreferredLanguage() : "pt")
                .orElse("pt");
    }

    /** Translates an ISO 19115 topic category code to a human-readable label. */
    private static String categoryLabel(String code, String locale) {
        Map<String, String> labels = "en".equalsIgnoreCase(locale) ? TOPIC_LABELS_EN : TOPIC_LABELS_PT;
        return labels.getOrDefault(code, code);
    }

    /** Returns the best available human-readable label for a catalog entry. */
    private String displayTitle(RndgCatalogEntry entry) {
        if (entry.getTitle() != null && !entry.getTitle().isBlank()) return entry.getTitle();
        if (entry.getOrgName() != null && !entry.getOrgName().isBlank()) return entry.getOrgName();
        return entry.getUuid();
    }
}

