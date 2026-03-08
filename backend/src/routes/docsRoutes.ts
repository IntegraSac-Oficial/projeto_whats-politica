import express from "express";
import swaggerUi from "swagger-ui-express";
import { verify } from "jsonwebtoken";
import { generateSwaggerSpecs } from "../config/swagger";
import logger from "../utils/logger";
import authConfig from "../config/auth";
import ShowPlanCompanyService from "../services/CompanyService/ShowPlanCompanyService";

const docsRoutes = express.Router();

// Extract token from header, query param, or cookie
const extractToken = (req: express.Request): string | null => {
  // 1. Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const [, token] = authHeader.split(" ");
    if (token) return token;
  }
  // 2. Query parameter
  if (req.query.token) {
    return req.query.token as string;
  }
  // 3. Cookie
  if (req.cookies?.docs_token) {
    return req.cookies.docs_token;
  }
  return null;
};

// Verify token and check plan
const verifyTokenAndPlan = async (token: string): Promise<{ valid: boolean; companyName?: string }> => {
  try {
    const decoded = verify(token, authConfig.secret) as { companyId: number };
    if (!decoded.companyId) return { valid: false };

    const company = await ShowPlanCompanyService(decoded.companyId);
    if (company?.plan?.useApiDocs) {
      return { valid: true, companyName: (company as any).name || "Empresa" };
    }
    return { valid: false };
  } catch {
    return { valid: false };
  }
};

// Login page HTML
const getLoginPage = (error?: string) => {
  const appName = process.env.COMPANY_NAME || process.env.APP_NAME || "HelpChatsV2";
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${appName} - API Docs Login</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #1a1a2e; color: #e0e0e0; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .container { background: #16213e; border-radius: 12px; padding: 40px; max-width: 440px; width: 90%; box-shadow: 0 8px 32px rgba(0,0,0,0.3); }
    h1 { font-size: 1.5rem; margin-bottom: 8px; color: #fff; }
    p { font-size: 0.9rem; color: #8892b0; margin-bottom: 24px; }
    .error { background: rgba(239,68,68,0.15); border: 1px solid rgba(239,68,68,0.3); color: #f87171; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 0.85rem; }
    label { display: block; font-size: 0.85rem; color: #8892b0; margin-bottom: 6px; }
    input { width: 100%; padding: 12px; border: 1px solid #2a3a5c; border-radius: 8px; background: #0f1729; color: #e0e0e0; font-size: 0.9rem; outline: none; transition: border-color 0.2s; }
    input:focus { border-color: #6366f1; }
    button { width: 100%; padding: 12px; border: none; border-radius: 8px; background: #6366f1; color: #fff; font-size: 0.95rem; font-weight: 600; cursor: pointer; margin-top: 16px; transition: background 0.2s; }
    button:hover { background: #4f46e5; }
    .hint { font-size: 0.8rem; color: #64748b; margin-top: 16px; }
    .hint code { background: #0f1729; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📚 ${appName} API Docs</h1>
    <p>Autentique-se para acessar a documentação da API.</p>
    ${error ? `<div class="error">${error}</div>` : ""}
    <form method="POST" action="">
      <label for="token">Token de Acesso (JWT)</label>
      <input type="password" id="token" name="token" placeholder="Cole seu token aqui..." required />
      <button type="submit">Acessar Documentação</button>
    </form>
    <p class="hint">Obtenha seu token fazendo login na plataforma. O token é o mesmo usado na API (<code>Authorization: Bearer token</code>).</p>
  </div>
</body>
</html>`;
};

// Check if docs are enabled (dev mode or env bypass)
const isGloballyEnabled = (): boolean => {
  if (process.env.NODE_ENV === "development") return true;
  if (process.env.ENABLE_API_DOCS === "true") return true;
  return false;
};

// Swagger UI serve middleware
docsRoutes.use("/", swaggerUi.serve);

// POST: handle login form submission
docsRoutes.post("/", async (req, res) => {
  const { token } = req.body;
  if (!token) {
    return res.send(getLoginPage("Token é obrigatório."));
  }

  const result = await verifyTokenAndPlan(token);
  if (!result.valid) {
    return res.send(getLoginPage("Token inválido ou seu plano não inclui acesso à API Docs."));
  }

  // Set cookie and redirect to GET with token in query
  res.cookie("docs_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
    sameSite: "strict"
  });
  return res.redirect(`?token=${encodeURIComponent(token)}`);
});

// GET: show docs or login page
docsRoutes.get("/", async (req, res, next) => {
  try {
    // If globally enabled, skip auth
    if (!isGloballyEnabled()) {
      const token = extractToken(req);
      if (!token) {
        return res.send(getLoginPage());
      }

      const result = await verifyTokenAndPlan(token);
      if (!result.valid) {
        // Clear invalid cookie
        res.clearCookie("docs_token");
        return res.send(getLoginPage("Token expirado ou plano sem acesso. Faça login novamente."));
      }
    }

    // Headers to avoid cache
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.setHeader("Surrogate-Control", "no-store");

    const swaggerOptions = {
      customCss: `
        .swagger-ui .topbar { display: none; }
        .swagger-ui .info .version { display: none !important; }
        .swagger-ui .info hgroup.main .version { display: none !important; }
        .swagger-ui .scheme-container .schemes-title { display: none !important; }
      `,
      customSiteTitle: `${process.env.COMPANY_NAME || process.env.APP_NAME || "HelpChatsV2"} - API Documentation`,
      customfavIcon: "/favicon.ico",
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
        tryItOutEnabled: true,
        supportedSubmitMethods: ["get", "post", "put", "delete", "patch"],
        docExpansion: "list",
        defaultModelsExpandDepth: 2,
        defaultModelExpandDepth: 2
      }
    };

    const dynamicSpecs = await generateSwaggerSpecs();
    swaggerOptions.customSiteTitle = `${(dynamicSpecs as any).info.title} Documentation`;

    swaggerUi.setup(dynamicSpecs, swaggerOptions)(req, res, next);
  } catch (error) {
    logger.error("Erro ao gerar specs dinâmicos:", error);
    res.status(500).json({ error: "Erro ao carregar documentação" });
  }
});

logger.info("📚 Swagger documentation routes configured");

export default docsRoutes;
