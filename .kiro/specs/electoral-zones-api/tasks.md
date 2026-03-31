# Implementation Plan: Electoral Zones API

## Overview

Implement the VotingLocations spatial data pipeline: PostGIS migrations, model, CSV import service, geocoding service, spatial query endpoints (GeoJSON + MVT), listing/stats, and validation helpers. Each task builds incrementally, wiring components together at the end via route registration.

## Tasks

- [x] 1. Database migrations and model
  - [x] 1.1 Create PostGIS extension migration
    - Create `backend/src/database/migrations/20260601000001-enable-postgis-extension.ts`
    - Up: execute `CREATE EXTENSION IF NOT EXISTS postgis`
    - Down: execute `DROP EXTENSION IF EXISTS postgis CASCADE`
    - _Requirements: 1.1, 1.2_

  - [x] 1.2 Create VotingLocations table migration
    - Create `backend/src/database/migrations/20260601000002-create-voting-locations.ts`
    - Define all columns: id (PK auto-increment), companyId (FK → Companies, NOT NULL), zonaNumero (INTEGER NOT NULL), secao (VARCHAR(20) NOT NULL), localNome (VARCHAR(255) NOT NULL), endereco (VARCHAR(500) NULL), bairro (VARCHAR(255) NULL), municipio (VARCHAR(255) NOT NULL), uf (CHAR(2) NOT NULL), geom (GEOMETRY(Point, 4326) NULL), geocodingStatus (VARCHAR(10) NOT NULL DEFAULT 'pending'), sourceFile (VARCHAR(255) NULL), createdAt, updatedAt
    - Create GIST index on `geom` (`voting_locations_geom_idx`)
    - Create BTREE index on `(companyId, uf, municipio)` (`voting_locations_company_uf_municipio`)
    - Create BTREE index on `(companyId, zonaNumero)` (`voting_locations_company_zona`)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 1.3 Create VotingLocation Sequelize model
    - Create `backend/src/models/VotingLocation.ts` using sequelize-typescript decorators
    - Follow the existing `ElectoralZone` model pattern (decorators: @Table, @Column, @PrimaryKey, @AutoIncrement, @ForeignKey, @BelongsTo, @AllowNull, @Default)
    - Declare `geom` column with `DataType.GEOMETRY('POINT', 4326)`
    - Register the model in the Sequelize model loader
    - _Requirements: 2.1_

- [x] 2. Spatial validation helpers
  - [x] 2.1 Implement spatial validation utility functions
    - Create `backend/src/utils/spatialValidation.ts`
    - Implement `validateBBox(query)`: validate west/east ∈ [-180, 180], south/north ∈ [-90, 90], south < north, west < east; throw AppError(400) on failure
    - Implement `validateTileParams(params)`: validate z ∈ [0, 22], x ∈ [0, 2^z - 1], y ∈ [0, 2^z - 1], all integers; throw AppError(400) on failure
    - Implement `validateUF(uf)`: check against `VALID_UFS` from `GeoScopeService`; throw AppError(400) on failure
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ]* 2.2 Write property tests for BBox validation
    - Create `backend/src/__tests__/utils/spatialValidation.spec.ts`
    - **Property 12: BBox validation rejects invalid inputs**
    - Use fast-check to generate random invalid bbox values (out-of-range, south ≥ north, west ≥ east) and verify rejection
    - **Validates: Requirements 5.5, 10.1**

  - [ ]* 2.3 Write property tests for tile parameter validation
    - Add to `backend/src/__tests__/utils/spatialValidation.spec.ts`
    - **Property 13: Tile parameter validation rejects invalid inputs**
    - Use fast-check to generate random invalid tile params (z outside [0,22], x/y outside valid range) and verify rejection
    - **Validates: Requirements 6.7, 10.3**

  - [ ]* 2.4 Write property tests for UF validation
    - Add to `backend/src/__tests__/utils/spatialValidation.spec.ts`
    - **Property 14: UF validation rejects invalid values**
    - Use fast-check to generate random non-UF strings and verify rejection
    - **Validates: Requirements 10.2**

- [x] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. TSE CSV import service
  - [x] 4.1 Implement TSEImportService
    - Create `backend/src/services/TSEImportService/TSEImportService.ts`
    - Implement `parseCSVLine(line: string): ParsedRecord | null` — parse a single CSV line, validate required fields (zonaNumero, secao, localNome, municipio, uf), return null for invalid lines
    - Implement `importCSV(filePath: string, companyId: number, fileName: string): Promise<ImportSummary>` — stream CSV with `readline`, validate each line, set geom via raw SQL `ST_SetSRID(ST_MakePoint(lng, lat), 4326)` when coordinates present, bulk insert in batches of 500, return summary with totalProcessed/totalImported/totalSkipped/totalPendingGeocoding/errors
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ]* 4.2 Write property test for CSV parse round-trip
    - Create `backend/src/__tests__/services/TSEImportService.spec.ts`
    - **Property 1: CSV parse round-trip**
    - Use fast-check to generate random valid CSV records, parse them, serialize back, and verify field equivalence
    - **Validates: Requirements 3.7**

  - [ ]* 4.3 Write property test for valid CSV lines producing records
    - Add to `backend/src/__tests__/services/TSEImportService.spec.ts`
    - **Property 2: Valid CSV lines produce records with correct companyId**
    - Use fast-check to generate valid CSV data + random companyId, verify record creation and companyId match
    - **Validates: Requirements 3.1, 3.6**

  - [ ]* 4.4 Write property test for geocodingStatus reflecting coordinate presence
    - Add to `backend/src/__tests__/services/TSEImportService.spec.ts`
    - **Property 3: geocodingStatus reflects coordinate presence**
    - Use fast-check to generate records with/without coordinates, verify status is 'success' or 'pending' accordingly
    - **Validates: Requirements 3.2, 3.3**

  - [ ]* 4.5 Write property test for invalid CSV lines being skipped
    - Add to `backend/src/__tests__/services/TSEImportService.spec.ts`
    - **Property 4: Invalid CSV lines are skipped**
    - Use fast-check to generate CSV lines with random missing required fields, verify they are skipped and counted
    - **Validates: Requirements 3.4**

  - [ ]* 4.6 Write property test for import summary invariant
    - Add to `backend/src/__tests__/services/TSEImportService.spec.ts`
    - **Property 5: Import summary invariant**
    - Use fast-check to generate mixed valid/invalid CSV data, verify `totalProcessed = totalImported + totalSkipped` and `totalPendingGeocoding <= totalImported`
    - **Validates: Requirements 3.5**

- [x] 5. Voting location geocoding service
  - [x] 5.1 Implement VotingLocationGeocodingService
    - Create `backend/src/services/VotingLocationGeocodingService/VotingLocationGeocodingService.ts`
    - Implement `geocodePending(companyId: number): Promise<{ processed: number; success: number; failed: number }>`
    - Query VotingLocations where `geocodingStatus = 'pending'` and `companyId` matches, `LIMIT 50`
    - Build query string: `"${endereco}, ${bairro}, ${municipio}, ${uf}, Brasil"` (skip empty parts)
    - Reuse existing Nominatim pattern from `GeocodingService`
    - Enforce 1 req/s rate limit via `await sleep(1000)`
    - On success: update geom via raw SQL `ST_SetSRID(ST_MakePoint(lng, lat), 4326)`, set `geocodingStatus = 'success'`
    - On failure: set `geocodingStatus = 'failed'`, log via winston
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 5.2 Write property test for geocoder batch limit
    - Create `backend/src/__tests__/services/VotingLocationGeocodingService.spec.ts`
    - **Property 6: Geocoder processes only pending records with batch limit**
    - Use fast-check to generate N pending records (N > 50), verify at most 50 processed per execution
    - **Validates: Requirements 4.1, 4.5**

  - [ ]* 5.3 Write property test for geocoder query string
    - Add to `backend/src/__tests__/services/VotingLocationGeocodingService.spec.ts`
    - **Property 7: Geocoder builds correct address query**
    - Use fast-check to generate random address parts, verify correct concatenation with empty parts skipped
    - **Validates: Requirements 4.6**

  - [ ]* 5.4 Write property test for geocoder status transition
    - Add to `backend/src/__tests__/services/VotingLocationGeocodingService.spec.ts`
    - **Property 8: Geocoder status transition**
    - Mock Nominatim success/failure responses, verify status transitions to 'success' or 'failed' accordingly
    - **Validates: Requirements 4.2, 4.3**

- [x] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. VotingLocation controller
  - [x] 7.1 Implement VotingLocationController handlers
    - Create `backend/src/controllers/VotingLocationController.ts`
    - Implement `importCSV` handler: accept multer file upload (disk storage, 50MB limit, .csv only), validate file presence and extension, call `TSEImportService.importCSV()`, return 200 with ImportSummary
    - Implement `triggerGeocode` handler: get companyId from auth, count pending records, call `VotingLocationGeocodingService.geocodePending()` via `setImmediate`, return 202 with pending count
    - Implement `geojson` handler: validate bbox via `validateBBox()`, optional uf/municipio filters via `validateUF()`, execute raw SQL with `ST_MakeEnvelope` + `ST_Intersects`, return FeatureCollection JSON
    - Implement `mvt` handler: validate tile params via `validateTileParams()`, execute raw SQL with `ST_TileEnvelope` + `ST_AsMVTGeom` + `ST_AsMVT`, return protobuf with `Content-Type: application/x-protobuf`, return 204 if empty
    - Implement `list` handler: Sequelize query with optional filters (uf, municipio, zonaNumero, geocodingStatus), pagination (limit/offset), set `X-Total-Count` header
    - Implement `stats` handler: count by geocodingStatus for companyId, return `{ total, pending, success, failed }`
    - _Requirements: 5.1–5.8, 6.1–6.8, 7.1–7.5, 8.1–8.4, 9.1–9.7_

  - [ ]* 7.2 Write property test for GeoJSON Feature structure
    - Create `backend/src/__tests__/controllers/VotingLocationController.spec.ts`
    - **Property 9: GeoJSON Features are structurally valid with required properties**
    - Use fast-check to generate random VotingLocation data, verify each Feature has type "Feature", geometry type "Point" with [lng, lat], and all required properties
    - **Validates: Requirements 5.3, 5.8**

  - [ ]* 7.3 Write property test for GeoJSON spatial containment
    - Add to `backend/src/__tests__/controllers/VotingLocationController.spec.ts`
    - **Property 10: GeoJSON spatial containment**
    - Use fast-check to generate random bbox + points inside/outside, verify returned features lie within bbox
    - **Validates: Requirements 5.1**

  - [ ]* 7.4 Write property test for filter correctness
    - Add to `backend/src/__tests__/controllers/VotingLocationController.spec.ts`
    - **Property 11: Filter parameters restrict results correctly**
    - Use fast-check to generate random filter values, verify all returned records match every provided filter
    - **Validates: Requirements 5.6, 5.7, 9.2, 9.3, 9.4, 9.5**

  - [ ]* 7.5 Write property test for stats consistency
    - Add to `backend/src/__tests__/controllers/VotingLocationController.spec.ts`
    - **Property 15: Stats counts are consistent**
    - Use fast-check to generate random status distributions, verify `total = pending + success + failed`
    - **Validates: Requirements 9.7**

  - [ ]* 7.6 Write property test for pagination header
    - Add to `backend/src/__tests__/controllers/VotingLocationController.spec.ts`
    - **Property 16: Pagination header matches actual count**
    - Use fast-check to generate random datasets + pagination params, verify X-Total-Count matches total matching records
    - **Validates: Requirements 9.6**

- [x] 8. Routes and wiring
  - [x] 8.1 Register voting location routes
    - Add routes to `backend/src/routes/geoKPIRoutes.ts` (following existing pattern)
    - Import `VotingLocationController` and `multer`
    - Configure multer middleware: disk storage, 50MB file size limit
    - Register all 6 routes under `/geo-kpis/voting-locations/`:
      - `POST /geo-kpis/voting-locations/import` → [isAuth, multer] → `VotingLocationController.importCSV`
      - `POST /geo-kpis/voting-locations/geocode` → [isAuth] → `VotingLocationController.triggerGeocode`
      - `GET /geo-kpis/voting-locations/geojson` → [isAuth] → `VotingLocationController.geojson`
      - `GET /geo-kpis/voting-locations/mvt/:z/:x/:y.pbf` → [isAuth] → `VotingLocationController.mvt`
      - `GET /geo-kpis/voting-locations/stats` → [isAuth] → `VotingLocationController.stats`
      - `GET /geo-kpis/voting-locations` → [isAuth] → `VotingLocationController.list`
    - Note: `/stats` route must be registered before the parameterless `/` route to avoid conflicts
    - _Requirements: 5.1, 6.1, 7.1, 7.4, 8.1, 8.4, 9.1, 9.7_

- [x] 9. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document (Properties 1–16)
- Unit tests validate specific examples and edge cases
- The project already has `fast-check ^4.6.0` in devDependencies — no additional setup needed
- All spatial queries use raw SQL via `sequelize.query()` since Sequelize 5.x lacks PostGIS operator support
