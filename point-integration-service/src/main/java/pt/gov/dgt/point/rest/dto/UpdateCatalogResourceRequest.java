package pt.gov.dgt.point.rest.dto;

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
 * Request DTO for updating an existing catalog resource.
 * All fields are optional — only provided fields will be updated.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateCatalogResourceRequest {

    private EstadoRecurso estado;
    private Idioma idioma;

    @Size(max = 500, message = "Title must not exceed 500 characters")
    private String titulo;

    @Size(max = 100)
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
    private Prioridade prioridade;

    // Presentation
    @Size(max = 100)
    private String badgeTexto;
    @Size(max = 1000)
    private String imagemUrl;
    @Size(max = 500)
    private String imagemAltText;
}
