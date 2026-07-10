package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;
import pt.gov.dgt.point.rest.entity.CatalogResource.Idioma;
import pt.gov.dgt.point.rest.entity.CatalogResource.Prioridade;

import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO for catalog resource data transfer to frontends.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class CatalogResourceDto {

    private Long id;
    private EstadoRecurso estado;
    private Idioma idioma;
    private String titulo;
    private String sigla;

    // Descriptions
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
    private String linkPrincipal;
    private String linkMapa;
    private String linkDownload;
    private String linkMetadados;
    private String linkApiServico;
    private String linkDocumentacao;

    // Data & maintenance
    private List<String> disponibilidadeAcesso;
    private Prioridade prioridade;

    // Presentation
    private String badgeTexto;
    private String imagemUrl;
    private String imagemAltText;

    // Audit
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String createdBy;
    private String updatedBy;
}
