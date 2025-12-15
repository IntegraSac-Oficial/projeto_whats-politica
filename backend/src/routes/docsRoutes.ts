import express from "express";
import swaggerUi from "swagger-ui-express";
import { verify } from "jsonwebtoken";
import { generateSwaggerSpecs } from "../config/swagger";
import logger from "../utils/logger";
import authConfig from "../config/auth";
import ShowPlanCompanyService from "../services/CompanyService/ShowPlanCompanyService";

const docsRoutes = express.Router();

// Função para verificar se a documentação está habilitada
const isApiDocsEnabled = async (req: express.Request): Promise<boolean> => {
  // Sempre permitir em desenvolvimento
  if (process.env.NODE_ENV === "development") {
    return true;
  }

  // Permitir se ENABLE_API_DOCS estiver habilitado
  if (process.env.ENABLE_API_DOCS === "true") {
    return true;
  }

  // Verificar se há token de autenticação
  const authHeader = req.headers.authorization;
  if (authHeader) {
    try {
      const [, token] = authHeader.split(" ");
      const decoded = verify(token, authConfig.secret) as { companyId: number };
      
      if (decoded.companyId) {
        const company = await ShowPlanCompanyService(decoded.companyId);
        
        // Verificar se o plano tem useApiDocs habilitado
        if (company?.plan?.useApiDocs) {
          return true;
        }
      }
    } catch (error) {
      // Se o token for inválido, não permitir
      logger.warn("Token inválido ao verificar acesso à documentação:", error);
      return false;
    }
  }

  return false;
};

// Configurar o Swagger UI serve
docsRoutes.use("/", swaggerUi.serve);

// Rota principal da documentação
docsRoutes.get("/", async (req, res, next) => {
  try {
    const enabled = await isApiDocsEnabled(req);
    
    if (!enabled) {
      return res.json({
        message: "API Documentation is disabled",
        hint: "Enable it in your plan settings (useApiDocs) or set ENABLE_API_DOCS=true in environment variables"
      });
    }

    // Headers para evitar cache
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    
    const swaggerOptions = {
      customCss: `
        .swagger-ui .topbar { display: none; }
        .swagger-ui .info .version { display: none !important; }
        .swagger-ui .info hgroup.main .version { display: none !important; }
        .swagger-ui .scheme-container .schemes-title { display: none !important; }
      `,
      customSiteTitle: `${process.env.COMPANY_NAME || process.env.APP_NAME || 'HelpChatsV2'} - API Externa Documentation`,
      customfavIcon: "/favicon.ico",
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
        tryItOutEnabled: true,
        supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
        docExpansion: 'list',
        defaultModelsExpandDepth: 2,
        defaultModelExpandDepth: 2
      }
    };
    
    const dynamicSpecs = await generateSwaggerSpecs();
    
    // Atualizar o título da página baseado no título da API
    swaggerOptions.customSiteTitle = `${(dynamicSpecs as any).info.title} Documentation`;
    
    swaggerUi.setup(dynamicSpecs, swaggerOptions)(req, res, next);
  } catch (error) {
    logger.error("Erro ao gerar specs dinâmicos:", error);
    res.status(500).json({ error: "Erro ao carregar documentação" });
  }
});

logger.info("📚 Swagger documentation routes configured");

export default docsRoutes;
