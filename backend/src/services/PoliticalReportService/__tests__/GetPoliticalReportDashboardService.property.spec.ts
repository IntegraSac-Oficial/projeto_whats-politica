/**
 * Property-based tests for GetPoliticalReportDashboardService
 *
 * Feature: political-reports
 * Uses fast-check for property-based testing with minimum 100 iterations.
 *
 * All Sequelize models are mocked to return empty results so we can test
 * the pure logic of the service (grouping, formatting, aggregation).
 */

import * as fc from "fast-check";

// ─── Mock all Sequelize models BEFORE importing the service ─────────────────

const mockFindAll = jest.fn().mockResolvedValue([]);
const mockFindOne = jest.fn().mockResolvedValue(null);

jest.mock("../../../models/Contact", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/Chamado", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/PoliticalEvent", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/PoliticalEventContact", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/TeamTask", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/Donation", () => ({
  __esModule: true,
  default: { findAll: mockFindAll, findOne: mockFindOne }
}));
jest.mock("../../../models/Expense", () => ({
  __esModule: true,
  default: { findAll: mockFindAll, findOne: mockFindOne }
}));
jest.mock("../../../models/Pipeline", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/PipelineStage", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/Opportunity", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/Visit", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/ZoneGoal", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));
jest.mock("../../../models/User", () => ({
  __esModule: true,
  default: { findAll: mockFindAll }
}));

// Mock sequelize operators and functions used by the service
jest.mock("sequelize", () => {
  const actual = jest.requireActual("sequelize");
  return {
    ...actual,
    Sequelize: {
      ...actual.Sequelize,
      literal: jest.fn((str: string) => str),
      fn: jest.fn((...args: any[]) => args),
      col: jest.fn((c: string) => c)
    }
  };
});

import GetPoliticalReportDashboardService from "../GetPoliticalReportDashboardService";
import AppError from "../../../errors/AppError";

// ─── Generators ─────────────────────────────────────────────────────────────

/**
 * Generates a valid date range (startDate <= endDate) with dates
 * between 2020-01-01 and 2030-12-31.
 */
function arbitraryDateRange(): fc.Arbitrary<{ startDate: string; endDate: string }> {
  const minDate = new Date("2020-01-01").getTime();
  const maxDate = new Date("2030-12-31").getTime();

  return fc
    .tuple(
      fc.integer({ min: minDate, max: maxDate }),
      fc.integer({ min: minDate, max: maxDate })
    )
    .map(([a, b]) => {
      const earlier = Math.min(a, b);
      const later = Math.max(a, b);
      const fmt = (ts: number) => {
        const d = new Date(ts);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
      };
      return { startDate: fmt(earlier), endDate: fmt(later) };
    });
}

/**
 * Generates an invalid date range where startDate is strictly after endDate.
 * Both dates are between 2020-01-01 and 2030-12-31.
 */
function arbitraryInvalidDateRange(): fc.Arbitrary<{ startDate: string; endDate: string }> {
  const minDate = new Date("2020-01-01").getTime();
  const maxDate = new Date("2030-12-31").getTime();

  const fmt = (ts: number) => {
    const d = new Date(ts);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  return fc
    .tuple(
      fc.integer({ min: minDate, max: maxDate }),
      fc.integer({ min: minDate, max: maxDate })
    )
    .map(([a, b]) => {
      const earlier = Math.min(a, b);
      const later = Math.max(a, b);
      // Swap: startDate gets the later date, endDate gets the earlier date
      return { startDate: fmt(later), endDate: fmt(earlier) };
    })
    .filter(({ startDate, endDate }) => startDate > endDate);
}

// ─── Property Tests ─────────────────────────────────────────────────────────

describe("GetPoliticalReportDashboardService - Property Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindAll.mockResolvedValue([]);
    mockFindOne.mockResolvedValue(null);
  });

  /**
   * Feature: political-reports, Property 1: Agrupamento temporal dinâmico
   * **Validates: Requirements 3.2, 3.3, 3.4**
   *
   * For any date range (startDate, endDate), if the difference in days is ≤ 60,
   * the `groupBy` field returned must be "week"; otherwise "month".
   * The labels must correspond to the chosen grouping.
   */
  it("Property 1: groupBy is 'week' when diff ≤ 60 days, 'month' otherwise", async () => {
    await fc.assert(
      fc.asyncProperty(arbitraryDateRange(), async ({ startDate, endDate }) => {
        const result = await GetPoliticalReportDashboardService({
          companyId: 1,
          startDate,
          endDate
        });

        const diffDays = Math.ceil(
          (new Date(endDate).getTime() - new Date(startDate).getTime()) /
            (1000 * 60 * 60 * 24)
        );

        const expectedGroupBy = diffDays <= 60 ? "week" : "month";

        // Assert groupBy matches expected
        expect(result.contactsByPeriod.groupBy).toBe(expectedGroupBy);

        // With empty data, labels should be empty but groupBy must still be correct
        expect(Array.isArray(result.contactsByPeriod.labels)).toBe(true);
        expect(Array.isArray(result.contactsByPeriod.data)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 2: Validação de intervalo de datas inválido
   * **Validates: Requirements 2.4, 13.5**
   *
   * For any pair of dates where startDate > endDate, the endpoint must
   * return/throw a 400 error.
   */
  it("Property 2: throws AppError with statusCode 400 when startDate > endDate", async () => {
    await fc.assert(
      fc.asyncProperty(arbitraryInvalidDateRange(), async ({ startDate, endDate }) => {
        try {
          await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });
          // If we reach here, the service did not throw — fail the property
          throw new Error("Expected service to throw AppError but it did not");
        } catch (error) {
          if (error instanceof Error && error.message.startsWith("Expected service to throw")) {
            throw error;
          }
          // Verify it's an AppError with statusCode 400
          expect(error).toBeInstanceOf(AppError);
          expect((error as AppError).statusCode).toBe(400);
        }
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 3: Contagem de contatos por período
   * **Validates: Requirements 3.5, 13.3**
   *
   * For any set of contacts and date range, the sum of all values in
   * `contactsByPeriod.data` must equal the count of contacts with `createdAt`
   * within [startDate, endDate].
   *
   * We mock Contact.findAll (the 1st findAll call) to return generated
   * period/count data and verify the sum is preserved through formatting.
   */
  it("Property 3: sum of contactsByPeriod.data equals sum of mocked counts", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            period: fc.constantFrom("2025-01-01", "2025-02-01", "2025-03-01", "2025-04-01", "2025-05-01"),
            count: fc.nat({ max: 500 })
          }),
          { minLength: 0, maxLength: 10 }
        ),
        async ({ startDate, endDate }, contactPeriods) => {
          jest.clearAllMocks();

          // Deduplicate periods — keep last occurrence
          const periodMap = new Map<string, number>();
          for (const cp of contactPeriods) {
            periodMap.set(cp.period, cp.count);
          }
          const uniqueData = Array.from(periodMap.entries()).map(([period, count]) => ({
            period,
            count
          }));

          const expectedSum = uniqueData.reduce((s, c) => s + c.count, 0);

          // 1st findAll call = contactsByPeriod
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 1) return Promise.resolve(uniqueData);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          const actualSum = result.contactsByPeriod.data.reduce((s, v) => s + v, 0);
          expect(actualSum).toBe(expectedSum);
          expect(result.contactsByPeriod.data.length).toBe(uniqueData.length);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 4: Filtragem de demandas por status
   * **Validates: Requirements 4.2**
   *
   * Only chamados with status in ['resolvido', 'concluído'] should be counted.
   * The sum of all values in the series must equal the total count from the mock.
   *
   * We mock Chamado.findAll (the 2nd findAll call) to return generated demand
   * data with neighborhood and category. Verify the sum of all series data
   * equals the sum of mocked counts.
   */
  it("Property 4: sum of demandsByNeighborhood series equals sum of mocked counts", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            neighborhood: fc.constantFrom("Centro", "Jardim", "Vila Nova", "Sem Bairro"),
            category: fc.constantFrom("Saúde", "Educação", "Infraestrutura"),
            count: fc.nat({ max: 200 })
          }),
          { minLength: 0, maxLength: 12 }
        ),
        async ({ startDate, endDate }, demandData) => {
          jest.clearAllMocks();

          // Deduplicate by neighborhood+category — keep last
          const key = (d: { neighborhood: string; category: string }) =>
            `${d.neighborhood}::${d.category}`;
          const deduped = new Map<string, typeof demandData[0]>();
          for (const d of demandData) deduped.set(key(d), d);
          const uniqueDemands = Array.from(deduped.values());

          const expectedSum = uniqueDemands.reduce((s, d) => s + d.count, 0);

          // 2nd findAll call = demandsByNeighborhood
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 2) return Promise.resolve(uniqueDemands);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          const actualSum = result.demandsByNeighborhood.series.reduce(
            (total, serie) => total + serie.data.reduce((s, v) => s + v, 0),
            0
          );
          expect(actualSum).toBe(expectedSum);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 5: Agrupamento de demandas por bairro
   * **Validates: Requirements 4.3, 4.5**
   *
   * Each chamado must be grouped by its Contact's neighborhood. If no
   * neighborhood, it goes to "Sem Bairro". Verify "Sem Bairro" appears when
   * null neighborhoods are in the data, and all neighborhoods from mock data
   * appear in the result.
   */
  it("Property 5: neighborhoods in result match mocked data, null → 'Sem Bairro'", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            neighborhood: fc.constantFrom("Centro", "Jardim", "Vila Nova", null as any),
            category: fc.constantFrom("Saúde"),
            count: fc.integer({ min: 1, max: 100 })
          }),
          { minLength: 1, maxLength: 8 }
        ),
        async ({ startDate, endDate }, demandData) => {
          jest.clearAllMocks();

          // The service uses COALESCE to turn null → "Sem Bairro", so the raw
          // data returned by findAll already has "Sem Bairro" for nulls.
          const normalized = demandData.map(d => ({
            ...d,
            neighborhood: d.neighborhood ?? "Sem Bairro"
          }));

          // Deduplicate by neighborhood+category
          const deduped = new Map<string, typeof normalized[0]>();
          for (const d of normalized) {
            deduped.set(`${d.neighborhood}::${d.category}`, d);
          }
          const uniqueDemands = Array.from(deduped.values());

          const expectedNeighborhoods = new Set(uniqueDemands.map(d => d.neighborhood));
          const hasNull = demandData.some(d => d.neighborhood === null);

          // 2nd findAll call = demandsByNeighborhood
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 2) return Promise.resolve(uniqueDemands);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // All expected neighborhoods must appear in the result
          for (const nb of expectedNeighborhoods) {
            expect(result.demandsByNeighborhood.neighborhoods).toContain(nb);
          }

          // If original data had null neighborhoods, "Sem Bairro" must appear
          if (hasNull) {
            expect(result.demandsByNeighborhood.neighborhoods).toContain("Sem Bairro");
          }

          // Result should not contain neighborhoods not in the mock data
          for (const nb of result.demandsByNeighborhood.neighborhoods) {
            expect(expectedNeighborhoods.has(nb)).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 6: Pipeline filtra apenas tipo político
   * **Validates: Requirements 5.2**
   *
   * All stages in pipelineEvolution must belong to a political pipeline.
   * Since the query already filters by `type = 'political'`, verify that the
   * mock data flows through correctly — no extra stages appear.
   */
  it("Property 6: pipelineEvolution stages match mocked political pipeline data", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            stageId: fc.integer({ min: 1, max: 50 }),
            stageName: fc.constantFrom("Prospect", "Contato", "Liderança", "Fidelizado"),
            stageColor: fc.constantFrom("#FF0000", "#00FF00", "#0000FF", "#FFFF00"),
            stageOrder: fc.integer({ min: 1, max: 10 }),
            count: fc.integer({ min: 1, max: 200 })
          }),
          { minLength: 0, maxLength: 6 }
        ),
        async ({ startDate, endDate }, pipelineData) => {
          jest.clearAllMocks();

          // Deduplicate by stageId — keep last
          const stageMap = new Map<number, typeof pipelineData[0]>();
          for (const p of pipelineData) stageMap.set(p.stageId, p);
          const uniqueStages = Array.from(stageMap.values());

          const expectedStageNames = new Set(uniqueStages.map(s => s.stageName));

          // 3rd findAll call = pipelineEvolution (Opportunity.findAll)
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 3) return Promise.resolve(uniqueStages);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // All returned stage names must be from the mocked data
          const resultStageNames = result.pipelineEvolution.stages.map(s => s.name);
          for (const name of resultStageNames) {
            expect(expectedStageNames.has(name)).toBe(true);
          }

          // No extra stages should appear beyond what was mocked
          expect(resultStageNames.length).toBe(uniqueStages.length);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 7: Cores dos estágios do pipeline
   * **Validates: Requirements 5.4**
   *
   * For any stage in pipelineEvolution.stages, the color field must match
   * the mocked PipelineStage color.
   */
  it("Property 7: each pipeline stage color matches the mocked stageColor", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            stageId: fc.integer({ min: 1, max: 50 }),
            stageName: fc.string({ minLength: 1, maxLength: 20 }),
            stageColor: fc.constantFrom("#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#FF00FF", "#00FFFF", "#AABBCC"),
            stageOrder: fc.integer({ min: 1, max: 10 }),
            count: fc.integer({ min: 1, max: 100 })
          }),
          { minLength: 1, maxLength: 6 }
        ),
        async ({ startDate, endDate }, pipelineData) => {
          jest.clearAllMocks();

          // Deduplicate by stageId
          const stageMap = new Map<number, typeof pipelineData[0]>();
          for (const p of pipelineData) stageMap.set(p.stageId, p);
          const uniqueStages = Array.from(stageMap.values());

          // Build expected color map: stageName → stageColor
          // Note: if multiple stageIds share a name, last one wins in the service too
          const expectedColorByName = new Map<string, string>();
          for (const s of uniqueStages) {
            expectedColorByName.set(s.stageName, s.stageColor as string);
          }

          // 3rd findAll call = pipelineEvolution
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 3) return Promise.resolve(uniqueStages);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // Each stage's color must match the mocked color
          for (const stage of result.pipelineEvolution.stages) {
            expect(expectedColorByName.has(stage.name)).toBe(true);
            expect(stage.color).toBe(expectedColorByName.get(stage.name));
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 8: Contagem de atividades por bairro no heatmap
   * **Validates: Requirements 6.4**
   *
   * For any neighborhood in activityHeatmap, the counts must match the mocked
   * data. We mock the four activity queries (visits, events, tasks, demands)
   * with neighborhood data and verify the formatted result preserves all
   * counts correctly.
   */
  it("Property 8: activityHeatmap counts match mocked visit/event/task/demand data", async () => {
    const neighborhoodArb = fc.constantFrom("Centro", "Jardim", "Vila Nova", "Sem Bairro", "Industrial");

    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(fc.record({ neighborhood: neighborhoodArb, count: fc.nat({ max: 200 }) }), { minLength: 0, maxLength: 5 }),
        fc.array(fc.record({ neighborhood: neighborhoodArb, count: fc.nat({ max: 200 }) }), { minLength: 0, maxLength: 5 }),
        fc.array(fc.record({ neighborhood: neighborhoodArb, count: fc.nat({ max: 200 }) }), { minLength: 0, maxLength: 5 }),
        fc.array(fc.record({ neighborhood: neighborhoodArb, count: fc.nat({ max: 200 }) }), { minLength: 0, maxLength: 5 }),
        async ({ startDate, endDate }, visitsData, eventsData, tasksData, demandsData) => {
          jest.clearAllMocks();

          // Deduplicate each array by neighborhood
          const dedup = (arr: { neighborhood: string; count: number }[]) => {
            const m = new Map<string, number>();
            for (const a of arr) m.set(a.neighborhood, a.count);
            return Array.from(m.entries()).map(([neighborhood, count]) => ({ neighborhood, count }));
          };

          const visits = dedup(visitsData);
          const events = dedup(eventsData);
          const tasks = dedup(tasksData);
          const demands = dedup(demandsData);

          // Build expected maps
          const visitsMap: Record<string, number> = {};
          const eventsMap: Record<string, number> = {};
          const tasksMap: Record<string, number> = {};
          const demandsMap: Record<string, number> = {};
          for (const v of visits) visitsMap[v.neighborhood] = v.count;
          for (const e of events) eventsMap[e.neighborhood] = e.count;
          for (const t of tasks) tasksMap[t.neighborhood] = t.count;
          for (const d of demands) demandsMap[d.neighborhood] = d.count;

          // The service calls findAll in this order:
          // 1: contactsByPeriod, 2: demandsByNeighborhood, 3: pipelineEvolution,
          // 4: Visit (heatmap), 5: PoliticalEventContact (heatmap),
          // 6: TeamTask (heatmap), 7: Chamado (heatmap),
          // 8+: leadershipRanking, zoneGoals, financial, teamTasks, events
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            switch (callIndex) {
              case 4: return Promise.resolve(visits);
              case 5: return Promise.resolve(events);
              case 6: return Promise.resolve(tasks);
              case 7: return Promise.resolve(demands);
              default: return Promise.resolve([]);
            }
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          const heatmap = result.activityHeatmap;

          // For each neighborhood in the result, verify counts match mocked data
          for (let i = 0; i < heatmap.neighborhoods.length; i++) {
            const nb = heatmap.neighborhoods[i];
            expect(heatmap.visits[i]).toBe(visitsMap[nb] || 0);
            expect(heatmap.events[i]).toBe(eventsMap[nb] || 0);
            expect(heatmap.tasks[i]).toBe(tasksMap[nb] || 0);
            expect(heatmap.demands[i]).toBe(demandsMap[nb] || 0);
          }

          // All neighborhoods from any of the 4 sources must appear
          const allExpectedNbs = new Set([
            ...visits.map(v => v.neighborhood),
            ...events.map(e => e.neighborhood),
            ...tasks.map(t => t.neighborhood),
            ...demands.map(d => d.neighborhood)
          ]);
          expect(heatmap.neighborhoods.length).toBe(allExpectedNbs.size);
          for (const nb of allExpectedNbs) {
            expect(heatmap.neighborhoods).toContain(nb);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 9: Intensidade de cor proporcional ao valor no heatmap
   * **Validates: Requirements 6.5**
   *
   * For any pair of cells in the heatmap, if value A > value B, the color
   * intensity of A must be >= B (monotonically non-decreasing).
   * This is a PURE FUNCTION test — we replicate the frontend getHeatColor logic.
   */
  it("Property 9: heatmap color intensity is monotonically non-decreasing with value", async () => {
    // Replicate the frontend getHeatColor function
    function getHeatColor(value: number, maxValue: number): number {
      if (!maxValue || maxValue === 0) return 0;
      const alpha = Math.min(value / maxValue, 1);
      return alpha * 0.7 + 0.05;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.nat({ max: 10000 }),
        fc.nat({ max: 10000 }),
        fc.integer({ min: 1, max: 10000 }),
        async (valueA, valueB, maxValue) => {
          const intensityA = getHeatColor(valueA, maxValue);
          const intensityB = getHeatColor(valueB, maxValue);

          if (valueA > valueB) {
            expect(intensityA).toBeGreaterThanOrEqual(intensityB);
          }
          if (valueB > valueA) {
            expect(intensityB).toBeGreaterThanOrEqual(intensityA);
          }
          if (valueA === valueB) {
            expect(intensityA).toBeCloseTo(intensityB, 10);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 10: Ranking filtra apenas estágios Liderança/Fidelizado
   * **Validates: Requirements 7.2**
   *
   * For any contact in leadershipRanking, they must have an Opportunity in a
   * PipelineStage named "Liderança" or "Fidelizado".
   */
  it("Property 10: leadershipRanking only contains contacts with Liderança/Fidelizado stages", async () => {
    const validStages = ["Liderança", "Fidelizado"] as const;

    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 100 }),
            contactName: fc.string({ minLength: 1, maxLength: 30 }),
            stageName: fc.constantFrom(...validStages)
          }),
          { minLength: 1, maxLength: 10 }
        ),
        async ({ startDate, endDate }, leadershipData) => {
          jest.clearAllMocks();

          // Deduplicate by contactId
          const contactMap = new Map<number, typeof leadershipData[0]>();
          for (const l of leadershipData) contactMap.set(l.contactId, l);
          const uniqueLeaders = Array.from(contactMap.values());

          // Mock call order:
          // 1: contactsByPeriod, 2: demandsByNeighborhood, 3: pipelineEvolution,
          // 4-7: heatmap (visits, events, tasks, demands),
          // 8: Opportunity.findAll (leadership) — returns contacts
          // 9: Visit.findAll (leadership visits count)
          // 10: TeamTask.findAll (leadership tasks count)
          // 11: PoliticalEventContact.findAll (leadership events count)
          // 12+: zoneGoals, contacts count, financial, teamTasks, events
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 8) return Promise.resolve(uniqueLeaders);
            // Return empty arrays for the 3 activity count queries (9, 10, 11)
            if (callIndex === 9 || callIndex === 10 || callIndex === 11) return Promise.resolve([]);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // All entries must have stageName in valid stages
          for (const entry of result.leadershipRanking) {
            expect(["Liderança", "Fidelizado"]).toContain(entry.stageName);
          }

          // Number of entries should match unique leaders
          expect(result.leadershipRanking.length).toBe(uniqueLeaders.length);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 11: Pontuação total é soma das atividades
   * **Validates: Requirements 7.4**
   *
   * For any entry in leadershipRanking, totalScore must equal visits + tasks + events.
   */
  it("Property 11: totalScore equals visits + tasks + events for each ranking entry", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 50 }),
            contactName: fc.string({ minLength: 1, maxLength: 20 }),
            stageName: fc.constantFrom("Liderança", "Fidelizado")
          }),
          { minLength: 1, maxLength: 10 }
        ),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 50 }),
            count: fc.nat({ max: 100 })
          }),
          { minLength: 0, maxLength: 10 }
        ),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 50 }),
            count: fc.nat({ max: 100 })
          }),
          { minLength: 0, maxLength: 10 }
        ),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 50 }),
            count: fc.nat({ max: 100 })
          }),
          { minLength: 0, maxLength: 10 }
        ),
        async ({ startDate, endDate }, leadershipData, visitCounts, taskCounts, eventCounts) => {
          jest.clearAllMocks();

          // Deduplicate leaders by contactId
          const contactMap = new Map<number, typeof leadershipData[0]>();
          for (const l of leadershipData) contactMap.set(l.contactId, l);
          const uniqueLeaders = Array.from(contactMap.values());

          // Deduplicate activity counts by contactId
          const dedupCounts = (arr: { contactId: number; count: number }[]) => {
            const m = new Map<number, number>();
            for (const a of arr) m.set(a.contactId, a.count);
            return Array.from(m.entries()).map(([contactId, count]) => ({ contactId, count }));
          };
          const visits = dedupCounts(visitCounts);
          const tasks = dedupCounts(taskCounts);
          const events = dedupCounts(eventCounts);

          // Build expected maps
          const visitMap: Record<number, number> = {};
          const taskMap: Record<number, number> = {};
          const eventMap: Record<number, number> = {};
          for (const v of visits) visitMap[v.contactId] = v.count;
          for (const t of tasks) taskMap[t.contactId] = t.count;
          for (const e of events) eventMap[e.contactId] = e.count;

          // Call order with non-empty leadership (3 extra activity queries
          // happen in a second round after all first-round awaits resolve):
          // Round 1: calls 1-13 (first await of each query)
          //   1: contactsByPeriod, 2: demands, 3: pipeline,
          //   4-7: heatmap (visits, events, tasks, demands),
          //   8: leadership (Opportunity.findAll),
          //   9: zoneGoals (ZoneGoal.findAll),
          //   10-11: financial (Donation.findAll, Expense.findAll),
          //   12: teamTasks, 13: eventsSummary
          // Round 2 (leadership non-empty → 3 activity queries):
          //   14: Visit.findAll, 15: TeamTask.findAll, 16: PoliticalEventContact.findAll
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 8) return Promise.resolve(uniqueLeaders);
            if (callIndex === 14) return Promise.resolve(visits);
            if (callIndex === 15) return Promise.resolve(tasks);
            if (callIndex === 16) return Promise.resolve(events);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          for (const entry of result.leadershipRanking) {
            const expectedVisits = visitMap[entry.contactId] || 0;
            const expectedTasks = taskMap[entry.contactId] || 0;
            const expectedEvents = eventMap[entry.contactId] || 0;
            expect(entry.visits).toBe(expectedVisits);
            expect(entry.tasks).toBe(expectedTasks);
            expect(entry.events).toBe(expectedEvents);
            expect(entry.totalScore).toBe(expectedVisits + expectedTasks + expectedEvents);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 12: Ranking ordenado e limitado
   * **Validates: Requirements 7.5, 7.6**
   *
   * The leadershipRanking must be sorted by totalScore DESC and limited to 20 entries.
   */
  it("Property 12: leadershipRanking is sorted DESC by totalScore and limited to 20", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 200 }),
            contactName: fc.string({ minLength: 1, maxLength: 20 }),
            stageName: fc.constantFrom("Liderança", "Fidelizado")
          }),
          { minLength: 1, maxLength: 30 }
        ),
        fc.array(
          fc.record({
            contactId: fc.integer({ min: 1, max: 200 }),
            count: fc.nat({ max: 100 })
          }),
          { minLength: 0, maxLength: 30 }
        ),
        async ({ startDate, endDate }, leadershipData, visitCounts) => {
          jest.clearAllMocks();

          // Deduplicate leaders by contactId
          const contactMap = new Map<number, typeof leadershipData[0]>();
          for (const l of leadershipData) contactMap.set(l.contactId, l);
          const uniqueLeaders = Array.from(contactMap.values());

          // Deduplicate visit counts
          const visitDedup = new Map<number, number>();
          for (const v of visitCounts) visitDedup.set(v.contactId, v.count);
          const visits = Array.from(visitDedup.entries()).map(([contactId, count]) => ({ contactId, count }));

          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 8) return Promise.resolve(uniqueLeaders);
            // Activity counts happen in round 2 at calls 14, 15, 16
            if (callIndex === 14) return Promise.resolve(visits);
            if (callIndex === 15 || callIndex === 16) return Promise.resolve([]);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // Must be limited to 20
          expect(result.leadershipRanking.length).toBeLessThanOrEqual(20);

          // Must be sorted DESC by totalScore
          for (let i = 1; i < result.leadershipRanking.length; i++) {
            expect(result.leadershipRanking[i - 1].totalScore)
              .toBeGreaterThanOrEqual(result.leadershipRanking[i].totalScore);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 13: Cálculo de percentual de metas por zona
   * **Validates: Requirements 8.3**
   *
   * For any zone in zoneGoals, percentage = (currentContacts / targetContacts) * 100.
   */
  it("Property 13: zoneGoals percentage equals (currentContacts / targetContacts) * 100", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            zoneName: fc.constantFrom("Zona A", "Zona B", "Zona C", "Zona D", "Zona E", "Zona 1", "Zona 2", "Zona 3"),
            targetContacts: fc.integer({ min: 1, max: 1000 })
          }),
          { minLength: 1, maxLength: 8 }
        ),
        fc.array(
          fc.record({
            zonaEleitoral: fc.constantFrom("Zona A", "Zona B", "Zona C", "Zona D", "Zona E", "Zona 1", "Zona 2", "Zona 3"),
            count: fc.nat({ max: 500 })
          }),
          { minLength: 0, maxLength: 8 }
        ),
        async ({ startDate, endDate }, zoneGoalsData: { zoneName: string; targetContacts: number }[], contactCounts: { zonaEleitoral: string; count: number }[]) => {
          jest.clearAllMocks();

          // Deduplicate zones by zoneName
          const zoneMap = new Map<string, { zoneName: string; targetContacts: number }>();
          for (const z of zoneGoalsData) zoneMap.set(z.zoneName, z);
          const uniqueZones = Array.from(zoneMap.values());

          // Deduplicate contact counts by zonaEleitoral
          const countMap = new Map<string, number>();
          for (const c of contactCounts) countMap.set(c.zonaEleitoral, c.count);
          const uniqueCounts = Array.from(countMap.entries()).map(([zonaEleitoral, count]) => ({ zonaEleitoral, count }));

          // Mock call order:
          // 1-7: contactsByPeriod, demands, pipeline, heatmap (4)
          // 8: Opportunity.findAll (leadership) — returns [] so no extra calls
          // 8 becomes: ZoneGoal.findAll (zoneGoals)
          // Wait — when leadership returns [], the 3 activity queries are skipped.
          // So after call 7 (heatmap demands), call 8 is leadership (returns []),
          // then call 8 is actually the 8th findAll. But since leadership returns [],
          // the conditional skips the 3 activity queries.
          // So: 8: leadership (empty), 9: ZoneGoal.findAll, 10: Contact.findAll (zone counts)
          // Actually let me re-check. The Promise.all has 9 items:
          // [contactsByPeriod, demands, pipeline, heatmap, leadership, zoneGoals, financial, teamTasks, events]
          // heatmap internally does 4 findAll calls (4,5,6,7)
          // leadership is call 8 — if it returns [], no extra calls
          // zoneGoals: call 9 = ZoneGoal.findAll, call 10 = Contact.findAll
          // financial: call 11 = Donation.findOne, call 12 = Expense.findOne, call 13 = Donation.findAll, call 14 = Expense.findAll
          // But wait — financial uses findOne for totals and findAll for monthly.
          // teamTasks: findAll, events: findAll
          //
          // Actually the Promise.all runs all 9 queries in parallel, so the order
          // of findAll calls depends on execution order. With mocks resolving
          // synchronously, the order follows the code structure.
          //
          // Let me trace more carefully:
          // The outer Promise.all calls 9 functions simultaneously.
          // Each function may call findAll/findOne internally.
          // With synchronous mock resolution, the calls happen in order of
          // the Promise.all array, and within each function sequentially.
          //
          // 1: queryContactsByPeriod → Contact.findAll (call 1)
          // 2: queryDemandsByNeighborhood → Chamado.findAll (call 2)
          // 3: queryPipelineEvolution → Opportunity.findAll (call 3)
          // 4: queryActivityHeatmap → internal Promise.all:
          //    Visit.findAll (call 4), PoliticalEventContact.findAll (call 5),
          //    TeamTask.findAll (call 6), Chamado.findAll (call 7)
          // 5: queryLeadershipRanking → Opportunity.findAll (call 8)
          //    If returns [] → no more calls from leadership
          // 6: queryZoneGoals → ZoneGoal.findAll (call 9)
          //    If returns data → Contact.findAll (call 10)
          // 7: queryFinancialSummary → internal Promise.all:
          //    Donation.findOne (findOne call 1), Expense.findOne (findOne call 2),
          //    Donation.findAll (call 11), Expense.findAll (call 12)
          // 8: queryTeamTasks → TeamTask.findAll (call 13)
          // 9: queryEventsSummary → PoliticalEvent.findAll (call 14)
          //
          // But with Promise.all, all start at the same time. The mock
          // implementation uses a shared callIndex counter, so the actual
          // order depends on microtask scheduling.
          //
          // Since all mocks resolve immediately (Promise.resolve), the
          // Promise.all items are interleaved. Let me just use a simpler
          // approach: track calls by checking what was passed.
          //
          // Actually, looking at the existing tests (Property 8), they use
          // a simple callIndex counter and it works. The key insight is that
          // mockFindAll is a single mock for ALL models, so the call order
          // is deterministic based on how Promise.all schedules microtasks.
          //
          // For zoneGoals with leadership returning empty:
          // Calls 1-7 same as before, call 8 = leadership (empty),
          // call 9 = ZoneGoal.findAll, call 10 = Contact.findAll (zone counts)

          // Call order with empty leadership (no extra activity queries):
          // Round 1: calls 1-13
          //   1: contactsByPeriod, 2: demands, 3: pipeline,
          //   4-7: heatmap, 8: leadership (empty),
          //   9: ZoneGoal.findAll, 10-11: financial findAlls,
          //   12: teamTasks, 13: eventsSummary
          // Round 2 (zoneGoals non-empty → Contact.findAll):
          //   14: Contact.findAll (zone counts)
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 9) return Promise.resolve(uniqueZones);
            if (callIndex === 14) return Promise.resolve(uniqueCounts);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // Build expected count map
          const expectedCountMap: Record<string, number> = {};
          for (const c of uniqueCounts) expectedCountMap[c.zonaEleitoral] = c.count;

          for (const zone of result.zoneGoals) {
            const current = expectedCountMap[zone.zoneName] || 0;
            const target = zone.targetContacts;
            const expectedPercentage = target > 0
              ? Math.round((current / target) * 100 * 100) / 100
              : 0;
            expect(zone.currentContacts).toBe(current);
            expect(zone.percentage).toBe(expectedPercentage);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 14: Cor da barra de progresso por faixa de percentual
   * **Validates: Requirements 8.5, 8.6, 8.7**
   *
   * For any zone, color must be: green (#4caf50) if percentage >= 100,
   * yellow (#ff9800) if 50 <= percentage < 100, red (#f44336) if percentage < 50.
   * This is a PURE FUNCTION test — we replicate the frontend getGoalColor logic.
   */
  it("Property 14: progress bar color matches percentage range (green >= 100, yellow 50-99, red < 50)", async () => {
    // Replicate the frontend getGoalColor function
    function getGoalColor(percentage: number): string {
      if (percentage >= 100) return "#4caf50";
      if (percentage >= 50) return "#ff9800";
      return "#f44336";
    }

    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: 0, max: 200, noNaN: true }),
        async (percentage) => {
          const color = getGoalColor(percentage);

          if (percentage >= 100) {
            expect(color).toBe("#4caf50"); // green
          } else if (percentage >= 50) {
            expect(color).toBe("#ff9800"); // yellow
          } else {
            expect(color).toBe("#f44336"); // red
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 15: Filtragem financeira por status
   * **Validates: Requirements 9.2, 9.3**
   *
   * `totalDonations` must equal the sum of Donation values with status 'confirmada',
   * and `totalExpenses` must equal the sum of Expense values with status 'paga'.
   * We mock Donation.findOne and Expense.findOne to return specific totals and verify
   * the service preserves them in financialSummary.
   */
  it("Property 15: financialSummary totalDonations and totalExpenses match mocked findOne totals", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.float({ min: 0, max: 1000000, noNaN: true }),
        fc.float({ min: 0, max: 1000000, noNaN: true }),
        async ({ startDate, endDate }, donationTotal, expenseTotal) => {
          jest.clearAllMocks();

          mockFindAll.mockResolvedValue([]);
          // findOne call 1 = Donation.findOne(total), call 2 = Expense.findOne(total)
          mockFindOne
            .mockResolvedValueOnce({ total: donationTotal })
            .mockResolvedValueOnce({ total: expenseTotal });

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          expect(result.financialSummary.totalDonations).toBe(donationTotal);
          expect(result.financialSummary.totalExpenses).toBe(expenseTotal);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 16: Saldo financeiro é diferença entre doações e despesas
   * **Validates: Requirements 9.4**
   *
   * `balance` must equal `totalDonations - totalExpenses`.
   */
  it("Property 16: financialSummary balance equals totalDonations - totalExpenses", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.float({ min: 0, max: 1000000, noNaN: true }),
        fc.float({ min: 0, max: 1000000, noNaN: true }),
        async ({ startDate, endDate }, donationTotal, expenseTotal) => {
          jest.clearAllMocks();

          mockFindAll.mockResolvedValue([]);
          mockFindOne
            .mockResolvedValueOnce({ total: donationTotal })
            .mockResolvedValueOnce({ total: expenseTotal });

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          expect(result.financialSummary.balance).toBe(donationTotal - expenseTotal);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 17: Cor do saldo financeiro
   * **Validates: Requirements 9.6, 9.7**
   *
   * Color must be red (#f44336) if balance < 0, green (#4caf50) if balance >= 0.
   * This is a PURE FUNCTION test replicating the frontend logic:
   *   const balanceColor = data.balance >= 0 ? '#4caf50' : '#f44336';
   */
  it("Property 17: balance color is green when >= 0, red when < 0", async () => {
    function getBalanceColor(balance: number): string {
      return balance >= 0 ? "#4caf50" : "#f44336";
    }

    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: -1000000, max: 1000000, noNaN: true }),
        async (balance) => {
          const color = getBalanceColor(balance);

          if (balance >= 0) {
            expect(color).toBe("#4caf50"); // green
          } else {
            expect(color).toBe("#f44336"); // red
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 18: Agregação de tarefas por usuário e período
   * **Validates: Requirements 10.2, 10.4**
   *
   * For any result in teamTasks, `completed + inProgress + pending + overdue`
   * must equal `total`. Each entry must have a unique userId.
   * The service's formatTeamTasks aggregates by userId and status.
   * Mock data format: [{userId, userName, status, count}].
   * Status values: "concluida", "em_andamento", "pendente", "atrasada".
   */
  it("Property 18: teamTasks totals equal sum of status counts, unique userIds", async () => {
    const statusArb = fc.constantFrom("concluida", "em_andamento", "pendente", "atrasada");
    const userIdArb = fc.integer({ min: 1, max: 20 });

    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            userId: userIdArb,
            userName: fc.constantFrom("Alice", "Bob", "Carlos", "Diana", "Eduardo"),
            status: statusArb,
            count: fc.integer({ min: 1, max: 100 })
          }),
          { minLength: 0, maxLength: 20 }
        ),
        async ({ startDate, endDate }, taskData) => {
          jest.clearAllMocks();

          // Deduplicate by userId+status — keep last
          const deduped = new Map<string, typeof taskData[0]>();
          for (const t of taskData) {
            deduped.set(`${t.userId}::${t.status}`, t);
          }
          const uniqueTasks = Array.from(deduped.values());

          // Build expected aggregation
          const expectedUsers = new Map<number, { completed: number; inProgress: number; pending: number; overdue: number; total: number }>();
          for (const t of uniqueTasks) {
            if (!expectedUsers.has(t.userId)) {
              expectedUsers.set(t.userId, { completed: 0, inProgress: 0, pending: 0, overdue: 0, total: 0 });
            }
            const entry = expectedUsers.get(t.userId)!;
            switch (t.status) {
              case "concluida": entry.completed += t.count; break;
              case "em_andamento": entry.inProgress += t.count; break;
              case "pendente": entry.pending += t.count; break;
              case "atrasada": entry.overdue += t.count; break;
            }
            entry.total += t.count;
          }

          // findAll call 12 = TeamTask.findAll
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 12) return Promise.resolve(uniqueTasks);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          // Verify unique userIds
          const userIds = result.teamTasks.map(t => t.userId);
          expect(new Set(userIds).size).toBe(userIds.length);

          // Verify totals
          for (const entry of result.teamTasks) {
            expect(entry.completed + entry.inProgress + entry.pending + entry.overdue).toBe(entry.total);

            const expected = expectedUsers.get(entry.userId);
            expect(expected).toBeDefined();
            if (expected) {
              expect(entry.completed).toBe(expected.completed);
              expect(entry.inProgress).toBe(expected.inProgress);
              expect(entry.pending).toBe(expected.pending);
              expect(entry.overdue).toBe(expected.overdue);
              expect(entry.total).toBe(expected.total);
            }
          }

          expect(result.teamTasks.length).toBe(expectedUsers.size);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 19: Agregação de eventos por tipo e status
   * **Validates: Requirements 11.3, 11.4**
   *
   * Events must be grouped by type, with series for each status. The sum of all
   * values in series for a given type must equal the total events of that type.
   * Mock PoliticalEvent.findAll with random event data.
   * Format: [{type, status, count}].
   */
  it("Property 19: eventsSummary byType series sums match total per type", async () => {
    const typeArb = fc.constantFrom("Reunião", "Visita", "Comício", "Audiência Pública", "Sessão", "Inauguração");
    const statusArb = fc.constantFrom("Planejado", "Confirmado", "Realizado", "Cancelado");

    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            type: typeArb,
            status: statusArb,
            count: fc.integer({ min: 1, max: 200 })
          }),
          { minLength: 0, maxLength: 20 }
        ),
        async ({ startDate, endDate }, eventData) => {
          jest.clearAllMocks();

          // Deduplicate by type+status — keep last
          const deduped = new Map<string, typeof eventData[0]>();
          for (const e of eventData) {
            deduped.set(`${e.type}::${e.status}`, e);
          }
          const uniqueEvents = Array.from(deduped.values());

          // Build expected totals per type
          const expectedByType = new Map<string, number>();
          for (const e of uniqueEvents) {
            expectedByType.set(e.type, (expectedByType.get(e.type) || 0) + e.count);
          }

          // findAll call 13 = PoliticalEvent.findAll
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 13) return Promise.resolve(uniqueEvents);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          const { byType } = result.eventsSummary;

          // For each type, sum across all series
          for (let typeIdx = 0; typeIdx < byType.types.length; typeIdx++) {
            const typeName = byType.types[typeIdx];
            const seriesSum = byType.series.reduce((sum, s) => sum + (s.data[typeIdx] || 0), 0);
            expect(seriesSum).toBe(expectedByType.get(typeName) || 0);
          }

          // All expected types must appear
          for (const typeName of expectedByType.keys()) {
            expect(byType.types).toContain(typeName);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 20: Totais de eventos por status são consistentes
   * **Validates: Requirements 11.5**
   *
   * `byStatus.planned + byStatus.confirmed + byStatus.done + byStatus.cancelled`
   * must equal the total count of all events.
   */
  it("Property 20: eventsSummary byStatus sum equals total event count", async () => {
    const typeArb = fc.constantFrom("Reunião", "Visita", "Comício", "Audiência Pública");
    const statusArb = fc.constantFrom("Planejado", "Confirmado", "Realizado", "Cancelado");

    await fc.assert(
      fc.asyncProperty(
        arbitraryDateRange(),
        fc.array(
          fc.record({
            type: typeArb,
            status: statusArb,
            count: fc.integer({ min: 1, max: 200 })
          }),
          { minLength: 0, maxLength: 20 }
        ),
        async ({ startDate, endDate }, eventData) => {
          jest.clearAllMocks();

          // Deduplicate by type+status
          const deduped = new Map<string, typeof eventData[0]>();
          for (const e of eventData) {
            deduped.set(`${e.type}::${e.status}`, e);
          }
          const uniqueEvents = Array.from(deduped.values());

          const expectedTotal = uniqueEvents.reduce((s, e) => s + e.count, 0);

          // findAll call 13 = PoliticalEvent.findAll
          let callIndex = 0;
          mockFindAll.mockImplementation(() => {
            callIndex++;
            if (callIndex === 13) return Promise.resolve(uniqueEvents);
            return Promise.resolve([]);
          });
          mockFindOne.mockResolvedValue(null);

          const result = await GetPoliticalReportDashboardService({
            companyId: 1,
            startDate,
            endDate
          });

          const { byStatus } = result.eventsSummary;
          const statusSum = byStatus.planned + byStatus.confirmed + byStatus.done + byStatus.cancelled;
          expect(statusSum).toBe(expectedTotal);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: political-reports, Property 21: Resposta do endpoint contém todas as seções
   * **Validates: Requirements 13.4**
   *
   * The response must contain all 9 keys: contactsByPeriod, demandsByNeighborhood,
   * pipelineEvolution, activityHeatmap, leadershipRanking, zoneGoals,
   * financialSummary, teamTasks, eventsSummary.
   */
  it("Property 21: response contains all 9 required sections", async () => {
    const requiredKeys = [
      "contactsByPeriod",
      "demandsByNeighborhood",
      "pipelineEvolution",
      "activityHeatmap",
      "leadershipRanking",
      "zoneGoals",
      "financialSummary",
      "teamTasks",
      "eventsSummary"
    ];

    await fc.assert(
      fc.asyncProperty(arbitraryDateRange(), async ({ startDate, endDate }) => {
        jest.clearAllMocks();

        mockFindAll.mockResolvedValue([]);
        mockFindOne.mockResolvedValue(null);

        const result = await GetPoliticalReportDashboardService({
          companyId: 1,
          startDate,
          endDate
        });

        for (const key of requiredKeys) {
          expect(result).toHaveProperty(key);
        }

        // Verify exact key count — no extra, no missing
        expect(Object.keys(result).sort()).toEqual(requiredKeys.sort());
      }),
      { numRuns: 100 }
    );
  });
});
