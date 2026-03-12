import express from "express";
import swaggerUi from "swagger-ui-express";
import { verify } from "jsonwebtoken";
import { generateSwaggerSpecs } from "../config/swagger";
import logger from "../utils/logger";
import authConfig from "../config/auth";
import AuthUserService from "../services/UserServices/AuthUserService";
import ShowPlanCompanyService from "../services/CompanyService/ShowPlanCompanyService";

const docsRoutes = express.Router();

// Verify token and check plan
const verifyTokenAndPlan = async (token: string): Promise<boolean> => {
  try {
    const decoded = verify(token, authConfig.secret) as { companyId: number };
    if (!decoded.companyId) return false;
    const company = await ShowPlanCompanyService(decoded.companyId);
    return !!(company?.plan?.useExternalApi || company?.plan?.useApiDocs);
  } catch {
    return false;
  }
};

// Check global bypass
const isGloballyEnabled = (): boolean => {
  if (process.env.NODE_ENV === "development") return true;
  if (process.env.ENABLE_API_DOCS === "true") return true;
  return false;
};

// Login page HTML
const getLoginPage = (error?: string) => {
  const appName = process.env.COMPANY_NAME || process.env.APP_NAME || "HelpChatsV2";
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${appName} - API Docs</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#1a1a2e;color:#e0e0e0;min-height:100vh;display:flex;align-items:center;justify-content:center}
    .container{background:#16213e;border-radius:12px;padding:40px;max-width:420px;width:90%;box-shadow:0 8px 32px rgba(0,0,0,0.3)}
    h1{font-size:1.5rem;margin-bottom:8px;color:#fff}
    .sub{font-size:.9rem;color:#8892b0;margin-bottom:24px}
    .error{background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.3);color:#f87171;padding:12px;border-radius:8px;margin-bottom:16px;font-size:.85rem}
    label{display:block;font-size:.85rem;color:#8892b0;margin-bottom:6px}
    input{width:100%;padding:12px;border:1px solid #2a3a5c;border-radius:8px;background:#0f1729;color:#e0e0e0;font-size:.9rem;outline:none;transition:border-color .2s;margin-bottom:14px}
    input:focus{border-color:#6366f1}
    button{width:100%;padding:12px;border:none;border-radius:8px;background:#6366f1;color:#fff;font-size:.95rem;font-weight:600;cursor:pointer;margin-top:4px;transition:background .2s}
    button:hover{background:#4f46e5}
  </style>
</head>
<body>
  <div class="container">
    <h1>📚 ${appName} API Docs</h1>
    <p class="sub">Faça login com suas credenciais para acessar a documentação.</p>
    ${error ? `<div class="error">${error}</div>` : ""}
    <form method="POST" action="">
      <label for="email">E-mail</label>
      <input type="email" id="email" name="email" placeholder="seu@email.com" required />
      <label for="password">Senha</label>
      <input type="password" id="password" name="password" placeholder="Sua senha" required />
      <button type="submit">Entrar</button>
    </form>
  </div>
</body>
</html>`;
};

// Swagger UI serve middleware
docsRoutes.use("/", swaggerUi.serve);

// POST: handle login
docsRoutes.post("/", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.send(getLoginPage("Preencha e-mail e senha."));
  }

  try {
    const { token } = await AuthUserService({ email, password });

    const hasAccess = await verifyTokenAndPlan(token);
    if (!hasAccess) {
      return res.send(getLoginPage("Seu plano não inclui acesso à documentação da API."));
    }

    // Set cookie with the JWT
    res.cookie("docs_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60 * 1000,
      sameSite: "strict"
    });
    return res.redirect(req.originalUrl);
  } catch (err: any) {
    const msg = err?.message === "ERR_INVALID_CREDENTIALS"
      ? "E-mail ou senha incorretos."
      : "Erro ao autenticar. Tente novamente.";
    return res.send(getLoginPage(msg));
  }
});

// GET: show docs or login page
docsRoutes.get("/", async (req, res, next) => {
  try {
    if (!isGloballyEnabled()) {
      const token = req.cookies?.docs_token;
      if (!token) {
        return res.send(getLoginPage());
      }
      const hasAccess = await verifyTokenAndPlan(token);
      if (!hasAccess) {
        res.clearCookie("docs_token");
        return res.send(getLoginPage("Sessão expirada ou plano sem acesso. Faça login novamente."));
      }
    }

    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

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
