package pt.gov.dgt.point.rest.dto;

import lombok.Data;
import lombok.Builder;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

/**
 * Request DTO for InteliGT API calls.
 * Represents the "Pesquisa Orientada" (Guided Search) parameters.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IntelligtRequest {
    
    /**
     * Identificação do Município (required)
     */
    private String municipio;
    
    /**
     * Primeira componente da questão (lista)
     * Options: "Obter PDM consolidado", "Obter as dinâmicas existentes", 
     *          "Obter referência no PDM", "Existência de regras e condicionantes aplicáveis"
     */
    private String primeiraComponente;
    
    /**
     * Segunda componente da questão
     * Format varies based on primeiraComponente:
     * - PDM consolidado: date string (dd/MM/yyyy)
     * - Dinâmicas: date range object with dataInicio and dataFim
     * - Referência: keyword string
     * - Regras: rule type string
     */
    private Object segundaComponente;
    
    /**
     * For date range queries (dinâmicas existentes)
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DateRange {
        private String dataInicio;  // dd/MM/yyyy or null
        private String dataFim;     // dd/MM/yyyy or null
    }
}

