import { resolveDateRange, productivityDrilldown } from "../../controllers/ReportController";
import Chamado from "../../models/Chamado";

jest.mock("../../models/Chamado");
jest.mock("../../utils/logger", () => ({
  error: jest.fn(),
  info: jest.fn(),
  warn: jest.fn()
}));

describe("ReportController", () => {
  describe("resolveDateRange", () => {
    it("should use explicit dateFrom/dateTo when both provided", () => {
      const result = resolveDateRange({
        dateFrom: "2024-03-01",
        dateTo: "2024-03-31"
      });
      expect(result.dateFrom).toEqual(new Date("2024-03-01T00:00:00"));
      expect(result.dateTo).toEqual(new Date("2024-03-31T23:59:59"));
    });

    it("should return today range for period=day", () => {
      const result = resolveDateRange({ period: "day" });
      const now = new Date();
      expect(result.dateFrom.getFullYear()).toBe(now.getFullYear());
      expect(result.dateFrom.getMonth()).toBe(now.getMonth());
      expect(result.dateFrom.getDate()).toBe(now.getDate());
      expect(result.dateFrom.getHours()).toBe(0);
      expect(result.dateTo.getHours()).toBe(23);
    });

    it("should return today range for period=dia (Portuguese)", () => {
      const result = resolveDateRange({ period: "dia" });
      const now = new Date();
      expect(result.dateFrom.getDate()).toBe(now.getDate());
    });

    it("should return current week range for period=week", () => {
      const result = resolveDateRange({ period: "week" });
      expect(result.dateFrom.getDay()).toBe(0); // Sunday
      expect(result.dateTo.getHours()).toBe(23);
    });

    it("should return current week range for period=semana", () => {
      const result = resolveDateRange({ period: "semana" });
      expect(result.dateFrom.getDay()).toBe(0);
    });

    it("should default to current month when no params", () => {
      const result = resolveDateRange({});
      const now = new Date();
      expect(result.dateFrom.getFullYear()).toBe(now.getFullYear());
      expect(result.dateFrom.getMonth()).toBe(now.getMonth());
      expect(result.dateFrom.getDate()).toBe(1);
      expect(result.dateTo.getHours()).toBe(23);
      expect(result.dateTo.getMinutes()).toBe(59);
    });

    it("should default to current month for period=month", () => {
      const result = resolveDateRange({ period: "month" });
      const now = new Date();
      expect(result.dateFrom.getDate()).toBe(1);
      expect(result.dateFrom.getMonth()).toBe(now.getMonth());
    });

    it("should prioritize explicit dates over period", () => {
      const result = resolveDateRange({
        dateFrom: "2024-01-15",
        dateTo: "2024-01-20",
        period: "week"
      });
      expect(result.dateFrom).toEqual(new Date("2024-01-15T00:00:00"));
      expect(result.dateTo).toEqual(new Date("2024-01-20T23:59:59"));
    });
  });

  describe("productivityDrilldown", () => {
    let mockReq: any;
    let mockRes: any;

    beforeEach(() => {
      jest.clearAllMocks();
      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
    });

    it("should return resolved propositions for a given user and date range", async () => {
      const fakeChamados = [
        {
          id: 1,
          title: "Proposição A",
          status: "resolved",
          category: "infraestrutura",
          createdAt: new Date("2024-03-01"),
          updatedAt: new Date("2024-03-10"),
          contact: { name: "João Silva" }
        },
        {
          id: 2,
          title: "Proposição B",
          status: "closed",
          category: "saúde",
          createdAt: new Date("2024-03-05"),
          updatedAt: new Date("2024-03-15"),
          contact: { name: "Maria Souza" }
        }
      ];

      (Chamado.findAll as jest.Mock).mockResolvedValue(fakeChamados);

      mockReq = {
        user: { companyId: 1 },
        params: { userId: "42" },
        query: { dateFrom: "2024-03-01", dateTo: "2024-03-31" }
      };

      await productivityDrilldown(mockReq, mockRes);

      expect(Chamado.findAll).toHaveBeenCalledTimes(1);
      expect(mockRes.status).toHaveBeenCalledWith(200);

      const data = mockRes.json.mock.calls[0][0];
      expect(data).toHaveLength(2);
      expect(data[0]).toEqual(
        expect.objectContaining({
          id: 1,
          title: "Proposição A",
          status: "resolved",
          contactName: "João Silva"
        })
      );
      expect(data[1]).toEqual(
        expect.objectContaining({
          id: 2,
          title: "Proposição B",
          contactName: "Maria Souza"
        })
      );
    });

    it("should return empty array when user has no resolved propositions", async () => {
      (Chamado.findAll as jest.Mock).mockResolvedValue([]);

      mockReq = {
        user: { companyId: 1 },
        params: { userId: "99" },
        query: {}
      };

      await productivityDrilldown(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith([]);
    });

    it("should handle null contact gracefully", async () => {
      const fakeChamados = [
        {
          id: 3,
          title: "Proposição sem contato",
          status: "resolved",
          category: null,
          createdAt: new Date("2024-03-01"),
          updatedAt: new Date("2024-03-10"),
          contact: null
        }
      ];

      (Chamado.findAll as jest.Mock).mockResolvedValue(fakeChamados);

      mockReq = {
        user: { companyId: 1 },
        params: { userId: "10" },
        query: { period: "month" }
      };

      await productivityDrilldown(mockReq, mockRes);

      const data = mockRes.json.mock.calls[0][0];
      expect(data[0].contactName).toBeNull();
    });

    it("should return 500 when an error occurs", async () => {
      (Chamado.findAll as jest.Mock).mockRejectedValue(new Error("DB error"));

      mockReq = {
        user: { companyId: 1 },
        params: { userId: "1" },
        query: {}
      };

      await productivityDrilldown(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: "Erro ao gerar drill-down de produtividade"
      });
    });
  });
});
