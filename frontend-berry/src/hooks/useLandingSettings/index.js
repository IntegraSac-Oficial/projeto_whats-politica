import { useState, useEffect } from 'react';
import { openApi } from 'services/api';
import { getBackendUrl } from 'config';

/**
 * Constrói URL de imagem pública a partir do filename.
 * Se já for URL completa (http), retorna diretamente.
 * Se vazio/nulo, retorna null.
 */
export const buildImageUrl = (filename) => {
  if (!filename) return null;
  if (filename.startsWith('http')) return filename;
  return `${getBackendUrl()}/public/${filename}`;
};

const DEFAULTS = {
  heroTitle: 'Bem-vindo ao HelpchatsV2',
  heroSubtitle: 'Sua solução completa para atendimento ao cliente',
  heroDescription: 'Gerencie tickets, organize conversas e ofereça suporte excepcional aos seus clientes.',
  ctaText: 'Começar Agora',
  heroImage: null,
  featuresTitle: 'Recursos Poderosos',
  featureImage1: null,
  featureImage2: null,
  featureImage3: null,
  showFeatures: true,
  plansTitle: 'Escolha seu Plano',
  plansSubtitle: 'Planos flexíveis para atender sua necessidade',
  showPlans: true,
  footerDescription: 'A solução definitiva para empresas que buscam excelência no atendimento via WhatsApp utilizando o poder da Inteligência Artificial.',
  footerCopyright: `© ${new Date().getFullYear()} HelpchatsV2. Todos os direitos reservados.`,
  footerIcon: '💬',
  showFooter: true,
  socialTwitter: '',
  socialLinkedin: '',
  socialInstagram: '',
  socialFacebook: '',
  colorBackground: '#0f172a',
  colorPrimary: '#10b981',
  colorTextPrimary: '#ffffff',
  colorTextSecondary: '#94a3b8',
  colorBorder: '#1e293b',
  // CardSection
  showCards: true,
  card1Title: 'Atendimentos', card1Count: '10.000+',
  card2Title: 'Integrações', card2Count: '15+',
  card3Title: 'Empresas', card3Count: '500+',
  // CustomizeSection
  showCustomize: true,
  customizeTitle1: 'Fácil de Configurar e Usar',
  customizeDescription1: 'O HelpChats foi projetado para que qualquer equipe consiga configurar e começar a atender em minutos, sem complicação.',
  customizeItems1: ['Painel administrativo intuitivo e organizado.', 'Configuração de filas e setores em poucos cliques.', 'Personalização completa de cores e identidade visual.', 'Múltiplos canais de atendimento integrados.', 'Automações configuráveis sem necessidade de código.'],
  customizeTitle2: 'Inteligência Artificial Integrada',
  customizeDescription2: 'Automatize respostas, classifique conversas e agilize o atendimento com IA de ponta integrada nativamente.',
  customizeItems2: ['Agentes de IA para respostas automáticas.', 'Classificação inteligente de mensagens.', 'Fluxos de atendimento com IA.', 'Análise de sentimento em tempo real.', 'Sugestões de respostas para atendentes.'],
  customizeImage1: null, customizeImage2: null,
  // FeatureSection expanded
  featuresSubtitle: 'Uma plataforma completa para gerenciar o atendimento ao cliente da sua empresa, com recursos avançados e fáceis de usar.',
  feature1Title: 'Atendimento Multicanal',
  feature1Caption: 'Gerencie conversas do WhatsApp, Telegram e outros canais em uma única interface unificada e intuitiva.',
  feature2Title: 'Automação com Fluxos',
  feature2Caption: 'Crie fluxos de atendimento automatizados com nosso editor visual drag-and-drop, sem precisar programar.',
  feature3Title: 'Gestão de Equipes',
  feature3Caption: 'Organize sua equipe em filas, setores e permissões para garantir que cada cliente seja atendido pelo especialista certo.',
  feature4Title: 'Relatórios e Métricas',
  feature4Caption: 'Acompanhe o desempenho da sua equipe com dashboards em tempo real, relatórios detalhados e indicadores de performance.',
  feature4Image: null,
  feature5Title: 'CRM e Pipeline',
  feature5Caption: 'Gerencie oportunidades de negócio com pipeline visual estilo Kanban, integrado diretamente às conversas de atendimento.',
  feature5Image: null,
  feature6Title: 'Campanhas em Massa',
  feature6Caption: 'Envie mensagens em massa para listas de contatos segmentadas, com agendamento e acompanhamento de entregas.',
  feature6Image: null,
  // PreBuildDashBoard
  showApps: true,
  appsTitle: 'Módulos Integrados',
  appsSubtitle: 'O HelpChats possui módulos completos como Chat, CRM, Kanban, Campanhas, Agendamentos, Catálogo e muito mais.',
  appsItems: [{title:'Dashboard',image:''},{title:'Tickets de Atendimento',image:''},{title:'Chat em Tempo Real',image:''},{title:'Contatos e CRM',image:''},{title:'Pipeline Kanban',image:''},{title:'Campanhas',image:''},{title:'Agendamentos',image:''},{title:'Catálogo de Produtos',image:''},{title:'Relatórios',image:''},{title:'Flow Builder',image:''},{title:'Integrações',image:''}],
  // PeopleSection
  showTestimonials: true,
  testimonialsTitle: 'Depoimentos',
  testimonialsSubtitle: 'Veja o que nossos clientes dizem sobre a experiência com o HelpChats.',
  testimonialsItems: [{name:'CARLOS M.',tag:'@Atendimento',content:'O HelpChats transformou nosso atendimento. Conseguimos reduzir o tempo de resposta em 70% e nossos clientes estão muito mais satisfeitos com o suporte.',view:1},{name:'ANA P.',tag:'@Automação',content:'Os fluxos automatizados são incríveis. Configuramos chatbots que resolvem 60% das dúvidas sem precisar de um atendente humano. Recomendo muito!',view:1},{name:'ROBERTO S.',tag:'@Gestão',content:'A visão unificada de todos os canais e os relatórios detalhados nos deram controle total sobre a operação de atendimento. Ferramenta essencial.',view:1}],
  // StartupProjectSection
  showStartup: true,
  startupTitle: 'Escolha o HelpChats para',
  startupItems: ['Atendimento Inteligente','Automação Completa','Gestão Eficiente','Suporte Multicanal','Escalabilidade','Resultados Reais'],
  // FrameworkSection
  showFrameworks: true,
  frameworksTitle: 'Integrações disponíveis',
  frameworksSubtitle: 'Conecte o HelpChats com as ferramentas que sua equipe já utiliza.',
  frameworksItems: [{title:'WhatsApp',logo:'',link:'#'},{title:'Telegram',logo:'',link:'#'},{title:'Instagram',logo:'',link:'#'},{title:'Facebook',logo:'',link:'#'},{title:'E-mail',logo:'',link:'#'},{title:'API REST',logo:'',link:'#'},{title:'Webhooks',logo:'',link:'#'},{title:'Zapier',logo:'',link:'#'}],
  // FooterSection
  footerColumns: [{title:'Produto',links:[{label:'Recursos',url:'#'},{label:'Preços',url:'#'},{label:'Integrações',url:'#'}]},{title:'Suporte',links:[{label:'Central de Ajuda',url:'#'},{label:'Documentação',url:'#'},{label:'Contato',url:'#'}]},{title:'Legal',links:[{label:'Termos de Uso',url:'#'},{label:'Privacidade',url:'#'},{label:'LGPD',url:'#'}]}]
};

/**
 * Busca uma setting pública via openApi.
 * Retorna o valor da setting ou null em caso de erro/vazio.
 */
const fetchSetting = async (key) => {
  try {
    const { data } = await openApi.get(`/public-settings/${key}`);
    return (data !== null && data !== undefined) ? data : null;
  } catch {
    return null;
  }
};

/**
 * Converte string para booleano com fallback para defaultValue.
 * Se o valor da API for null/undefined/vazio, usa o defaultValue.
 * Apenas "false" (string) ou false (boolean) resulta em false.
 * Qualquer outro valor (incluindo "true", true) resulta em true.
 */
export const toBool = (value, defaultValue = true) => {
  if (value === null || value === undefined || value === '') return defaultValue;
  if (value === 'false' || value === false) return false;
  return true;
};

/**
 * Retorna o valor da API se não-vazio, senão o fallback.
 */
const valOrDefault = (apiValue, fallback) => {
  if (apiValue !== null && apiValue !== undefined && apiValue !== '') return apiValue;
  return fallback;
};

/**
 * Faz parse de JSON string com fallback.
 * Retorna o objeto parseado se válido, ou o fallback se inválido/vazio/null.
 */
export const parseJSON = (value, fallback) => {
  if (!value) return fallback;
  try { return JSON.parse(value); }
  catch { return fallback; }
};

const useLandingSettings = () => {
  const [settings, setSettings] = useState({ ...DEFAULTS, loading: true });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const keys = [
          'landingHeroTitle',
          'landingHeroSubtitle',
          'landingHeroDescription',
          'landingCtaText',
          'landingHeroImage',
          'landingFeaturesTitle',
          'landingFeatureImage1',
          'landingFeatureImage2',
          'landingFeatureImage3',
          'landingShowFeatures',
          'landingShowPlans',
          'landingPlansTitle',
          'landingPlansSubtitle',
          'landingFooterShow',
          'landingFooterDescription',
          'landingFooterCopyright',
          'landingFooterIcon',
          'landingFooterSocialTwitter',
          'landingFooterSocialLinkedin',
          'landingFooterSocialInstagram',
          'landingFooterSocialFacebook',
          'landingColorBackground',
          'landingColorPrimary',
          'landingColorTextPrimary',
          'landingColorTextSecondary',
          'landingColorBorder',
          // CardSection
          'landingShowCards',
          'landingCard1Title', 'landingCard1Count',
          'landingCard2Title', 'landingCard2Count',
          'landingCard3Title', 'landingCard3Count',
          // CustomizeSection
          'landingShowCustomize',
          'landingCustomizeTitle1', 'landingCustomizeDescription1', 'landingCustomizeItems1',
          'landingCustomizeTitle2', 'landingCustomizeDescription2', 'landingCustomizeItems2',
          'landingCustomizeImage1', 'landingCustomizeImage2',
          // FeatureSection expanded
          'landingFeaturesSubtitle',
          'landingFeature1Title', 'landingFeature1Caption',
          'landingFeature2Title', 'landingFeature2Caption',
          'landingFeature3Title', 'landingFeature3Caption',
          'landingFeature4Title', 'landingFeature4Caption', 'landingFeature4Image',
          'landingFeature5Title', 'landingFeature5Caption', 'landingFeature5Image',
          'landingFeature6Title', 'landingFeature6Caption', 'landingFeature6Image',
          // PreBuildDashBoard
          'landingShowApps',
          'landingAppsTitle', 'landingAppsSubtitle', 'landingAppsItems',
          // PeopleSection
          'landingShowTestimonials',
          'landingTestimonialsTitle', 'landingTestimonialsSubtitle', 'landingTestimonialsItems',
          // StartupProjectSection
          'landingShowStartup',
          'landingStartupTitle', 'landingStartupItems',
          // FrameworkSection
          'landingShowFrameworks',
          'landingFrameworksTitle', 'landingFrameworksSubtitle', 'landingFrameworksItems',
          // FooterSection
          'landingFooterColumns'
        ];

        const results = await Promise.all(keys.map(fetchSetting));

        const [
          heroTitle, heroSubtitle, heroDescription, ctaText, heroImage,
          featuresTitle, featureImage1, featureImage2, featureImage3,
          showFeatures, showPlans, plansTitle, plansSubtitle,
          showFooter, footerDescription, footerCopyright, footerIcon,
          socialTwitter, socialLinkedin, socialInstagram, socialFacebook,
          colorBackground, colorPrimary, colorTextPrimary, colorTextSecondary, colorBorder,
          // CardSection
          showCards, card1Title, card1Count, card2Title, card2Count, card3Title, card3Count,
          // CustomizeSection
          showCustomize,
          customizeTitle1, customizeDescription1, customizeItems1,
          customizeTitle2, customizeDescription2, customizeItems2,
          customizeImage1, customizeImage2,
          // FeatureSection expanded
          featuresSubtitle,
          feature1Title, feature1Caption,
          feature2Title, feature2Caption,
          feature3Title, feature3Caption,
          feature4Title, feature4Caption, feature4Image,
          feature5Title, feature5Caption, feature5Image,
          feature6Title, feature6Caption, feature6Image,
          // PreBuildDashBoard
          showApps, appsTitle, appsSubtitle, appsItems,
          // PeopleSection
          showTestimonials, testimonialsTitle, testimonialsSubtitle, testimonialsItems,
          // StartupProjectSection
          showStartup, startupTitle, startupItems,
          // FrameworkSection
          showFrameworks, frameworksTitle, frameworksSubtitle, frameworksItems,
          // FooterSection
          footerColumns
        ] = results;

        setSettings({
          heroTitle: valOrDefault(heroTitle, DEFAULTS.heroTitle),
          heroSubtitle: valOrDefault(heroSubtitle, DEFAULTS.heroSubtitle),
          heroDescription: valOrDefault(heroDescription, DEFAULTS.heroDescription),
          ctaText: valOrDefault(ctaText, DEFAULTS.ctaText),
          heroImage: heroImage || null,
          featuresTitle: valOrDefault(featuresTitle, DEFAULTS.featuresTitle),
          featureImage1: featureImage1 || null,
          featureImage2: featureImage2 || null,
          featureImage3: featureImage3 || null,
          showFeatures: toBool(showFeatures),
          showPlans: toBool(showPlans),
          plansTitle: valOrDefault(plansTitle, DEFAULTS.plansTitle),
          plansSubtitle: valOrDefault(plansSubtitle, DEFAULTS.plansSubtitle),
          showFooter: toBool(showFooter),
          footerDescription: valOrDefault(footerDescription, DEFAULTS.footerDescription),
          footerCopyright: valOrDefault(footerCopyright, DEFAULTS.footerCopyright),
          footerIcon: valOrDefault(footerIcon, DEFAULTS.footerIcon),
          socialTwitter: socialTwitter || '',
          socialLinkedin: socialLinkedin || '',
          socialInstagram: socialInstagram || '',
          socialFacebook: socialFacebook || '',
          colorBackground: valOrDefault(colorBackground, DEFAULTS.colorBackground),
          colorPrimary: valOrDefault(colorPrimary, DEFAULTS.colorPrimary),
          colorTextPrimary: valOrDefault(colorTextPrimary, DEFAULTS.colorTextPrimary),
          colorTextSecondary: valOrDefault(colorTextSecondary, DEFAULTS.colorTextSecondary),
          colorBorder: valOrDefault(colorBorder, DEFAULTS.colorBorder),
          // CardSection
          showCards: toBool(showCards),
          card1Title: valOrDefault(card1Title, DEFAULTS.card1Title),
          card1Count: valOrDefault(card1Count, DEFAULTS.card1Count),
          card2Title: valOrDefault(card2Title, DEFAULTS.card2Title),
          card2Count: valOrDefault(card2Count, DEFAULTS.card2Count),
          card3Title: valOrDefault(card3Title, DEFAULTS.card3Title),
          card3Count: valOrDefault(card3Count, DEFAULTS.card3Count),
          // CustomizeSection
          showCustomize: toBool(showCustomize),
          customizeTitle1: valOrDefault(customizeTitle1, DEFAULTS.customizeTitle1),
          customizeDescription1: valOrDefault(customizeDescription1, DEFAULTS.customizeDescription1),
          customizeItems1: parseJSON(customizeItems1, DEFAULTS.customizeItems1),
          customizeTitle2: valOrDefault(customizeTitle2, DEFAULTS.customizeTitle2),
          customizeDescription2: valOrDefault(customizeDescription2, DEFAULTS.customizeDescription2),
          customizeItems2: parseJSON(customizeItems2, DEFAULTS.customizeItems2),
          customizeImage1: customizeImage1 || null,
          customizeImage2: customizeImage2 || null,
          // FeatureSection expanded
          featuresSubtitle: valOrDefault(featuresSubtitle, DEFAULTS.featuresSubtitle),
          feature1Title: valOrDefault(feature1Title, DEFAULTS.feature1Title),
          feature1Caption: valOrDefault(feature1Caption, DEFAULTS.feature1Caption),
          feature2Title: valOrDefault(feature2Title, DEFAULTS.feature2Title),
          feature2Caption: valOrDefault(feature2Caption, DEFAULTS.feature2Caption),
          feature3Title: valOrDefault(feature3Title, DEFAULTS.feature3Title),
          feature3Caption: valOrDefault(feature3Caption, DEFAULTS.feature3Caption),
          feature4Title: valOrDefault(feature4Title, DEFAULTS.feature4Title),
          feature4Caption: valOrDefault(feature4Caption, DEFAULTS.feature4Caption),
          feature4Image: feature4Image || null,
          feature5Title: valOrDefault(feature5Title, DEFAULTS.feature5Title),
          feature5Caption: valOrDefault(feature5Caption, DEFAULTS.feature5Caption),
          feature5Image: feature5Image || null,
          feature6Title: valOrDefault(feature6Title, DEFAULTS.feature6Title),
          feature6Caption: valOrDefault(feature6Caption, DEFAULTS.feature6Caption),
          feature6Image: feature6Image || null,
          // PreBuildDashBoard
          showApps: toBool(showApps),
          appsTitle: valOrDefault(appsTitle, DEFAULTS.appsTitle),
          appsSubtitle: valOrDefault(appsSubtitle, DEFAULTS.appsSubtitle),
          appsItems: parseJSON(appsItems, DEFAULTS.appsItems),
          // PeopleSection
          showTestimonials: toBool(showTestimonials),
          testimonialsTitle: valOrDefault(testimonialsTitle, DEFAULTS.testimonialsTitle),
          testimonialsSubtitle: valOrDefault(testimonialsSubtitle, DEFAULTS.testimonialsSubtitle),
          testimonialsItems: parseJSON(testimonialsItems, DEFAULTS.testimonialsItems),
          // StartupProjectSection
          showStartup: toBool(showStartup),
          startupTitle: valOrDefault(startupTitle, DEFAULTS.startupTitle),
          startupItems: parseJSON(startupItems, DEFAULTS.startupItems),
          // FrameworkSection
          showFrameworks: toBool(showFrameworks),
          frameworksTitle: valOrDefault(frameworksTitle, DEFAULTS.frameworksTitle),
          frameworksSubtitle: valOrDefault(frameworksSubtitle, DEFAULTS.frameworksSubtitle),
          frameworksItems: parseJSON(frameworksItems, DEFAULTS.frameworksItems),
          // FooterSection
          footerColumns: parseJSON(footerColumns, DEFAULTS.footerColumns),
          loading: false
        });
      } catch (error) {
        console.error('Erro ao carregar configurações da landing page:', error);
        setSettings((prev) => ({ ...prev, loading: false }));
      }
    };

    loadSettings();
  }, []);

  const loadPlans = async () => {
    try {
      const { data } = await openApi.get('/plans/list?listPublic=false');
      return data || [];
    } catch (error) {
      console.error('Erro ao carregar planos:', error);
      return [];
    }
  };

  return { ...settings, loadPlans };
};

export default useLandingSettings;
