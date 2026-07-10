package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * CatalogResource entity for storing rich catalog entries in the PoInT orientation tool.
 * Replaces the old {@code CatalogEntry} with a V15 model featuring 25+ fields
 * organized into 6 logical groups matching the backoffice form tabs.
 * <p>
 * Multi-value fields (temas, publicoAlvo, etc.) are stored as PostgreSQL TEXT[]
 * arrays for efficient GIN indexing and full-text search.
 */
@Entity
@Table(name = "catalog_resources", indexes = {
    @Index(name = "idx_catalog_resources_estado", columnList = "estado"),
    @Index(name = "idx_catalog_resources_idioma", columnList = "idioma"),
    @Index(name = "idx_catalog_resources_tipo_conteudo", columnList = "tipo_conteudo"),
    @Index(name = "idx_catalog_resources_ambito", columnList = "ambito_territorial"),
    @Index(name = "idx_catalog_resources_prioridade", columnList = "prioridade"),
    @Index(name = "idx_catalog_resources_sistema_fonte", columnList = "sistema_fonte"),
    @Index(name = "idx_catalog_resources_estado_idioma", columnList = "estado, idioma")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CatalogResource {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    // =========================================================================
    // Tab 1: Identificacao
    // =========================================================================

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", length = 20, nullable = false)
    @Builder.Default
    private EstadoRecurso estado = EstadoRecurso.ATIVO;

    @Enumerated(EnumType.STRING)
    @Column(name = "idioma", length = 10, nullable = false)
    @Builder.Default
    private Idioma idioma = Idioma.PT;

    @Column(name = "titulo", length = 500, nullable = false)
    private String titulo;

    @Column(name = "sigla", length = 100)
    private String sigla;

    // =========================================================================
    // Descriptions
    // =========================================================================

    @Column(name = "descricao_curta", columnDefinition = "TEXT")
    private String descricaoCurta;

    @Column(name = "use_este_recurso_para", columnDefinition = "TEXT")
    private String useEsteRecursoPara;

    // =========================================================================
    // Tab 2: Classificacao
    // =========================================================================

    @Column(name = "temas", columnDefinition = "TEXT[]")
    private List<String> temas;

    @Column(name = "tipo_conteudo", length = 50)
    private String tipoConteudo;

    @Column(name = "sistema_fonte", columnDefinition = "TEXT[]")
    private List<String> sistemaFonte;

    @Column(name = "ambito_territorial", length = 50)
    private String ambitoTerritorial;

    // =========================================================================
    // Tab 3: Pesquisa e orientacao
    // =========================================================================

    @Column(name = "publico_alvo", columnDefinition = "TEXT[]")
    private List<String> publicoAlvo;

    @Column(name = "necessidades_utilizador", columnDefinition = "TEXT[]")
    private List<String> necessidadesUtilizador;

    @Column(name = "perguntas_associadas", columnDefinition = "TEXT[]")
    private List<String> perguntasAssociadas;

    @Column(name = "palavras_chave", columnDefinition = "TEXT[]")
    private List<String> palavrasChave;

    // =========================================================================
    // Tab 4: Links e acoes
    // =========================================================================

    @Column(name = "link_principal", length = 1000)
    private String linkPrincipal;

    @Column(name = "link_mapa", length = 1000)
    private String linkMapa;

    @Column(name = "link_download", length = 1000)
    private String linkDownload;

    @Column(name = "link_metadados", length = 1000)
    private String linkMetadados;

    @Column(name = "link_api_servico", length = 1000)
    private String linkApiServico;

    @Column(name = "link_documentacao", length = 1000)
    private String linkDocumentacao;

    // =========================================================================
    // Tab 5: Dados e manutencao
    // =========================================================================

    @Column(name = "disponibilidade_acesso", columnDefinition = "TEXT[]")
    private List<String> disponibilidadeAcesso;

    @Enumerated(EnumType.STRING)
    @Column(name = "prioridade", length = 10, nullable = false)
    @Builder.Default
    private Prioridade prioridade = Prioridade.MEDIA;

    // =========================================================================
    // Tab 6: Apresentacao
    // =========================================================================

    @Column(name = "badge_texto", length = 100)
    private String badgeTexto;

    @Column(name = "imagem_url", length = 1000)
    private String imagemUrl;

    @Column(name = "imagem_alt_text", length = 500)
    private String imagemAltText;

    // =========================================================================
    // Audit fields
    // =========================================================================

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "updated_by", length = 100)
    private String updatedBy;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // =========================================================================
    // Enums
    // =========================================================================

    /**
     * Entry status / publication state.
     */
    public enum EstadoRecurso {
        ATIVO,
        RASCUNHO,
        INATIVO
    }

    /**
     * Language of the catalog entry.
     */
    public enum Idioma {
        PT,
        EN
    }

    /**
     * Result display priority.
     */
    public enum Prioridade {
        ALTA,
        MEDIA,
        BAIXA
    }
}
