import express from "express";
import swaggerUi from "swagger-ui-express";
import { generateSwaggerSpecs } from "../config/swagger";
import logger from "../utils/logger";

const docsRoutes = express.Router();

// Configuração do Swagger
if (process.env.NODE_ENV === "development" || process.env.ENABLE_API_DOCS === "true") {
  try {
    docsRoutes.use("/", swaggerUi.serve);
    
    // Gerar specs dinamicamente a cada requisição
    docsRoutes.get("/", async (req, res, next) => {
      try {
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
    
    logger.info("📚 Swagger documentation configured successfully");
  } catch (error) {
    logger.warn("⚠️  Swagger not loaded:", error);
    setupFallbackRoute();
  }
} else {
  // Página indicando que a documentação está desabilitada
  docsRoutes.get("/", (req, res) => {
    res.json({
      message: "API Documentation is disabled in production",
      hint: "Set ENABLE_API_DOCS=true to enable documentation"
    });
  });
}

function setupFallbackRoute() {
  // Fallback: página de documentação simples
  docsRoutes.get("/", (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${process.env.COMPANY_NAME || process.env.APP_NAME || 'HelpChatsV2'} API Documentation</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
          .header { background: #1976d2; color: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
          .endpoint { background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 5px; }
          .method { display: inline-block; padding: 5px 10px; border-radius: 3px; color: white; font-weight: bold; }
          .post { background: #49cc90; }
          .get { background: #61affe; }
          code { background: #f0f0f0; padding: 2px 5px; border-radius: 3px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${process.env.COMPANY_NAME || process.env.APP_NAME || 'HelpChatsV2'} - API Externa</h1>
          <p>Documentação da API para integração via WhatsApp</p>
        </div>
        
        <h2>🔐 Autenticação</h2>
        <p>Todas as requisições devem incluir o header:</p>
        <code>Authorization: Bearer {seu_token}</code>
        
        <h2>📱 Endpoints Disponíveis</h2>
        
        <div class="endpoint">
          <span class="method post">POST</span>
          <strong>/api/messages/send</strong>
          <p>Enviar mensagens de texto ou mídia via WhatsApp</p>
          <p><strong>Content-Type:</strong> application/json ou multipart/form-data</p>
        </div>
        
        <div class="endpoint">
          <span class="method post">POST</span>
          <strong>/api/messages/send/linkImage</strong>
          <p>Enviar imagem via URL</p>
        </div>
        
        <div class="endpoint">
          <span class="method post">POST</span>
          <strong>/api/messages/checkNumber</strong>
          <p>Verificar se número existe no WhatsApp</p>
        </div>
        
        <h2>📞 Suporte</h2>
        <p>Para documentação completa com interface interativa Swagger, verifique se as dependências estão instaladas.</p>
        <p>Em caso de dúvidas, entre em contato com o suporte técnico.</p>
      </body>
      </html>
    `);
  });
}

export default docsRoutes;

