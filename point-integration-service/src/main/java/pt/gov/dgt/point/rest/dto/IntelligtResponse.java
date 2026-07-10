package pt.gov.dgt.point.rest.dto;

import lombok.Data;
import lombok.Builder;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonAlias;

import java.util.List;

/**
 * Response DTO for InteliGT API calls.
 * Contains both the structured JSON data and PDF download link (if available).
 *
 * <p>Field naming strategy: SAS LIBNAME JSON uses UPPERCASE / snake_case keys
 * (e.g. {@code PESQUISA_ORIENTADA}, {@code designacao_plano}).  The frontend
 * expects camelCase keys (e.g. {@code pesquisaOrientada}, {@code designacaoPlano}).
 * We use {@link JsonAlias} so that Jackson <em>deserializes</em> from the SAS
 * names but <em>serializes</em> using the Java field names (camelCase).</p>
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IntelligtResponse {
    
    /**
     * Parsed JSON data from response.json
     */
    private IntelligtJsonData jsonData;
    
    /**
     * Direct download URL for PDF (if available for PDM consolidado)
     */
    private String pdfDownloadUrl;
    
    /**
     * URL to the response.json file (for transparency/debugging)
     */
    private String responseJsonUrl;
    
    /**
     * Convenience flag indicating if PDF is available
     */
    private boolean hasPdf;
    
    /**
     * Error message if request failed
     */
    private String error;
    
    /**
     * Structured data from InteliGT response.json
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IntelligtJsonData {
        private String municipio;
        
        @JsonAlias("CRUS")
        private CrusData crus;
        
        @JsonAlias("SRUP")
        private SrupData srup;
        
        @JsonAlias("LIMITES_IGT")
        private LimitesIgtData limitesIgt;
        
        @JsonAlias("PESQUISA_ORIENTADA")
        private PesquisaOrientadaData pesquisaOrientada;
        
        @JsonAlias("REFINAMENTO")
        private RefinamentoData refinamento;
        
        @JsonAlias("conceitos_gerais")
        private List<String> conceitosGerais;
        
        private List<String> simplificacao;
        private String imagem;
        private String tabela;
        private String anexo;
        private String mensagem;
    }
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CrusData {
        @JsonAlias("designacao_plano")
        private String designacaoPlano;
        private List<String> bookmarks;
        private List<String> conteudo;
        private List<String> simplificacao;
        private List<String> sinonimos;
        @JsonAlias("conceitos_associados")
        private List<String> conceitosAssociados;
    }
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SrupData {
        @JsonAlias("designacao_servidao")
        private String designacaoServidao;
        private String tipologia;
        private List<String> bookmarks;
        private List<String> conteudo;
        private List<String> simplificacao;
        private List<String> sinonimos;
        @JsonAlias("conceitos_associados")
        private List<String> conceitosAssociados;
    }
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LimitesIgtData {
        @JsonAlias("designacao_igt")
        private String designacaoIgt;
        private List<String> bookmarks;
        private List<String> conteudo;
        private List<String> simplificacao;
        private List<String> sinonimos;
        @JsonAlias("conceitos_associados")
        private List<String> conceitosAssociados;
    }
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PesquisaOrientadaData {
        @JsonAlias("primeira_componente_questao")
        private String primeiraComponenteQuestao;
        /**
         * The SAS API may return this as a plain string (e.g. {@code "empreendimentos turísticos"})
         * or as a single-element array (e.g. {@code ["empreendimentos turisticos"]}).
         * Using {@code Object} lets Jackson accept both shapes without throwing
         * {@code MismatchedInputException}, which would cause the entire response to be discarded.
         */
        @JsonAlias("segunda_componente_questao")
        private Object segundaComponenteQuestao;
        private List<String> bookmarks;
        private List<String> conteudo;
        private List<String> simplificacao;
        private List<String> sinonimos;
        @JsonAlias("conceitos_associados")
        private List<String> conceitosAssociados;
    }
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RefinamentoData {
        private String area;
        private List<String> categoria;
        private List<String> subcategoria;
        private List<String> servidao;
        @JsonAlias("outros_regimes")
        private List<String> outrosRegimes;
    }
}

