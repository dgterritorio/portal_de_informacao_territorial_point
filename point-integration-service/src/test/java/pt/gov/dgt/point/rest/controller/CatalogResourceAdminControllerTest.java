package pt.gov.dgt.point.rest.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import pt.gov.dgt.point.rest.dto.CatalogResourceDto;
import pt.gov.dgt.point.rest.dto.CatalogVocabularyDto;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;
import pt.gov.dgt.point.rest.entity.CatalogResource.Idioma;
import pt.gov.dgt.point.rest.service.CatalogResourceService;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("CatalogResourceAdminController — Filter Endpoints")
class CatalogResourceAdminControllerTest {

    @Mock
    private CatalogResourceService service;

    private CatalogResourceAdminController controller;

    @BeforeEach
    void setUp() {
        controller = new CatalogResourceAdminController(service);
    }

    @Test
    @DisplayName("GET /filters/temas should return vocabulary DTOs")
    void getTemasReturnsVocabularyDtos() {
        List<CatalogVocabularyDto> dtos = List.of(
                new CatalogVocabularyDto("TEMAS", "Cadastro", "Cadastro", "Cadastre")
        );
        when(service.getDistinctTemas()).thenReturn(dtos);

        var response = controller.getTemas();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).hasSize(1);
        assertThat(response.getBody().get(0).value()).isEqualTo("Cadastro");
    }

    @Test
    @DisplayName("GET /filters/tipos-conteudo should return vocabulary DTOs")
    void getTiposConteudoReturnsVocabularyDtos() {
        List<CatalogVocabularyDto> dtos = List.of(
                new CatalogVocabularyDto("TIPO_CONTEUDO", "PLATAFORMA", "Plataforma", "Platform")
        );
        when(service.getDistinctTipoConteudo()).thenReturn(dtos);

        var response = controller.getTiposConteudo();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).hasSize(1);
        assertThat(response.getBody().get(0).value()).isEqualTo("PLATAFORMA");
        assertThat(response.getBody().get(0).labelPt()).isEqualTo("Plataforma");
        assertThat(response.getBody().get(0).labelEn()).isEqualTo("Platform");
    }

    @Test
    @DisplayName("GET /filters/sistemas-fonte should return vocabulary DTOs")
    void getSistemasFonteReturnsVocabularyDtos() {
        when(service.getDistinctSistemaFonte()).thenReturn(List.of());

        var response = controller.getSistemasFonte();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isEmpty();
    }

    @Test
    @DisplayName("GET /filters/publicos-alvo should return vocabulary DTOs")
    void getPublicosAlvoReturnsVocabularyDtos() {
        List<CatalogVocabularyDto> dtos = List.of(
                new CatalogVocabularyDto("PUBLICOS_ALVO", "Todos", "Todos", "All")
        );
        when(service.getDistinctPublicoAlvo()).thenReturn(dtos);

        var response = controller.getPublicosAlvo();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody().get(0).value()).isEqualTo("Todos");
    }

    @Test
    @DisplayName("GET /filters/ambitos-territoriais should return vocabulary DTOs")
    void getAmbitosTerritoriaisReturnsVocabularyDtos() {
        List<CatalogVocabularyDto> dtos = List.of(
                new CatalogVocabularyDto("AMBITO_TERRITORIAL", "NACIONAL", "Nacional", "National"),
                new CatalogVocabularyDto("AMBITO_TERRITORIAL", "MUNICIPAL", "Municipal", "Municipal")
        );
        when(service.getDistinctAmbitoTerritorial()).thenReturn(dtos);

        var response = controller.getAmbitosTerritoriais();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).hasSize(2);
        assertThat(response.getBody().get(0).value()).isEqualTo("NACIONAL");
        assertThat(response.getBody().get(1).value()).isEqualTo("MUNICIPAL");
    }

    @Nested
    @DisplayName("GET / — list endpoint")
    class GetAllTests {

        @Test
        @DisplayName("no params: calls service with nulls and defaults")
        void noParamsUsesDefaults() {
            when(service.getAll(0, 20, null, null, null, "titulo", "ASC"))
                    .thenReturn(Page.empty());

            var response = controller.getAll(0, 20, null, null, null, "titulo", "ASC");

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            verify(service).getAll(0, 20, null, null, null, "titulo", "ASC");
        }

        @Test
        @DisplayName("all params forwarded to service")
        void allParamsForwardedToService() {
            when(service.getAll(1, 10, EstadoRecurso.ATIVO, Idioma.EN, "SNIG", "prioridade", "DESC"))
                    .thenReturn(Page.empty());

            var response = controller.getAll(1, 10, EstadoRecurso.ATIVO, Idioma.EN, "SNIG", "prioridade", "DESC");

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            verify(service).getAll(1, 10, EstadoRecurso.ATIVO, Idioma.EN, "SNIG", "prioridade", "DESC");
        }
    }

    @Nested
    @DisplayName("POST /{id}/duplicate — duplicate endpoint")
    class DuplicateTests {

        @Test
        @DisplayName("should return 201 with duplicated resource")
        void shouldReturnCreatedWhenDuplicating() {
            CatalogResourceDto duplicatedDto = CatalogResourceDto.builder()
                    .id(2L)
                    .titulo("Cópia de SNIG")
                    .estado(EstadoRecurso.RASCUNHO)
                    .idioma(Idioma.PT)
                    .build();

            Authentication authentication = createAuthentication("admin-user");
            when(service.duplicate(1L, "admin-user")).thenReturn(duplicatedDto);

            var response = controller.duplicate(authentication, 1L);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getId()).isEqualTo(2L);
            assertThat(response.getBody().getTitulo()).isEqualTo("Cópia de SNIG");
            assertThat(response.getBody().getEstado()).isEqualTo(EstadoRecurso.RASCUNHO);
            verify(service).duplicate(1L, "admin-user");
        }

        @Test
        @DisplayName("should return 404 when source resource not found")
        void shouldReturnNotFoundWhenSourceNotFound() {
            Authentication authentication = createAuthentication("admin-user");
            when(service.duplicate(999L, "admin-user"))
                    .thenThrow(new IllegalArgumentException("Catalog resource not found: 999"));

            var response = controller.duplicate(authentication, 999L);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        }

        private Authentication createAuthentication(String username) {
            return new Authentication() {
                @Override
                public String getName() { return username; }
                @Override
                public java.util.Collection<? extends org.springframework.security.core.GrantedAuthority> getAuthorities() { return List.of(); }
                @Override
                public Object getCredentials() { return null; }
                @Override
                public Object getDetails() { return null; }
                @Override
                public Object getPrincipal() { return username; }
                @Override
                public boolean isAuthenticated() { return true; }
                @Override
                public void setAuthenticated(boolean isAuthenticated) throws IllegalArgumentException {}
            };
        }
    }

    @Nested
    @DisplayName("GET /export/csv — CSV export endpoint")
    class ExportCsvTests {

        @Test
        @DisplayName("should return 200 with text/csv content type")
        void shouldReturnCsvContentType() {
            byte[] csvData = "\uFEFFid,titulo\r\n1,Test\r\n".getBytes(StandardCharsets.UTF_8);
            when(service.exportAllToCsv(null, null, null)).thenReturn(csvData);

            var response = controller.exportCsv(null, null, null);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getHeaders().getContentType()).isNotNull();
            assertThat(response.getHeaders().getContentType().includes(MediaType.parseMediaType("text/csv"))).isTrue();
        }

        @Test
        @DisplayName("should return Content-Disposition attachment header with filename")
        void shouldReturnContentDispositionAttachment() {
            byte[] csvData = "\uFEFFid,titulo\r\n".getBytes(StandardCharsets.UTF_8);
            when(service.exportAllToCsv(null, null, null)).thenReturn(csvData);

            var response = controller.exportCsv(null, null, null);

            assertThat(response.getHeaders().getFirst("Content-Disposition")).startsWith("attachment; filename=\"catalog_export_");
            assertThat(response.getHeaders().getFirst("Content-Disposition")).endsWith(".csv\"");
        }

        @Test
        @DisplayName("should forward estado, idioma, and query filters to service")
        void shouldForwardFiltersToService() {
            byte[] csvData = new byte[0];
            when(service.exportAllToCsv(EstadoRecurso.ATIVO, Idioma.PT, "snig")).thenReturn(csvData);

            var response = controller.exportCsv(EstadoRecurso.ATIVO, Idioma.PT, "snig");

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            verify(service).exportAllToCsv(EstadoRecurso.ATIVO, Idioma.PT, "snig");
        }

        @Test
        @DisplayName("should return CSV body from service")
        void shouldReturnCsvBodyFromService() {
            byte[] csvData = "\uFEFFid,titulo\r\n1,Test\r\n".getBytes(StandardCharsets.UTF_8);
            when(service.exportAllToCsv(null, null, null)).thenReturn(csvData);

            var response = controller.exportCsv(null, null, null);

            assertThat(response.getBody()).isEqualTo(csvData);
        }
    }
}
