package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CatalogResource;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;

import java.util.List;

/**
 * Repository for CatalogResource entity operations.
 * Provides full-text search across title, description, keywords, and questions,
 * plus multi-criteria filtering with PostgreSQL array operators.
 */
@Repository
public interface CatalogResourceRepository extends JpaRepository<CatalogResource, Long> {

    /**
     * Find all resources ordered by priority then creation date.
     */
    Page<CatalogResource> findAllByOrderByPrioridadeAscCreatedAtDesc(Pageable pageable);

    /**
     * Find all active resources ordered by priority then creation date.
     */
    Page<CatalogResource> findByEstadoOrderByPrioridadeAscCreatedAtDesc(EstadoRecurso estado, Pageable pageable);

    /**
     * Admin list with optional LIKE search (id, titulo, sigla), idioma filter, and JPA dynamic sort.
     * Pass null for estado, idioma or queryPattern to skip those filters.
     * queryPattern must already be a lowercase %pattern% string (e.g. "%snig%").
     * LOWER() is applied only to the field side to avoid Hibernate binding the
     * parameter as bytea on PostgreSQL.
     */
    @Query("""
        SELECT r FROM CatalogResource r
        WHERE (:estado IS NULL OR r.estado = :estado)
        AND (:idioma IS NULL OR r.idioma = :idioma)
        AND (:queryPattern IS NULL OR (
             LOWER(r.titulo) LIKE :queryPattern OR
             (r.sigla IS NOT NULL AND LOWER(r.sigla) LIKE :queryPattern)))
        """)
    Page<CatalogResource> findForAdmin(
            @Param("estado") EstadoRecurso estado,
            @Param("idioma") CatalogResource.Idioma idioma,
            @Param("queryPattern") String queryPattern,
            Pageable pageable);

    /**
     * Full-text search across title, description, keywords, and questions with optional filters.
     * Uses PostgreSQL full-text search (to_tsvector/to_tsquery) for ranking.
     * All array filter params are passed as PostgreSQL text[] literals (e.g. "{val1,val2}").
     * A NULL param means "no filter on this dimension".
     * The idioma parameter filters by language and selects the appropriate text search config
     * ('portuguese' for PT, 'english' for EN).
     */
    @Query(value = """
        SELECT r.* FROM catalog_resources r
        WHERE (:query IS NULL OR :query = ''
               OR to_tsvector(CAST(CASE WHEN :idioma = 'EN' THEN 'english' ELSE 'portuguese' END AS regconfig),
                   COALESCE(r.titulo, '') || ' ' ||
                   COALESCE(r.descricao_curta, '') || ' ' ||
                   COALESCE(r.sigla, '') || ' ' ||
                   COALESCE(array_to_string(r.sistema_fonte, ' '), '') || ' ' ||
                   COALESCE(array_to_string(r.palavras_chave, ' '), '') || ' ' ||
                   COALESCE(array_to_string(r.perguntas_associadas, ' '), '')
               ) @@ plainto_tsquery(CAST(CASE WHEN :idioma = 'EN' THEN 'english' ELSE 'portuguese' END AS regconfig), :query))
          AND (:estado IS NULL OR r.estado = CAST(:estado AS VARCHAR))
          AND (:idioma IS NULL OR r.idioma = CAST(:idioma AS VARCHAR))
          AND (:tiposConteudoStr IS NULL OR r.tipo_conteudo = ANY(CAST(:tiposConteudoStr AS text[])))
          AND (:sistemaFonteStr IS NULL OR r.sistema_fonte && CAST(:sistemaFonteStr AS text[]))
          AND (:ambitosStr IS NULL OR r.ambito_territorial = ANY(CAST(:ambitosStr AS text[])))
          AND (:temasStr IS NULL OR r.temas && CAST(:temasStr AS text[]))
          AND (:publicosAlvoStr IS NULL OR r.publico_alvo && CAST(:publicosAlvoStr AS text[]))
          AND (:prioridade IS NULL OR r.prioridade = CAST(:prioridade AS VARCHAR))
        ORDER BY
          CASE r.prioridade WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 WHEN 'BAIXA' THEN 3 END,
          r.created_at DESC
        """,
        countQuery = """
        SELECT COUNT(r.id) FROM catalog_resources r
        WHERE (:query IS NULL OR :query = ''
               OR to_tsvector(CAST(CASE WHEN :idioma = 'EN' THEN 'english' ELSE 'portuguese' END AS regconfig),
                   COALESCE(r.titulo, '') || ' ' ||
                   COALESCE(r.descricao_curta, '') || ' ' ||
                   COALESCE(r.sigla, '') || ' ' ||
                   COALESCE(array_to_string(r.sistema_fonte, ' '), '') || ' ' ||
                   COALESCE(array_to_string(r.palavras_chave, ' '), '') || ' ' ||
                   COALESCE(array_to_string(r.perguntas_associadas, ' '), '')
               ) @@ plainto_tsquery(CAST(CASE WHEN :idioma = 'EN' THEN 'english' ELSE 'portuguese' END AS regconfig), :query))
          AND (:estado IS NULL OR r.estado = CAST(:estado AS VARCHAR))
          AND (:idioma IS NULL OR r.idioma = CAST(:idioma AS VARCHAR))
          AND (:tiposConteudoStr IS NULL OR r.tipo_conteudo = ANY(CAST(:tiposConteudoStr AS text[])))
          AND (:sistemaFonteStr IS NULL OR r.sistema_fonte && CAST(:sistemaFonteStr AS text[]))
          AND (:ambitosStr IS NULL OR r.ambito_territorial = ANY(CAST(:ambitosStr AS text[])))
          AND (:temasStr IS NULL OR r.temas && CAST(:temasStr AS text[]))
          AND (:publicosAlvoStr IS NULL OR r.publico_alvo && CAST(:publicosAlvoStr AS text[]))
          AND (:prioridade IS NULL OR r.prioridade = CAST(:prioridade AS VARCHAR))
        """,
        nativeQuery = true)
    Page<CatalogResource> search(
            @Param("query") String query,
            @Param("estado") String estado,
            @Param("tiposConteudoStr") String tiposConteudoStr,
            @Param("sistemaFonteStr") String sistemaFonteStr,
            @Param("ambitosStr") String ambitosStr,
            @Param("temasStr") String temasStr,
            @Param("publicosAlvoStr") String publicosAlvoStr,
            @Param("prioridade") String prioridade,
            @Param("idioma") String idioma,
            Pageable pageable);

    /**
     * Get distinct temas from active resources.
     */
    @Query(value = """
        SELECT DISTINCT unnest(r.temas) AS tema
        FROM catalog_resources r
        WHERE r.estado = 'ATIVO' AND r.temas IS NOT NULL
        ORDER BY tema
        """, nativeQuery = true)
    List<String> findDistinctTemas();

    /**
     * Get distinct content types from active resources.
     */
    @Query("SELECT DISTINCT r.tipoConteudo FROM CatalogResource r WHERE r.estado = 'ATIVO' AND r.tipoConteudo IS NOT NULL ORDER BY r.tipoConteudo")
    List<String> findDistinctTipoConteudo();

    /**
     * Get distinct target audiences from active resources.
     */
    @Query(value = """
        SELECT DISTINCT unnest(r.publico_alvo) AS publico
        FROM catalog_resources r
        WHERE r.estado = 'ATIVO' AND r.publico_alvo IS NOT NULL
        ORDER BY publico
        """, nativeQuery = true)
    List<String> findDistinctPublicoAlvo();
}
