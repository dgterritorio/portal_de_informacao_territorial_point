package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import pt.gov.dgt.point.rest.dto.CatalogResourceDto;
import pt.gov.dgt.point.rest.dto.CatalogVocabularyDto;
import pt.gov.dgt.point.rest.dto.CreateCatalogResourceRequest;
import pt.gov.dgt.point.rest.dto.UpdateCatalogResourceRequest;
import pt.gov.dgt.point.rest.entity.CatalogResource;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;
import pt.gov.dgt.point.rest.entity.CatalogResource.Idioma;
import pt.gov.dgt.point.rest.entity.CatalogResource.Prioridade;
import pt.gov.dgt.point.rest.entity.CatalogVocabulary;
import pt.gov.dgt.point.rest.entity.CatalogVocabularyType;
import pt.gov.dgt.point.rest.repository.CatalogResourceRepository;
import pt.gov.dgt.point.rest.repository.CatalogVocabularyRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Sort;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("CatalogResourceService Tests")
class CatalogResourceServiceTest {

    @Mock
    private CatalogResourceRepository resourceRepository;

    @Mock
    private CatalogVocabularyRepository vocabularyRepository;

    private CatalogResourceService service;

    @BeforeEach
    void setUp() {
        service = new CatalogResourceService(resourceRepository, vocabularyRepository);
    }

    // =========================================================================
    // Filter Metadata Tests
    // =========================================================================

    @Nested
    @DisplayName("Filter Metadata")
    class FilterMetadataTests {

        @ParameterizedTest(name = "getDistinct{0} should return vocabulary DTOs ordered by sortOrder")
        @EnumSource(CatalogVocabularyType.class)
        @DisplayName("Filter methods should return vocabulary DTOs for each type")
        void filterMetadataReturnsVocabularyDtos(CatalogVocabularyType type) {
            List<CatalogVocabulary> entities = List.of(
                    vocab(1L, type.getValue(), "Value1", "Label1 Pt", "Label1 En", 1),
                    vocab(2L, type.getValue(), "Value2", "Label2 Pt", "Label2 En", 2)
            );
            when(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(type.getValue()))
                    .thenReturn(entities);

            List<CatalogVocabularyDto> result = invokeFilterMethod(type);

            assertThat(result).hasSize(2);
            assertThat(result.get(0).value()).isEqualTo("Value1");
            assertThat(result.get(0).labelPt()).isEqualTo("Label1 Pt");
            assertThat(result.get(0).labelEn()).isEqualTo("Label1 En");
            assertThat(result.get(1).value()).isEqualTo("Value2");
        }

        @Test
        @DisplayName("should return empty list when no vocabulary entries exist")
        void shouldReturnEmptyListWhenNoVocabulary() {
            when(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(CatalogVocabularyType.TEMAS.getValue()))
                    .thenReturn(List.of());

            List<CatalogVocabularyDto> result = service.getDistinctTemas();

            assertThat(result).isEmpty();
        }

        private List<CatalogVocabularyDto> invokeFilterMethod(CatalogVocabularyType type) {
            return switch (type) {
                case TEMAS -> service.getDistinctTemas();
                case TIPO_CONTEUDO -> service.getDistinctTipoConteudo();
                case AMBITO_TERRITORIAL -> service.getDistinctAmbitoTerritorial();
                case SISTEMAS_FONTE -> service.getDistinctSistemaFonte();
                case PUBLICOS_ALVO -> service.getDistinctPublicoAlvo();
            };
        }
    }

    // =========================================================================
    // CRUD Tests
    // =========================================================================

    @Nested
    @DisplayName("CRUD — getById")
    class GetByIdTests {

        @Test
        @DisplayName("should return DTO when resource exists")
        void shouldReturnDtoWhenResourceExists() {
            CatalogResource entity = catalogResourceBuilder(1L)
                    .titulo("Test Resource")
                    .estado(EstadoRecurso.ATIVO)
                    .idioma(Idioma.PT)
                    .build();
            when(resourceRepository.findById(1L)).thenReturn(Optional.of(entity));

            CatalogResourceDto result = service.getById(1L);

            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getTitulo()).isEqualTo("Test Resource");
            assertThat(result.getEstado()).isEqualTo(EstadoRecurso.ATIVO);
        }

        @Test
        @DisplayName("should throw IllegalArgumentException when resource not found")
        void shouldThrowWhenResourceNotFound() {
            when(resourceRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.getById(999L))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Catalog resource not found");
        }
    }

    @Nested
    @DisplayName("CRUD — getAll")
    class GetAllTests {

        @Test
        @DisplayName("no filters: uses findForAdmin with null estado, null idioma and null query, default sort titulo ASC")
        void noFiltersUsesDefaultSort() {
            CatalogResource entity = catalogResourceBuilder(1L).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class))).thenReturn(page);

            Page<CatalogResourceDto> result = service.getAll(0, 10, null, null, null, "titulo", "ASC");

            assertThat(result).hasSize(1);
            assertThat(result.getContent().get(0).getId()).isEqualTo(1L);
            verify(resourceRepository).findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class));
        }

        @Test
        @DisplayName("estado filter passes through to findForAdmin")
        void estadoFilterPassesThrough() {
            CatalogResource entity = catalogResourceBuilder(1L).estado(EstadoRecurso.ATIVO).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.findForAdmin(eq(EstadoRecurso.ATIVO), isNull(), isNull(), any(Pageable.class))).thenReturn(page);

            service.getAll(0, 10, EstadoRecurso.ATIVO, null, null, "titulo", "ASC");

            verify(resourceRepository).findForAdmin(eq(EstadoRecurso.ATIVO), isNull(), isNull(), any(Pageable.class));
        }

        @Test
        @DisplayName("idioma filter passes through to findForAdmin")
        void idiomaFilterPassesThrough() {
            CatalogResource entity = catalogResourceBuilder(1L).idioma(Idioma.EN).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.findForAdmin(isNull(), eq(Idioma.EN), isNull(), any(Pageable.class))).thenReturn(page);

            service.getAll(0, 10, null, Idioma.EN, null, "titulo", "ASC");

            verify(resourceRepository).findForAdmin(isNull(), eq(Idioma.EN), isNull(), any(Pageable.class));
        }

        @Test
        @DisplayName("query is lowercased and wrapped in % before passing to findForAdmin")
        void queryPassesThrough() {
            Page<CatalogResource> page = new PageImpl<>(List.of());
            when(resourceRepository.findForAdmin(isNull(), isNull(), eq("%snig%"), any(Pageable.class))).thenReturn(page);

            service.getAll(0, 10, null, null, "SNIG", "titulo", "ASC");

            verify(resourceRepository).findForAdmin(isNull(), isNull(), eq("%snig%"), any(Pageable.class));
        }

        @Test
        @DisplayName("blank query is converted to null")
        void blankQueryBecomesNull() {
            Page<CatalogResource> page = new PageImpl<>(List.of());
            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class))).thenReturn(page);

            service.getAll(0, 10, null, null, "   ", "titulo", "ASC");

            verify(resourceRepository).findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class));
        }

        @Test
        @DisplayName("invalid sortBy falls back to id")
        void invalidSortByFallsBackToId() {
            Page<CatalogResource> page = new PageImpl<>(List.of());
            ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
            when(resourceRepository.findForAdmin(any(), any(), any(), pageableCaptor.capture())).thenReturn(page);

            service.getAll(0, 10, null, null, null, "injection__attack", "ASC");

            Sort sort = pageableCaptor.getValue().getSort();
            assertThat(sort.getOrderFor("id")).isNotNull();
            assertThat(sort.getOrderFor("injection__attack")).isNull();
        }

        @Test
        @DisplayName("sortDir DESC is applied correctly")
        void sortDirDescApplied() {
            Page<CatalogResource> page = new PageImpl<>(List.of());
            ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
            when(resourceRepository.findForAdmin(any(), any(), any(), pageableCaptor.capture())).thenReturn(page);

            service.getAll(0, 10, null, null, null, "prioridade", "DESC");

            Sort.Order order = pageableCaptor.getValue().getSort().getOrderFor("prioridade");
            assertThat(order).isNotNull();
            assertThat(order.getDirection()).isEqualTo(Sort.Direction.DESC);
        }

        @Test
        @DisplayName("invalid sortDir falls back to ASC")
        void invalidSortDirFallsBackToAsc() {
            Page<CatalogResource> page = new PageImpl<>(List.of());
            ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
            when(resourceRepository.findForAdmin(any(), any(), any(), pageableCaptor.capture())).thenReturn(page);

            service.getAll(0, 10, null, null, null, "titulo", "INVALID");

            Sort.Order order = pageableCaptor.getValue().getSort().getOrderFor("titulo");
            assertThat(order).isNotNull();
            assertThat(order.getDirection()).isEqualTo(Sort.Direction.ASC);
        }

        @Test
        @DisplayName("returns empty page when no results")
        void returnsEmptyPage() {
            Page<CatalogResource> emptyPage = Page.empty(PageRequest.of(0, 10));
            when(resourceRepository.findForAdmin(any(), any(), any(), any(Pageable.class))).thenReturn(emptyPage);

            Page<CatalogResourceDto> result = service.getAll(0, 10, null, null, null, "titulo", "ASC");

            assertThat(result).isEmpty();
        }
    }

    @Nested
    @DisplayName("CRUD — create")
    class CreateTests {

        @Test
        @DisplayName("should save new resource with default estado ATIVO and return DB-assigned id")
        void shouldSaveWithDefaultEstado() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("New Resource")
                    .idioma(Idioma.PT)
                    .prioridade(Prioridade.ALTA)
                    .build();

            when(resourceRepository.save(any(CatalogResource.class))).thenAnswer(invocation -> {
                CatalogResource r = invocation.getArgument(0);
                r.setId(1L);
                return r;
            });

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getEstado()).isEqualTo(EstadoRecurso.ATIVO);
            assertThat(result.getCreatedBy()).isEqualTo("admin-user");
            assertThat(result.getUpdatedBy()).isEqualTo("admin-user");
            verify(vocabularyRepository, never()).findByVocabularyTypeAndValueIn(anyString(), anyList());
            verify(resourceRepository).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should use provided estado when specified")
        void shouldUseProvidedEstado() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("New Resource")
                    .estado(EstadoRecurso.INATIVO)
                    .build();

            CatalogResource saved = catalogResourceBuilder(1L)
                    .estado(EstadoRecurso.INATIVO)
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result.getEstado()).isEqualTo(EstadoRecurso.INATIVO);
        }
    }

    @Nested
    @DisplayName("CRUD — update")
    class UpdateTests {

        @Test
        @DisplayName("should modify only provided fields")
        void shouldModifyOnlyProvidedFields() {
            CatalogResource existing = catalogResourceBuilder(1L)
                    .titulo("Original Title")
                    .sigla("ORIG")
                    .build();
            when(resourceRepository.findById(1L)).thenReturn(Optional.of(existing));

            UpdateCatalogResourceRequest request = UpdateCatalogResourceRequest.builder()
                    .titulo("Updated Title")
                    .build();

            when(resourceRepository.save(any(CatalogResource.class))).thenAnswer(invocation -> invocation.getArgument(0));

            CatalogResourceDto result = service.update(1L, request, "admin-user");

            assertThat(result.getTitulo()).isEqualTo("Updated Title");
            assertThat(result.getSigla()).isEqualTo("ORIG");
            assertThat(result.getUpdatedBy()).isEqualTo("admin-user");
            verify(vocabularyRepository, never()).findByVocabularyTypeAndValueIn(anyString(), anyList());
            verify(resourceRepository).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should throw IllegalArgumentException when resource not found")
        void shouldThrowWhenResourceNotFound() {
            when(resourceRepository.findById(999L)).thenReturn(Optional.empty());
            UpdateCatalogResourceRequest request = UpdateCatalogResourceRequest.builder()
                    .titulo("Updated Title")
                    .build();

            assertThatThrownBy(() -> service.update(999L, request, "admin-user"))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Catalog resource not found");

            verify(resourceRepository, never()).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should still save and update timestamp with empty request")
        void shouldStillSaveWithEmptyRequest() {
            CatalogResource existing = catalogResourceBuilder(1L).build();
            when(resourceRepository.findById(1L)).thenReturn(Optional.of(existing));

            CatalogResource saved = catalogResourceBuilder(1L).build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);

            UpdateCatalogResourceRequest request = UpdateCatalogResourceRequest.builder().build();
            CatalogResourceDto result = service.update(1L, request, "admin-user");

            assertThat(result).isNotNull();
            verify(resourceRepository).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should update all fields when all are provided")
        void shouldUpdateAllFieldsWhenProvided() {
            CatalogResource existing = catalogResourceBuilder(1L)
                    .titulo("Old")
                    .sigla("OLD")
                    .build();
            when(resourceRepository.findById(1L)).thenReturn(Optional.of(existing));

            UpdateCatalogResourceRequest request = UpdateCatalogResourceRequest.builder()
                    .titulo("New Title")
                    .sigla("NEW")
                    .descricaoCurta("New description")
                    .tipoConteudo("DADOS")
                    .ambitoTerritorial("MUNICIPAL")
                    .prioridade(Prioridade.ALTA)
                    .build();

            when(resourceRepository.save(any(CatalogResource.class))).thenAnswer(invocation -> invocation.getArgument(0));
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(anyString(), anyList())).thenReturn(List.of());

            CatalogResourceDto result = service.update(1L, request, "admin-user");

            assertThat(result.getTitulo()).isEqualTo("New Title");
            assertThat(result.getSigla()).isEqualTo("NEW");
            assertThat(result.getDescricaoCurta()).isEqualTo("New description");
            assertThat(result.getTipoConteudo()).isEqualTo("DADOS");
            assertThat(result.getAmbitoTerritorial()).isEqualTo("MUNICIPAL");
            assertThat(result.getPrioridade()).isEqualTo(Prioridade.ALTA);
        }
    }

    @Nested
    @DisplayName("CRUD — delete (soft delete)")
    class DeleteTests {

        @Test
        @DisplayName("should perform soft delete by setting estado to INATIVO")
        void shouldPerformSoftDelete() {
            CatalogResource existing = catalogResourceBuilder(1L)
                    .estado(EstadoRecurso.ATIVO)
                    .build();
            when(resourceRepository.findById(1L)).thenReturn(Optional.of(existing));

            CatalogResource saved = catalogResourceBuilder(1L)
                    .estado(EstadoRecurso.INATIVO)
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);

            service.delete(1L, "admin-user");

            assertThat(existing.getEstado()).isEqualTo(EstadoRecurso.INATIVO);
            assertThat(existing.getUpdatedBy()).isEqualTo("admin-user");
            verify(resourceRepository).save(existing);
        }

        @Test
        @DisplayName("should throw IllegalArgumentException when resource not found")
        void shouldThrowWhenResourceNotFound() {
            when(resourceRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.delete(999L, "admin-user"))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Catalog resource not found");

            verify(resourceRepository, never()).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should be idempotent when deleting already-INATIVO resource")
        void shouldBeIdempotentWhenDeletingInactiveResource() {
            CatalogResource existing = catalogResourceBuilder(1L)
                    .estado(EstadoRecurso.INATIVO)
                    .build();
            when(resourceRepository.findById(1L)).thenReturn(Optional.of(existing));
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(existing);

            service.delete(1L, "admin-user");

            assertThat(existing.getEstado()).isEqualTo(EstadoRecurso.INATIVO);
            verify(resourceRepository).save(existing);
        }
    }

    // =========================================================================
    // Search Tests
    // =========================================================================

    @Nested
    @DisplayName("Search")
    class SearchTests {

        @Test
        @DisplayName("should return paginated results with all filters")
        void shouldReturnPaginatedResultsWithAllFilters() {
            CatalogResource entity = catalogResourceBuilder(1L).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity), PageRequest.of(0, 10), 1);
            when(resourceRepository.search(
                    eq("test query"),
                    eq("ATIVO"),
                    eq("{\"PLATAFORMA\"}"),
                    eq("{\"SNIG\"}"),
                    eq("{\"NACIONAL\"}"),
                    eq("{\"Cadastro\"}"),
                    eq("{\"Todos\"}"),
                    eq("ALTA"),
                    eq("PT"),
                    any(Pageable.class)
            )).thenReturn(page);

            Page<CatalogResourceDto> result = service.search(
                    "test query", "ATIVO",
                    List.of("PLATAFORMA"), List.of("SNIG"),
                    List.of("NACIONAL"),
                    List.of("Cadastro"), List.of("Todos"),
                    "ALTA", "PT", PageRequest.of(0, 10)
            );

            assertThat(result).hasSize(1);
            assertThat(result.getContent().get(0).getId()).isEqualTo(1L);
            assertThat(result.getTotalElements()).isEqualTo(1);
        }

        @Test
        @DisplayName("should convert blank query and blank prioridade to null")
        void shouldConvertBlankQueryToNull() {
            CatalogResource entity = catalogResourceBuilder(1L).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.search(
                    eq(null),
                    eq(null),
                    eq(null), eq(null), eq(null), eq(null), eq(null),
                    eq(null),
                    eq(null),
                    any(Pageable.class)
            )).thenReturn(page);

            Page<CatalogResourceDto> result = service.search(
                    "   ", null,
                    List.of(), List.of(),
                    List.of(), List.of(), List.of(),
                    "   ", null, PageRequest.of(0, 10)
            );

            assertThat(result).hasSize(1);
        }

        @Test
        @DisplayName("should return empty page when no results")
        void shouldReturnEmptyPageWhenNoResults() {
            Page<CatalogResource> emptyPage = Page.empty(PageRequest.of(0, 10));
            when(resourceRepository.search(
                    any(), any(), any(), any(), any(), any(), any(), any(), any(),
                    any(Pageable.class)
            )).thenReturn(emptyPage);

            Page<CatalogResourceDto> result = service.search(
                    "nonexistent", null,
                    List.of(), List.of(), List.of(),
                    List.of(), List.of(), null,
                    null, PageRequest.of(0, 10)
            );

            assertThat(result).isEmpty();
            assertThat(result.getTotalElements()).isEqualTo(0);
        }

        @Test
        @DisplayName("should pass only some filters when others are null")
        void shouldPassOnlySomeFilters() {
            CatalogResource entity = catalogResourceBuilder(1L).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.search(
                    eq("query"),
                    eq(null),
                    eq(null), eq(null), eq(null),
                    eq("{\"Cadastro\"}"),
                    eq(null),
                    eq(null),
                    eq(null),
                    any(Pageable.class)
            )).thenReturn(page);

            Page<CatalogResourceDto> result = service.search(
                    "query", null,
                    List.of(), List.of(), List.of(),
                    List.of("Cadastro"), List.of(),
                    null, null, PageRequest.of(0, 10)
            );

            assertThat(result).hasSize(1);
        }

        @Test
        @DisplayName("should pass idioma EN to repository for English locale search")
        void shouldPassIdiomaEnToRepository() {
            CatalogResource entity = catalogResourceBuilder(1L).idioma(Idioma.EN).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.search(
                    eq("platform"),
                    eq(null),
                    eq(null), eq(null), eq(null), eq(null), eq(null),
                    eq(null),
                    eq("EN"),
                    any(Pageable.class)
            )).thenReturn(page);

            Page<CatalogResourceDto> result = service.search(
                    "platform", null,
                    List.of(), List.of(), List.of(),
                    List.of(), List.of(),
                    null, "EN", PageRequest.of(0, 10)
            );

            assertThat(result).hasSize(1);
            verify(resourceRepository).search(
                    eq("platform"), eq(null),
                    eq(null), eq(null), eq(null), eq(null), eq(null),
                    eq(null), eq("EN"),
                    any(Pageable.class)
            );
        }

        @Test
        @DisplayName("should pass null idioma when idioma is blank")
        void shouldPassNullIdiomaWhenBlank() {
            CatalogResource entity = catalogResourceBuilder(1L).build();
            Page<CatalogResource> page = new PageImpl<>(List.of(entity));
            when(resourceRepository.search(
                    eq("query"),
                    eq(null),
                    eq(null), eq(null), eq(null), eq(null), eq(null),
                    eq(null),
                    eq(null),
                    any(Pageable.class)
            )).thenReturn(page);

            Page<CatalogResourceDto> result = service.search(
                    "query", null,
                    List.of(), List.of(), List.of(),
                    List.of(), List.of(),
                    null, "   ", PageRequest.of(0, 10)
            );

            assertThat(result).hasSize(1);
            verify(resourceRepository).search(
                    eq("query"), eq(null),
                    eq(null), eq(null), eq(null), eq(null), eq(null),
                    eq(null), eq(null),
                    any(Pageable.class)
            );
        }
    }

    // =========================================================================
    // Helper Method Tests — listToPgArray & blankToNull
    // =========================================================================

    @Nested
    @DisplayName("listToPgArray helper")
    class ListToPgArrayTests {

        @Test
        @DisplayName("should return null for null input")
        void shouldReturnNullForNull() {
            assertThat(CatalogResourceService.listToPgArray(null)).isNull();
        }

        @Test
        @DisplayName("should return null for empty list")
        void shouldReturnNullForEmptyList() {
            assertThat(CatalogResourceService.listToPgArray(List.of())).isNull();
        }

        @Test
        @DisplayName("should convert single element list to PG array")
        void shouldConvertSingleElement() {
            assertThat(CatalogResourceService.listToPgArray(List.of("value1")))
                    .isEqualTo("{\"value1\"}");
        }

        @Test
        @DisplayName("should convert multi element list to PG array")
        void shouldConvertMultiElement() {
            assertThat(CatalogResourceService.listToPgArray(List.of("value1", "value2", "value3")))
                    .isEqualTo("{\"value1\",\"value2\",\"value3\"}");
        }

        @Test
        @DisplayName("should escape backslashes in values")
        void shouldEscapeBackslashes() {
            assertThat(CatalogResourceService.listToPgArray(List.of("path\\to\\file")))
                    .isEqualTo("{\"path\\\\to\\\\file\"}");
        }

        @Test
        @DisplayName("should escape double quotes in values")
        void shouldEscapeDoubleQuotes() {
            assertThat(CatalogResourceService.listToPgArray(List.of("say \"hello\"")))
                    .isEqualTo("{\"say \\\"hello\\\"\"}");
        }
    }

    @Nested
    @DisplayName("blankToNull helper")
    class BlankToNullTests {

        @Test
        @DisplayName("should return null for null input")
        void shouldReturnNullForNull() {
            assertThat(CatalogResourceService.blankToNull(null)).isNull();
        }

        @Test
        @DisplayName("should return null for blank string")
        void shouldReturnNullForBlank() {
            assertThat(CatalogResourceService.blankToNull("   ")).isNull();
            assertThat(CatalogResourceService.blankToNull("")).isNull();
        }

        @Test
        @DisplayName("should return original string for non-blank input")
        void shouldReturnOriginalForNonBlank() {
            assertThat(CatalogResourceService.blankToNull("test")).isEqualTo("test");
            assertThat(CatalogResourceService.blankToNull("  test  ")).isEqualTo("  test  ");
        }
    }

    // =========================================================================
    // Validation Tests — warnNonStandardValues
    // =========================================================================

    @Nested
    @DisplayName("Validation — warnNonStandardValues")
    class ValidationTests {

        @Test
        @DisplayName("should warn for non-standard temas values")
        void shouldWarnForNonStandardTemas() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("Test")
                    .temas(List.of("VALID_TEMA", "INVALID_TEMA"))
                    .build();

            CatalogResource saved = catalogResourceBuilder(1L)
                    .temas(List.of("VALID_TEMA", "INVALID_TEMA"))
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.TEMAS.getValue()), anyList()))
                    .thenReturn(List.of(vocab(1L, CatalogVocabularyType.TEMAS.getValue(), "VALID_TEMA", "Valid Tema", "Valid Tema", 1)));

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result).isNotNull();
            verify(vocabularyRepository).findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.TEMAS.getValue()), anyList());
        }

        @Test
        @DisplayName("should not warn when all values are standard")
        void shouldNotWarnWhenAllValuesStandard() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("Test")
                    .temas(List.of("VALID_TEMA"))
                    .tipoConteudo("PLATAFORMA")
                    .build();

            CatalogResource saved = catalogResourceBuilder(1L)
                    .temas(List.of("VALID_TEMA"))
                    .tipoConteudo("PLATAFORMA")
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.TEMAS.getValue()), anyList()))
                    .thenReturn(List.of(vocab(1L, CatalogVocabularyType.TEMAS.getValue(), "VALID_TEMA", "Valid Tema", "Valid Tema", 1)));
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.TIPO_CONTEUDO.getValue()), anyList()))
                    .thenReturn(List.of(vocab(2L, CatalogVocabularyType.TIPO_CONTEUDO.getValue(), "PLATAFORMA", "Plataforma", "Platform", 1)));

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result).isNotNull();
        }

        @Test
        @DisplayName("should not warn when temas is null")
        void shouldNotWarnWhenTemasNull() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("Test")
                    .temas(null)
                    .build();

            CatalogResource saved = catalogResourceBuilder(1L)
                    .temas(null)
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result).isNotNull();
            verify(vocabularyRepository, never()).findByVocabularyTypeAndValueIn(anyString(), anyList());
        }

        @Test
        @DisplayName("should warn for non-standard single-value fields like tipoConteudo")
        void shouldWarnForNonStandardSingleValueFields() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("Test")
                    .tipoConteudo("INVALID_TYPE")
                    .ambitoTerritorial("INVALID_AMBITO")
                    .build();

            CatalogResource saved = catalogResourceBuilder(1L)
                    .tipoConteudo("INVALID_TYPE")
                    .ambitoTerritorial("INVALID_AMBITO")
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.TIPO_CONTEUDO.getValue()), anyList()))
                    .thenReturn(List.of());
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.AMBITO_TERRITORIAL.getValue()), anyList()))
                    .thenReturn(List.of());

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result).isNotNull();
            verify(vocabularyRepository).findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.TIPO_CONTEUDO.getValue()), anyList());
            verify(vocabularyRepository).findByVocabularyTypeAndValueIn(eq(CatalogVocabularyType.AMBITO_TERRITORIAL.getValue()), anyList());
        }

        @Test
        @DisplayName("should not warn when temas is empty list")
        void shouldNotWarnWhenTemasEmpty() {
            CreateCatalogResourceRequest request = CreateCatalogResourceRequest.builder()
                    .titulo("Test")
                    .temas(List.of())
                    .build();

            CatalogResource saved = catalogResourceBuilder(1L)
                    .temas(List.of())
                    .build();
            when(resourceRepository.save(any(CatalogResource.class))).thenReturn(saved);

            CatalogResourceDto result = service.create(request, "admin-user");

            assertThat(result).isNotNull();
            verify(vocabularyRepository, never()).findByVocabularyTypeAndValueIn(anyString(), anyList());
        }
    }

    // =========================================================================
    // DTO Conversion Tests
    // =========================================================================

    @Nested
    @DisplayName("DTO Conversion")
    class DtoConversionTests {

        @Test
        @DisplayName("toDto should map all entity fields to DTO")
        void toDtoMapsAllFields() {
            LocalDateTime now = LocalDateTime.now();
            CatalogResource entity = catalogResourceBuilder(1L)
                    .titulo("Full Test")
                    .sigla("FT")
                    .descricaoCurta("Short description")
                    .useEsteRecursoPara("Use for testing")
                    .temas(List.of("tema1", "tema2"))
                    .tipoConteudo("PLATAFORMA")
                    .sistemaFonte(List.of("SNIG"))
                    .ambitoTerritorial("NACIONAL")
                    .publicoAlvo(List.of("Todos"))
                    .necessidadesUtilizador(List.of("Need 1"))
                    .perguntasAssociadas(List.of("Question?"))
                    .palavrasChave(List.of("key1", "key2"))
                    .linkPrincipal("https://example.com")
                    .linkMapa("https://map.example.com")
                    .linkDownload("https://download.example.com")
                    .linkMetadados("https://metadata.example.com")
                    .linkApiServico("https://api.example.com")
                    .linkDocumentacao("https://docs.example.com")
                    .disponibilidadeAcesso(List.of("Free"))
                    .prioridade(Prioridade.ALTA)
                    .badgeTexto("NEW")
                    .imagemUrl("https://img.example.com.jpg")
                    .imagemAltText("Test image")
                    .createdAt(now)
                    .updatedAt(now)
                    .createdBy("creator")
                    .updatedBy("updater")
                    .build();

            when(resourceRepository.findById(1L)).thenReturn(Optional.of(entity));

            CatalogResourceDto result = service.getById(1L);

            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getTitulo()).isEqualTo("Full Test");
            assertThat(result.getSigla()).isEqualTo("FT");
            assertThat(result.getDescricaoCurta()).isEqualTo("Short description");
            assertThat(result.getTemas()).containsExactly("tema1", "tema2");
            assertThat(result.getTipoConteudo()).isEqualTo("PLATAFORMA");
            assertThat(result.getSistemaFonte()).containsExactly("SNIG");
            assertThat(result.getAmbitoTerritorial()).isEqualTo("NACIONAL");
            assertThat(result.getPrioridade()).isEqualTo(Prioridade.ALTA);
            assertThat(result.getBadgeTexto()).isEqualTo("NEW");
            assertThat(result.getCreatedBy()).isEqualTo("creator");
            assertThat(result.getUpdatedBy()).isEqualTo("updater");
        }
    }

    // =========================================================================
    // Duplicate
    // =========================================================================

    @Nested
    @DisplayName("duplicate")
    class DuplicateTests {

        @Test
        @DisplayName("should duplicate a catalog resource with title prefixed and estado RASCUNHO")
        void shouldDuplicateWithPrefixedTitleAndRascunhoEstado() {
            CatalogResource original = catalogResourceBuilder(1L)
                    .titulo("SNIG")
                    .estado(EstadoRecurso.ATIVO)
                    .idioma(Idioma.PT)
                    .sigla("SN")
                    .descricaoCurta("Desc")
                    .temas(List.of("Tema1"))
                    .tipoConteudo("PLATAFORMA")
                    .sistemaFonte(List.of("Sistema1"))
                    .ambitoTerritorial("Nacional")
                    .publicoAlvo(List.of("Publico1"))
                    .necessidadesUtilizador(List.of("Nec1"))
                    .perguntasAssociadas(List.of("Perg1"))
                    .palavrasChave(List.of("kw1"))
                    .linkPrincipal("https://example.com")
                    .linkMapa("https://map.example.com")
                    .linkDownload("https://download.example.com")
                    .linkMetadados("https://meta.example.com")
                    .linkApiServico("https://api.example.com")
                    .linkDocumentacao("https://docs.example.com")
                    .disponibilidadeAcesso(List.of("Online"))
                    .prioridade(Prioridade.ALTA)
                    .badgeTexto("Novo")
                    .imagemUrl("https://img.example.com")
                    .imagemAltText("Image")
                    .build();

            when(resourceRepository.findById(1L)).thenReturn(Optional.of(original));
            when(resourceRepository.save(any(CatalogResource.class))).thenAnswer(invocation -> {
                CatalogResource r = invocation.getArgument(0);
                r.setId(2L);
                return r;
            });
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(anyString(), anyList())).thenReturn(List.of());

            CatalogResourceDto result = service.duplicate(1L, "admin-user");

            assertThat(result).isNotNull();
            assertThat(result.getTitulo()).isEqualTo("Cópia de SNIG");
            assertThat(result.getEstado()).isEqualTo(EstadoRecurso.RASCUNHO);
            verify(resourceRepository).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should copy all fields from original resource")
        void shouldCopyAllFields() {
            CatalogResource original = catalogResourceBuilder(1L)
                    .titulo("Original")
                    .estado(EstadoRecurso.ATIVO)
                    .idioma(Idioma.EN)
                    .sigla("OR")
                    .descricaoCurta("Short desc")
                    .useEsteRecursoPara("Use this")
                    .temas(List.of("T1", "T2"))
                    .tipoConteudo("DADOS")
                    .sistemaFonte(List.of("S1"))
                    .ambitoTerritorial("Nacional")
                    .publicoAlvo(List.of("PA1"))
                    .necessidadesUtilizador(List.of("N1"))
                    .perguntasAssociadas(List.of("Q1"))
                    .palavrasChave(List.of("kw1", "kw2"))
                    .linkPrincipal("https://example.com")
                    .linkMapa("https://map.example.com")
                    .linkDownload("https://download.example.com")
                    .linkMetadados("https://meta.example.com")
                    .linkApiServico("https://api.example.com")
                    .linkDocumentacao("https://docs.example.com")
                    .disponibilidadeAcesso(List.of("Online", "Gratuito"))
                    .prioridade(Prioridade.ALTA)
                    .badgeTexto("Badge")
                    .imagemUrl("https://img.example.com")
                    .imagemAltText("Alt text")
                    .build();

            when(resourceRepository.findById(1L)).thenReturn(Optional.of(original));
            when(resourceRepository.save(any(CatalogResource.class))).thenAnswer(invocation -> {
                CatalogResource r = invocation.getArgument(0);
                r.setId(2L);
                return r;
            });
            when(vocabularyRepository.findByVocabularyTypeAndValueIn(anyString(), anyList())).thenReturn(List.of());

            CatalogResourceDto result = service.duplicate(1L, "admin-user");

            assertThat(result).isNotNull();
            assertThat(result.getIdioma()).isEqualTo(Idioma.EN);
            assertThat(result.getSigla()).isEqualTo("OR");
            assertThat(result.getDescricaoCurta()).isEqualTo("Short desc");
            assertThat(result.getUseEsteRecursoPara()).isEqualTo("Use this");
            assertThat(result.getTemas()).containsExactly("T1", "T2");
            assertThat(result.getTipoConteudo()).isEqualTo("DADOS");
            assertThat(result.getSistemaFonte()).containsExactly("S1");
            assertThat(result.getAmbitoTerritorial()).isEqualTo("Nacional");
            assertThat(result.getPrioridade()).isEqualTo(Prioridade.ALTA);
            assertThat(result.getBadgeTexto()).isEqualTo("Badge");
        }

        @Test
        @DisplayName("should throw when source resource not found")
        void shouldThrowWhenSourceNotFound() {
            when(resourceRepository.findById(999L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.duplicate(999L, "admin-user"))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Catalog resource not found: 999");

            verify(resourceRepository, never()).save(any(CatalogResource.class));
        }

        @Test
        @DisplayName("should set createdBy and updatedBy to the requesting user")
        void shouldSetCreatedByAndUpdatedBy() {
            CatalogResource original = catalogResourceBuilder(1L)
                    .titulo("Test")
                    .build();

            when(resourceRepository.findById(1L)).thenReturn(Optional.of(original));
            when(resourceRepository.save(any(CatalogResource.class))).thenAnswer(invocation -> {
                CatalogResource r = invocation.getArgument(0);
                r.setId(2L);
                return r;
            });

            service.duplicate(1L, "duplicating-user");

            ArgumentCaptor<CatalogResource> captor = ArgumentCaptor.forClass(CatalogResource.class);
            verify(resourceRepository).save(captor.capture());
            CatalogResource saved = captor.getValue();
            assertThat(saved.getCreatedBy()).isEqualTo("duplicating-user");
            assertThat(saved.getUpdatedBy()).isEqualTo("duplicating-user");
        }
    }

    // =========================================================================
    // CSV Export Tests
    // =========================================================================

    @Nested
    @DisplayName("CSV Export")
    class ExportCsvTests {

        @Test
        @DisplayName("exportAllToCsv returns CSV with BOM and header row")
        void exportCsvReturnsHeaderWithBom() {
            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of()));

            byte[] result = service.exportAllToCsv(null, null, null);

            String csv = new String(result, java.nio.charset.StandardCharsets.UTF_8);
            assertThat(csv).startsWith("\uFEFF");
            assertThat(csv).contains("id,titulo,sigla,estado,idioma,tipoConteudo");
        }

        @Test
        @DisplayName("exportAllToCsv with no records returns only header row")
        void exportCsvWithNoRecordsReturnsOnlyHeader() {
            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of()));

            byte[] result = service.exportAllToCsv(null, null, null);

            String csv = new String(result, java.nio.charset.StandardCharsets.UTF_8);
            // BOM + header line + CRLF = only one data line
            String[] lines = csv.split("\r\n|\n");
            assertThat(lines).hasSize(1); // only header
        }

        @Test
        @DisplayName("exportAllToCsv serializes multiple records with all fields")
        void exportCsvSerializesMultipleRecords() {
            CatalogResource r1 = catalogResourceBuilder(1L)
                    .titulo("Resource One")
                    .sigla("R1")
                    .estado(EstadoRecurso.ATIVO)
                    .idioma(Idioma.PT)
                    .tipoConteudo("DADOS")
                    .sistemaFonte(List.of("SNIG", "SNIRH"))
                    .ambitoTerritorial("NACIONAL")
                    .temas(List.of("Cadastro"))
                    .publicoAlvo(List.of("Todos"))
                    .prioridade(Prioridade.ALTA)
                    .linkPrincipal("https://example.com")
                    .descricaoCurta("Short description")
                    .createdBy("admin")
                    .updatedBy("admin")
                    .build();

            CatalogResource r2 = catalogResourceBuilder(2L)
                    .titulo("Resource Two")
                    .estado(EstadoRecurso.RASCUNHO)
                    .idioma(Idioma.EN)
                    .prioridade(Prioridade.MEDIA)
                    .build();

            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of(r1, r2)));

            byte[] result = service.exportAllToCsv(null, null, null);

            String csv = new String(result, java.nio.charset.StandardCharsets.UTF_8);
            String[] lines = csv.split("\r\n|\n");
            assertThat(lines).hasSize(3); // header + 2 data rows
            assertThat(lines[1]).startsWith("1,Resource One,R1,ATIVO,PT,DADOS");
            assertThat(lines[2]).startsWith("2,Resource Two,,RASCUNHO,EN,");
        }

        @Test
        @DisplayName("exportAllToCsv escapes commas and quotes per RFC 4180")
        void exportCsvEscapesSpecialCharacters() {
            CatalogResource r = catalogResourceBuilder(1L)
                    .titulo("Title, with comma")
                    .descricaoCurta("Has \"quotes\" inside")
                    .linkPrincipal("https://example.com/path?a=1&b=2")
                    .build();

            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of(r)));

            byte[] result = service.exportAllToCsv(null, null, null);

            String csv = new String(result, java.nio.charset.StandardCharsets.UTF_8);
            assertThat(csv).contains("\"Title, with comma\"");
            assertThat(csv).contains("\"Has \"\"quotes\"\" inside\"");
        }

        @Test
        @DisplayName("exportAllToCsv with filters passes them to repository")
        void exportCsvPassesFiltersToRepository() {
            when(resourceRepository.findForAdmin(eq(EstadoRecurso.ATIVO), eq(Idioma.PT), eq("%snig%"), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of()));

            service.exportAllToCsv(EstadoRecurso.ATIVO, Idioma.PT, "snig");

            verify(resourceRepository).findForAdmin(eq(EstadoRecurso.ATIVO), eq(Idioma.PT), eq("%snig%"), any(Pageable.class));
        }

        @Test
        @DisplayName("exportAllToCsv joins list fields with semicolons")
        void exportCsvJoinsListsWithSemicolons() {
            CatalogResource r = catalogResourceBuilder(1L)
                    .titulo("Test")
                    .temas(List.of("T1", "T2"))
                    .sistemaFonte(List.of("S1"))
                    .publicoAlvo(List.of("PA1", "PA2", "PA3"))
                    .build();

            when(resourceRepository.findForAdmin(isNull(), isNull(), isNull(), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(List.of(r)));

            byte[] result = service.exportAllToCsv(null, null, null);

            String csv = new String(result, java.nio.charset.StandardCharsets.UTF_8);
            assertThat(csv).contains("T1;T2");
            assertThat(csv).contains("PA1;PA2;PA3");
        }
    }

    // =========================================================================
    // Helper Methods
    // =========================================================================

    private static CatalogVocabulary vocab(Long id, String type, String value, String labelPt, String labelEn, int sortOrder) {
        return CatalogVocabulary.builder()
                .id(id)
                .vocabularyType(type)
                .value(value)
                .labelPt(labelPt)
                .labelEn(labelEn)
                .sortOrder(sortOrder)
                .build();
    }

    private static CatalogResource.CatalogResourceBuilder catalogResourceBuilder(long id) {
        return CatalogResource.builder()
                .id(id)
                .estado(EstadoRecurso.ATIVO)
                .idioma(Idioma.PT)
                .prioridade(Prioridade.MEDIA)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now());
    }
}
