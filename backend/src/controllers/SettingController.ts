import { Request, Response } from "express";
import path from "path";
import fs from "fs";

import { getIO } from "../libs/socket";
import AppError from "../errors/AppError";
import uploadConfig from "../config/upload";

import UpdateSettingService from "../services/SettingServices/UpdateSettingService";
import ListSettingsService from "../services/SettingServices/ListSettingsService";
import ListSettingsServiceOne from "../services/SettingServices/ListSettingsServiceOne";
import GetSettingService from "../services/SettingServices/GetSettingService";
import UpdateOneSettingService from "../services/SettingServices/UpdateOneSettingService";
import GetPublicSettingService from "../services/SettingServices/GetPublicSettingService";

type LogoRequest = {
  mode: string;
};

type PrivateFileRequest = {
  settingKey: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;

  const settings = await ListSettingsService({ companyId });

  // Se o usuário não é da company 1, buscar também as settings de landing page (que são globais, companyId=1)
  if (companyId !== 1) {
    const publicLandingKeys = [
      // Identidade visual (globais)
      "appName", "appLogoLight", "appLogoDark", "appLogoFavicon",
      "primaryColorLight", "primaryColorDark",
      // Hero
      "landingHeroTitle", "landingHeroSubtitle", "landingHeroDescription",
      "landingCtaText", "landingHeroImage",
      // Features (existentes)
      "landingFeaturesTitle", "landingShowFeatures",
      "landingFeatureImage1", "landingFeatureImage2", "landingFeatureImage3",
      // Plans (existentes)
      "landingPlansTitle", "landingPlansSubtitle", "landingShowPlans",
      // Footer (existentes)
      "landingFooterDescription", "landingFooterCopyright",
      "landingFooterIcon", "landingFooterShow",
      "landingFooterSocialTwitter", "landingFooterSocialLinkedin",
      "landingFooterSocialInstagram", "landingFooterSocialFacebook",
      // Cores (existentes)
      "landingColorBackground", "landingColorPrimary",
      "landingColorTextPrimary", "landingColorTextSecondary", "landingColorBorder",
      // CardSection
      "landingShowCards",
      "landingCard1Title", "landingCard1Count",
      "landingCard2Title", "landingCard2Count",
      "landingCard3Title", "landingCard3Count",
      // CustomizeSection
      "landingShowCustomize",
      "landingCustomizeTitle1", "landingCustomizeDescription1", "landingCustomizeItems1",
      "landingCustomizeTitle2", "landingCustomizeDescription2", "landingCustomizeItems2",
      "landingCustomizeImage1", "landingCustomizeImage2",
      // FeatureSection expanded
      "landingFeaturesSubtitle",
      "landingFeature1Title", "landingFeature1Caption",
      "landingFeature2Title", "landingFeature2Caption",
      "landingFeature3Title", "landingFeature3Caption",
      "landingFeature4Title", "landingFeature4Caption", "landingFeature4Image",
      "landingFeature5Title", "landingFeature5Caption", "landingFeature5Image",
      "landingFeature6Title", "landingFeature6Caption", "landingFeature6Image",
      // PreBuildDashBoard
      "landingShowApps",
      "landingAppsTitle", "landingAppsSubtitle", "landingAppsItems",
      // PeopleSection
      "landingShowTestimonials",
      "landingTestimonialsTitle", "landingTestimonialsSubtitle", "landingTestimonialsItems",
      // StartupProjectSection
      "landingShowStartup",
      "landingStartupTitle", "landingStartupItems",
      // FrameworkSection
      "landingShowFrameworks",
      "landingFrameworksTitle", "landingFrameworksSubtitle", "landingFrameworksItems",
      // FooterSection (columns)
      "landingFooterColumns"
    ];

    const globalSettings = await ListSettingsService({ companyId: 1 });
    if (globalSettings) {
      const existingKeys = new Set(settings?.map(s => s.key) || []);
      for (const gs of globalSettings) {
        if (publicLandingKeys.includes(gs.key) && !existingKeys.has(gs.key)) {
          settings?.push(gs);
        }
      }
    }
  }

  return res.status(200).json(settings);
};

export const showOne = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { settingKey: key } = req.params;

  const settingsTransfTicket = await ListSettingsServiceOne({
    companyId: companyId,
    key: key
  });

  return res.status(200).json(settingsTransfTicket);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  if (req.user.profile !== "admin") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  const { settingKey: key } = req.params;
  const { value } = req.body;
  const { companyId } = req.user;

  // Para configurações públicas de landing page, sempre usar companyId: 1
  const publicLandingKeys = [
    // Identidade visual (globais)
    "appName", "appLogoLight", "appLogoDark", "appLogoFavicon",
    "primaryColorLight", "primaryColorDark",
    // Hero
    "landingHeroTitle", "landingHeroSubtitle", "landingHeroDescription",
    "landingCtaText", "landingHeroImage",
    // Features (existentes)
    "landingFeaturesTitle", "landingShowFeatures",
    "landingFeatureImage1", "landingFeatureImage2", "landingFeatureImage3",
    // Plans (existentes)
    "landingPlansTitle", "landingPlansSubtitle", "landingShowPlans",
    // Footer (existentes)
    "landingFooterDescription", "landingFooterCopyright",
    "landingFooterIcon", "landingFooterShow",
    "landingFooterSocialTwitter", "landingFooterSocialLinkedin",
    "landingFooterSocialInstagram", "landingFooterSocialFacebook",
    // Cores (existentes)
    "landingColorBackground", "landingColorPrimary",
    "landingColorTextPrimary", "landingColorTextSecondary", "landingColorBorder",
    // CardSection
    "landingShowCards",
    "landingCard1Title", "landingCard1Count",
    "landingCard2Title", "landingCard2Count",
    "landingCard3Title", "landingCard3Count",
    // CustomizeSection
    "landingShowCustomize",
    "landingCustomizeTitle1", "landingCustomizeDescription1", "landingCustomizeItems1",
    "landingCustomizeTitle2", "landingCustomizeDescription2", "landingCustomizeItems2",
    "landingCustomizeImage1", "landingCustomizeImage2",
    // FeatureSection expanded
    "landingFeaturesSubtitle",
    "landingFeature1Title", "landingFeature1Caption",
    "landingFeature2Title", "landingFeature2Caption",
    "landingFeature3Title", "landingFeature3Caption",
    "landingFeature4Title", "landingFeature4Caption", "landingFeature4Image",
    "landingFeature5Title", "landingFeature5Caption", "landingFeature5Image",
    "landingFeature6Title", "landingFeature6Caption", "landingFeature6Image",
    // PreBuildDashBoard
    "landingShowApps",
    "landingAppsTitle", "landingAppsSubtitle", "landingAppsItems",
    // PeopleSection
    "landingShowTestimonials",
    "landingTestimonialsTitle", "landingTestimonialsSubtitle", "landingTestimonialsItems",
    // StartupProjectSection
    "landingShowStartup",
    "landingStartupTitle", "landingStartupItems",
    // FrameworkSection
    "landingShowFrameworks",
    "landingFrameworksTitle", "landingFrameworksSubtitle", "landingFrameworksItems",
    // FooterSection (columns)
    "landingFooterColumns"
  ];

  const targetCompanyId = publicLandingKeys.includes(key) ? 1 : companyId;

  const setting = await UpdateSettingService({
    key,
    value,
    companyId: targetCompanyId
  });

  console.log(`[SettingController.update] Key: ${key}, Saved with companyId: ${targetCompanyId}, Value: ${value}`);

  const io = getIO();
  // Emitir para o companyId correto (pode ser 1 para landing page ou o companyId do usuário)
  io.of(String(targetCompanyId)).emit(`company-${targetCompanyId}-settings`, {
    action: "update",
    setting
  });

  return res.status(200).json(setting);
};

export const getSetting = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { settingKey: key } = req.params;

  const setting = await GetSettingService({ key });

  return res.status(200).json(setting);
};

export const updateOne = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { settingKey: key } = req.params;
  const { value } = req.body;

  const setting = await UpdateOneSettingService({
    key,
    value
  });

  return res.status(200).json(setting);
};

export const publicShow = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { settingKey: key } = req.params;

  const settingValue = await GetPublicSettingService({ key });

  // Se o valor for null ou undefined, retornar null explicitamente (não undefined)
  // Isso garante que o JSON seja serializado corretamente
  return res.status(200).json(settingValue !== undefined ? settingValue : null);
};

export const storeLogo = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const file = req.file as Express.Multer.File;
  const { mode }: LogoRequest = req.body;
  const { companyId } = req.user;
  const validModes = ["Light", "Dark", "Favicon"];

  if (validModes.indexOf(mode) === -1) {
    return res.status(406).json({ error: "Invalid mode" });
  }

  if (file && file.mimetype.startsWith("image/")) {
    // Mover o arquivo para a raiz do public (para ser acessível publicamente)
    const publicFolder = uploadConfig.directory;
    const currentPath = path.resolve(publicFolder, `company${companyId}`, file.filename);
    const targetPath = path.resolve(publicFolder, file.filename);
    
    try {
      if (fs.existsSync(currentPath) && !fs.existsSync(targetPath)) {
        fs.renameSync(currentPath, targetPath);
      }
    } catch (err) {
      console.error("Error moving logo file:", err);
    }

    // Salvar com companyId 1 para ser público
    const setting = await UpdateSettingService({
      key: `appLogo${mode}`,
      value: file.filename,
      companyId: 1
    });

    return res.status(200).json(setting.value);
  }

  return res.status(406).json({ error: "Invalid file type" });
};

export const storePrivateFile = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const file = req.file as Express.Multer.File;
  const { settingKey }: PrivateFileRequest = req.body;
  const { companyId } = req.user;

  const setting = await UpdateSettingService({
    key: `_${settingKey}`,
    value: file.filename,
    companyId
  });

  return res.status(200).json(setting.value);
};

type LandingImageRequest = {
  imageType: string;
};

export const storeLandingImage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const file = req.file as Express.Multer.File;
  const { imageType }: LandingImageRequest = req.body;
  const { companyId } = req.user;
  const validTypes = ["Hero", "Feature1", "Feature2", "Feature3", "Feature4", "Feature5", "Feature6", "Customize1", "Customize2", "FooterIcon"];

  if (validTypes.indexOf(imageType) === -1) {
    return res.status(406).json({ error: "Invalid image type" });
  }

  if (file && file.mimetype.startsWith("image/")) {
    const keyMap: Record<string, string> = {
      Hero: "landingHeroImage",
      Feature1: "landingFeatureImage1",
      Feature2: "landingFeatureImage2",
      Feature3: "landingFeatureImage3",
      Feature4: "landingFeature4Image",
      Feature5: "landingFeature5Image",
      Feature6: "landingFeature6Image",
      Customize1: "landingCustomizeImage1",
      Customize2: "landingCustomizeImage2",
      FooterIcon: "landingFooterIcon",
    };

    const settingKey = keyMap[imageType];

    // Garantir que o filename não tenha extensão dupla
    let filename = file.filename;
    // Remover extensões duplicadas (ex: .png.png -> .png)
    const ext = filename.substring(filename.lastIndexOf('.'));
    if (filename.endsWith(ext + ext)) {
      filename = filename.replace(ext + ext, ext);
    }

    // Verificar se o arquivo foi salvo na raiz da pasta public (como logos)
    // Se não, mover para a raiz
    const publicFolder = uploadConfig.directory;
    const currentPath = path.resolve(publicFolder, `company${companyId}`, filename);
    const targetPath = path.resolve(publicFolder, filename);
    
    if (fs.existsSync(currentPath) && !fs.existsSync(targetPath)) {
      // Mover arquivo para a raiz da pasta public
      fs.renameSync(currentPath, targetPath);
    }

    const setting = await UpdateSettingService({
      key: settingKey,
      value: filename,
      companyId: 1  // Landing page settings são globais (companyId: 1)
    });

    return res.status(200).json(setting.value);
  }

  return res.status(406).json({ error: "Invalid file type" });
};
