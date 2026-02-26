import Setting from "../../models/Setting";

interface Request {
  key: string;
}

const publicSettingsKeys = [
  "userCreation",
  "primaryColorLight",
  "primaryColorDark",
  "appLogoLight",
  "appLogoDark",
  "appLogoFavicon",
  "appName",
  // Landing Page Settings - Hero
  "landingHeroTitle",
  "landingHeroSubtitle",
  "landingHeroDescription",
  "landingCtaText",
  "landingHeroImage",
  // Features
  "landingFeaturesTitle",
  "landingFeaturesSubtitle",
  "landingShowFeatures",
  "landingFeatureImage1",
  "landingFeatureImage2",
  "landingFeatureImage3",
  "landingFeature1Title", "landingFeature1Caption",
  "landingFeature2Title", "landingFeature2Caption",
  "landingFeature3Title", "landingFeature3Caption",
  "landingFeature4Title", "landingFeature4Caption", "landingFeature4Image",
  "landingFeature5Title", "landingFeature5Caption", "landingFeature5Image",
  "landingFeature6Title", "landingFeature6Caption", "landingFeature6Image",
  // Plans
  "landingPlansTitle",
  "landingPlansSubtitle",
  "landingShowPlans",
  // Cards
  "landingShowCards",
  "landingCard1Title", "landingCard1Count",
  "landingCard2Title", "landingCard2Count",
  "landingCard3Title", "landingCard3Count",
  // Customize
  "landingShowCustomize",
  "landingCustomizeTitle1", "landingCustomizeDescription1", "landingCustomizeItems1",
  "landingCustomizeTitle2", "landingCustomizeDescription2", "landingCustomizeItems2",
  "landingCustomizeImage1", "landingCustomizeImage2",
  // Apps (PreBuildDashBoard)
  "landingShowApps",
  "landingAppsTitle", "landingAppsSubtitle", "landingAppsItems",
  // Testimonials (PeopleSection)
  "landingShowTestimonials",
  "landingTestimonialsTitle", "landingTestimonialsSubtitle", "landingTestimonialsItems",
  // Startup
  "landingShowStartup",
  "landingStartupTitle", "landingStartupItems",
  // Frameworks
  "landingShowFrameworks",
  "landingFrameworksTitle", "landingFrameworksSubtitle", "landingFrameworksItems",
  // Footer Settings
  "landingFooterDescription",
  "landingFooterCopyright",
  "landingFooterIcon",
  "landingFooterSocialTwitter",
  "landingFooterSocialLinkedin",
  "landingFooterSocialInstagram",
  "landingFooterSocialFacebook",
  "landingFooterShow",
  "landingFooterColumns",
  // Landing Page Colors
  "landingColorBackground",
  "landingColorPrimary",
  "landingColorTextPrimary",
  "landingColorTextSecondary",
  "landingColorBorder"
];

const GetPublicSettingService = async ({
  key
}: Request): Promise<string | undefined> => {
  if (!publicSettingsKeys.includes(key)) {
    return null;
  }

  // Primeiro tenta buscar com companyId: 1
  let setting = await Setting.findOne({
    where: {
      companyId: 1,
      key
    }
  });

  // Se não encontrou com companyId: 1, busca sem filtro de companyId (para migrar dados antigos)
  if (!setting) {
    setting = await Setting.findOne({
      where: {
        key
      },
      order: [['companyId', 'ASC']] // Pega o primeiro encontrado (menor companyId)
    });

    // Se encontrou com outro companyId, migra para companyId: 1
    if (setting && setting.companyId !== 1) {
      const [migratedSetting] = await Setting.findOrCreate({
        where: {
          companyId: 1,
          key
        },
        defaults: {
          companyId: 1,
          key,
          value: setting.value
        }
      });
      
      if (migratedSetting.value !== setting.value) {
        await migratedSetting.update({ value: setting.value });
      }
      
      setting = migratedSetting;
    }
  }

  const value = setting?.value;
  
  // Retornar null explicitamente se não encontrou, em vez de undefined
  // Isso garante que o JSON seja serializado corretamente
  return value !== undefined && value !== null ? value : null;
};

export default GetPublicSettingService;
