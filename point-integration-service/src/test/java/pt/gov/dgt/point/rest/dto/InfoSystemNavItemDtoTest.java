package pt.gov.dgt.point.rest.dto;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import pt.gov.dgt.point.rest.entity.InfoSystem;
import pt.gov.dgt.point.rest.entity.InfoSystemNavItem;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit tests for InfoSystemNavItemDto — covers the from() and fromCmsFields()
 * static factory methods, including edge cases for null/missing fields and defaults.
 */
@DisplayName("InfoSystemNavItemDto")
class InfoSystemNavItemDtoTest {

    // ── from() — entity-to-DTO mapping ────────────────────────────────────────

    @Nested
    @DisplayName("from()")
    class FromEntity {

        @Test
        @DisplayName("should map all entity fields to DTO")
        void shouldMapAllFields() {
            UUID navItemId = UUID.randomUUID();
            UUID systemId = UUID.randomUUID();
            InfoSystem system = InfoSystem.builder().id(systemId).slug("snig").build();

            InfoSystemNavItem entity = InfoSystemNavItem.builder()
                    .id(navItemId)
                    .system(system)
                    .title("Cartografia")
                    .description("Mapas e cartografia")
                    .href("https://cartografia.pt")
                    .isExternal(true)
                    .iconKey("map")
                    .section("Atividades de Cadastro Predial")
                    .displayOrder(0)
                    .enabled(true)
                    .build();

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.from(entity);

            assertThat(dto.getId()).isEqualTo(navItemId);
            assertThat(dto.getTitle()).isEqualTo("Cartografia");
            assertThat(dto.getDescription()).isEqualTo("Mapas e cartografia");
            assertThat(dto.getHref()).isEqualTo("https://cartografia.pt");
            assertThat(dto.getIsExternal()).isTrue();
            assertThat(dto.getIconKey()).isEqualTo("map");
            assertThat(dto.getSection()).isEqualTo("Atividades de Cadastro Predial");
            assertThat(dto.getDisplayOrder()).isZero();
            assertThat(dto.getEnabled()).isTrue();
            assertThat(dto.getSource()).isEqualTo("database");
        }

        @Test
        @DisplayName("should always set source to 'database'")
        void shouldSetSourceToDatabase() {
            InfoSystemNavItem entity = InfoSystemNavItem.builder()
                    .id(UUID.randomUUID())
                    .system(InfoSystem.builder().id(UUID.randomUUID()).slug("test").build())
                    .title("Test").href("https://test.pt").build();

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.from(entity);

            assertThat(dto.getSource()).isEqualTo("database");
        }

        @Test
        @DisplayName("should map null section when entity has no section")
        void shouldMapNullSectionWhenAbsent() {
            InfoSystemNavItem entity = InfoSystemNavItem.builder()
                    .id(UUID.randomUUID())
                    .system(InfoSystem.builder().id(UUID.randomUUID()).slug("test").build())
                    .title("Test").href("https://test.pt").build();

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.from(entity);

            assertThat(dto.getSection()).isNull();
        }
    }

    // ── fromCmsFields() — CMS field mapping ───────────────────────────────────

    @Nested
    @DisplayName("fromCmsFields()")
    class FromCmsFields {

        @Test
        @DisplayName("should map all CMS fields correctly")
        void shouldMapAllCmsFields() {
            Map<String, Object> fields = Map.of(
                    "title", "CMS Link",
                    "description", "From Drupal",
                    "href", "https://drupal.pt",
                    "iconKey", "link",
                    "isExternal", true
            );

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 3);

            assertThat(dto.getId()).isNull(); // CMS items have no database ID
            assertThat(dto.getTitle()).isEqualTo("CMS Link");
            assertThat(dto.getDescription()).isEqualTo("From Drupal");
            assertThat(dto.getHref()).isEqualTo("https://drupal.pt");
            assertThat(dto.getIconKey()).isEqualTo("link");
            assertThat(dto.getIsExternal()).isTrue();
            assertThat(dto.getDisplayOrder()).isEqualTo(3);
            assertThat(dto.getEnabled()).isTrue();
            assertThat(dto.getSource()).isEqualTo("cms");
        }

        @Test
        @DisplayName("should default href to '#' when missing")
        void shouldDefaultHrefWhenMissing() {
            Map<String, Object> fields = Map.of("title", "Link without href");

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getHref()).isEqualTo("#");
        }

        @Test
        @DisplayName("should default iconKey to 'link' when missing")
        void shouldDefaultIconKeyWhenMissing() {
            Map<String, Object> fields = Map.of("title", "Link without icon");

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getIconKey()).isEqualTo("link");
        }

        @Test
        @DisplayName("should default isExternal to true when missing")
        void shouldDefaultIsExternalWhenMissing() {
            Map<String, Object> fields = Map.of("title", "External link");

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getIsExternal()).isTrue();
        }

        @Test
        @DisplayName("should handle null description gracefully")
        void shouldHandleNullDescription() {
            Map<String, Object> fields = Map.of("title", "No desc", "href", "https://example.pt");

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getDescription()).isNull();
        }

        @Test
        @DisplayName("should handle wrong field types gracefully")
        void shouldHandleWrongFieldTypes() {
            Map<String, Object> fields = Map.of(
                    "title", 123,  // wrong type — should be String
                    "isExternal", "yes"  // wrong type — should be Boolean
            );

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getTitle()).isNull();  // not a String
            assertThat(dto.getIsExternal()).isTrue();  // not a Boolean, defaults to true
            assertThat(dto.getHref()).isEqualTo("#");  // missing, defaults to #
            assertThat(dto.getIconKey()).isEqualTo("link");  // missing, defaults to "link"
        }

        @Test
        @DisplayName("should map section from CMS fields when present")
        void shouldMapSectionFromCmsFields() {
            Map<String, Object> fields = Map.of(
                    "title", "CMS Link",
                    "section", "Atividades de Cadastro Predial"
            );

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getSection()).isEqualTo("Atividades de Cadastro Predial");
        }

        @Test
        @DisplayName("should default section to null when missing from CMS fields")
        void shouldDefaultSectionToNullWhenMissing() {
            Map<String, Object> fields = Map.of("title", "No section");

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getSection()).isNull();
        }

        @Test
        @DisplayName("should default section to null when non-string type in CMS fields")
        void shouldDefaultSectionToNullWhenNonString() {
            Map<String, Object> fields = Map.of(
                    "title", "Bad section",
                    "section", 42  // wrong type
            );

            InfoSystemNavItemDto dto = InfoSystemNavItemDto.fromCmsFields(fields, 0);

            assertThat(dto.getSection()).isNull();
        }
    }
}