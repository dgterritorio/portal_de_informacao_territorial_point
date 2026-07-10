# Catalog Entry Implementation

## Overview

This document describes the implementation of the **CatalogEntry** feature for the PoInT platform. The catalog provides quick and rich search results for the DirectionSearchBar component, with persona-based filtering to deliver relevant content to different user types.

## Architecture

### Entity: CatalogEntry

**Location:** `src/main/java/pt/gov/dgt/point/rest/entity/CatalogEntry.java`

**Fields:**
- `id` (Long) - Primary key
- `searchTerm` (String) - Search term that users will type
- `label` (String) - Label for grouping related search terms
- `persona` (Persona enum) - Target persona for this entry
- `link` (String) - URL to direct the user to
- `description` (String) - Optional description
- `displayOrder` (Integer) - Display priority (lower = higher priority)
- `isActive` (Boolean) - Whether the entry is active/published
- `createdAt` (LocalDateTime) - Creation timestamp
- `updatedAt` (LocalDateTime) - Last update timestamp
- `createdBy` (String) - Keycloak username of creator
- `updatedBy` (String) - Keycloak username of last updater

**Persona Enum Values:**
- `PUBLIC` - General public users
- `RESEARCHER` - Researchers and academics
- `GOVERNMENT` - Government officials and administrators
- `BUSINESS` - Business and industry professionals
- `EDUCATION` - Students and educators
- `ALL` - Universal entry (visible to all personas)

### Repository: CatalogEntryRepository

**Location:** `src/main/java/pt/gov/dgt/point/rest/repository/CatalogEntryRepository.java`

**Key Methods:**
- `searchByTermAndPersona(searchTerm, persona)` - Search with persona filtering
- `searchByTerm(searchTerm)` - Search all personas
- `findActiveByPersona(persona, pageable)` - Get active entries for a persona
- `findDistinctLabels()` - Get all unique labels

### Service: CatalogEntryService

**Location:** `src/main/java/pt/gov/dgt/point/rest/service/CatalogEntryService.java`

**Key Methods:**
- `searchCatalog(searchTerm, persona)` - Search with persona filtering
- `createEntry(request, username)` - Create new catalog entry
- `updateEntry(id, request, username)` - Update existing entry
- `deleteEntry(id)` - Delete entry
- `getAllEntries(page, size)` - Get all entries with pagination
- `getEntriesByLabel(label, page, size)` - Filter by label
- `getEntriesByPersona(persona, page, size)` - Filter by persona

### DTOs

**CatalogEntryDto** - Response DTO for catalog entries
**CreateCatalogEntryRequest** - Request DTO for creating entries (with validation)
**UpdateCatalogEntryRequest** - Request DTO for updating entries (all fields optional)

### Controllers

#### 1. CatalogController (Public API)

**Location:** `src/main/java/pt/gov/dgt/point/rest/controller/CatalogController.java`

**Endpoints:**
- `GET /api/catalog/search?q={query}&persona={persona}` - Search catalog (public)
- `GET /api/catalog/labels` - Get all labels (public)

**Authentication:** None required (public endpoints)

#### 2. AdminCatalogController (Backoffice API)

**Location:** `src/main/java/pt/gov/dgt/point/rest/controller/AdminCatalogController.java`

**Endpoints:**
- `GET /api/admin/catalog` - Get all entries (paginated)
- `GET /api/admin/catalog/{id}` - Get entry by ID
- `POST /api/admin/catalog` - Create new entry
- `PUT /api/admin/catalog/{id}` - Update entry
- `DELETE /api/admin/catalog/{id}` - Delete entry
- `GET /api/admin/catalog/by-label/{label}` - Filter by label
- `GET /api/admin/catalog/by-persona/{persona}` - Filter by persona
- `GET /api/admin/catalog/labels` - Get all labels

**Authentication:** Requires `ROLE_ADMIN` (Keycloak JWT)

### Database Migration

**Location:** `src/main/resources/db/migration/V7__create_catalog_entries.sql`

Creates the `catalog_entries` table with:
- Indexes on `search_term`, `label`, `persona`, and composite `(search_term, persona)`
- Check constraint for valid persona values
- Sample data for testing

## Usage Examples

### Frontend Integration (DirectionSearchBar)

```typescript
// Search catalog entries
const searchCatalog = async (query: string, persona?: string) => {
  const params = new URLSearchParams({ q: query });
  if (persona) params.append('persona', persona);
  
  const response = await fetch(`/api/catalog/search?${params}`);
  return await response.json();
};
```

### Backoffice Management

```typescript
// Create catalog entry
const createEntry = async (entry: CreateCatalogEntryRequest) => {
  const response = await fetch('/api/admin/catalog', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(entry)
  });
  return await response.json();
};
```

## Testing

Run the application and test the endpoints:

```bash
# Start the application
mvn spring-boot:run

# Test public search (no auth required)
curl "http://localhost:8081/api/catalog/search?q=população"

# Test admin endpoints (requires Keycloak token)
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8081/api/admin/catalog
```

## Next Steps

1. **Frontend Integration:**
   - Update DirectionSearchBar to call `/api/catalog/search`
   - Display catalog results with rich formatting
   - Add persona selection if user is authenticated

2. **Backoffice UI:**
   - Create catalog management page
   - Add CRUD forms for catalog entries
   - Implement filtering and search
   - Add bulk operations

3. **Enhancements:**
   - Add analytics tracking for catalog searches
   - Implement caching for frequently searched terms
   - Add multilingual support for search terms
   - Add tags/keywords for better search matching

