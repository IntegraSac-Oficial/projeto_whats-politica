import { Op, Sequelize, fn, col } from "sequelize";
import Contact from "../../models/Contact";
import Chamado from "../../models/Chamado";
import PoliticalEvent from "../../models/PoliticalEvent";
import PoliticalEventContact from "../../models/PoliticalEventContact";
import TeamTask from "../../models/TeamTask";
import Donation from "../../models/Donation";
import Expense from "../../models/Expense";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Opportunity from "../../models/Opportunity";
import Visit from "../../models/Visit";
import ZoneGoal from "../../models/ZoneGoal";
import User from "../../models/User";
import AppError from "../../errors/AppError";

interface Request {
  companyId: number;
  startDate: string;
  endDate: string;
  voteFilter?: string;
}

interface ContactsByPeriod {
  labels: string[];
  data: number[];
  groupBy: "week" | "month";
}

interface DemandsByNeighborhood {
  neighborhoods: string[];
  categories: string[];
  series: { name: string; data: number[] }[];
}

interface PipelineEvolution {
  labels: string[];
  stages: { name: string; color: string; data: number[] }[];
}

interface ActivityHeatmap {
  neighborhoods: string[];
  visits: number[];
  events: number[];
  tasks: number[];
  demands: number[];
}

interface LeadershipEntry {
  contactId: number;
  contactName: string;
  stageName: string;
  visits: number;
  tasks: number;
  events: number;
  totalScore: number;
}

interface ZoneGoalEntry {
  zoneName: string;
  targetContacts: number;
  currentContacts: number;
  percentage: number;
}

interface FinancialSummary {
  totalDonations: number;
  totalExpenses: number;
  balance: number;
  monthlyData: {
    labels: string[];
    donations: number[];
    expenses: number[];
  };
}

interface TeamTaskEntry {
  userId: number;
  userName: string;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  total: number;
}

interface EventsSummary {
  byStatus: { planned: number; confirmed: number; done: number; cancelled: number };
  byType: {
    types: string[];
    series: { name: string; data: number[] }[];
  };
}

interface PoliticalReportDashboard {
  contactsByPeriod: ContactsByPeriod;
  demandsByNeighborhood: DemandsByNeighborhood;
  pipelineEvolution: PipelineEvolution;
  activityHeatmap: ActivityHeatmap;
  leadershipRanking: LeadershipEntry[];
  zoneGoals: ZoneGoalEntry[];
  financialSummary: FinancialSummary;
  teamTasks: TeamTaskEntry[];
  eventsSummary: EventsSummary;
}

// Safe wrapper: catches errors per query so one failure doesn't crash the whole endpoint
async function safeQuery<T>(queryFn: () => Promise<T>, fallback: T, label: string): Promise<T> {
  try {
    return await queryFn();
  } catch (err) {
    console.error(`[PoliticalReport] Erro em ${label}:`, err);
    return fallback;
  }
}

const emptyFinancial: FinancialSummary = {
  totalDonations: 0, totalExpenses: 0, balance: 0,
  monthlyData: { labels: [], donations: [], expenses: [] }
};

const emptyHeatmap = { visits: [] as any[], events: [] as any[], tasks: [] as any[], demands: [] as any[] };

const GetPoliticalReportDashboardService = async ({
  companyId,
  startDate,
  endDate,
  voteFilter
}: Request): Promise<PoliticalReportDashboard> => {
  // Validate date range
  if (new Date(startDate) > new Date(endDate)) {
    throw new AppError("A data inicial não pode ser posterior à data final", 400);
  }

  // Dynamic temporal grouping
  const diffDays = Math.ceil(
    (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  const groupBy: "week" | "month" = diffDays <= 60 ? "week" : "month";
  const truncUnit = groupBy === "week" ? "week" : "month";

  const [
    contactsByPeriodRaw,
    demandsByNeighborhoodRaw,
    pipelineEvolutionRaw,
    activityHeatmapResult,
    leadershipRankingResult,
    zoneGoalsResult,
    financialSummaryResult,
    teamTasksRaw,
    eventsSummaryRaw
  ] = await Promise.all([
    safeQuery(() => queryContactsByPeriod(companyId, startDate, endDate, truncUnit, voteFilter), [], "contactsByPeriod"),
    safeQuery(() => queryDemandsByNeighborhood(companyId, startDate, endDate), [], "demandsByNeighborhood"),
    safeQuery(() => queryPipelineEvolution(companyId), [], "pipelineEvolution"),
    safeQuery(() => queryActivityHeatmap(companyId, startDate, endDate), emptyHeatmap, "activityHeatmap"),
    safeQuery(() => queryLeadershipRanking(companyId, startDate, endDate, voteFilter), [], "leadershipRanking"),
    safeQuery(() => queryZoneGoals(companyId), [], "zoneGoals"),
    safeQuery(() => queryFinancialSummary(companyId, startDate, endDate), emptyFinancial, "financialSummary"),
    safeQuery(() => queryTeamTasks(companyId, startDate, endDate), [], "teamTasks"),
    safeQuery(() => queryEventsSummary(companyId, startDate, endDate), [], "eventsSummary")
  ]);

  return {
    contactsByPeriod: formatContactsByPeriod(contactsByPeriodRaw, groupBy),
    demandsByNeighborhood: formatDemandsByNeighborhood(demandsByNeighborhoodRaw),
    pipelineEvolution: formatPipelineEvolution(pipelineEvolutionRaw),
    activityHeatmap: formatActivityHeatmap(activityHeatmapResult),
    leadershipRanking: leadershipRankingResult,
    zoneGoals: zoneGoalsResult,
    financialSummary: financialSummaryResult,
    teamTasks: formatTeamTasks(teamTasksRaw),
    eventsSummary: formatEventsSummary(eventsSummaryRaw)
  };
};

// ─── 1. Contacts by Period ───────────────────────────────────────────────────

async function queryContactsByPeriod(
  companyId: number,
  startDate: string,
  endDate: string,
  truncUnit: string,
  voteFilter?: string
): Promise<any[]> {
  const dateTrunc = Sequelize.literal(`DATE_TRUNC('${truncUnit}', "Contact"."createdAt")`);
  const whereClause: any = {
    companyId,
    createdAt: { [Op.between]: [startDate, endDate] }
  };
  if (voteFilter) {
    whereClause.voto = voteFilter;
  }
  return Contact.findAll({
    attributes: [
      [dateTrunc, "period"],
      [Sequelize.fn("COUNT", Sequelize.col("Contact.id")), "count"]
    ],
    where: whereClause,
    group: [dateTrunc],
    order: [[dateTrunc, "ASC"]],
    raw: true
  } as any);
}

function formatContactsByPeriod(raw: any[], groupBy: "week" | "month"): ContactsByPeriod {
  const labels = raw.map((r: any) => {
    const d = new Date(r.period);
    if (groupBy === "week") {
      const year = d.getFullYear();
      const oneJan = new Date(year, 0, 1);
      const weekNum = Math.ceil(
        ((d.getTime() - oneJan.getTime()) / (1000 * 60 * 60 * 24) + oneJan.getDay() + 1) / 7
      );
      return `${year}-W${String(weekNum).padStart(2, "0")}`;
    }
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const data = raw.map((r: any) => Number(r.count));
  return { labels, data, groupBy };
}

// ─── 2. Demands by Neighborhood ─────────────────────────────────────────────

async function queryDemandsByNeighborhood(
  companyId: number,
  startDate: string,
  endDate: string
): Promise<any[]> {
  const coalesceNb = Sequelize.literal(`COALESCE("contact"."neighborhood", 'Sem Bairro')`);
  return Chamado.findAll({
    attributes: [
      [coalesceNb, "neighborhood"],
      [Sequelize.col("Chamado.category"), "category"],
      [Sequelize.fn("COUNT", Sequelize.col("Chamado.id")), "count"]
    ],
    include: [{
      model: Contact,
      as: "contact",
      attributes: [],
      required: false
    }],
    where: {
      companyId,
      status: { [Op.in]: ["resolvido", "concluído"] },
      createdAt: { [Op.between]: [startDate, endDate] }
    } as any,
    group: [coalesceNb, Sequelize.col("Chamado.category")],
    raw: true
  } as any);
}

function formatDemandsByNeighborhood(raw: any[]): DemandsByNeighborhood {
  const neighborhoodSet = new Set<string>();
  const categorySet = new Set<string>();
  const dataMap: Record<string, Record<string, number>> = {};

  for (const row of raw) {
    const nb = row.neighborhood || "Sem Bairro";
    const cat = row.category || "Sem Categoria";
    neighborhoodSet.add(nb);
    categorySet.add(cat);
    if (!dataMap[cat]) dataMap[cat] = {};
    dataMap[cat][nb] = Number(row.count);
  }

  const neighborhoods = Array.from(neighborhoodSet);
  const categories = Array.from(categorySet);
  const series = categories.map(cat => ({
    name: cat,
    data: neighborhoods.map(nb => dataMap[cat]?.[nb] || 0)
  }));

  return { neighborhoods, categories, series };
}

// ─── 3. Pipeline Evolution ──────────────────────────────────────────────────

async function queryPipelineEvolution(companyId: number): Promise<any[]> {
  return Opportunity.findAll({
    attributes: [
      [Sequelize.col("stage.id"), "stageId"],
      [Sequelize.col("stage.name"), "stageName"],
      [Sequelize.col("stage.color"), "stageColor"],
      [Sequelize.col("stage.order"), "stageOrder"],
      [Sequelize.fn("COUNT", Sequelize.col("Opportunity.id")), "count"]
    ],
    include: [{
      model: PipelineStage,
      as: "stage",
      attributes: [],
      required: true,
      include: [{
        model: Pipeline,
        as: "pipeline",
        attributes: [],
        where: { type: "political" },
        required: true
      }]
    }],
    where: { companyId },
    group: [
      Sequelize.col("stage.id"),
      Sequelize.col("stage.name"),
      Sequelize.col("stage.color"),
      Sequelize.col("stage.order"),
      Sequelize.col("stage->pipeline.id")
    ],
    order: [[Sequelize.literal(`"stage"."order"`), "ASC"]],
    raw: true
  } as any);
}

function formatPipelineEvolution(raw: any[]): PipelineEvolution {
  const stageMap = new Map<number, { name: string; color: string; count: number }>();

  for (const row of raw) {
    const stageId = Number(row.stageId);
    stageMap.set(stageId, {
      name: row.stageName,
      color: row.stageColor,
      count: Number(row.count)
    });
  }

  const labels = ["Atual"];
  const stages = Array.from(stageMap.values()).map(s => ({
    name: s.name,
    color: s.color,
    data: [s.count]
  }));

  return { labels, stages };
}

// ─── 4. Activity Heatmap ────────────────────────────────────────────────────

async function queryActivityHeatmap(
  companyId: number,
  startDate: string,
  endDate: string
): Promise<{ visits: any[]; events: any[]; tasks: any[]; demands: any[] }> {
  const coalesceNb = Sequelize.literal(`COALESCE("contact"."neighborhood", 'Sem Bairro')`);

  const [visits, events, tasks, demands] = await Promise.all([
    // Visits by neighborhood
    Visit.findAll({
      attributes: [
        [coalesceNb, "neighborhood"],
        [Sequelize.fn("COUNT", Sequelize.col("Visit.id")), "count"]
      ],
      include: [{
        model: Contact, as: "contact", attributes: [], required: true
      }],
      where: { companyId, visitDate: { [Op.between]: [startDate, endDate] } } as any,
      group: [coalesceNb],
      raw: true
    } as any),

    // PoliticalEvents by neighborhood (via PoliticalEventContact → Contact)
    PoliticalEventContact.findAll({
      attributes: [
        [coalesceNb, "neighborhood"],
        [Sequelize.fn("COUNT", Sequelize.literal(`DISTINCT "PoliticalEventContact"."politicalEventId"`)), "count"]
      ],
      include: [
        { model: Contact, as: "contact", attributes: [], required: true },
        {
          model: PoliticalEvent, as: "politicalEvent", attributes: [], required: true,
          where: { companyId, startDate: { [Op.between]: [startDate, endDate] } } as any
        }
      ],
      group: [coalesceNb],
      raw: true
    } as any),

    // TeamTasks by neighborhood
    TeamTask.findAll({
      attributes: [
        [coalesceNb, "neighborhood"],
        [Sequelize.fn("COUNT", Sequelize.col("TeamTask.id")), "count"]
      ],
      include: [{
        model: Contact, as: "contact", attributes: [], required: true
      }],
      where: { companyId, dueDate: { [Op.between]: [startDate, endDate] } } as any,
      group: [coalesceNb],
      raw: true
    } as any),

    // Chamados by neighborhood
    Chamado.findAll({
      attributes: [
        [coalesceNb, "neighborhood"],
        [Sequelize.fn("COUNT", Sequelize.col("Chamado.id")), "count"]
      ],
      include: [{
        model: Contact, as: "contact", attributes: [], required: true
      }],
      where: { companyId, createdAt: { [Op.between]: [startDate, endDate] } } as any,
      group: [coalesceNb],
      raw: true
    } as any)
  ]);

  return { visits, events, tasks, demands };
}

function formatActivityHeatmap(result: {
  visits: any[]; events: any[]; tasks: any[]; demands: any[];
}): ActivityHeatmap {
  const neighborhoodSet = new Set<string>();
  const visitsMap: Record<string, number> = {};
  const eventsMap: Record<string, number> = {};
  const tasksMap: Record<string, number> = {};
  const demandsMap: Record<string, number> = {};

  for (const r of result.visits) { neighborhoodSet.add(r.neighborhood); visitsMap[r.neighborhood] = Number(r.count); }
  for (const r of result.events) { neighborhoodSet.add(r.neighborhood); eventsMap[r.neighborhood] = Number(r.count); }
  for (const r of result.tasks) { neighborhoodSet.add(r.neighborhood); tasksMap[r.neighborhood] = Number(r.count); }
  for (const r of result.demands) { neighborhoodSet.add(r.neighborhood); demandsMap[r.neighborhood] = Number(r.count); }

  const neighborhoods = Array.from(neighborhoodSet);
  return {
    neighborhoods,
    visits: neighborhoods.map(n => visitsMap[n] || 0),
    events: neighborhoods.map(n => eventsMap[n] || 0),
    tasks: neighborhoods.map(n => tasksMap[n] || 0),
    demands: neighborhoods.map(n => demandsMap[n] || 0)
  };
}

// ─── 5. Leadership Ranking ──────────────────────────────────────────────────

async function queryLeadershipRanking(
  companyId: number,
  startDate: string,
  endDate: string,
  voteFilter?: string
): Promise<LeadershipEntry[]> {
  // Find contacts in Liderança/Fidelizado stages of political pipelines
  const contactWhere: any = {};
  if (voteFilter) {
    contactWhere.voto = voteFilter;
  }
  const opportunities = await Opportunity.findAll({
    attributes: [
      [Sequelize.col("Opportunity.contactId"), "contactId"],
      [Sequelize.col("contact.name"), "contactName"],
      [Sequelize.col("stage.name"), "stageName"]
    ],
    include: [
      { model: Contact, as: "contact", attributes: [], required: true, ...(Object.keys(contactWhere).length > 0 ? { where: contactWhere } : {}) },
      {
        model: PipelineStage, as: "stage", attributes: [], required: true,
        where: { name: { [Op.in]: ["Liderança", "Fidelizado"] } },
        include: [{
          model: Pipeline, as: "pipeline", attributes: [],
          where: { type: "political" }, required: true
        }]
      }
    ],
    where: { companyId },
    group: [
      Sequelize.col("Opportunity.contactId"),
      Sequelize.col("contact.name"),
      Sequelize.col("stage.name"),
      Sequelize.col("stage->pipeline.id")
    ],
    raw: true
  } as any) as any[];

  if (opportunities.length === 0) return [];

  const contactIds = opportunities.map((o: any) => Number(o.contactId));

  // Count activities per contact in parallel
  const [visitCounts, taskCounts, eventCounts] = await Promise.all([
    Visit.findAll({
      attributes: [
        [Sequelize.col("Visit.contactId"), "contactId"],
        [Sequelize.fn("COUNT", Sequelize.col("Visit.id")), "count"]
      ],
      where: {
        companyId,
        contactId: { [Op.in]: contactIds },
        visitDate: { [Op.between]: [startDate, endDate] }
      } as any,
      group: [Sequelize.col("Visit.contactId")],
      raw: true
    } as any),

    TeamTask.findAll({
      attributes: [
        [Sequelize.col("TeamTask.contactId"), "contactId"],
        [Sequelize.fn("COUNT", Sequelize.col("TeamTask.id")), "count"]
      ],
      where: {
        companyId,
        contactId: { [Op.in]: contactIds },
        dueDate: { [Op.between]: [startDate, endDate] }
      } as any,
      group: [Sequelize.col("TeamTask.contactId")],
      raw: true
    } as any),

    PoliticalEventContact.findAll({
      attributes: [
        [Sequelize.col("PoliticalEventContact.contactId"), "contactId"],
        [Sequelize.fn("COUNT", Sequelize.col("PoliticalEventContact.id")), "count"]
      ],
      include: [{
        model: PoliticalEvent, as: "politicalEvent", attributes: [], required: true,
        where: { companyId, startDate: { [Op.between]: [startDate, endDate] } } as any
      }],
      where: { contactId: { [Op.in]: contactIds } },
      group: [Sequelize.col("PoliticalEventContact.contactId")],
      raw: true
    } as any)
  ]);

  const visitMap: Record<number, number> = {};
  const taskMap: Record<number, number> = {};
  const eventMap: Record<number, number> = {};

  for (const v of visitCounts as any[]) visitMap[v.contactId] = Number(v.count);
  for (const t of taskCounts as any[]) taskMap[t.contactId] = Number(t.count);
  for (const e of eventCounts as any[]) eventMap[e.contactId] = Number(e.count);

  const ranking: LeadershipEntry[] = opportunities.map((o: any) => {
    const cId = Number(o.contactId);
    const visits = visitMap[cId] || 0;
    const tasks = taskMap[cId] || 0;
    const events = eventMap[cId] || 0;
    return {
      contactId: cId,
      contactName: o.contactName,
      stageName: o.stageName,
      visits,
      tasks,
      events,
      totalScore: visits + tasks + events
    };
  });

  ranking.sort((a, b) => b.totalScore - a.totalScore);
  return ranking.slice(0, 20);
}

// ─── 6. Zone Goals ──────────────────────────────────────────────────────────

async function queryZoneGoals(companyId: number): Promise<ZoneGoalEntry[]> {
  const goals = await ZoneGoal.findAll({ where: { companyId }, raw: true }) as any[];

  if (goals.length === 0) return [];

  const zoneNames = goals.map((g: any) => g.zoneName);

  const contactCounts = await Contact.findAll({
    attributes: [
      [Sequelize.col("Contact.zonaEleitoral"), "zonaEleitoral"],
      [Sequelize.fn("COUNT", Sequelize.col("Contact.id")), "count"]
    ],
    where: { companyId, zonaEleitoral: { [Op.in]: zoneNames } },
    group: [Sequelize.col("Contact.zonaEleitoral")],
    raw: true
  } as any) as any[];

  const countMap: Record<string, number> = {};
  for (const c of contactCounts) countMap[c.zonaEleitoral] = Number(c.count);

  return goals.map((g: any) => {
    const currentContacts = countMap[g.zoneName] || 0;
    const target = Number(g.targetContacts) || 0;
    const percentage = target > 0 ? (currentContacts / target) * 100 : 0;
    return {
      zoneName: g.zoneName,
      targetContacts: target,
      currentContacts,
      percentage: Math.round(percentage * 100) / 100
    };
  });
}

// ─── 7. Financial Summary ───────────────────────────────────────────────────

async function queryFinancialSummary(
  companyId: number,
  startDate: string,
  endDate: string
): Promise<FinancialSummary> {
  const dateFilter = { [Op.between]: [startDate, endDate] as [string, string] };

  const [donationsTotal, expensesTotal, donationsMonthly, expensesMonthly] = await Promise.all([
    Donation.findOne({
      attributes: [[Sequelize.fn("SUM", Sequelize.col("value")), "total"]],
      where: { companyId, status: "confirmada", date: dateFilter },
      raw: true
    }),

    Expense.findOne({
      attributes: [[Sequelize.fn("SUM", Sequelize.col("value")), "total"]],
      where: { companyId, status: "paga", date: dateFilter },
      raw: true
    }),

    Donation.findAll({
      attributes: [
        [Sequelize.literal(`DATE_TRUNC('month', "Donation"."date"::timestamp)`), "period"],
        [Sequelize.fn("SUM", Sequelize.col("value")), "total"]
      ],
      where: { companyId, status: "confirmada", date: dateFilter },
      group: [Sequelize.literal(`DATE_TRUNC('month', "Donation"."date"::timestamp)`)],
      order: [[Sequelize.literal(`DATE_TRUNC('month', "Donation"."date"::timestamp)`), "ASC"]],
      raw: true
    } as any),

    Expense.findAll({
      attributes: [
        [Sequelize.literal(`DATE_TRUNC('month', "Expense"."date"::timestamp)`), "period"],
        [Sequelize.fn("SUM", Sequelize.col("value")), "total"]
      ],
      where: { companyId, status: "paga", date: dateFilter },
      group: [Sequelize.literal(`DATE_TRUNC('month', "Expense"."date"::timestamp)`)],
      order: [[Sequelize.literal(`DATE_TRUNC('month', "Expense"."date"::timestamp)`), "ASC"]],
      raw: true
    } as any)
  ]);

  const totalDonations = Number((donationsTotal as any)?.total) || 0;
  const totalExpenses = Number((expensesTotal as any)?.total) || 0;

  const monthLabelsSet = new Set<string>();
  const donMonthMap: Record<string, number> = {};
  const expMonthMap: Record<string, number> = {};

  for (const d of donationsMonthly as any[]) {
    const dt = new Date(d.period);
    const label = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    monthLabelsSet.add(label);
    donMonthMap[label] = Number(d.total);
  }
  for (const e of expensesMonthly as any[]) {
    const dt = new Date(e.period);
    const label = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    monthLabelsSet.add(label);
    expMonthMap[label] = Number(e.total);
  }

  const labels = Array.from(monthLabelsSet).sort();

  return {
    totalDonations,
    totalExpenses,
    balance: totalDonations - totalExpenses,
    monthlyData: {
      labels,
      donations: labels.map(l => donMonthMap[l] || 0),
      expenses: labels.map(l => expMonthMap[l] || 0)
    }
  };
}

// ─── 8. Team Tasks ──────────────────────────────────────────────────────────

async function queryTeamTasks(
  companyId: number,
  startDate: string,
  endDate: string
): Promise<any[]> {
  return TeamTask.findAll({
    attributes: [
      [Sequelize.col("TeamTask.userId"), "userId"],
      [Sequelize.col("user.name"), "userName"],
      [Sequelize.col("TeamTask.status"), "status"],
      [Sequelize.fn("COUNT", Sequelize.col("TeamTask.id")), "count"]
    ],
    include: [{
      model: User, as: "user", attributes: [], required: true
    }],
    where: {
      companyId,
      dueDate: { [Op.between]: [startDate, endDate] }
    } as any,
    group: [
      Sequelize.col("TeamTask.userId"),
      Sequelize.col("user.name"),
      Sequelize.col("TeamTask.status")
    ],
    raw: true
  } as any);
}

function formatTeamTasks(raw: any[]): TeamTaskEntry[] {
  const userMap = new Map<number, TeamTaskEntry>();

  for (const row of raw) {
    const userId = Number(row.userId);
    if (!userMap.has(userId)) {
      userMap.set(userId, {
        userId,
        userName: row.userName,
        completed: 0,
        inProgress: 0,
        pending: 0,
        overdue: 0,
        total: 0
      });
    }
    const entry = userMap.get(userId)!;
    const count = Number(row.count);

    switch (row.status) {
      case "concluida": entry.completed += count; break;
      case "em_andamento": entry.inProgress += count; break;
      case "pendente": entry.pending += count; break;
      case "atrasada": entry.overdue += count; break;
    }
    entry.total += count;
  }

  return Array.from(userMap.values());
}

// ─── 9. Events Summary ─────────────────────────────────────────────────────

async function queryEventsSummary(
  companyId: number,
  startDate: string,
  endDate: string
): Promise<any[]> {
  return PoliticalEvent.findAll({
    attributes: [
      [Sequelize.col("PoliticalEvent.type"), "type"],
      [Sequelize.col("PoliticalEvent.status"), "status"],
      [Sequelize.fn("COUNT", Sequelize.col("PoliticalEvent.id")), "count"]
    ],
    where: {
      companyId,
      startDate: { [Op.between]: [startDate, endDate] }
    } as any,
    group: [
      Sequelize.col("PoliticalEvent.type"),
      Sequelize.col("PoliticalEvent.status")
    ],
    raw: true
  } as any);
}

function formatEventsSummary(raw: any[]): EventsSummary {
  const byStatus = { planned: 0, confirmed: 0, done: 0, cancelled: 0 };
  const typeStatusMap: Record<string, Record<string, number>> = {};
  const typeSet = new Set<string>();

  const statusKeyMap: Record<string, keyof typeof byStatus> = {
    "Planejado": "planned",
    "Confirmado": "confirmed",
    "Realizado": "done",
    "Cancelado": "cancelled"
  };

  for (const row of raw) {
    const count = Number(row.count);
    const statusKey = statusKeyMap[row.status];
    if (statusKey) byStatus[statusKey] += count;

    typeSet.add(row.type);
    if (!typeStatusMap[row.type]) typeStatusMap[row.type] = {};
    typeStatusMap[row.type][row.status] = count;
  }

  const types = Array.from(typeSet);
  const statuses = ["Planejado", "Confirmado", "Realizado", "Cancelado"];
  const series = statuses.map(status => ({
    name: status,
    data: types.map(type => typeStatusMap[type]?.[status] || 0)
  }));

  return { byStatus, byType: { types, series } };
}

export default GetPoliticalReportDashboardService;
