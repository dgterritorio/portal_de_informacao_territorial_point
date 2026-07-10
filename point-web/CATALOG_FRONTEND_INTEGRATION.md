# Catalog Frontend Integration

## Overview

This document describes the frontend integration of the Catalog Entry feature with the DirectionSearchBar component. The integration provides quick, persona-based search results from the backend catalog API alongside the existing local fuzzy search.

## Architecture

### Components

#### 1. **CatalogResults Component**
**Location:** `src/components/CatalogResults.tsx`

Displays catalog search results grouped by label with:
- Loading state indicator
- Grouped results by label
- External/internal link indicators
- Persona badges for non-PUBLIC entries
- Click handlers for navigation

#### 2. **DirectionSearchBar Component** (Updated)
**Location:** `src/components/DirectionSearchBar.tsx`

Enhanced with:
- Catalog API integration
- Persona detection from user context
- Debounced catalog search (300ms)
- Loading indicator during catalog search
- Parallel local + catalog search

#### 3. **DirectionTool Component** (Updated)
**Location:** `src/components/DirectionTool.tsx`

Integrated catalog results display:
- Catalog results shown above local search results
- Combined "clear search" functionality
- Proper state management for both result types

### Services

#### **Catalog API Service**
**Location:** `src/lib/catalogApi.ts`

Provides:
- `searchCatalog(query, persona)` - Search catalog entries
- `getCatalogLabels()` - Get all available labels
- `mapRolesToPersona(roles)` - Map Keycloak roles to catalog persona
- `getPersonaFromUser(user)` - Extract persona from user context

**Persona Mapping:**
```typescript
ADMIN/GOVERNMENT roles → GOVERNMENT persona
RESEARCHER role → RESEARCHER persona
BUSINESS role → BUSINESS persona
EDUCATION role → EDUCATION persona
Default/unauthenticated → PUBLIC persona
```

## Features

### 1. **Persona-Based Search**

The search automatically detects the user's persona from their Keycloak roles and filters catalog results accordingly:

```typescript
// Authenticated user with RESEARCHER role
searchCatalog("população", "RESEARCHER")
// Returns: PUBLIC + ALL + RESEARCHER entries

// Unauthenticated user
searchCatalog("população", undefined)
// Returns: PUBLIC + ALL entries (backend defaults to PUBLIC)
```

### 2. **Debounced Search**

Catalog API calls are debounced by 300ms to avoid excessive requests while typing:

```typescript
// User types: "p" → "po" → "pop" → "população"
// Only triggers API call 300ms after last keystroke
```

### 3. **Loading States**

- Search icon transforms to spinner during catalog search
- CatalogResults component shows loading state
- Non-blocking: local search results appear immediately

### 4. **Result Display**

**Catalog Results (Quick Results):**
- Grouped by label (e.g., "Demografia", "Economia")
- Sorted by displayOrder
- Shows persona badges for specialized content
- External link icon for external URLs
- Internal navigation for local routes

**Local Search Results:**
- Fuzzy search through categories and options
- Displayed below catalog results
- Existing functionality preserved

## Usage

### Basic Search Flow

1. User types in DirectionSearchBar
2. **Immediate:** Local fuzzy search executes
3. **Debounced (300ms):** Catalog API search executes
4. **Display:** 
   - Catalog results appear at top (if any)
   - Local results appear below (if any)
5. User clicks result → Navigate to link

### Persona Detection

```typescript
// In DirectionSearchBar
const { user } = useAuth();
const persona = getPersonaFromUser(user);

// Persona is automatically passed to catalog search
searchCatalog(query, persona);
```

### Clear Search

Clicking "Todas as categorias" button clears both:
- Local search results
- Catalog search results

## API Integration

### Endpoint

```
GET /api/catalog/search?q={query}&persona={persona}
```

### Example Requests

```bash
# Public user searching for "população"
GET /api/catalog/search?q=população

# Researcher searching for "estatísticas"
GET /api/catalog/search?q=estatísticas&persona=RESEARCHER

# Government user searching for "território"
GET /api/catalog/search?q=território&persona=GOVERNMENT
```

### Response Format

```json
[
  {
    "id": 1,
    "searchTerm": "população",
    "label": "Demografia",
    "persona": "PUBLIC",
    "link": "/dados/populacao",
    "description": "Dados sobre população de Portugal",
    "displayOrder": 1,
    "isActive": true,
    "createdAt": "2026-01-18T17:00:00Z",
    "updatedAt": "2026-01-18T17:00:00Z"
  }
]
```

## Translations

### Portuguese (`pt.json`)
```json
{
  "direction": {
    "quickResults": "Resultados Rápidos",
    "catalogResultsDescription": "Recursos sugeridos com base na sua pesquisa",
    "searching": "A pesquisar..."
  }
}
```

### English (`en.json`)
```json
{
  "direction": {
    "quickResults": "Quick Results",
    "catalogResultsDescription": "Suggested resources based on your search",
    "searching": "Searching..."
  }
}
```

## Testing

### Manual Testing

1. **Unauthenticated User:**
   - Navigate to `/orientacao`
   - Search for "população"
   - Verify catalog results appear
   - Verify only PUBLIC/ALL entries shown

2. **Authenticated User (Researcher):**
   - Login with researcher account
   - Search for "estatísticas"
   - Verify RESEARCHER-specific entries appear
   - Verify persona badges displayed

3. **External Links:**
   - Click catalog entry with external URL
   - Verify opens in new tab

4. **Internal Links:**
   - Click catalog entry with internal path
   - Verify navigates within app

### Error Handling

- API failures → Empty catalog results (graceful degradation)
- Network errors → Logged to console, no user-facing error
- Invalid persona → Backend defaults to PUBLIC

## Performance Considerations

1. **Debouncing:** 300ms delay prevents excessive API calls
2. **Parallel Search:** Local and catalog searches run independently
3. **Caching:** Consider adding client-side cache for frequent searches
4. **Loading States:** Non-blocking UI updates

## Future Enhancements

1. **Client-Side Caching:**
   - Cache catalog results for 5 minutes
   - Reduce API calls for repeated searches

2. **Analytics:**
   - Track catalog result clicks
   - Measure catalog vs local result usage

3. **Personalization:**
   - Remember user's preferred result types
   - Boost frequently clicked entries

4. **Advanced Filtering:**
   - Filter by label
   - Sort by relevance/date

## Files Modified

- ✅ `src/lib/catalogApi.ts` - New catalog API service
- ✅ `src/components/CatalogResults.tsx` - New catalog results component
- ✅ `src/components/DirectionSearchBar.tsx` - Enhanced with catalog search
- ✅ `src/components/DirectionTool.tsx` - Integrated catalog results display
- ✅ `src/messages/pt.json` - Added Portuguese translations
- ✅ `src/messages/en.json` - Added English translations

## Dependencies

- Existing: `next-intl`, `react`, `next/router`
- Auth: `@/contexts/AuthContext` (Keycloak integration)
- No new dependencies required ✅

