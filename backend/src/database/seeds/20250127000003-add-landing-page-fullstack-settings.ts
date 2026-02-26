import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a empresa padrão existe
    const companyExists = await queryInterface.rawSelect(
      "Companies",
      {
        where: { id: 1 }
      },
      ["id"]
    );

    // Se a empresa não existe, não inserir as configurações
    if (!companyExists) {
      console.log("⚠️  Empresa padrão não encontrada. Pulando inserção de configurações de landing page fullstack.");
      return;
    }

    const landingSettings = [
      // ===== CardSection =====
      { key: "landingShowCards", value: "true", companyId: 1 },
      { key: "landingCard1Title", value: "Atendimentos", companyId: 1 },
      { key: "landingCard1Count", value: "10.000+", companyId: 1 },
      { key: "landingCard2Title", value: "Integrações", companyId: 1 },
      { key: "landingCard2Count", value: "15+", companyId: 1 },
      { key: "landingCard3Title", value: "Empresas", companyId: 1 },
      { key: "landingCard3Count", value: "500+", companyId: 1 },

      // ===== CustomizeSection =====
      { key: "landingShowCustomize", value: "true", companyId: 1 },
      { key: "landingCustomizeTitle1", value: "Fácil de Configurar e Usar", companyId: 1 },
      { key: "landingCustomizeDescription1", value: "O HelpChats foi projetado para que qualquer equipe consiga configurar e começar a atender em minutos, sem complicação.", companyId: 1 },
      { key: "landingCustomizeItems1", value: JSON.stringify(["Painel administrativo intuitivo e organizado.", "Configuração de filas e setores em poucos cliques.", "Personalização completa de cores e identidade visual.", "Múltiplos canais de atendimento integrados.", "Automações configuráveis sem necessidade de código."]), companyId: 1 },
      { key: "landingCustomizeTitle2", value: "Inteligência Artificial Integrada", companyId: 1 },
      { key: "landingCustomizeDescription2", value: "Automatize respostas, classifique conversas e agilize o atendimento com IA de ponta integrada nativamente.", companyId: 1 },
      { key: "landingCustomizeItems2", value: JSON.stringify(["Agentes de IA para respostas automáticas.", "Classificação inteligente de mensagens.", "Fluxos de atendimento com IA.", "Análise de sentimento em tempo real.", "Sugestões de respostas para atendentes."]), companyId: 1 },
      { key: "landingCustomizeImage1", value: "", companyId: 1 },
      { key: "landingCustomizeImage2", value: "", companyId: 1 },

      // ===== FeatureSection (expanded) =====
      { key: "landingFeaturesSubtitle", value: "Uma plataforma completa para gerenciar o atendimento ao cliente da sua empresa, com recursos avançados e fáceis de usar.", companyId: 1 },
      { key: "landingFeature1Title", value: "Atendimento Multicanal", companyId: 1 },
      { key: "landingFeature1Caption", value: "Gerencie conversas do WhatsApp, Telegram e outros canais em uma única interface unificada e intuitiva.", companyId: 1 },
      { key: "landingFeature2Title", value: "Automação com Fluxos", companyId: 1 },
      { key: "landingFeature2Caption", value: "Crie fluxos de atendimento automatizados com nosso editor visual drag-and-drop, sem precisar programar.", companyId: 1 },
      { key: "landingFeature3Title", value: "Gestão de Equipes", companyId: 1 },
      { key: "landingFeature3Caption", value: "Organize sua equipe em filas, setores e permissões para garantir que cada cliente seja atendido pelo especialista certo.", companyId: 1 },
      { key: "landingFeature4Title", value: "Relatórios e Métricas", companyId: 1 },
      { key: "landingFeature4Caption", value: "Acompanhe o desempenho da sua equipe com dashboards em tempo real, relatórios detalhados e indicadores de performance.", companyId: 1 },
      { key: "landingFeature4Image", value: "", companyId: 1 },
      { key: "landingFeature5Title", value: "CRM e Pipeline", companyId: 1 },
      { key: "landingFeature5Caption", value: "Gerencie oportunidades de negócio com pipeline visual estilo Kanban, integrado diretamente às conversas de atendimento.", companyId: 1 },
      { key: "landingFeature5Image", value: "", companyId: 1 },
      { key: "landingFeature6Title", value: "Campanhas em Massa", companyId: 1 },
      { key: "landingFeature6Caption", value: "Envie mensagens em massa para listas de contatos segmentadas, com agendamento e acompanhamento de entregas.", companyId: 1 },
      { key: "landingFeature6Image", value: "", companyId: 1 },

      // ===== PreBuildDashBoard =====
      { key: "landingShowApps", value: "true", companyId: 1 },
      { key: "landingAppsTitle", value: "Módulos Integrados", companyId: 1 },
      { key: "landingAppsSubtitle", value: "O HelpChats possui módulos completos como Chat, CRM, Kanban, Campanhas, Agendamentos, Catálogo e muito mais.", companyId: 1 },
      { key: "landingAppsItems", value: JSON.stringify([{"title":"Dashboard","image":""},{"title":"Tickets de Atendimento","image":""},{"title":"Chat em Tempo Real","image":""},{"title":"Contatos e CRM","image":""},{"title":"Pipeline Kanban","image":""},{"title":"Campanhas","image":""},{"title":"Agendamentos","image":""},{"title":"Catálogo de Produtos","image":""},{"title":"Relatórios","image":""},{"title":"Flow Builder","image":""},{"title":"Integrações","image":""}]), companyId: 1 },

      // ===== PeopleSection =====
      { key: "landingShowTestimonials", value: "true", companyId: 1 },
      { key: "landingTestimonialsTitle", value: "Depoimentos", companyId: 1 },
      { key: "landingTestimonialsSubtitle", value: "Veja o que nossos clientes dizem sobre a experiência com o HelpChats.", companyId: 1 },
      { key: "landingTestimonialsItems", value: JSON.stringify([{"name":"CARLOS M.","tag":"@Atendimento","content":"O HelpChats transformou nosso atendimento. Conseguimos reduzir o tempo de resposta em 70% e nossos clientes estão muito mais satisfeitos com o suporte.","view":1},{"name":"ANA P.","tag":"@Automação","content":"Os fluxos automatizados são incríveis. Configuramos chatbots que resolvem 60% das dúvidas sem precisar de um atendente humano. Recomendo muito!","view":1},{"name":"ROBERTO S.","tag":"@Gestão","content":"A visão unificada de todos os canais e os relatórios detalhados nos deram controle total sobre a operação de atendimento. Ferramenta essencial.","view":1}]), companyId: 1 },

      // ===== StartupProjectSection =====
      { key: "landingShowStartup", value: "true", companyId: 1 },
      { key: "landingStartupTitle", value: "Escolha o HelpChats para", companyId: 1 },
      { key: "landingStartupItems", value: JSON.stringify(["Atendimento Inteligente","Automação Completa","Gestão Eficiente","Suporte Multicanal","Escalabilidade","Resultados Reais"]), companyId: 1 },

      // ===== FrameworkSection =====
      { key: "landingShowFrameworks", value: "true", companyId: 1 },
      { key: "landingFrameworksTitle", value: "Integrações disponíveis", companyId: 1 },
      { key: "landingFrameworksSubtitle", value: "Conecte o HelpChats com as ferramentas que sua equipe já utiliza.", companyId: 1 },
      { key: "landingFrameworksItems", value: JSON.stringify([{"title":"WhatsApp","logo":"","link":"#"},{"title":"Telegram","logo":"","link":"#"},{"title":"Instagram","logo":"","link":"#"},{"title":"Facebook","logo":"","link":"#"},{"title":"E-mail","logo":"","link":"#"},{"title":"API REST","logo":"","link":"#"},{"title":"Webhooks","logo":"","link":"#"},{"title":"Zapier","logo":"","link":"#"}]), companyId: 1 },

      // ===== FooterSection =====
      { key: "landingFooterColumns", value: JSON.stringify([{"title":"Produto","links":[{"label":"Recursos","url":"#"},{"label":"Preços","url":"#"},{"label":"Integrações","url":"#"}]},{"title":"Suporte","links":[{"label":"Central de Ajuda","url":"#"},{"label":"Documentação","url":"#"},{"label":"Contato","url":"#"}]},{"title":"Legal","links":[{"label":"Termos de Uso","url":"#"},{"label":"Privacidade","url":"#"},{"label":"LGPD","url":"#"}]}]), companyId: 1 }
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
        console.log(`✅ Configuração de landing page inserida: ${setting.key}`);
      }
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const landingKeys = [
      // CardSection
      "landingShowCards",
      "landingCard1Title",
      "landingCard1Count",
      "landingCard2Title",
      "landingCard2Count",
      "landingCard3Title",
      "landingCard3Count",
      // CustomizeSection
      "landingShowCustomize",
      "landingCustomizeTitle1",
      "landingCustomizeDescription1",
      "landingCustomizeItems1",
      "landingCustomizeTitle2",
      "landingCustomizeDescription2",
      "landingCustomizeItems2",
      "landingCustomizeImage1",
      "landingCustomizeImage2",
      // FeatureSection
      "landingFeaturesSubtitle",
      "landingFeature1Title",
      "landingFeature1Caption",
      "landingFeature2Title",
      "landingFeature2Caption",
      "landingFeature3Title",
      "landingFeature3Caption",
      "landingFeature4Title",
      "landingFeature4Caption",
      "landingFeature4Image",
      "landingFeature5Title",
      "landingFeature5Caption",
      "landingFeature5Image",
      "landingFeature6Title",
      "landingFeature6Caption",
      "landingFeature6Image",
      // PreBuildDashBoard
      "landingShowApps",
      "landingAppsTitle",
      "landingAppsSubtitle",
      "landingAppsItems",
      // PeopleSection
      "landingShowTestimonials",
      "landingTestimonialsTitle",
      "landingTestimonialsSubtitle",
      "landingTestimonialsItems",
      // StartupProjectSection
      "landingShowStartup",
      "landingStartupTitle",
      "landingStartupItems",
      // FrameworkSection
      "landingShowFrameworks",
      "landingFrameworksTitle",
      "landingFrameworksSubtitle",
      "landingFrameworksItems",
      // FooterSection
      "landingFooterColumns"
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
