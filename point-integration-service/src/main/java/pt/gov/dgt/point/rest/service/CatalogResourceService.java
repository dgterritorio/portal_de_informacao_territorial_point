package pt.gov.dgt.point.rest.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.CatalogResourceDto;
import pt.gov.dgt.point.rest.dto.CatalogVocabularyDto;
import pt.gov.dgt.point.rest.dto.CreateCatalogResourceRequest;
import pt.gov.dgt.point.rest.dto.UpdateCatalogResourceRequest;
import pt.gov.dgt.point.rest.entity.CatalogResource;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;
import pt.gov.dgt.point.rest.entity.CatalogResource.Idioma;
import pt.gov.dgt.point.rest.entity.CatalogVocabulary;
import pt.gov.dgt.point.rest.entity.CatalogVocabularyType;
import pt.gov.dgt.point.rest.repository.CatalogResourceRepository;
import pt.gov.dgt.point.rest.repository.CatalogVocabularyRepository;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;

/**
 * Service for managing catalog resources (V15 catalog model).
 * Provides CRUD operations, full-text search with filters, and filter metadata
 * sourced from the {@code catalog_vocabularies} database table.
 */
@Slf4j
@Service
public class CatalogResourceService {

    private static final Set<String> SORT_WHITELIST = Set.of("id", "titulo", "estado", "tipoConteudo", "prioridade", "idioma");
    private static final String SORT_DEFAULT = "id";

    private final CatalogResourceRepository repository;
    private final CatalogVocabularyRepository vocabularyRepository;

    public CatalogResourceService(CatalogResourceRepository repository,
                                   CatalogVocabularyRepository vocabularyRepository) {
        this.repository = repository;
        this.vocabularyRepository = vocabularyRepository;
    }

    // =========================================================================
    // Search
    // =========================================================================

    /**
     * Full-text search with optional filters. Results ordered by priority then creation date.
     */
    @Transactional(readOnly = true)
    public Page<CatalogResourceDto> search(String query, String estado,
                                              List<String> tiposConteudo, List<String> sistemaFonte,
                                              List<String> ambitosTerritoriais,
                                              List<String> temas, List<String> publicosAlvo,
                                              String prioridade, String idioma, Pageable pageable) {
        log.debug("Searching catalog: query='{}', estado={}, tiposConteudo={}, sistemaFonte={}, ambitos={}, temas={}, publicosAlvo={}, idioma={}",
                query, estado, tiposConteudo, sistemaFonte, ambitosTerritoriais, temas, publicosAlvo, idioma);

        Pageable paginationOnly = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
        Page<CatalogResource> page = repository.search(
                blankToNull(query),
                blankToNull(estado),
                listToPgArray(tiposConteudo),
                listToPgArray(sistemaFonte),
                listToPgArray(ambitosTerritoriais),
                listToPgArray(temas),
                listToPgArray(publicosAlvo),
                blankToNull(prioridade),
                blankToNull(idioma),
                paginationOnly);

        log.debug("Search returned {} results (page {} of {})",
                page.getNumberOfElements(), page.getNumber(), page.getTotalPages());
        return page.map(this::toDto);
    }

    // =========================================================================
    // CRUD
    // =========================================================================

    @Transactional(readOnly = true)
    public Page<CatalogResourceDto> getAll(int page, int size, EstadoRecurso estado,
                                            CatalogResource.Idioma idioma,
                                            String query, String sortBy, String sortDir) {
        log.debug("Getting catalog resources page={} size={} estado={} idioma={} query={} sortBy={} sortDir={}",
                page, size, estado, idioma, query, sortBy, sortDir);

        String resolvedSortBy = SORT_WHITELIST.contains(sortBy) ? sortBy : SORT_DEFAULT;
        Sort.Direction direction;
        try {
            direction = Sort.Direction.fromString(sortDir != null ? sortDir : "ASC");
        } catch (IllegalArgumentException e) {
            direction = Sort.Direction.ASC;
        }

        String queryPattern = (query != null && !query.isBlank())
                ? "%" + query.toLowerCase() + "%" : null;

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, resolvedSortBy));
        return repository.findForAdmin(estado, idioma, queryPattern, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public CatalogResourceDto getById(Long id) {
        log.debug("Getting catalog resource by id: {}", id);
        CatalogResource resource = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Catalog resource not found: " + id));
        return toDto(resource);
    }

    @Transactional
    public CatalogResourceDto create(CreateCatalogResourceRequest request, String username) {
        log.info("Creating catalog resource: '{}' (by user: {})", request.getTitulo(), username);

        CatalogResource resource = CatalogResource.builder()
                .estado(request.getEstado() != null ? request.getEstado() : EstadoRecurso.ATIVO)
                .idioma(request.getIdioma())
                .titulo(request.getTitulo())
                .sigla(request.getSigla())
                .descricaoCurta(request.getDescricaoCurta())
                .useEsteRecursoPara(request.getUseEsteRecursoPara())
                .temas(request.getTemas())
                .tipoConteudo(request.getTipoConteudo())
                .sistemaFonte(request.getSistemaFonte())
                .ambitoTerritorial(request.getAmbitoTerritorial())
                .publicoAlvo(request.getPublicoAlvo())
                .necessidadesUtilizador(request.getNecessidadesUtilizador())
                .perguntasAssociadas(request.getPerguntasAssociadas())
                .palavrasChave(request.getPalavrasChave())
                .linkPrincipal(request.getLinkPrincipal())
                .linkMapa(request.getLinkMapa())
                .linkDownload(request.getLinkDownload())
                .linkMetadados(request.getLinkMetadados())
                .linkApiServico(request.getLinkApiServico())
                .linkDocumentacao(request.getLinkDocumentacao())
                .disponibilidadeAcesso(request.getDisponibilidadeAcesso())
                .prioridade(request.getPrioridade())
                .badgeTexto(request.getBadgeTexto())
                .imagemUrl(request.getImagemUrl())
                .imagemAltText(request.getImagemAltText())
                .createdBy(username)
                .updatedBy(username)
                .build();

        CatalogResource saved = repository.save(resource);
        warnNonStandardValues(saved);
        log.info("Created catalog resource: {}", saved.getId());
        return toDto(saved);
    }

    @Transactional
    public CatalogResourceDto update(Long id, UpdateCatalogResourceRequest request, String username) {
        log.info("Updating catalog resource: {} (by user: {})", id, username);

        CatalogResource resource = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Catalog resource not found: " + id));

        updateIfNotNull(request::getEstado, resource::setEstado);
        updateIfNotNull(request::getIdioma, resource::setIdioma);
        updateIfNotNull(request::getTitulo, resource::setTitulo);
        updateIfNotNull(request::getSigla, resource::setSigla);
        updateIfNotNull(request::getDescricaoCurta, resource::setDescricaoCurta);
        updateIfNotNull(request::getUseEsteRecursoPara, resource::setUseEsteRecursoPara);
        updateIfNotNull(request::getTemas, resource::setTemas);
        updateIfNotNull(request::getTipoConteudo, resource::setTipoConteudo);
        updateIfNotNull(request::getSistemaFonte, resource::setSistemaFonte);
        updateIfNotNull(request::getAmbitoTerritorial, resource::setAmbitoTerritorial);
        updateIfNotNull(request::getPublicoAlvo, resource::setPublicoAlvo);
        updateIfNotNull(request::getNecessidadesUtilizador, resource::setNecessidadesUtilizador);
        updateIfNotNull(request::getPerguntasAssociadas, resource::setPerguntasAssociadas);
        updateIfNotNull(request::getPalavrasChave, resource::setPalavrasChave);
        updateIfNotNull(request::getLinkPrincipal, resource::setLinkPrincipal);
        updateIfNotNull(request::getLinkMapa, resource::setLinkMapa);
        updateIfNotNull(request::getLinkDownload, resource::setLinkDownload);
        updateIfNotNull(request::getLinkMetadados, resource::setLinkMetadados);
        updateIfNotNull(request::getLinkApiServico, resource::setLinkApiServico);
        updateIfNotNull(request::getLinkDocumentacao, resource::setLinkDocumentacao);
        updateIfNotNull(request::getDisponibilidadeAcesso, resource::setDisponibilidadeAcesso);
        updateIfNotNull(request::getPrioridade, resource::setPrioridade);
        updateIfNotNull(request::getBadgeTexto, resource::setBadgeTexto);
        updateIfNotNull(request::getImagemUrl, resource::setImagemUrl);
        updateIfNotNull(request::getImagemAltText, resource::setImagemAltText);

        resource.setUpdatedBy(username);

        CatalogResource updated = repository.save(resource);
        warnNonStandardValues(updated);
        log.info("Updated catalog resource: {}", updated.getId());
        return toDto(updated);
    }

    /**
     * Applies the supplier's value to the consumer if the value is non-null.
     * This eliminates repetitive null-check boilerplate in update methods.
     */
    private <T> void updateIfNotNull(java.util.function.Supplier<T> valueSupplier, Consumer<T> valueConsumer) {
        T value = valueSupplier.get();
        if (value != null) {
            valueConsumer.accept(value);
        }
    }

    @Transactional
    public void delete(Long id, String username) {
        log.info("Soft-deleting catalog resource: {}", id);

        CatalogResource resource = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Catalog resource not found: " + id));

        resource.setEstado(EstadoRecurso.INATIVO);
        resource.setUpdatedBy(username);
        repository.save(resource);
        log.info("Deleted catalog resource: {} (soft delete)", id);
    }

    @Transactional
    public CatalogResourceDto duplicate(Long id, String username) {
        log.info("Duplicating catalog resource: {} (by user: {})", id, username);

        CatalogResource source = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Catalog resource not found: " + id));

        CatalogResource copy = CatalogResource.builder()
                .titulo("Cópia de " + source.getTitulo())
                .estado(EstadoRecurso.RASCUNHO)
                .idioma(source.getIdioma())
                .sigla(source.getSigla())
                .descricaoCurta(source.getDescricaoCurta())
                .useEsteRecursoPara(source.getUseEsteRecursoPara())
                .temas(source.getTemas())
                .tipoConteudo(source.getTipoConteudo())
                .sistemaFonte(source.getSistemaFonte())
                .ambitoTerritorial(source.getAmbitoTerritorial())
                .publicoAlvo(source.getPublicoAlvo())
                .necessidadesUtilizador(source.getNecessidadesUtilizador())
                .perguntasAssociadas(source.getPerguntasAssociadas())
                .palavrasChave(source.getPalavrasChave())
                .linkPrincipal(source.getLinkPrincipal())
                .linkMapa(source.getLinkMapa())
                .linkDownload(source.getLinkDownload())
                .linkMetadados(source.getLinkMetadados())
                .linkApiServico(source.getLinkApiServico())
                .linkDocumentacao(source.getLinkDocumentacao())
                .disponibilidadeAcesso(source.getDisponibilidadeAcesso())
                .prioridade(source.getPrioridade())
                .badgeTexto(source.getBadgeTexto())
                .imagemUrl(source.getImagemUrl())
                .imagemAltText(source.getImagemAltText())
                .createdBy(username)
                .updatedBy(username)
                .build();

        CatalogResource saved = repository.save(copy);
        warnNonStandardValues(saved);
        log.info("Duplicated catalog resource: {} -> new id: {}", id, saved.getId());
        return toDto(saved);
    }

    // =========================================================================
    // CSV Export
    // =========================================================================

    /**
     * Exports all catalog resources matching the given filters as a UTF-8 CSV byte array.
     * The CSV includes a BOM for Excel compatibility and follows RFC 4180.
     */
    @Transactional(readOnly = true)
    public byte[] exportAllToCsv(EstadoRecurso estado, Idioma idioma, String query) {
        log.debug("Exporting catalog resources to CSV: estado={}, idioma={}, query={}", estado, idioma, query);

        String queryPattern = (query != null && !query.isBlank())
                ? "%" + query.toLowerCase() + "%" : null;

        Page<CatalogResource> page = repository.findForAdmin(estado, idioma, queryPattern, Pageable.unpaged());
        List<CatalogResource> resources = page.getContent();

        StringBuilder sb = new StringBuilder();
        // BOM for Excel UTF-8 compatibility
        sb.append('\uFEFF');

        // Header row
        sb.append("id,titulo,sigla,estado,idioma,tipoConteudo,sistemaFonte,ambitoTerritorial,")
          .append("temas,publicoAlvo,disponibilidadeAcesso,prioridade,")
          .append("linkPrincipal,linkMapa,linkDownload,linkMetadados,linkApiServico,linkDocumentacao,")
          .append("descricaoCurta,useEsteRecursoPara,palavrasChave,necessidadesUtilizador,perguntasAssociadas,")
          .append("badgeTexto,imagemUrl,imagemAltText,createdAt,updatedAt,createdBy,updatedBy\r\n");

        for (CatalogResource r : resources) {
            sb.append(escapeCsv(String.valueOf(r.getId()))).append(',');
            sb.append(escapeCsv(r.getTitulo())).append(',');
            sb.append(escapeCsv(r.getSigla())).append(',');
            sb.append(escapeCsv(r.getEstado() != null ? r.getEstado().name() : "")).append(',');
            sb.append(escapeCsv(r.getIdioma() != null ? r.getIdioma().name() : "")).append(',');
            sb.append(escapeCsv(r.getTipoConteudo())).append(',');
            sb.append(escapeCsv(joinList(r.getSistemaFonte()))).append(',');
            sb.append(escapeCsv(r.getAmbitoTerritorial())).append(',');
            sb.append(escapeCsv(joinList(r.getTemas()))).append(',');
            sb.append(escapeCsv(joinList(r.getPublicoAlvo()))).append(',');
            sb.append(escapeCsv(joinList(r.getDisponibilidadeAcesso()))).append(',');
            sb.append(escapeCsv(r.getPrioridade() != null ? r.getPrioridade().name() : "")).append(',');
            sb.append(escapeCsv(r.getLinkPrincipal())).append(',');
            sb.append(escapeCsv(r.getLinkMapa())).append(',');
            sb.append(escapeCsv(r.getLinkDownload())).append(',');
            sb.append(escapeCsv(r.getLinkMetadados())).append(',');
            sb.append(escapeCsv(r.getLinkApiServico())).append(',');
            sb.append(escapeCsv(r.getLinkDocumentacao())).append(',');
            sb.append(escapeCsv(r.getDescricaoCurta())).append(',');
            sb.append(escapeCsv(r.getUseEsteRecursoPara())).append(',');
            sb.append(escapeCsv(joinList(r.getPalavrasChave()))).append(',');
            sb.append(escapeCsv(joinList(r.getNecessidadesUtilizador()))).append(',');
            sb.append(escapeCsv(joinList(r.getPerguntasAssociadas()))).append(',');
            sb.append(escapeCsv(r.getBadgeTexto())).append(',');
            sb.append(escapeCsv(r.getImagemUrl())).append(',');
            sb.append(escapeCsv(r.getImagemAltText())).append(',');
            sb.append(escapeCsv(r.getCreatedAt() != null ? r.getCreatedAt().toString() : "")).append(',');
            sb.append(escapeCsv(r.getUpdatedAt() != null ? r.getUpdatedAt().toString() : "")).append(',');
            sb.append(escapeCsv(r.getCreatedBy())).append(',');
            sb.append(escapeCsv(r.getUpdatedBy())).append("\r\n");
        }

        return sb.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    /**
     * Escapes a value for CSV (RFC 4180): wraps in double quotes if it contains comma, quote, or CRLF.
     * Doubles any internal double quotes.
     */
    static String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\r") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    /**
     * Joins a list of strings with semicolons (used for multi-valued fields in CSV).
     */
    static String joinList(List<String> list) {
        if (list == null || list.isEmpty()) return "";
        return String.join(";", list);
    }

    // =========================================================================
    // Filter metadata — returns vocabulary DTOs with i18n labels
    // =========================================================================

    @Transactional(readOnly = true)
    public List<CatalogVocabularyDto> getDistinctTemas() {
        return toDtoList(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(CatalogVocabularyType.TEMAS.getValue()));
    }

    @Transactional(readOnly = true)
    public List<CatalogVocabularyDto> getDistinctTipoConteudo() {
        return toDtoList(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(CatalogVocabularyType.TIPO_CONTEUDO.getValue()));
    }

    @Transactional(readOnly = true)
    public List<CatalogVocabularyDto> getDistinctSistemaFonte() {
        return toDtoList(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(CatalogVocabularyType.SISTEMAS_FONTE.getValue()));
    }

    @Transactional(readOnly = true)
    public List<CatalogVocabularyDto> getDistinctPublicoAlvo() {
        return toDtoList(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(CatalogVocabularyType.PUBLICOS_ALVO.getValue()));
    }

    @Transactional(readOnly = true)
    public List<CatalogVocabularyDto> getDistinctAmbitoTerritorial() {
        return toDtoList(vocabularyRepository.findByVocabularyTypeOrderBySortOrder(CatalogVocabularyType.AMBITO_TERRITORIAL.getValue()));
    }

    // =========================================================================
    // Validation
    // =========================================================================

    private void warnNonStandardValues(CatalogResource resource) {
        warnNonStandardList(resource.getTemas(), CatalogVocabularyType.TEMAS, resource.getId(), "tema");
        warnNonStandardValue(resource.getTipoConteudo(), CatalogVocabularyType.TIPO_CONTEUDO, resource.getId(), "tipoConteudo");
        warnNonStandardList(resource.getSistemaFonte(), CatalogVocabularyType.SISTEMAS_FONTE, resource.getId(), "sistemaFonte");
        warnNonStandardValue(resource.getAmbitoTerritorial(), CatalogVocabularyType.AMBITO_TERRITORIAL, resource.getId(), "ambitoTerritorial");
        warnNonStandardList(resource.getPublicoAlvo(), CatalogVocabularyType.PUBLICOS_ALVO, resource.getId(), "publicoAlvo");
    }

    private void warnNonStandardList(List<String> values, CatalogVocabularyType vocabularyType, Long resourceId, String fieldName) {
        if (values == null || values.isEmpty()) return;
        Set<String> validValues = vocabularyRepository
                .findByVocabularyTypeAndValueIn(vocabularyType.getValue(), values)
                .stream()
                .map(CatalogVocabulary::getValue)
                .collect(Collectors.toSet());
        for (String v : values) {
            if (!validValues.contains(v)) {
                log.warn("Catalog resource '{}' has non-standard {} value: '{}'", resourceId, fieldName, v);
            }
        }
    }

    private void warnNonStandardValue(String value, CatalogVocabularyType vocabularyType, Long resourceId, String fieldName) {
        if (value == null || value.isBlank()) return;
        List<CatalogVocabulary> matches = vocabularyRepository
                .findByVocabularyTypeAndValueIn(vocabularyType.getValue(), List.of(value));
        if (matches.isEmpty()) {
            log.warn("Catalog resource '{}' has non-standard {} value: '{}'", resourceId, fieldName, value);
        }
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    private CatalogResourceDto toDto(CatalogResource r) {
        return CatalogResourceDto.builder()
                .id(r.getId())
                .estado(r.getEstado())
                .idioma(r.getIdioma())
                .titulo(r.getTitulo())
                .sigla(r.getSigla())
                .descricaoCurta(r.getDescricaoCurta())
                .useEsteRecursoPara(r.getUseEsteRecursoPara())
                .temas(r.getTemas())
                .tipoConteudo(r.getTipoConteudo())
                .sistemaFonte(r.getSistemaFonte())
                .ambitoTerritorial(r.getAmbitoTerritorial())
                .publicoAlvo(r.getPublicoAlvo())
                .necessidadesUtilizador(r.getNecessidadesUtilizador())
                .perguntasAssociadas(r.getPerguntasAssociadas())
                .palavrasChave(r.getPalavrasChave())
                .linkPrincipal(r.getLinkPrincipal())
                .linkMapa(r.getLinkMapa())
                .linkDownload(r.getLinkDownload())
                .linkMetadados(r.getLinkMetadados())
                .linkApiServico(r.getLinkApiServico())
                .linkDocumentacao(r.getLinkDocumentacao())
                .disponibilidadeAcesso(r.getDisponibilidadeAcesso())
                .prioridade(r.getPrioridade())
                .badgeTexto(r.getBadgeTexto())
                .imagemUrl(r.getImagemUrl())
                .imagemAltText(r.getImagemAltText())
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .createdBy(r.getCreatedBy())
                .updatedBy(r.getUpdatedBy())
                .build();
    }

    private List<CatalogVocabularyDto> toDtoList(List<CatalogVocabulary> entities) {
        return entities.stream()
                .map(CatalogVocabularyDto::from)
                .toList();
    }

    static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }

    /**
     * Converts a list of strings to a PostgreSQL array literal string.
     * Properly escapes backslashes, double quotes, and handles null/empty values.
     *
     * @param list the list of values to convert
     * @return a PostgreSQL array literal (e.g., {"value1","value2"}) or null if list is empty/null
     */
    static String listToPgArray(List<String> list) {
        if (list == null || list.isEmpty()) {
            return null;
        }
        // Escape backslashes first, then double quotes, then wrap in braces.
        String elements = list.stream()
                .map(v -> "\"" + v.replace("\\", "\\\\").replace("\"", "\\\"") + "\"")
                .collect(java.util.stream.Collectors.joining(","));
        return "{" + elements + "}";
    }
}
