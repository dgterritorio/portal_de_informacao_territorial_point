package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.dto.InfoSystemDetailDto;
import pt.gov.dgt.point.rest.dto.InfoSystemDto;
import pt.gov.dgt.point.rest.dto.InfoSystemNavItemDto;
import pt.gov.dgt.point.rest.entity.InfoSystem;
import pt.gov.dgt.point.rest.entity.InfoSystemNavItem;
import pt.gov.dgt.point.rest.repository.InfoSystemNavItemRepository;
import pt.gov.dgt.point.rest.repository.InfoSystemRepository;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * Service for managing information system entries and their navigation items.
 * Supports hybrid nav item resolution: database items are merged with optional
 * CMS slot content when a system has a configured {@code slotId}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class InfoSystemService {

    private final InfoSystemRepository systemRepository;
    private final InfoSystemNavItemRepository navItemRepository;
    private final GenericCmsService cmsService;

    // ── Public queries ────────────────────────────────────────────────────────

    /**
     * Returns all menu-enabled and page-enabled systems ordered by menu position.
     */
    public List<InfoSystemDto> getMenuSystems() {
        return systemRepository.findByMenuEnabledTrueAndPageEnabledTrueOrderByMenuOrderAsc()
                .stream()
                .map(InfoSystemDto::from)
                .toList();
    }

    /**
     * Returns a single enabled system by slug, including its nav items.
     * If the system has a slotId, CMS nav items are appended after database items.
     *
     * @param slug the system URL slug
     * @param lang the language code for CMS content (defaults to "pt")
     */
    public InfoSystemDetailDto getSystemBySlug(String slug, String lang) {
        InfoSystem system = systemRepository.findBySlugAndPageEnabledTrue(slug)
                .orElseThrow(() -> new NoSuchElementException("Info system not found or disabled: " + slug));
        return buildDetailWithCmsNavItems(system, lang);
    }

    // ── Admin queries ────────────────────────────────────────────────────────

    /**
     * Returns all systems (including disabled) ordered by menu position.
     */
    public List<InfoSystemDto> getAllSystems() {
        return systemRepository.findAllByOrderByMenuOrderAsc()
                .stream()
                .map(InfoSystemDto::from)
                .toList();
    }

    /**
     * Returns a single system by ID with full detail (including disabled nav items).
     * Does not include CMS nav items — admin pages show only database-managed items.
     */
    public InfoSystemDetailDto getSystemById(UUID id) {
        InfoSystem system = systemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Info system not found: " + id));
        return InfoSystemDetailDto.from(system);
    }

    // ── System CRUD ──────────────────────────────────────────────────────────

    @Transactional
    public InfoSystemDetailDto createSystem(InfoSystemDetailDto dto) {
        if (systemRepository.existsBySlug(dto.getSlug())) {
            throw new IllegalArgumentException("Slug already exists: " + dto.getSlug());
        }
        InfoSystem system = InfoSystem.builder()
                .slug(dto.getSlug())
                .acronym(dto.getAcronym())
                .fullName(dto.getFullName())
                .description(dto.getDescription())
                .systemUrl(dto.getSystemUrl())
                .logoSrc(dto.getLogoSrc())
                .iconKey(dto.getIconKey())
                .menuDescription(dto.getMenuDescription())
                .menuOrder(dto.getMenuOrder() != null ? dto.getMenuOrder() : 0)
                .menuEnabled(dto.getMenuEnabled() != null ? dto.getMenuEnabled() : true)
                .pageEnabled(dto.getPageEnabled() != null ? dto.getPageEnabled() : true)
                .slotId(dto.getSlotId())
                .build();
        InfoSystem saved = systemRepository.save(system);
        return InfoSystemDetailDto.from(saved);
    }

    @Transactional
    public InfoSystemDetailDto updateSystem(UUID id, InfoSystemDetailDto dto) {
        InfoSystem existing = systemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Info system not found: " + id));

        if (dto.getSlug() != null && !dto.getSlug().equals(existing.getSlug())) {
            if (systemRepository.existsBySlugAndIdNot(dto.getSlug(), id)) {
                throw new IllegalArgumentException("Slug already exists: " + dto.getSlug());
            }
            existing.setSlug(dto.getSlug());
        }
        if (dto.getAcronym() != null) existing.setAcronym(dto.getAcronym());
        if (dto.getFullName() != null) existing.setFullName(dto.getFullName());
        if (dto.getDescription() != null) existing.setDescription(dto.getDescription());
        if (dto.getSystemUrl() != null) existing.setSystemUrl(dto.getSystemUrl());
        if (dto.getLogoSrc() != null) existing.setLogoSrc(dto.getLogoSrc());
        if (dto.getIconKey() != null) existing.setIconKey(dto.getIconKey());
        if (dto.getMenuDescription() != null) existing.setMenuDescription(dto.getMenuDescription());
        if (dto.getMenuOrder() != null) existing.setMenuOrder(dto.getMenuOrder());
        if (dto.getMenuEnabled() != null) existing.setMenuEnabled(dto.getMenuEnabled());
        if (dto.getPageEnabled() != null) existing.setPageEnabled(dto.getPageEnabled());
        if (dto.getSlotId() != null) existing.setSlotId(dto.getSlotId());

        InfoSystem saved = systemRepository.save(existing);
        return InfoSystemDetailDto.from(saved);
    }

    @Transactional
    public void deleteSystem(UUID id) {
        if (!systemRepository.existsById(id)) {
            throw new NoSuchElementException("Info system not found: " + id);
        }
        systemRepository.deleteById(id);
    }

    // ── System reorder ───────────────────────────────────────────────────────

    /**
     * Reorders systems according to the given list of IDs. The position in the list
     * determines the new menu_order value (0-based).
     */
    @Transactional
    public void reorderSystems(List<UUID> orderedIds) {
        List<InfoSystem> systems = systemRepository.findAllByOrderByMenuOrderAsc();
        for (int i = 0; i < orderedIds.size(); i++) {
            UUID id = orderedIds.get(i);
            InfoSystem system = systems.stream()
                    .filter(s -> s.getId().equals(id))
                    .findFirst()
                    .orElseThrow(() -> new NoSuchElementException("Info system not found: " + id));
            system.setMenuOrder(i);
        }
        systemRepository.saveAll(systems);
    }

    // ── Nav Item CRUD ─────────────────────────────────────────────────────────

    public List<InfoSystemNavItemDto> getNavItems(UUID systemId) {
        if (!systemRepository.existsById(systemId)) {
            throw new NoSuchElementException("Info system not found: " + systemId);
        }
        return navItemRepository.findBySystemIdOrderByDisplayOrderAsc(systemId)
                .stream()
                .map(InfoSystemNavItemDto::from)
                .toList();
    }

    @Transactional
    public InfoSystemNavItemDto createNavItem(UUID systemId, InfoSystemNavItemDto dto) {
        InfoSystem system = systemRepository.findById(systemId)
                .orElseThrow(() -> new NoSuchElementException("Info system not found: " + systemId));
        InfoSystemNavItem item = InfoSystemNavItem.builder()
                .system(system)
                .title(dto.getTitle())
                .description(dto.getDescription())
                .href(dto.getHref())
                .isExternal(dto.getIsExternal() != null ? dto.getIsExternal() : true)
                .iconKey(dto.getIconKey())
                .section(dto.getSection())
                .displayOrder(dto.getDisplayOrder() != null ? dto.getDisplayOrder() : 0)
                .enabled(dto.getEnabled() != null ? dto.getEnabled() : true)
                .build();
        InfoSystemNavItem saved = navItemRepository.save(item);
        return InfoSystemNavItemDto.from(saved);
    }

    @Transactional
    public InfoSystemNavItemDto updateNavItem(UUID systemId, UUID navItemId, InfoSystemNavItemDto dto) {
        if (!systemRepository.existsById(systemId)) {
            throw new NoSuchElementException("Info system not found: " + systemId);
        }
        InfoSystemNavItem existing = navItemRepository.findById(navItemId)
                .orElseThrow(() -> new NoSuchElementException("Nav item not found: " + navItemId));
        if (!existing.getSystem().getId().equals(systemId)) {
            throw new IllegalArgumentException("Nav item does not belong to system " + systemId);
        }
        if (dto.getTitle() != null) existing.setTitle(dto.getTitle());
        if (dto.getDescription() != null) existing.setDescription(dto.getDescription());
        if (dto.getHref() != null) existing.setHref(dto.getHref());
        if (dto.getIsExternal() != null) existing.setIsExternal(dto.getIsExternal());
        if (dto.getIconKey() != null) existing.setIconKey(dto.getIconKey());
        if (dto.getSection() != null) existing.setSection(dto.getSection());
        if (dto.getDisplayOrder() != null) existing.setDisplayOrder(dto.getDisplayOrder());
        if (dto.getEnabled() != null) existing.setEnabled(dto.getEnabled());

        InfoSystemNavItem saved = navItemRepository.save(existing);
        return InfoSystemNavItemDto.from(saved);
    }

    @Transactional
    public void deleteNavItem(UUID systemId, UUID navItemId) {
        InfoSystemNavItem item = navItemRepository.findById(navItemId)
                .orElseThrow(() -> new NoSuchElementException("Nav item not found: " + navItemId));
        if (!item.getSystem().getId().equals(systemId)) {
            throw new IllegalArgumentException("Nav item does not belong to system " + systemId);
        }
        navItemRepository.deleteById(navItemId);
    }

    // ── Nav Item reorder ─────────────────────────────────────────────────────

    /**
     * Reorders nav items for a system according to the given list of IDs.
     */
    @Transactional
    public void reorderNavItems(UUID systemId, List<UUID> orderedIds) {
        if (!systemRepository.existsById(systemId)) {
            throw new NoSuchElementException("Info system not found: " + systemId);
        }
        List<InfoSystemNavItem> items = navItemRepository.findBySystemIdOrderByDisplayOrderAsc(systemId);
        for (int i = 0; i < orderedIds.size(); i++) {
            UUID id = orderedIds.get(i);
            InfoSystemNavItem item = items.stream()
                    .filter(n -> n.getId().equals(id))
                    .findFirst()
                    .orElseThrow(() -> new NoSuchElementException("Nav item not found: " + id));
            item.setDisplayOrder(i);
        }
        navItemRepository.saveAll(items);
    }

    // ── CMS Slot Integration ──────────────────────────────────────────────────

    /**
     * Builds a detail DTO with merged nav items: database items first (ordered by displayOrder),
     * then CMS slot items appended (if the system has a configured slotId).
     * <p>
     * CMS items are mapped from the slot's field mapping. Expected mapped fields:
     * title, description, href, iconKey, isExternal.
     * <p>
     * <b>REPLACE mode:</b> when the CMS slot returns ≥1 valid items, they completely
     * replace the database nav items. Database items are only used as a fallback when
     * the CMS slot is unreachable, not found, or returns zero valid items.
     *
     * @param system the info system entity
     * @param lang   the language code for CMS content (e.g. "pt", "en")
     * @return detail DTO with nav items (CMS items if available, otherwise DB items)
     */
    private InfoSystemDetailDto buildDetailWithCmsNavItems(InfoSystem system, String lang) {
        InfoSystemDetailDto baseDto = InfoSystemDetailDto.from(system);

        String slotId = system.getSlotId();
        if (slotId == null || slotId.isBlank()) {
            // No CMS slot configured — return database items only
            return baseDto;
        }

        List<InfoSystemNavItemDto> dbItems = baseDto.getNavItems();
        List<InfoSystemNavItemDto> cmsItems = new ArrayList<>();

        try {
            String effectiveLang = (lang != null && !lang.isBlank()) ? lang : "pt";
            CmsSlotResponse slotResponse = cmsService.fetchSlot(slotId, effectiveLang, 0, 50);

            int nextOrder = 0;
            for (CmsContentItem cmsItem : slotResponse.getItems()) {
                Map<String, Object> fields = cmsItem.getFields();
                if (fields == null || fields.get("title") == null) {
                    log.debug("Skipping CMS nav item without title in slot '{}'", slotId);
                    continue;
                }
                InfoSystemNavItemDto cmsNavItem = InfoSystemNavItemDto.fromCmsFields(fields, nextOrder);
                cmsItems.add(cmsNavItem);
                nextOrder++;
            }

            log.debug("Fetched {} CMS nav items for system '{}' (slotId='{}'), DB fallback items: {}",
                    cmsItems.size(), system.getSlug(), slotId, dbItems.size());
        } catch (NoSuchElementException e) {
            log.warn("CMS slot '{}' not found for system '{}' — returning DB items only", slotId, system.getSlug());
        } catch (Exception e) {
            log.warn("Error fetching CMS slot '{}' for system '{}': {} — returning DB items only",
                    slotId, system.getSlug(), e.getMessage());
        }

        // REPLACE mode: CMS items replace DB items when available; DB items are fallback
        if (!cmsItems.isEmpty()) {
            // Merge section values from DB items into CMS items.
            // CMS items may not have a section (Drupal field_section not yet configured),
            // so we fall back to the DB item's section value by matching on title.
            // This allows backoffice admins to manage section metadata for CMS-sourced items.
            // Titles are trimmed during matching to handle whitespace differences between
            // CMS content and database content.
            Map<String, String> sectionByTitle = new HashMap<>();
            for (InfoSystemNavItemDto dbItem : dbItems) {
                if (dbItem.getTitle() != null && dbItem.getSection() != null) {
                    sectionByTitle.put(dbItem.getTitle().trim(), dbItem.getSection());
                }
            }
            for (InfoSystemNavItemDto cmsItem : cmsItems) {
                if (cmsItem.getSection() == null && cmsItem.getTitle() != null) {
                    String dbSection = sectionByTitle.get(cmsItem.getTitle().trim());
                    if (dbSection != null) {
                        cmsItem.setSection(dbSection);
                    } else {
                        log.debug("No DB section match for CMS item '{}' in slot '{}' — section remains null",
                                cmsItem.getTitle(), slotId);
                    }
                }
            }
            baseDto.setNavItems(cmsItems);
        }
        // else: keep baseDto.getNavItems() (database items) as fallback
        return baseDto;
    }
}