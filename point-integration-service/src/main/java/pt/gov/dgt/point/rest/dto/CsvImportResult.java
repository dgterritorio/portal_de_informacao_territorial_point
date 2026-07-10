package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * DTO for CSV import results
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CsvImportResult {
    
    /**
     * Total number of rows processed
     */
    private int totalRows;
    
    /**
     * Number of rows successfully imported
     */
    private int successCount;
    
    /**
     * Number of rows that failed to import
     */
    private int failureCount;
    
    /**
     * Number of rows skipped (e.g., empty rows)
     */
    private int skippedCount;
    
    /**
     * List of error messages for failed rows
     */
    @Builder.Default
    private List<String> errors = new ArrayList<>();
    
    /**
     * List of warning messages
     */
    @Builder.Default
    private List<String> warnings = new ArrayList<>();
    
    /**
     * Import mode used
     */
    private String importMode;
    
    /**
     * Timestamp when import started
     */
    private String startTime;
    
    /**
     * Timestamp when import completed
     */
    private String endTime;
    
    /**
     * Duration in milliseconds
     */
    private long durationMs;
}

