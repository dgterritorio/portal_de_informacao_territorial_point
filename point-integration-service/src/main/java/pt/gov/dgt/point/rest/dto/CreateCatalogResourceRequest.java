package pt.gov.dgt.point.rest.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;
import pt.gov.dgt.point.rest.entity.CatalogResource.Idioma;
import pt.gov.dgt.point.rest.entity.CatalogResource.Prioridade;

import java.util.List;

/**
 * Request DTO for creating a new catalog resource.
 * ID is auto-assigned by the database; do not include it in the request.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateCatalogResourceRequest {

    @Builder.Default
    private EstadoRecurso estado = EstadoRecurso.ATIVO;

    @Builder.Default
    private Idioma idioma = Idioma.PT;

    @NotBlank(message = "Title is required")
    @Size(max = 500, message = "Title must not exceed 500 characters")
    private String titulo;

    @Size(max = 100, message = "Acronym must not exceed 100 characters")
    private String sigla;

    private String descricaoCurta;
    private String useEsteRecursoPara;

    // Classification
    private List<String> temas;
    private String tipoConteudo;
    private List<String> sistemaFonte;
    private String ambitoTerritorial;

    // Search & orientation
    private List<String> publicoAlvo;
    private List<String> necessidadesUtilizador;
    private List<String> perguntasAssociadas;
    private List<String> palavrasChave;

    // Links
    @Size(max = 1000)
    private String linkPrincipal;
    @Size(max = 1000)
    private String linkMapa;
    @Size(max = 1000)
    private String linkDownload;
    @Size(max = 1000)
    private String linkMetadados;
    @Size(max = 1000)
    private String linkApiServico;
    @Size(max = 1000)
    private String linkDocumentacao;

    // Data & maintenance
    private List<String> disponibilidadeAcesso;

    @Builder.Default
    private Prioridade prioridade = Prioridade.MEDIA;

    // Presentation
    @Size(max = 100)
    private String badgeTexto;
    @Size(max = 1000)
    private String imagemUrl;
    @Size(max = 500)
    private String imagemAltText;
}
