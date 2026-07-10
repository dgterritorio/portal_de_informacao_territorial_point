# Catalog CSV Import Guide

## Overview

The Catalog CSV Import API allows administrators to bulk import catalog entries from CSV files. This is useful for importing data from "BD_PERGUNTAS e Respostas - POiNT.csv" or similar files.

## API Endpoint

```
POST /api/admin/catalog/import/csv
```

**Authentication**: Requires ADMIN role

## Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `file` | MultipartFile | Yes | CSV file to import |
| `mode` | String | No | Import mode: `APPEND` (default) or `REPLACE` |

### Import Modes

- **APPEND** (default): Adds new entries to existing catalog entries
- **REPLACE**: Deletes all existing catalog entries before importing

## CSV Format

The CSV file must be semicolon-delimited (`;`) with the following columns:

```
Designação;Descrição / Resposta;Área temática / Dominio;Etiqueta;Redirecionar para;Personna / Utilizador
```

### Column Mapping

| CSV Column | CatalogEntry Field | Description |
|------------|-------------------|-------------|
| Designação | searchTerm, question | The search term/question |
| Descrição / Resposta | description | Detailed description/answer |
| Área temática / Dominio | category | Thematic area (mapped to Category enum) |
| Etiqueta | label, tags | Label and tags (semicolon-separated) |
| Redirecionar para | link | URL to redirect to |
| Personna / Utilizador | persona | Target user persona |

### Category Mapping

The import service automatically maps Portuguese category names to the Category enum:

- "Cadastro" → `CADASTRO`
- "Cartografia" → `CARTOGRAFIA`
- "Cartografia antiga" → `CARTOGRAFIA_ANTIGA`
- "Ordenamento do território" → `ORDENAMENTO_TERRITORIO`
- "SNIG" → `SNIG`
- "SMOS" → `SMOS`
- "Fotografia aérea" → `FOTOGRAFIA_AEREA`
- "Geodesia" / "Geodésia" → `GEODESIA`
- "SNIT" → `SNIT`
- "DGT" → `DGT`
- "APA" → `APA`
- "Mera comunicação prévia" → `MERA_COMUNICACAO_PREVIA`
- "Fora âmbito DGT" → `FORA_AMBITO_DGT`
- Others → `OUTROS`

### Persona Mapping

- "cidadão" / "público" → `PUBLIC`
- "técnico" → `RESEARCHER`
- "governo" / "government" → `GOVERNMENT`
- "empresa" / "business" → `BUSINESS`
- "educação" / "education" → `EDUCATION`

## Example Usage

### Using cURL

```bash
# APPEND mode (add to existing entries)
curl -k -X POST "https://localhost/api/admin/catalog/import/csv?mode=APPEND" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -F "file=@BD_PERGUNTAS e Respostas - POiNT.csv"

# REPLACE mode (clear and import)
curl -k -X POST "https://localhost/api/admin/catalog/import/csv?mode=REPLACE" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -F "file=@BD_PERGUNTAS e Respostas - POiNT.csv"
```

**Note**: The `-k` flag is needed to skip SSL certificate verification for self-signed certificates in development.

**For how to get YOUR_ADMIN_TOKEN**, see [GET_ADMIN_TOKEN.md](GET_ADMIN_TOKEN.md)

### Using Postman

1. Set method to `POST`
2. URL: `https://localhost/api/admin/catalog/import/csv?mode=APPEND`
3. Settings:
   - Disable SSL certificate verification (Settings → General → SSL certificate verification: OFF)
4. Headers:
   - `Authorization: Bearer YOUR_ADMIN_TOKEN`
5. Body:
   - Select `form-data`
   - Key: `file` (type: File)
   - Value: Select your CSV file

## Response Format

```json
{
  "totalRows": 1000,
  "successCount": 950,
  "failureCount": 30,
  "skippedCount": 20,
  "errors": [
    "Line 15: Missing required fields (designation or link)",
    "Line 42: Invalid category value"
  ],
  "warnings": [
    "Deleted 500 existing entries before import"
  ],
  "importMode": "APPEND",
  "startTime": "2024-01-15T10:30:00",
  "endTime": "2024-01-15T10:30:45",
  "durationMs": 45000
}
```

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `totalRows` | int | Total number of rows processed (excluding header) |
| `successCount` | int | Number of rows successfully imported |
| `failureCount` | int | Number of rows that failed to import |
| `skippedCount` | int | Number of rows skipped (empty rows) |
| `errors` | array | List of error messages with line numbers |
| `warnings` | array | List of warning messages |
| `importMode` | string | Import mode used (APPEND or REPLACE) |
| `startTime` | string | ISO timestamp when import started |
| `endTime` | string | ISO timestamp when import completed |
| `durationMs` | long | Duration in milliseconds |

## Error Handling

- **Empty rows are completely ignored** and not counted in statistics
- Rows with only semicolons (e.g., `;;;;`) are also ignored
- Rows with missing required fields (designation or link) are logged as errors and counted as failures
- Invalid data in a row will cause that row to fail, but the import continues
- The API returns HTTP 200 even with partial failures (check the response for details)
- Fatal errors return HTTP 500 with error details

## Best Practices

1. **Test with APPEND first**: Always test imports with APPEND mode before using REPLACE
2. **Backup data**: Before using REPLACE mode, ensure you have a backup
3. **Check the response**: Review the `errors` array to identify and fix problematic rows
4. **UTF-8 encoding**: Ensure your CSV file is UTF-8 encoded for proper Portuguese character support
5. **Validate CSV**: Check that your CSV has the correct number of columns and delimiter (semicolon)

## Troubleshooting

### Common Issues

1. **"CSV file is empty"**
   - Check that the file is not corrupted
   - Ensure the file has at least a header row

2. **High failure count**
   - Check CSV delimiter (must be semicolon `;`)
   - Verify required fields (Designação and Redirecionar para) are not empty
   - Check file encoding (should be UTF-8)

3. **Authentication errors**
   - Ensure you have a valid admin token
   - Check that the token hasn't expired

4. **"Invalid file type"**
   - File must have `.csv` extension
   - Check that you're uploading the correct file

## Security

- Only users with `ROLE_ADMIN` can access this endpoint
- All imports are logged with the admin username
- REPLACE mode requires extra caution as it deletes all existing data

