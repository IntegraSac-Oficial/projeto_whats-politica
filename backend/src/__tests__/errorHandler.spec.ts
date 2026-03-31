import errorHandler from "../middleware/errorHandler";
import AppError from "../errors/AppError";
import logger from "../utils/logger";
import { Request, Response, NextFunction } from "express";

// Mock logger to capture structured log calls
jest.mock("../utils/logger", () => ({
  warn: jest.fn(),
  error: jest.fn()
}));

function createMockReq(overrides: Partial<Request> = {}): Request {
  return {
    method: "GET",
    originalUrl: "/api/test-route",
    params: {},
    query: {},
    body: {},
    ...overrides
  } as unknown as Request;
}

function createMockRes(): Response {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response;
}

const noop: NextFunction = jest.fn();

describe("errorHandler middleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // --- AppError handling (known errors) ---

  it("should return the AppError statusCode and message for known errors", () => {
    const err = new AppError("Contato não encontrado", 404);
    const req = createMockReq();
    const res = createMockRes();

    errorHandler(err, req, res, noop);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "Contato não encontrado" });
  });

  it("should log AppError as warn with route info", () => {
    const err = new AppError("Forbidden", 403);
    const req = createMockReq({ method: "POST", originalUrl: "/api/contacts" } as any);
    const res = createMockRes();

    errorHandler(err, req, res, noop);

    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "AppError",
        statusCode: 403,
        message: "Forbidden",
        route: "POST /api/contacts"
      })
    );
  });

  // --- Unknown errors (500) ---

  it("should return 500 with friendly message for unknown errors", () => {
    const err = new Error("Something broke internally");
    const req = createMockReq();
    const res = createMockRes();

    errorHandler(err, req, res, noop);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "Erro interno do servidor. Tente novamente mais tarde."
    });
  });

  it("should NOT expose stack trace in the 500 response", () => {
    const err = new Error("DB connection failed");
    err.stack = "Error: DB connection failed\n    at Object.<anonymous> (/app/src/services/db.ts:42:11)";
    const req = createMockReq();
    const res = createMockRes();

    errorHandler(err, req, res, noop);

    const jsonCall = (res.json as jest.Mock).mock.calls[0][0];
    expect(jsonCall).not.toHaveProperty("stack");
    expect(JSON.stringify(jsonCall)).not.toContain("db.ts");
  });

  it("should log structured info for 500 errors: route, params, query, body, stack", () => {
    const err = new Error("Unexpected null");
    err.stack = "Error: Unexpected null\n    at handler (/app/src/controllers/X.ts:10:5)";
    const req = createMockReq({
      method: "PUT",
      originalUrl: "/api/opportunities/42/stage",
      params: { id: "42" } as any,
      query: { force: "true" } as any,
      body: { stageId: 5 }
    } as any);
    const res = createMockRes();

    errorHandler(err, req, res, noop);

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "UnhandledError",
        message: "Unexpected null",
        route: "PUT /api/opportunities/42/stage",
        params: { id: "42" },
        query: { force: "true" },
        body: { stageId: 5 },
        stack: expect.stringContaining("Unexpected null")
      })
    );
  });

  it("should not call logger.error for AppError instances", () => {
    const err = new AppError("Bad request", 400);
    const req = createMockReq();
    const res = createMockRes();

    errorHandler(err, req, res, noop);

    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalled();
  });
});
