import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a empresa padrão existe antes de inserir configurações
    const companyExists = await queryInterface.rawSelect(
      "Companies",
      {
        where: { id: 1 }
      },
      ["id"]
    );

    // Se a empresa não existe, não inserir as configurações
    // Elas serão inseridas quando a seed criar a empresa
    if (!companyExists) {
      console.log("⏭️  Empresa padrão ainda não existe. Configurações de landing page serão inseridas posteriormente.");
      return;
    }

    const landingSettings = [
      { key: "landingHeroTitle", value: "Bem-vindo ao HelpchatsV2", companyId: 1 },
      { key: "landingHeroSubtitle", value: "Sua solução completa para atendimento ao cliente", companyId: 1 },
      { key: "landingHeroDescription", value: "Gerencie tickets, organize conversas e ofereça suporte excepcional aos seus clientes.", companyId: 1 },
      { key: "landingCtaText", value: "Começar Agora", companyId: 1 },
      { key: "landingFeaturesTitle", value: "Recursos Poderosos", companyId: 1 },
      { key: "landingPlansTitle", value: "Escolha seu Plano", companyId: 1 },
      { key: "landingPlansSubtitle", value: "Planos flexíveis para atender sua necessidade", companyId: 1 },
      { key: "landingShowPlans", value: "true", companyId: 1 },
      { key: "landingShowFeatures", value: "true", companyId: 1 },
      // Footer Settings
      { key: "landingFooterDescription", value: "A solução definitiva para empresas que buscam excelência no atendimento via WhatsApp utilizando o poder da Inteligência Artificial.", companyId: 1 },
      { key: "landingFooterCopyright", value: "© 2024 HelpchatsV2. Todos os direitos reservados.", companyId: 1 },
      { key: "landingFooterIcon", value: "💬", companyId: 1 },
      { key: "landingFooterShow", value: "true", companyId: 1 },
      // Landing Page Colors
      { key: "landingColorBackground", value: "#0f172a", companyId: 1 },
      { key: "landingColorPrimary", value: "#10b981", companyId: 1 },
      { key: "landingColorTextPrimary", value: "#ffffff", companyId: 1 },
      { key: "landingColorTextSecondary", value: "#94a3b8", companyId: 1 },
      { key: "landingColorBorder", value: "#1e293b", companyId: 1 }
    ];

    for (let setting of landingSettings) {
      const exists = await queryInterface.rawSelect(
        "Settings",
        {
          where: {
            key: setting.key,
            companyId: setting.companyId
          }
        },
        ["id"]
      );

      if (!exists) {
        await queryInterface.bulkInsert(
          "Settings",
          [
            {
              ...setting,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          ],
          {}
        );
      }
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const landingKeys = [
      "landingHeroTitle",
      "landingHeroSubtitle",
      "landingHeroDescription",
      "landingCtaText",
      "landingFeaturesTitle",
      "landingPlansTitle",
      "landingPlansSubtitle",
      "landingHeroImage",
      "landingFeatureImage1",
      "landingFeatureImage2",
      "landingFeatureImage3",
      "landingShowPlans",
      "landingShowFeatures",
      "landingFooterDescription",
      "landingFooterCopyright",
      "landingFooterIcon",
      "landingFooterSocialTwitter",
      "landingFooterSocialLinkedin",
      "landingFooterSocialInstagram",
      "landingFooterSocialFacebook",
      "landingFooterShow",
      "landingColorBackground",
      "landingColorPrimary",
      "landingColorTextPrimary",
      "landingColorTextSecondary",
      "landingColorBorder"
    ];

    await queryInterface.bulkDelete(
      "Settings",
      {
        key: landingKeys,
        companyId: 1
      },
      {}
    );
  }
};

