package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.dto.InfoSystemDetailDto;
import pt.gov.dgt.point.rest.dto.InfoSystemDto;
import pt.gov.dgt.point.rest.dto.InfoSystemNavItemDto;
import pt.gov.dgt.point.rest.entity.InfoSystem;
import pt.gov.dgt.point.rest.entity.InfoSystemNavItem;
import pt.gov.dgt.point.rest.repository.InfoSystemNavItemRepository;
import pt.gov.dgt.point.rest.repository.InfoSystemRepository;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.anyInt;
import static org.mockito.Mockito.anyList;
import static org.mockito.Mockito.anyString;
import static org.mockito.Mockito.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for InfoSystemService.
 * Covers CRUD operations, reorder logic, and the hybrid CMS nav item merge.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("InfoSystemService")
class InfoSystemServiceTest {

    @Mock
    private InfoSystemRepository systemRepository;

    @Mock
    private InfoSystemNavItemRepository navItemRepository;

    @Mock
    private GenericCmsService cmsService;

    private InfoSystemService service;

    private InfoSystem testSystem;
    private InfoSystemNavItem testNavItem;
    private UUID systemId;
    private UUID navItemId;

    /**
     * Creates a Map<String, Object> from alternating key/value pairs.
     * Avoids unchecked warnings from Map.of() with mixed String/Boolean values.
     */
    private static Map<String, Object> fields(Object... keyValuePairs) {
        if (keyValuePairs.length % 2 != 0) {
            throw new IllegalArgumentException("Odd number of arguments");
        }
        Map<String, Object> map = new java.util.LinkedHashMap<>();
        for (int i = 0; i < keyValuePairs.length; i += 2) {
            map.put((String) keyValuePairs[i], keyValuePairs[i + 1]);
        }
        return map;
    }

    @BeforeEach
    void setUp() {
        service = new InfoSystemService(systemRepository, navItemRepository, cmsService);

        systemId = UUID.randomUUID();
        navItemId = UUID.randomUUID();

        testNavItem = InfoSystemNavItem.builder()
                .id(navItemId)
                .title("Cartografia")
                .description("Mapas e cartografia")
                .href("https://cartografia.example.pt")
                .isExternal(true)
                .iconKey("map")
                .displayOrder(0)
                .enabled(true)
                .build();

        testSystem = InfoSystem.builder()
                .id(systemId)
                .slug("snig")
                .acronym("SNIG")
                .fullName("Sistema Nacional de Informação Geográfica")
                .description("Plataforma de dados geográficos")
                .systemUrl("https://snig.example.pt")
                .logoSrc("/logos/snig.png")
                .iconKey("globe")
                .menuDescription("Informação geográfica")
                .menuOrder(0)
                .menuEnabled(true)
                .pageEnabled(true)
                .slotId(null)
                .navItems(List.of(testNavItem))
                .build();

        testNavItem.setSystem(testSystem);
    }

    // ── Public queries ────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getMenuSystems()")
    class GetMenuSystems {

        @Test
        @DisplayName("should return only menu-enabled and page-enabled systems")
        void shouldReturnMenuSystems() {
            when(systemRepository.findByMenuEnabledTrueAndPageEnabledTrueOrderByMenuOrderAsc())
                    .thenReturn(List.of(testSystem));

            List<InfoSystemDto> result = service.getMenuSystems();

            assertThat(result).hasSize(1);
            assertThat(result.getFirst().getSlug()).isEqualTo("snig");
            assertThat(result.getFirst().getAcronym()).isEqualTo("SNIG");
            verify(systemRepository).findByMenuEnabledTrueAndPageEnabledTrueOrderByMenuOrderAsc();
        }

        @Test
        @DisplayName("should return empty list when no enabled systems exist")
        void shouldReturnEmptyList() {
            when(systemRepository.findByMenuEnabledTrueAndPageEnabledTrueOrderByMenuOrderAsc())
                    .thenReturn(List.of());

            List<InfoSystemDto> result = service.getMenuSystems();

            assertThat(result).isEmpty();
        }
    }

    @Nested
    @DisplayName("getSystemBySlug()")
    class GetSystemBySlug {

        @Test
        @DisplayName("should return system detail by slug")
        void shouldReturnSystemBySlug() {
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result).isNotNull();
            assertThat(result.getSlug()).isEqualTo("snig");
            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
        }

        @Test
        @DisplayName("should throw NoSuchElementException for unknown slug")
        void shouldThrowForUnknownSlug() {
            when(systemRepository.findBySlugAndPageEnabledTrue("unknown"))
                    .thenReturn(java.util.Optional.empty());

            assertThatThrownBy(() -> service.getSystemBySlug("unknown", "pt"))
                    .isInstanceOf(NoSuchElementException.class);
        }

        @Test
        @DisplayName("should replace DB nav items with CMS nav items when slotId is configured (REPLACE mode)")
        void shouldReplaceDbNavItemsWithCmsNavItems() {
            testSystem.setSlotId("snig-nav-items");

            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            CmsSlotResponse cmsResponse = CmsSlotResponse.builder()
                    .slotId("snig-nav-items")
                    .items(List.of(
                            CmsContentItem.builder()
                                    .id("cms-1")
                                    .fields(fields("title", "CMS Link", "description", "From Drupal",
                                            "href", "https://drupal.pt", "iconKey", "link", "isExternal", true))
                                    .build()
                    ))
                    .totalItems(1)
                    .build();

            when(cmsService.fetchSlot("snig-nav-items", "pt", 0, 50))
                    .thenReturn(cmsResponse);

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            // REPLACE mode: CMS items replace DB items entirely
            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("cms");
            assertThat(result.getNavItems().getFirst().getTitle()).isEqualTo("CMS Link");
            assertThat(result.getNavItems().getFirst().getId()).isNull();
            assertThat(result.getNavItems().getFirst().getDisplayOrder()).isEqualTo(0);
        }

        @Test
        @DisplayName("should return DB items only when slotId is null")
        void shouldReturnDbOnlyWhenSlotIdNull() {
            testSystem.setSlotId(null);
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
            verify(cmsService, never()).fetchSlot(anyString(), anyString(), anyInt(), anyInt());
        }

        @Test
        @DisplayName("should return DB items only when slotId is blank")
        void shouldReturnDbOnlyWhenSlotIdBlank() {
            testSystem.setSlotId("   ");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result.getNavItems()).hasSize(1);
            verify(cmsService, never()).fetchSlot(anyString(), anyString(), anyInt(), anyInt());
        }

        @Test
        @DisplayName("should fall back to DB items when CMS service throws")
        void shouldFallBackWhenCmsThrows() {
            testSystem.setSlotId("snig-nav-items");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));
            when(cmsService.fetchSlot(eq("snig-nav-items"), anyString(), anyInt(), anyInt()))
                    .thenThrow(new RuntimeException("CMS unavailable"));

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
        }

        @Test
        @DisplayName("should fall back to DB items when CMS slot not found")
        void shouldFallBackWhenSlotNotFound() {
            testSystem.setSlotId("nonexistent-slot");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));
            when(cmsService.fetchSlot(eq("nonexistent-slot"), anyString(), anyInt(), anyInt()))
                    .thenThrow(new NoSuchElementException("CMS slot not found"));

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
        }

        @Test
        @DisplayName("should skip CMS items without title")
        void shouldSkipCmsItemsWithoutTitle() {
            testSystem.setSlotId("snig-nav-items");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            CmsSlotResponse cmsResponse = CmsSlotResponse.builder()
                    .slotId("snig-nav-items")
                    .items(List.of(
                            CmsContentItem.builder()
                                    .id("cms-no-title")
                                    .fields(fields("description", "No title field"))
                                    .build()
                    ))
                    .totalItems(1)
                    .build();

            when(cmsService.fetchSlot("snig-nav-items", "pt", 0, 50))
                    .thenReturn(cmsResponse);

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            // Only the DB item, CMS item without title is skipped
            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
        }

        @Test
        @DisplayName("should default lang to 'pt' when null")
        void shouldDefaultLangToPt() {
            testSystem.setSlotId("snig-nav-items");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));
            when(cmsService.fetchSlot("snig-nav-items", "pt", 0, 50))
                    .thenReturn(CmsSlotResponse.builder().slotId("snig-nav-items").items(List.of()).totalItems(0).build());

            service.getSystemBySlug("snig", null);

            verify(cmsService).fetchSlot("snig-nav-items", "pt", 0, 50);
        }

        @Test
        @DisplayName("should default lang to 'pt' when blank")
        void shouldDefaultLangToPtWhenBlank() {
            testSystem.setSlotId("snig-nav-items");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));
            when(cmsService.fetchSlot("snig-nav-items", "pt", 0, 50))
                    .thenReturn(CmsSlotResponse.builder().slotId("snig-nav-items").items(List.of()).totalItems(0).build());

            service.getSystemBySlug("snig", "  ");

            verify(cmsService).fetchSlot("snig-nav-items", "pt", 0, 50);
        }

        @Test
        @DisplayName("should pass explicit lang to CMS service")
        void shouldPassExplicitLang() {
            testSystem.setSlotId("snig-nav-items");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));
            when(cmsService.fetchSlot("snig-nav-items", "en", 0, 50))
                    .thenReturn(CmsSlotResponse.builder().slotId("snig-nav-items").items(List.of()).totalItems(0).build());

            service.getSystemBySlug("snig", "en");

            verify(cmsService).fetchSlot("snig-nav-items", "en", 0, 50);
        }

        @Test
        @DisplayName("should merge section from DB items into CMS items by matching title")
        void shouldMergeSectionFromDbItemsIntoCmsItems() {
            // Set up DB items with section values
            InfoSystemNavItem dbItem1 = InfoSystemNavItem.builder()
                    .id(UUID.randomUUID()).title("Pesquisa de prédios").section(null)
                    .description("DB desc 1").href("https://example.pt/1").isExternal(true)
                    .iconKey("search").displayOrder(0).enabled(true).system(testSystem).build();
            InfoSystemNavItem dbItem2 = InfoSystemNavItem.builder()
                    .id(UUID.randomUUID()).title("Execução simples de cadastro predial").section("Atividades de Cadastro Predial")
                    .description("DB desc 2").href("https://example.pt/2").isExternal(true)
                    .iconKey("building").displayOrder(1).enabled(true).system(testSystem).build();
            InfoSystemNavItem dbItem3 = InfoSystemNavItem.builder()
                    .id(UUID.randomUUID()).title("Integração de cadastro predial").section("Atividades de Cadastro Predial")
                    .description("DB desc 3").href("https://example.pt/3").isExternal(true)
                    .iconKey("building").displayOrder(2).enabled(true).system(testSystem).build();

            testSystem.setSlotId("snic-nav-cards");
            testSystem.setNavItems(List.of(dbItem1, dbItem2, dbItem3));

            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            // CMS items have no section (Drupal field_section not yet configured)
            CmsSlotResponse cmsResponse = CmsSlotResponse.builder()
                    .slotId("snic-nav-cards")
                    .items(List.of(
                            CmsContentItem.builder().id("cms-1").fields(fields(
                                    "title", "Pesquisa de prédios", "href", "https://cms.pt/1",
                                    "iconKey", "search", "isExternal", true)).build(),
                            CmsContentItem.builder().id("cms-2").fields(fields(
                                    "title", "Execução simples de cadastro predial ", "href", "https://cms.pt/2",
                                    "iconKey", "building", "isExternal", true)).build(),
                            CmsContentItem.builder().id("cms-3").fields(fields(
                                    "title", "Integração de cadastro predial", "href", "https://cms.pt/3",
                                    "iconKey", "building", "isExternal", true)).build()
                    ))
                    .totalItems(3)
                    .build();

            when(cmsService.fetchSlot("snic-nav-cards", "pt", 0, 50))
                    .thenReturn(cmsResponse);

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result.getNavItems()).hasSize(3);
            // All CMS items should have source "cms"
            assertThat(result.getNavItems()).allMatch(item -> "cms".equals(item.getSource()));

            // Section should be merged from DB items by title (with trim tolerance)
            assertThat(result.getNavItems().getFirst().getTitle()).isEqualTo("Pesquisa de prédios");
            assertThat(result.getNavItems().getFirst().getSection()).isNull(); // DB item has null section

            assertThat(result.getNavItems().get(1).getTitle()).isEqualTo("Execução simples de cadastro predial ");
            assertThat(result.getNavItems().get(1).getSection()).isEqualTo("Atividades de Cadastro Predial");

            assertThat(result.getNavItems().get(2).getTitle()).isEqualTo("Integração de cadastro predial");
            assertThat(result.getNavItems().get(2).getSection()).isEqualTo("Atividades de Cadastro Predial");
        }

        @Test
        @DisplayName("should not overwrite CMS section with DB section when CMS already has section")
        void shouldNotOverwriteCmsSectionWithDbSection() {
            InfoSystemNavItem dbItem = InfoSystemNavItem.builder()
                    .id(UUID.randomUUID()).title("Link").section("DB Section")
                    .description("DB desc").href("https://example.pt").isExternal(true)
                    .iconKey("link").displayOrder(0).enabled(true).system(testSystem).build();

            testSystem.setSlotId("test-slot");
            testSystem.setNavItems(List.of(dbItem));

            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            // CMS item already has a section from Drupal field_section
            CmsSlotResponse cmsResponse = CmsSlotResponse.builder()
                    .slotId("test-slot")
                    .items(List.of(
                            CmsContentItem.builder().id("cms-1").fields(fields(
                                    "title", "Link", "href", "https://cms.pt",
                                    "iconKey", "link", "isExternal", true,
                                    "section", "CMS Section")).build()
                    ))
                    .totalItems(1)
                    .build();

            when(cmsService.fetchSlot("test-slot", "pt", 0, 50))
                    .thenReturn(cmsResponse);

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            assertThat(result.getNavItems()).hasSize(1);
            // CMS section should take precedence over DB section
            assertThat(result.getNavItems().getFirst().getSection()).isEqualTo("CMS Section");
        }

        @Test
        @DisplayName("should fall back to DB items when CMS returns empty items list")
        void shouldFallBackToDbWhenCmsReturnsEmptyList() {
            testSystem.setSlotId("snig-nav-items");
            when(systemRepository.findBySlugAndPageEnabledTrue("snig"))
                    .thenReturn(java.util.Optional.of(testSystem));

            CmsSlotResponse cmsResponse = CmsSlotResponse.builder()
                    .slotId("snig-nav-items")
                    .items(List.of())
                    .totalItems(0)
                    .build();

            when(cmsService.fetchSlot("snig-nav-items", "pt", 0, 50))
                    .thenReturn(cmsResponse);

            InfoSystemDetailDto result = service.getSystemBySlug("snig", "pt");

            // REPLACE mode: CMS returned 0 items → fall back to DB items
            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
            assertThat(result.getNavItems().getFirst().getTitle()).isEqualTo("Cartografia");
        }
    }

    // ── Admin queries ─────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getAllSystems()")
    class GetAllSystems {

        @Test
        @DisplayName("should return all systems including disabled")
        void shouldReturnAllSystems() {
            InfoSystem disabledSystem = InfoSystem.builder()
                    .id(UUID.randomUUID()).slug("disabled").acronym("DIS")
                    .fullName("Disabled System").menuOrder(1)
                    .menuEnabled(false).pageEnabled(false).build();

            when(systemRepository.findAllByOrderByMenuOrderAsc())
                    .thenReturn(List.of(testSystem, disabledSystem));

            List<InfoSystemDto> result = service.getAllSystems();

            assertThat(result).hasSize(2);
            verify(systemRepository).findAllByOrderByMenuOrderAsc();
        }
    }

    @Nested
    @DisplayName("getSystemById()")
    class GetSystemById {

        @Test
        @DisplayName("should return system detail by ID (no CMS merge)")
        void shouldReturnSystemById() {
            when(systemRepository.findById(systemId))
                    .thenReturn(java.util.Optional.of(testSystem));

            InfoSystemDetailDto result = service.getSystemById(systemId);

            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo(systemId);
            assertThat(result.getNavItems()).hasSize(1);
            assertThat(result.getNavItems().getFirst().getSource()).isEqualTo("database");
            // Admin endpoint does NOT merge CMS items
            verify(cmsService, never()).fetchSlot(anyString(), anyString(), anyInt(), anyInt());
        }

        @Test
        @DisplayName("should throw NoSuchElementException for unknown ID")
        void shouldThrowForUnknownId() {
            UUID unknownId = UUID.randomUUID();
            when(systemRepository.findById(unknownId))
                    .thenReturn(java.util.Optional.empty());

            assertThatThrownBy(() -> service.getSystemById(unknownId))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    // ── System CRUD ───────────────────────────────────────────────────────────

    @Nested
    @DisplayName("createSystem()")
    class CreateSystem {

        @Test
        @DisplayName("should create a new system")
        void shouldCreateSystem() {
            InfoSystemDetailDto dto = InfoSystemDetailDto.builder()
                    .slug("new-system").acronym("NEW").fullName("New System")
                    .description("A new system").systemUrl("https://new.pt")
                    .menuOrder(0).menuEnabled(true).pageEnabled(true).build();

            when(systemRepository.existsBySlug("new-system")).thenReturn(false);
            when(systemRepository.save(any(InfoSystem.class))).thenAnswer(inv -> {
                InfoSystem s = inv.getArgument(0);
                s.setId(UUID.randomUUID());
                return s;
            });

            InfoSystemDetailDto result = service.createSystem(dto);

            assertThat(result).isNotNull();
            assertThat(result.getSlug()).isEqualTo("new-system");
            verify(systemRepository).save(any(InfoSystem.class));
        }

        @Test
        @DisplayName("should reject duplicate slug on create")
        void shouldRejectDuplicateSlug() {
            InfoSystemDetailDto dto = InfoSystemDetailDto.builder()
                    .slug("snig").acronym("SNIG").fullName("Duplicate").build();

            when(systemRepository.existsBySlug("snig")).thenReturn(true);

            assertThatThrownBy(() -> service.createSystem(dto))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Slug already exists");
        }

        @Test
        @DisplayName("should default menuOrder to 0 when null")
        void shouldDefaultMenuOrder() {
            InfoSystemDetailDto dto = InfoSystemDetailDto.builder()
                    .slug("sys").acronym("SYS").fullName("System")
                    .menuOrder(null).menuEnabled(null).pageEnabled(null).build();

            when(systemRepository.existsBySlug("sys")).thenReturn(false);
            when(systemRepository.save(any(InfoSystem.class))).thenAnswer(inv -> {
                InfoSystem s = inv.getArgument(0);
                s.setId(UUID.randomUUID());
                return s;
            });

            service.createSystem(dto);

            verify(systemRepository).save(argThat(s ->
                    s.getMenuOrder() == 0 && s.getMenuEnabled() && s.getPageEnabled()
            ));
        }
    }

    @Nested
    @DisplayName("updateSystem()")
    class UpdateSystem {

        @Test
        @DisplayName("should update existing system fields")
        void shouldUpdateSystem() {
            InfoSystemDetailDto dto = InfoSystemDetailDto.builder()
                    .acronym("SNIG-UPD").fullName("Updated Name").build();

            when(systemRepository.findById(systemId)).thenReturn(java.util.Optional.of(testSystem));
            when(systemRepository.save(any(InfoSystem.class))).thenAnswer(inv -> inv.getArgument(0));

            InfoSystemDetailDto result = service.updateSystem(systemId, dto);

            assertThat(result.getAcronym()).isEqualTo("SNIG-UPD");
            assertThat(result.getFullName()).isEqualTo("Updated Name");
        }

        @Test
        @DisplayName("should reject duplicate slug on update")
        void shouldRejectDuplicateSlugOnUpdate() {
            InfoSystemDetailDto dto = InfoSystemDetailDto.builder().slug("taken-slug").build();

            when(systemRepository.findById(systemId)).thenReturn(java.util.Optional.of(testSystem));
            when(systemRepository.existsBySlugAndIdNot("taken-slug", systemId)).thenReturn(true);

            assertThatThrownBy(() -> service.updateSystem(systemId, dto))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Slug already exists");
        }

        @Test
        @DisplayName("should throw NoSuchElementException for unknown ID on update")
        void shouldThrowForUnknownIdOnUpdate() {
            UUID unknownId = UUID.randomUUID();
            when(systemRepository.findById(unknownId)).thenReturn(java.util.Optional.empty());

            assertThatThrownBy(() -> service.updateSystem(unknownId, InfoSystemDetailDto.builder().build()))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    @Nested
    @DisplayName("deleteSystem()")
    class DeleteSystem {

        @Test
        @DisplayName("should delete existing system")
        void shouldDeleteSystem() {
            when(systemRepository.existsById(systemId)).thenReturn(true);

            service.deleteSystem(systemId);

            verify(systemRepository).deleteById(systemId);
        }

        @Test
        @DisplayName("should throw NoSuchElementException for unknown ID on delete")
        void shouldThrowForUnknownIdOnDelete() {
            UUID unknownId = UUID.randomUUID();
            when(systemRepository.existsById(unknownId)).thenReturn(false);

            assertThatThrownBy(() -> service.deleteSystem(unknownId))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    // ── System reorder ────────────────────────────────────────────────────────

    @Nested
    @DisplayName("reorderSystems()")
    class ReorderSystems {

        @Test
        @DisplayName("should reorder systems by given ID list")
        void shouldReorderSystems() {
            UUID id2 = UUID.randomUUID();
            InfoSystem sys2 = InfoSystem.builder().id(id2).slug("sys2").menuOrder(1).build();

            when(systemRepository.findAllByOrderByMenuOrderAsc())
                    .thenReturn(List.of(testSystem, sys2));
            when(systemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

            service.reorderSystems(List.of(id2, systemId));

            verify(systemRepository).saveAll(anyList());
        }

        @Test
        @DisplayName("should throw for unknown system ID in reorder list")
        void shouldThrowForUnknownIdInReorder() {
            UUID unknownId = UUID.randomUUID();
            when(systemRepository.findAllByOrderByMenuOrderAsc())
                    .thenReturn(List.of(testSystem));

            assertThatThrownBy(() -> service.reorderSystems(List.of(unknownId)))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    // ── Nav Item CRUD ──────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getNavItems()")
    class GetNavItems {

        @Test
        @DisplayName("should return nav items for a system")
        void shouldReturnNavItems() {
            when(systemRepository.existsById(systemId)).thenReturn(true);
            when(navItemRepository.findBySystemIdOrderByDisplayOrderAsc(systemId))
                    .thenReturn(List.of(testNavItem));

            List<InfoSystemNavItemDto> result = service.getNavItems(systemId);

            assertThat(result).hasSize(1);
            assertThat(result.getFirst().getTitle()).isEqualTo("Cartografia");
        }

        @Test
        @DisplayName("should throw for unknown system ID")
        void shouldThrowForUnknownSystemId() {
            UUID unknownId = UUID.randomUUID();
            when(systemRepository.existsById(unknownId)).thenReturn(false);

            assertThatThrownBy(() -> service.getNavItems(unknownId))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    @Nested
    @DisplayName("createNavItem()")
    class CreateNavItem {

        @Test
        @DisplayName("should create a nav item for a system")
        void shouldCreateNavItem() {
            InfoSystemNavItemDto dto = InfoSystemNavItemDto.builder()
                    .title("New Link").href("https://new.pt").iconKey("link")
                    .isExternal(true).displayOrder(1).enabled(true).build();

            when(systemRepository.findById(systemId)).thenReturn(java.util.Optional.of(testSystem));
            when(navItemRepository.save(any(InfoSystemNavItem.class))).thenAnswer(inv -> {
                InfoSystemNavItem item = inv.getArgument(0);
                item.setId(UUID.randomUUID());
                return item;
            });

            InfoSystemNavItemDto result = service.createNavItem(systemId, dto);

            assertThat(result).isNotNull();
            assertThat(result.getTitle()).isEqualTo("New Link");
            verify(navItemRepository).save(any(InfoSystemNavItem.class));
        }

        @Test
        @DisplayName("should throw for unknown system ID on create nav item")
        void shouldThrowForUnknownSystemIdOnCreate() {
            UUID unknownId = UUID.randomUUID();
            InfoSystemNavItemDto dto = InfoSystemNavItemDto.builder().title("X").href("https://x.pt").build();

            when(systemRepository.findById(unknownId)).thenReturn(java.util.Optional.empty());

            assertThatThrownBy(() -> service.createNavItem(unknownId, dto))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    @Nested
    @DisplayName("updateNavItem()")
    class UpdateNavItem {

        @Test
        @DisplayName("should update nav item fields")
        void shouldUpdateNavItem() {
            InfoSystemNavItemDto dto = InfoSystemNavItemDto.builder()
                    .title("Updated Title").build();

            when(systemRepository.existsById(systemId)).thenReturn(true);
            when(navItemRepository.findById(navItemId)).thenReturn(java.util.Optional.of(testNavItem));
            when(navItemRepository.save(any(InfoSystemNavItem.class))).thenAnswer(inv -> inv.getArgument(0));

            InfoSystemNavItemDto result = service.updateNavItem(systemId, navItemId, dto);

            assertThat(result.getTitle()).isEqualTo("Updated Title");
        }

        @Test
        @DisplayName("should reject nav item belonging to different system")
        void shouldRejectNavItemFromDifferentSystem() {
            UUID otherSystemId = UUID.randomUUID();
            InfoSystemNavItemDto dto = InfoSystemNavItemDto.builder().title("X").build();

            when(systemRepository.existsById(otherSystemId)).thenReturn(true);
            when(navItemRepository.findById(navItemId)).thenReturn(java.util.Optional.of(testNavItem));

            assertThatThrownBy(() -> service.updateNavItem(otherSystemId, navItemId, dto))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("does not belong to system");
        }
    }

    @Nested
    @DisplayName("deleteNavItem()")
    class DeleteNavItem {

        @Test
        @DisplayName("should delete nav item")
        void shouldDeleteNavItem() {
            when(navItemRepository.findById(navItemId)).thenReturn(java.util.Optional.of(testNavItem));

            service.deleteNavItem(systemId, navItemId);

            verify(navItemRepository).deleteById(navItemId);
        }

        @Test
        @DisplayName("should reject deletion of nav item from different system")
        void shouldRejectDeletionFromDifferentSystem() {
            UUID otherSystemId = UUID.randomUUID();
            when(navItemRepository.findById(navItemId)).thenReturn(java.util.Optional.of(testNavItem));

            assertThatThrownBy(() -> service.deleteNavItem(otherSystemId, navItemId))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    // ── Nav Item reorder ──────────────────────────────────────────────────────

    @Nested
    @DisplayName("reorderNavItems()")
    class ReorderNavItems {

        @Test
        @DisplayName("should reorder nav items by given ID list")
        void shouldReorderNavItems() {
            UUID navItemId2 = UUID.randomUUID();
            InfoSystemNavItem navItem2 = InfoSystemNavItem.builder()
                    .id(navItemId2).title("Second").displayOrder(1).system(testSystem).build();

            when(systemRepository.existsById(systemId)).thenReturn(true);
            when(navItemRepository.findBySystemIdOrderByDisplayOrderAsc(systemId))
                    .thenReturn(List.of(testNavItem, navItem2));
            when(navItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

            service.reorderNavItems(systemId, List.of(navItemId2, navItemId));

            verify(navItemRepository).saveAll(anyList());
        }

        @Test
        @DisplayName("should throw for unknown system ID on reorder nav items")
        void shouldThrowForUnknownSystemIdOnReorder() {
            UUID unknownId = UUID.randomUUID();
            when(systemRepository.existsById(unknownId)).thenReturn(false);

            assertThatThrownBy(() -> service.reorderNavItems(unknownId, List.of()))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }
}