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
  // Landing Page Settings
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
  // Footer Settings
  "landingFooterDescription",
  "landingFooterCopyright",
  "landingFooterIcon",
  "landingFooterSocialTwitter",
  "landingFooterSocialLinkedin",
  "landingFooterSocialInstagram",
  "landingFooterSocialFacebook",
  "landingFooterShow",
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
    console.log(`[GetPublicSettingService] Key ${key} não está na lista de publicSettingsKeys`);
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
      console.log(`[GetPublicSettingService] Migrando ${key} de companyId ${setting.companyId} para companyId 1`);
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
  console.log(`[GetPublicSettingService] Key: ${key}, Found: ${!!setting}, Value: ${value || 'null/undefined'}, CompanyId: ${setting?.companyId || 'N/A'}, ValueType: ${typeof value}`);
  
  // Retornar null explicitamente se não encontrou, em vez de undefined
  // Isso garante que o JSON seja serializado corretamente
  return value !== undefined && value !== null ? value : null;
};

export default GetPublicSettingService;
