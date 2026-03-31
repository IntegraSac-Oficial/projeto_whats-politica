/**
 * Preservation Property Tests — API Data and Dynamic Content Rendering Unchanged
 *
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**
 *
 * Property 2: Preservation — For any valid API data inputs, Dashboard components
 * render dynamic content (counters, metrics, channel data) identically.
 *
 * IMPORTANT: These tests are written and run BEFORE implementing the fix.
 * They observe the current (unfixed) rendering behavior and encode it as properties.
 * After the fix, these tests MUST still pass — confirming no regressions in
 * dynamic data rendering.
 *
 * Observation-first methodology:
 * - KPICards renders counter values as text in the DOM
 * - WhatsAppStatusCard computes activeConversations, unread, totalConversations
 * - ContactsByOriginCard computes percentages and renders channel labels
 */
import React from "react";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";
import fc from "fast-check";

// ── Mock API calls so components that fetch data don't fail ──
jest.mock("../../../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn().mockResolvedValue({ data: [] }),
    post: jest.fn().mockResolvedValue({ data: {} }),
  },
}));

// ── Mock ApexCharts which requires DOM APIs not available in jsdom ──
jest.mock("react-apexcharts", () => ({
  __esModule: true,
  default: () => <div data-testid="mock-apex-chart">Chart</div>,
}));

// ── Import components under test ──
import KPICards from "../KPICards";
import WhatsAppStatusCard from "../WhatsAppStatusCard";
import ContactsByOriginCard from "../ContactsByOriginCard";

// ── Generators ──

/**
 * Generator for valid counters objects matching the Dashboard API shape.
 * Values are non-negative integers in realistic ranges.
 */
const countersArb = fc.record({
  contacts: fc.nat({ max: 10000 }),
  supportFinished: fc.nat({ max: 5000 }),
  supportPending: fc.nat({ max: 1000 }),
  supportHappening: fc.nat({ max: 1000 }),
  leads: fc.nat({ max: 5000 }),
  pipelineStages: fc.nat({ max: 50 }),
  contactsChange: fc.integer({ min: -100, max: 100 }),
  ticketsChange: fc.integer({ min: -100, max: 100 }),
});

/**
 * Generator for channelData arrays matching the ContactsByOriginCard prop shape.
 * Each entry has a channel name and a count.
 */
const channelEntryArb = fc.record({
  channel: fc.stringOf(fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz"), {
    minLength: 2,
    maxLength: 12,
  }),
  count: fc.nat({ max: 500 }),
});

const channelDataArb = fc.array(channelEntryArb, { minLength: 1, maxLength: 8 });

// ── Test Suite ──

describe("Preservation: API Data and Dynamic Content Rendering", () => {
  /**
   * Property: For any valid counters object { contacts: N, supportFinished: M,
   * supportPending: P, supportHappening: Q, leads: L }, KPICards renders the
   * numeric values N, M identically in the DOM.
   *
   * Observed on UNFIXED code:
   * - KPICards renders counters.contacts as the first card value
   * - KPICards renders counters.supportFinished as the second card value
   * - KPICards renders counters.supportPending in the subtitle of the second card
   * - KPICards renders counters.leads in the subtitle of the first card
   */
  it("KPICards renders counter values identically for any valid counters", () => {
    fc.assert(
      fc.property(countersArb, (counters) => {
        const { container } = render(<KPICards counters={counters} />);
        const text = container.textContent;

        // The contacts value must appear in the rendered output
        expect(text).toContain(String(counters.contacts));
        // The supportFinished value must appear
        expect(text).toContain(String(counters.supportFinished));
        // The supportPending value must appear (in subtitle "X pendentes")
        expect(text).toContain(String(counters.supportPending));
        // The leads value must appear (in subtitle "X novos este mês")
        expect(text).toContain(String(counters.leads));
      }),
      { numRuns: 50 }
    );
  });

  /**
   * Property: For any valid counters object, WhatsAppStatusCard renders:
   * - supportHappening as active conversations
   * - supportPending as unread
   * - supportHappening + supportFinished as total conversations
   *
   * Observed on UNFIXED code:
   * - activeConversations = counters.supportHappening || 0
   * - unread = counters.supportPending || 0
   * - totalConversations = (counters.supportHappening || 0) + (counters.supportFinished || 0)
   */
  it("WhatsAppStatusCard renders computed metrics identically for any valid counters", () => {
    fc.assert(
      fc.property(
        fc.record({
          supportHappening: fc.nat({ max: 5000 }),
          supportPending: fc.nat({ max: 5000 }),
          supportFinished: fc.nat({ max: 5000 }),
        }),
        (counters) => {
          const { container } = render(<WhatsAppStatusCard counters={counters} />);
          const text = container.textContent;

          const expectedActive = counters.supportHappening;
          const expectedUnread = counters.supportPending;
          const expectedTotal = counters.supportHappening + counters.supportFinished;

          expect(text).toContain(String(expectedActive));
          expect(text).toContain(String(expectedUnread));
          expect(text).toContain(String(expectedTotal));
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property: For any valid channelData array, ContactsByOriginCard computes
   * percentages correctly and renders channel labels identically.
   *
   * Observed on UNFIXED code:
   * - total = sum of all c.count
   * - percent = Math.round((c.count / total) * 100) for each channel
   * - label = c.channel || "Outro"
   * - Renders "{count} ({percent}%)" for each channel
   */
  it("ContactsByOriginCard computes percentages and renders channel labels for any valid channelData", () => {
    fc.assert(
      fc.property(channelDataArb, (channelData) => {
        const { container } = render(
          <ContactsByOriginCard channelData={channelData} />
        );
        const text = container.textContent;

        const total = channelData.reduce((sum, c) => sum + (c.count || 0), 0);

        channelData.forEach((c) => {
          const label = c.channel || "Outro";
          const count = c.count || 0;
          const percent = total > 0 ? Math.round((count / total) * 100) : 0;

          // Channel label must appear in the rendered output
          expect(text).toContain(label);
          // The count and percentage must appear
          expect(text).toContain(`${count} (${percent}%)`);
        });
      }),
      { numRuns: 50 }
    );
  });
});
