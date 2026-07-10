package pt.gov.dgt.point.rest.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.CatalogResourceDto;
import pt.gov.dgt.point.rest.dto.CatalogVocabularyDto;
import pt.gov.dgt.point.rest.service.CatalogResourceService;

import java.util.List;

/**
 * Public REST controller for catalog search operations.
 * Always scopes results to estado=ATIVO so drafts/inactive records are never exposed publicly.
 */
@Slf4j
@RestController
@RequestMapping("/api/catalog")
public class CatalogController {

    private static final String DEFAULT_IDIOMA = "PT";

    private final CatalogResourceService service;

    public CatalogController(CatalogResourceService service) {
        this.service = service;
    }

    @GetMapping("/search")
    public ResponseEntity<Page<CatalogResourceDto>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) List<String> tipoConteudo,
            @RequestParam(required = false) List<String> sistemaFonte,
            @RequestParam(required = false) List<String> ambitoTerritorial,
            @RequestParam(required = false) List<String> tema,
            @RequestParam(required = false) List<String> publico,
            @RequestParam(defaultValue = DEFAULT_IDIOMA) String idioma,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        log.info("Public catalog search: q='{}', tipoConteudo={}, sistemaFonte={}, ambito={}, tema={}, publico={}, idioma={}",
                q, tipoConteudo, sistemaFonte, ambitoTerritorial, tema, publico, idioma);
        Page<CatalogResourceDto> results = service.search(
                q, "ATIVO", tipoConteudo, sistemaFonte, ambitoTerritorial, tema, publico, null,
                idioma, PageRequest.of(page, size));
        return ResponseEntity.ok(results);
    }

    @GetMapping("/filters/temas")
    public ResponseEntity<List<CatalogVocabularyDto>> getTemas() {
        return ResponseEntity.ok(service.getDistinctTemas());
    }

    @GetMapping("/filters/tipos-conteudo")
    public ResponseEntity<List<CatalogVocabularyDto>> getTiposConteudo() {
        return ResponseEntity.ok(service.getDistinctTipoConteudo());
    }

    @GetMapping("/filters/sistemas-fonte")
    public ResponseEntity<List<CatalogVocabularyDto>> getSistemasFonte() {
        return ResponseEntity.ok(service.getDistinctSistemaFonte());
    }

    @GetMapping("/filters/publicos-alvo")
    public ResponseEntity<List<CatalogVocabularyDto>> getPublicosAlvo() {
        return ResponseEntity.ok(service.getDistinctPublicoAlvo());
    }

    @GetMapping("/filters/ambitos-territoriais")
    public ResponseEntity<List<CatalogVocabularyDto>> getAmbitosTerritoriais() {
        return ResponseEntity.ok(service.getDistinctAmbitoTerritorial());
    }
}
