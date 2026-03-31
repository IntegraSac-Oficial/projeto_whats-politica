# Design — Electoral Zones API

## Overview

This design describes the backend services, data models, API endpoints, and spatial query infrastructure needed to import TSE voting location data, geocode addresses, and serve the results as GeoJSON and MVT (Mapbox Vector Tiles) for high-performance map rendering in the existing Leaflet-based frontend.

The system extends the existing GeoKPI module by:
1. Enabling the PostGIS extension via a Sequelize migration
2. Creating a `VotingLocations` table with native `GEOMETRY(Point, 4326)` column and spatial indexes
3. Adding a TSE CSV import service that parses "Locais de Votação" files
4. Adding a batch geocoding service (Nominatim) for locations without coordinates
5. Exposing GeoJSON and MVT endpoints with bounding-box and tile-based spatial queries
6. Adding listing, stats, and validation endpoints

Key design decisions:
- **PostGIS native geometry** over JSONB: enables `ST_MakeEnvelope`, `ST_AsMVT`, `ST_TileEnvelope` and GIST indexing for O(log n) spatial lookups
- **Raw SQL queries** for spatial endpoints: Sequelize 5.x lacks PostGIS operator support, so `sequelize.query()` with parameterized SQL is used for GeoJSON/MVT generation
- **Nominatim rate limiting** at 1 req/s with batch cap of 50: respects OSM usage policy
- **Async geocoding**: POST `/geocode` returns 202 immediately, processing runs in background via `setImmediate`
- **MVT server-side generation**: avoids transferring thousands of GeoJSON features to the client; tiles are ~10-50KB vs megabytes of JSON

## Architecture

```mermaid
graph TD
    subgraph Frontend
        A[Leaflet Map Component] -->|fetch GeoJSON| B[GET /geo-kpis/voting-locations/geojson]
        A -->|fetch MVT tiles| C[GET /geo-kpis/voting-locations/mvt/:z/:x/:y.pbf]
    end

    subgraph Backend API
        D[POST /voting-locations/import] -->|multer CSV| E[TSEImportService]
        F[POST /voting-locations/geocode] -->|async| G[VotingLocationGeocodingService]
        B --> H[VotingLocationController.geojson]
        C --> I[VotingLocationController.mvt]
        J[GET /voting-locations] --> K[VotingLocationController.list]
        L[GET /voting-locations/stats] --> M[VotingLocationController.stats]
    end

    subgraph Services
        E -->|parse CSV, bulk insert| N[(PostgreSQL + PostGIS)]
        G -->|Nominatim API| O[OpenStreetMap]
        G -->|update geom| N
        H -->|ST_MakeEnvelope query| N
        I -->|ST_AsMVT query| N
    end

    subgraph Middleware
        P[isAuth] --> D
        P --> F
        P --> B
        P --> C
        P --> J
        P --> L
    end
```

### Request Flow

1. **CSV Import**: `POST /import` → `isAuth` → `multer` (disk storage, 50MB limit) → `TSEImportService.importCSV()` → bulk `INSERT` into `VotingLocations` → return summary
2. **Geocode Trigger**: `POST /geocode` → `isAuth` → return 202 → `setImmediate` → `VotingLocationGeocodingService.geocodePending()` → Nominatim API → `UPDATE geom`
3. **GeoJSON**: `GET /geojson?bbox=...` → `isAuth` → validate bbox → raw SQL with `ST_MakeEnvelope` → return FeatureCollection
4. **MVT**: `GET /mvt/:z/:x/:y.pbf` → `isAuth` → validate tile params → raw SQL with `ST_TileEnvelope` + `ST_AsMVTGeom` + `ST_AsMVT` → return protobuf binary
5. **List/Stats**: `GET /voting-locations` → `isAuth` → Sequelize query with filters → paginated JSON

## Components and Interfaces

### 1. Migrations

**`20260601000001-enable-postgis-extension.ts`**
- Executes `CREATE EXTENSION IF NOT EXISTS postgis` via `queryInterface.sequelize.query()`
- Down: `DROP EXTENSION IF EXISTS postgis CASCADE` (only in dev)

**`20260601000002-create-voting-locations.ts`**
- Creates `VotingLocations` table with all columns including `geom GEOMETRY(Point, 4326)`
- Creates GIST index on `geom`
- Creates composite index on `(companyId, uf, municipio)`
- Creates index on `(companyId, zonaNumero)`

### 2. VotingLocation Model

```typescript
// backend/src/models/VotingLocation.ts
@Table({ tableName: "VotingLocations" })
class VotingLocation extends Model<VotingLocation> {
  id: number;
  companyId: number;        // FK → Companies
  zonaNumero: number;       // Electoral zone number
  secao: string;            // Section identifier
  localNome: string;        // Voting location name
  endereco: string;         // Street address
  bairro: string;           // Neighborhood
  municipio: string;        // City
  uf: string;               // State (2 chars)
  geom: any;                // GEOMETRY(Point, 4326) — handled via raw SQL
  geocodingStatus: string;  // 'pending' | 'success' | 'failed'
  sourceFile: string;       // Original CSV filename
  createdAt: Date;
  updatedAt: Date;
}
```

Note: The `geom` column uses PostGIS GEOMETRY type which Sequelize 5.x doesn't natively support as a DataType. The model declares it as `DataType.GEOMETRY('POINT', 4326)` — Sequelize's pg adapter supports this. For spatial queries, raw SQL is used.

### 3. TSEImportService

```typescript
// backend/src/services/TSEImportService/TSEImportService.ts

interface ImportSummary {
  totalProcessed: number;
  totalImported: number;
  totalSkipped: number;
  totalPendingGeocoding: number;
  errors: string[];
}

function parseCSVLine(line: string): ParsedRecord | null;
function importCSV(filePath: string, companyId: number, fileName: string): Promise<ImportSummary>;
```

- Reads CSV line-by-line using Node.js `readline` (streaming, memory-efficient)
- Validates required fields: `zonaNumero`, `secao`, `localNome`, `municipio`, `uf`
- If latitude/longitude present and valid → sets `geom` via `ST_SetSRID(ST_MakePoint(lng, lat), 4326)`, `geocodingStatus = 'success'`
- If no coordinates → `geom = NULL`, `geocodingStatus = 'pending'`
- Bulk inserts in batches of 500 rows using `queryInterface.bulkInsert` or raw SQL for GEOMETRY support
- Returns `ImportSummary`

### 4. VotingLocationGeocodingService

```typescript
// backend/src/services/VotingLocationGeocodingService/VotingLocationGeocodingService.ts

function geocodePending(companyId: number): Promise<{ processed: number; success: number; failed: number }>;
```

- Queries `VotingLocations` where `geocodingStatus = 'pending'` and `companyId` matches, `LIMIT 50`
- For each record, builds query string: `"${endereco}, ${bairro}, ${municipio}, ${uf}, Brasil"`
- Calls Nominatim (reuses existing `fetchCoordsFromNominatim` pattern from `GeocodingService`)
- Enforces 1 req/s rate limit via `await sleep(1000)` between requests
- On success: `UPDATE SET geom = ST_SetSRID(ST_MakePoint(lng, lat), 4326), geocodingStatus = 'success'`
- On failure: `UPDATE SET geocodingStatus = 'failed'`, log the address

### 5. VotingLocationController

```typescript
// backend/src/controllers/VotingLocationController.ts

export const importCSV: RequestHandler;     // POST /import
export const triggerGeocode: RequestHandler; // POST /geocode
export const geojson: RequestHandler;        // GET /geojson
export const mvt: RequestHandler;            // GET /mvt/:z/:x/:y.pbf
export const list: RequestHandler;           // GET /
export const stats: RequestHandler;          // GET /stats
```

### 6. Validation Helpers

```typescript
// backend/src/utils/spatialValidation.ts

interface BBox { west: number; south: number; east: number; north: number; }

function validateBBox(query: any): BBox;           // throws AppError(400)
function validateTileParams(params: any): { z: number; x: number; y: number }; // throws AppError(400)
function validateUF(uf: string): string;           // throws AppError(400)
```

- `validateBBox`: west/east ∈ [-180, 180], south/north ∈ [-90, 90], south < north, west < east
- `validateTileParams`: z ∈ [0, 22], x ∈ [0, 2^z - 1], y ∈ [0, 2^z - 1], all integers
- `validateUF`: checks against `VALID_UFS` from `GeoScopeService`

### 7. Routes

```typescript
// Added to geoKPIRoutes.ts or new votingLocationRoutes.ts

POST   /geo-kpis/voting-locations/import          [isAuth, multer]
POST   /geo-kpis/voting-locations/geocode          [isAuth]
GET    /geo-kpis/voting-locations/geojson           [isAuth]
GET    /geo-kpis/voting-locations/mvt/:z/:x/:y.pbf  [isAuth]
GET    /geo-kpis/voting-locations                   [isAuth]
GET    /geo-kpis/voting-locations/stats             [isAuth]
```

## Data Models

### VotingLocations Table

| Column           | Type                      | Constraints                          |
|------------------|---------------------------|--------------------------------------|
| id               | INTEGER                   | PK, auto-increment                   |
| companyId        | INTEGER                   | FK → Companies, NOT NULL             |
| zonaNumero       | INTEGER                   | NOT NULL                             |
| secao            | VARCHAR(20)               | NOT NULL                             |
| localNome        | VARCHAR(255)              | NOT NULL                             |
| endereco         | VARCHAR(500)              | NULL                                 |
| bairro           | VARCHAR(255)              | NULL                                 |
| municipio        | VARCHAR(255)              | NOT NULL                             |
| uf               | CHAR(2)                   | NOT NULL                             |
| geom             | GEOMETRY(Point, 4326)     | NULL (populated after geocoding)     |
| geocodingStatus  | VARCHAR(10)               | NOT NULL, DEFAULT 'pending'          |
| sourceFile       | VARCHAR(255)              | NULL                                 |
| createdAt        | TIMESTAMP WITH TIME ZONE  | NOT NULL                             |
| updatedAt        | TIMESTAMP WITH TIME ZONE  | NOT NULL                             |

### Indexes

| Index Name                              | Type      | Columns                        |
|-----------------------------------------|-----------|--------------------------------|
| voting_locations_geom_idx               | GIST      | geom                           |
| voting_locations_company_uf_municipio   | BTREE     | (companyId, uf, municipio)     |
| voting_locations_company_zona           | BTREE     | (companyId, zonaNumero)        |

### Spatial Query Patterns

**GeoJSON endpoint query:**
```sql
SELECT json_build_object(
  'type', 'FeatureCollection',
  'features', COALESCE(json_agg(json_build_object(
    'type', 'Feature',
    'geometry', ST_AsGeoJSON(geom)::json,
    'properties', json_build_object(
      'id', id,
      'zonaNumero', "zonaNumero",
      'secao', secao,
      'localNome', "localNome",
      'endereco', endereco,
      'bairro', bairro,
      'municipio', municipio,
      'uf', uf
    )
  )), '[]'::json)
) AS geojson
FROM "VotingLocations"
WHERE "companyId" = $1
  AND geom IS NOT NULL
  AND ST_Intersects(geom, ST_MakeEnvelope($2, $3, $4, $5, 4326));
```

**MVT endpoint query:**
```sql
WITH tile AS (
  SELECT ST_TileEnvelope($1, $2, $3) AS envelope
),
mvtgeom AS (
  SELECT
    ST_AsMVTGeom(v.geom, t.envelope) AS geom,
    v.id,
    v."zonaNumero",
    v.secao,
    v."localNome",
    v.municipio
  FROM "VotingLocations" v, tile t
  WHERE v."companyId" = $4
    AND v.geom IS NOT NULL
    AND ST_Intersects(v.geom, t.envelope)
)
SELECT ST_AsMVT(mvtgeom, 'voting_locations') AS tile
FROM mvtgeom;
```

### Entity Relationship

```mermaid
erDiagram
    Companies ||--o{ VotingLocations : has
    Companies ||--o{ ElectoralZones : has
    ElectoralZones ||--o{ ElectoralResults : has

    VotingLocations {
        int id PK
        int companyId FK
        int zonaNumero
        string secao
        string localNome
        string endereco
        string bairro
        string municipio
        string uf
        geometry geom
        string geocodingStatus
        string sourceFile
    }
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: CSV parse round-trip

*For any* valid TSE CSV record, parsing the record into a structured object and serializing it back to CSV format should produce data equivalent to the original input (field values preserved).

**Validates: Requirements 3.7**

### Property 2: Valid CSV lines produce records with correct companyId

*For any* valid CSV line (containing zonaNumero, secao, localNome, municipio, uf) and any companyId, importing the line should create exactly one VotingLocation record whose companyId matches the authenticated user's companyId and whose fields match the CSV values.

**Validates: Requirements 3.1, 3.6**

### Property 3: geocodingStatus reflects coordinate presence

*For any* CSV record, if the record contains valid latitude and longitude values, the resulting VotingLocation should have `geocodingStatus = 'success'` and a non-null geom. If the record lacks coordinates, the resulting VotingLocation should have `geocodingStatus = 'pending'` and geom NULL.

**Validates: Requirements 3.2, 3.3**

### Property 4: Invalid CSV lines are skipped

*For any* CSV line missing one or more required fields (zonaNumero, secao, localNome, municipio, uf), the TSE_Importer should skip the line without creating a VotingLocation record, and the skip should be reflected in the import summary's `totalSkipped` count.

**Validates: Requirements 3.4**

### Property 5: Import summary invariant

*For any* CSV import, the returned summary should satisfy: `totalProcessed = totalImported + totalSkipped` and `totalPendingGeocoding <= totalImported`.

**Validates: Requirements 3.5**

### Property 6: Geocoder processes only pending records with batch limit

*For any* set of VotingLocations with mixed geocodingStatus values, a single geocoding run should only process records with `geocodingStatus = 'pending'` for the given companyId, and should process at most 50 records per execution.

**Validates: Requirements 4.1, 4.5**

### Property 7: Geocoder builds correct address query

*For any* VotingLocation with endereco, bairro, municipio, and uf fields, the geocoding query string should be the concatenation of `"${endereco}, ${bairro}, ${municipio}, ${uf}, Brasil"` (skipping empty parts).

**Validates: Requirements 4.6**

### Property 8: Geocoder status transition

*For any* VotingLocation undergoing geocoding, if the Nominatim API returns valid coordinates, the record should transition to `geocodingStatus = 'success'` with a non-null geom. If the API fails to resolve the address, the record should transition to `geocodingStatus = 'failed'` with geom remaining NULL.

**Validates: Requirements 4.2, 4.3**

### Property 9: GeoJSON Features are structurally valid with required properties

*For any* FeatureCollection returned by the GeoJSON endpoint, every Feature should have `type = "Feature"`, a `geometry` of type `"Point"` with coordinates `[longitude, latitude]`, and a `properties` object containing all required fields: id, zonaNumero, secao, localNome, endereco, bairro, municipio, uf.

**Validates: Requirements 5.3, 5.8**

### Property 10: GeoJSON spatial containment

*For any* valid bounding box query and any returned Feature, the Feature's coordinates (longitude, latitude) should lie within the requested bounding box (west ≤ longitude ≤ east, south ≤ latitude ≤ north).

**Validates: Requirements 5.1**

### Property 11: Filter parameters restrict results correctly

*For any* request to the GeoJSON or list endpoint with filter parameters (uf, municipio, zonaNumero, geocodingStatus), all returned records should match every provided filter value.

**Validates: Requirements 5.6, 5.7, 9.2, 9.3, 9.4, 9.5**

### Property 12: BBox validation rejects invalid inputs

*For any* bbox parameter where west or east is outside [-180, 180], or south or north is outside [-90, 90], or south ≥ north, or west ≥ east, the validation function should throw an error (resulting in HTTP 400).

**Validates: Requirements 5.5, 10.1**

### Property 13: Tile parameter validation rejects invalid inputs

*For any* tile parameters (z, x, y) where z is not an integer in [0, 22], or x is not an integer in [0, 2^z - 1], or y is not an integer in [0, 2^z - 1], the validation function should throw an error (resulting in HTTP 400).

**Validates: Requirements 6.7, 10.3**

### Property 14: UF validation rejects invalid values

*For any* string that is not exactly 2 uppercase characters matching a valid Brazilian UF, the validation function should throw an error.

**Validates: Requirements 10.2**

### Property 15: Stats counts are consistent

*For any* set of VotingLocations for a given companyId, the stats endpoint should return counts where `total = pending + success + failed`, and each count matches the actual number of records with that geocodingStatus.

**Validates: Requirements 9.7**

### Property 16: Pagination header matches actual count

*For any* list request, the `X-Total-Count` response header should equal the total number of VotingLocations matching the applied filters (regardless of pagination offset/limit).

**Validates: Requirements 9.6**

## Error Handling

### Validation Errors (HTTP 400)

All input validation errors use `AppError` with status 400 and a descriptive message including the field name and violated rule:

| Scenario | Error Message Pattern |
|---|---|
| Missing/invalid bbox params | `"Parâmetro bbox inválido: {field} deve estar entre {min} e {max}"` |
| south ≥ north or west ≥ east | `"Parâmetro bbox inválido: south deve ser menor que north"` |
| Invalid UF | `"UF inválida: '{value}'. Informe uma UF brasileira válida (ex: SP, RJ)"` |
| Invalid tile z/x/y | `"Parâmetro de tile inválido: {field} deve ser inteiro entre {min} e {max}"` |
| Non-CSV file upload | `"Arquivo inválido: apenas arquivos .csv são aceitos"` |
| File too large | `"Arquivo excede o tamanho máximo de 50MB"` |
| Missing CSV file | `"Nenhum arquivo enviado"` |

### Import Errors

- Individual CSV line errors are logged via `winston` and counted in `totalSkipped` — they do not abort the import
- If the entire file is unreadable, return HTTP 400 with `"Falha ao processar arquivo CSV"`

### Geocoding Errors

- Individual address failures set `geocodingStatus = 'failed'` and log via `winston`
- Nominatim API timeout/network errors are caught per-record, logged, and the record is marked as `'failed'`
- The batch continues processing remaining records even if some fail

### Spatial Query Errors

- PostGIS function errors (e.g., invalid geometry) are caught and return HTTP 500 with generic message
- Empty result sets return valid empty responses (empty FeatureCollection for GeoJSON, 204 for MVT)

### Authentication Errors

- All endpoints require `isAuth` middleware — unauthenticated requests receive HTTP 401 via existing middleware

## Testing Strategy

### Unit Tests

Unit tests focus on specific examples, edge cases, and error conditions:

- **Validation functions**: specific valid/invalid bbox values, tile params, UF strings
- **CSV parsing**: specific CSV lines with known fields, edge cases (empty lines, extra commas, quoted fields, UTF-8 characters)
- **Import summary**: specific CSV files with known counts
- **Geocoding query builder**: specific address combinations including empty fields
- **GeoJSON structure**: specific Feature objects for structural correctness
- **Empty tile response**: verify 204 for tiles with no data
- **File upload validation**: specific file extensions and sizes

### Property-Based Tests

Property-based tests verify universal properties across randomly generated inputs. The project already has `fast-check ^4.6.0` in devDependencies.

**Configuration:**
- Library: `fast-check` (already installed)
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: electoral-zones-api, Property {N}: {title}`

**Property tests to implement:**

1. **CSV round-trip** (Property 1): Generate random valid CSV records → parse → serialize → compare
2. **Valid lines produce records** (Property 2): Generate random valid CSV data → import → verify record count and companyId
3. **geocodingStatus reflects coordinates** (Property 3): Generate records with/without coordinates → verify status
4. **Invalid lines skipped** (Property 4): Generate CSV lines with random missing required fields → verify skip
5. **Import summary invariant** (Property 5): Generate mixed CSV → verify totalProcessed = totalImported + totalSkipped
6. **Geocoder batch limit** (Property 6): Generate N pending records (N > 50) → verify at most 50 processed
7. **Geocoder query string** (Property 7): Generate random address parts → verify concatenation
8. **Geocoder status transition** (Property 8): Mock Nominatim success/failure → verify status transition
9. **GeoJSON Feature structure** (Property 9): Generate random VotingLocations → verify Feature structure
10. **Spatial containment** (Property 10): Generate random bbox + points → verify containment
11. **Filter correctness** (Property 11): Generate random filter values → verify all results match
12. **BBox validation** (Property 12): Generate random invalid bbox values → verify rejection
13. **Tile param validation** (Property 13): Generate random invalid tile params → verify rejection
14. **UF validation** (Property 14): Generate random non-UF strings → verify rejection
15. **Stats consistency** (Property 15): Generate random status distributions → verify sum invariant
16. **Pagination header** (Property 16): Generate random datasets + pagination params → verify X-Total-Count

Each property-based test must reference its design document property with the tag format:
```
// Feature: electoral-zones-api, Property 1: CSV parse round-trip
```
