/**
 * Bug Condition Exploration Property Test
 *
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4**
 *
 * Property 1: Bug Condition — Dashboard Components Render Hardcoded Portuguese
 * Instead of i18n Translations
 *
 * CRITICAL: This test MUST FAIL on unfixed code — failure confirms the bug exists.
 * When i18n language is set to "en", all Dashboard components should render English
 * text from translation keys, NOT hardcoded Portuguese strings.
 *
 * Bug Condition from design:
 *   isBugCondition(input) returns true when input.textElement.source === "HARDCODED_STRING"
 *   OR when GreetingHeader date uses FIXED_IMPORT locale instead of i18n-driven locale
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import fc from "fast-check";
import { i18n } from "../../../translate/i18n";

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
import GreetingHeader from "../GreetingHeader";
import KPICards from "../KPICards";
import TodayAgendaCard from "../TodayAgendaCard";
import BirthdaysCard from "../BirthdaysCard";
import WhatsAppStatusCard from "../WhatsAppStatusCard";
import PipelineStagesChart from "../PipelineStagesChart";
import UrgentItemsCard from "../UrgentItemsCard";
import PriorityAttendanceCard from "../PriorityAttendanceCard";
import KanbanColumnsCard from "../KanbanColumnsCard";
import ContactsByOriginCard from "../ContactsByOriginCard";
import RecentActivitiesCard from "../RecentActivitiesCard";


// ── Hardcoded Portuguese strings that should NOT appear when i18n is "en" ──
const HARDCODED_PORTUGUESE = {
  greetings: ["Bom dia", "Boa tarde", "Boa noite", "Boa madrugada"],
  statusChip: ["Tempo real ativo", "Desconectado"],
  kpiLabels: ["Total de Contatos", "Atendimentos", "Proposições", "Taxa de Conversão"],
  agendaTitle: "Agenda de Hoje",
  birthdaysTitle: "Aniversariantes",
  whatsappLabels: ["Conversas ativas", "Não lidas", "Total conversas"],
  pipelineTitle: "Contatos por Estágio do Pipeline",
  urgentTitles: ["Urgente", "Para Hoje"],
  priorityTitle: "Atendimentos por Prioridade",
  kanbanTitle: "Cards por Coluna Kanban",
  originTitle: "Contatos por Origem",
  activitiesTitle: "Atividades Recentes",
};

// ── Helper: set i18n language and wait for it ──
function setLanguage(lang) {
  i18n.changeLanguage(lang);
}

describe("Bug Condition Exploration: Dashboard i18n Hardcoded Portuguese", () => {
  beforeEach(() => {
    setLanguage("en");
  });

  afterAll(() => {
    // Restore default language
    setLanguage("pt");
  });

  /**
   * Test case 1: GreetingHeader greeting text
   * Set i18n language to "en", render GreetingHeader, assert greeting text
   * is NOT "Bom dia"/"Boa tarde"/"Boa noite"/"Boa madrugada"
   */
  it("GreetingHeader should NOT render hardcoded Portuguese greetings when i18n is 'en'", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("connected", "disconnected"),
        (connectionStatus) => {
          const { container } = render(
            <GreetingHeader userName="Test User" connectionStatus={connectionStatus} />
          );
          const text = container.textContent;

          HARDCODED_PORTUGUESE.greetings.forEach((greeting) => {
            expect(text).not.toContain(greeting);
          });
        }
      ),
      { numRuns: 2 }
    );
  });

  /**
   * Test case 2: GreetingHeader status chip text
   * Set i18n language to "en", render GreetingHeader, assert status chip text
   * is NOT "Tempo real ativo"/"Desconectado"
   */
  it("GreetingHeader should NOT render hardcoded Portuguese status chip text when i18n is 'en'", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("connected", "disconnected"),
        (connectionStatus) => {
          const { container } = render(
            <GreetingHeader userName="Test User" connectionStatus={connectionStatus} />
          );
          const text = container.textContent;

          HARDCODED_PORTUGUESE.statusChip.forEach((label) => {
            expect(text).not.toContain(label);
          });
        }
      ),
      { numRuns: 2 }
    );
  });

  /**
   * Test case 3: KPICards labels
   * Set i18n language to "en", render KPICards with sample counters, assert labels
   * are NOT "Total de Contatos"/"Atendimentos"/"Proposições"/"Taxa de Conversão"
   */
  it("KPICards should NOT render hardcoded Portuguese labels when i18n is 'en'", () => {
    fc.assert(
      fc.property(
        fc.record({
          contacts: fc.nat({ max: 1000 }),
          supportFinished: fc.nat({ max: 500 }),
          supportPending: fc.nat({ max: 100 }),
          supportHappening: fc.nat({ max: 100 }),
          leads: fc.nat({ max: 200 }),
          pipelineStages: fc.nat({ max: 10 }),
          contactsChange: fc.integer({ min: -100, max: 100 }),
          ticketsChange: fc.integer({ min: -100, max: 100 }),
        }),
        (counters) => {
          const { container } = render(<KPICards counters={counters} />);
          const text = container.textContent;

          HARDCODED_PORTUGUESE.kpiLabels.forEach((label) => {
            expect(text).not.toContain(label);
          });
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Test case 4: TodayAgendaCard title
   * Set i18n language to "en", render TodayAgendaCard, assert title is NOT "Agenda de Hoje"
   */
  it("TodayAgendaCard should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<TodayAgendaCard />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.agendaTitle);
  });

  /**
   * Test case 5: BirthdaysCard title
   * Set i18n language to "en", render BirthdaysCard, assert title is NOT "Aniversariantes"
   */
  it("BirthdaysCard should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<BirthdaysCard />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.birthdaysTitle);
  });

  /**
   * Test case 6: WhatsAppStatusCard labels
   * Set i18n language to "en", render WhatsAppStatusCard, assert labels
   * are NOT "Conversas ativas"/"Não lidas"/"Total conversas"
   */
  it("WhatsAppStatusCard should NOT render hardcoded Portuguese labels when i18n is 'en'", () => {
    fc.assert(
      fc.property(
        fc.record({
          supportHappening: fc.nat({ max: 100 }),
          supportPending: fc.nat({ max: 100 }),
          supportFinished: fc.nat({ max: 500 }),
        }),
        (counters) => {
          const { container } = render(<WhatsAppStatusCard counters={counters} />);
          const text = container.textContent;

          HARDCODED_PORTUGUESE.whatsappLabels.forEach((label) => {
            expect(text).not.toContain(label);
          });
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Test case 7: PipelineStagesChart title
   * Set i18n language to "en", render PipelineStagesChart, assert title
   * is NOT "Contatos por Estágio do Pipeline"
   */
  it("PipelineStagesChart should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<PipelineStagesChart />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.pipelineTitle);
  });

  /**
   * Test case 8: UrgentItemsCard titles
   * Set i18n language to "en", render UrgentItemsCard, assert title
   * is NOT "Urgente"/"Para Hoje"
   */
  it("UrgentItemsCard should NOT render hardcoded Portuguese titles when i18n is 'en'", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("urgent", "today"),
        (type) => {
          const { container } = render(<UrgentItemsCard type={type} />);
          const text = container.textContent;

          if (type === "urgent") {
            expect(text).not.toContain("Urgente");
          } else {
            expect(text).not.toContain("Para Hoje");
          }
        }
      ),
      { numRuns: 2 }
    );
  });

  /**
   * Test case 9: PriorityAttendanceCard title
   * Set i18n language to "en", render PriorityAttendanceCard, assert title
   * is NOT "Atendimentos por Prioridade"
   */
  it("PriorityAttendanceCard should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<PriorityAttendanceCard />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.priorityTitle);
  });

  /**
   * Test case 10: KanbanColumnsCard title
   * Set i18n language to "en", render KanbanColumnsCard, assert title
   * is NOT "Cards por Coluna Kanban"
   */
  it("KanbanColumnsCard should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<KanbanColumnsCard />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.kanbanTitle);
  });

  /**
   * Test case 11: ContactsByOriginCard title
   * Set i18n language to "en", render ContactsByOriginCard, assert title
   * is NOT "Contatos por Origem"
   */
  it("ContactsByOriginCard should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<ContactsByOriginCard />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.originTitle);
  });

  /**
   * Test case 12: RecentActivitiesCard title
   * Set i18n language to "en", render RecentActivitiesCard, assert title
   * is NOT "Atividades Recentes"
   */
  it("RecentActivitiesCard should NOT render hardcoded Portuguese title when i18n is 'en'", () => {
    const { container } = render(<RecentActivitiesCard />);
    const text = container.textContent;

    expect(text).not.toContain(HARDCODED_PORTUGUESE.activitiesTitle);
  });
});
