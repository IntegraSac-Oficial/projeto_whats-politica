import React, { useEffect, useState, useContext, useRef } from "react";
import Grid from "@material-ui/core/Grid";
import FormControl from "@material-ui/core/FormControl";
import TextField from "@material-ui/core/TextField";
import Typography from "@material-ui/core/Typography";
import Paper from "@material-ui/core/Paper";
import Divider from "@material-ui/core/Divider";
import Tooltip from "@material-ui/core/Tooltip";
import LinearProgress from "@material-ui/core/LinearProgress";
import FormHelperText from "@material-ui/core/FormHelperText";
import useSettings from "../../hooks/useSettings";
import { useToast } from "../../hooks/useToast";
import { makeStyles } from "@material-ui/core/styles";
import { grey } from "@material-ui/core/colors";
import OnlyForSuperUser from "../OnlyForSuperUser";
import useAuth from "../../hooks/useAuth.js";
import { IconButton, InputAdornment, Switch, FormControlLabel, Box, Button } from "@material-ui/core";
import Popover from "@material-ui/core/Popover";
import { Pipette, Trash2, RotateCcw } from "lucide-react";
import ColorModeContext from "../../layout/themeContext";
import api from "../../services/api";
import { getBackendUrl } from "../../config";
import defaultLogoLight from "../../assets/logo.png";
import defaultLogoDark from "../../assets/logo-black.png";
import defaultLogoFavicon from "../../assets/favicon.ico";
import ColorBoxModal from "../ColorBoxModal/index.js";

const useStyles = makeStyles((theme) => ({
  container: {
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(4),
  },
  sectionPaper: {
    width: "100%",
    padding: theme.spacing(2),
    borderRadius: (theme.borderRadius && theme.borderRadius.large) || 12,
    border: `1px solid ${
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400]
    }`,
    backgroundColor:
      (theme.palette &&
        theme.palette.background &&
        theme.palette.background.paper) ||
      (theme.mode === "light" ? "#FFF" : "#1E1E1E"),
  },
  sectionHeader: {
    marginBottom: theme.spacing(1),
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontWeight: 600,
    color:
      (theme.palette && theme.palette.text && theme.palette.text.primary) ||
      "inherit",
  },
  sectionDescription: {
    color:
      (theme.palette && theme.palette.text && theme.palette.text.secondary) ||
      grey[600],
    fontSize: 13,
  },
  selectContainer: {
    width: "100%",
    textAlign: "left",
  },
  colorAdorment: {
    width: 18,
    height: 18,
    borderRadius: 4,
    border: `1px solid ${
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400]
    }`,
  },
  uploadInput: {
    display: "none",
  },
  appLogoLightPreviewDiv: {
    padding: theme.spacing(1.5),
    borderStyle: "solid",
    borderWidth: 1,
    borderRadius: (theme.borderRadius && theme.borderRadius.medium) || 8,
    textAlign: "center",
    borderColor:
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400],
    backgroundColor: "#FFFFFF",
  },
  appLogoDarkPreviewDiv: {
    padding: theme.spacing(1.5),
    borderStyle: "solid",
    borderWidth: 1,
    borderRadius: (theme.borderRadius && theme.borderRadius.medium) || 8,
    textAlign: "center",
    borderColor:
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400],
    backgroundColor: "#333333",
  },
  appLogoFaviconPreviewDiv: {
    padding: theme.spacing(1.5),
    borderStyle: "solid",
    borderWidth: 1,
    borderRadius: (theme.borderRadius && theme.borderRadius.medium) || 8,
    textAlign: "center",
    borderColor:
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400],
    backgroundColor:
      (theme.palette &&
        theme.palette.background &&
        theme.palette.background.default) ||
      (theme.mode === "light" ? "#E8E8E8" : "#121212"),
  },
  appLogoLightPreviewImg: {
    width: "auto",
    height: 72,
    maxWidth: "100%",
  },
  appLogoDarkPreviewImg: {
    width: "auto",
    height: 72,
    maxWidth: "100%",
  },
  appLogoFaviconPreviewImg: {
    width: "auto",
    height: 72,
    maxWidth: "100%",
  },
  controlSpacing: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(-2),
  },
  dropArea: {
    marginTop: theme.spacing(1),
    border: `1px dashed ${
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400]
    }`,
    borderRadius: (theme.borderRadius && theme.borderRadius.medium) || 8,
    padding: theme.spacing(2),
    textAlign: "center",
    cursor: "pointer",
    color:
      (theme.palette && theme.palette.text && theme.palette.text.secondary) ||
      grey[600],
    transition: "background-color 0.15s ease",
    "&:hover": {
      backgroundColor:
        (theme.palette &&
          theme.palette.background &&
          theme.palette.background.contrast) ||
        (theme.mode === "light" ? "#F5F5F5" : "#2A2A2A"),
    },
  },
  dropAreaActive: {
    borderColor: theme.palette.primary.main,
    backgroundColor:
      theme.mode === "light" ? "rgba(30,58,138,0.06)" : "rgba(96,165,250,0.12)",
    color: theme.palette.primary.main,
  },
  colorGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(8, 24px)",
    gridGap: 8,
    padding: 12,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 4,
    border: `1px solid ${
      (theme.palette && theme.palette.border && theme.palette.border.medium) ||
      grey[400]
    }`,
    cursor: "pointer",
  },
}));

export default function Whitelabel(props) {
  const { settings } = props;
  const classes = useStyles();
  const toast = useToast();
  const [settingsLoaded, setSettingsLoaded] = useState({});

  const { getCurrentUserInfo } = useAuth();
  const [currentUser, setCurrentUser] = useState({});

  const colorMode = useContext(ColorModeContext);
  const [primaryColorLightModalOpen, setPrimaryColorLightModalOpen] =
    useState(false);
  const [primaryColorDarkModalOpen, setPrimaryColorDarkModalOpen] =
    useState(false);
  const [landingColorBackgroundModalOpen, setLandingColorBackgroundModalOpen] =
    useState(false);
  const [landingColorPrimaryModalOpen, setLandingColorPrimaryModalOpen] =
    useState(false);
  const [landingColorTextPrimaryModalOpen, setLandingColorTextPrimaryModalOpen] =
    useState(false);
  const [landingColorTextSecondaryModalOpen, setLandingColorTextSecondaryModalOpen] =
    useState(false);
  const [landingColorBorderModalOpen, setLandingColorBorderModalOpen] =
    useState(false);

  const logoLightInput = useRef(null);
  const logoDarkInput = useRef(null);
  const logoFaviconInput = useRef(null);
  const appNameInput = useRef(null);
  const [appName, setAppName] = useState("");
  const [uploading, setUploading] = useState({
    Light: false,
    Dark: false,
    Favicon: false,
  });
  const [uploadProgress, setUploadProgress] = useState({
    Light: 0,
    Dark: 0,
    Favicon: 0,
  });
  const [anchorLight, setAnchorLight] = useState(null);
  const [anchorDark, setAnchorDark] = useState(null);
  const [dragging, setDragging] = useState({
    Light: false,
    Dark: false,
    Favicon: false,
  });
  const [logoVersion, setLogoVersion] = useState({
    Light: 0,
    Dark: 0,
    Favicon: 0,
  });
  const saveTimersRef = useRef({});

  const presetColors = [
    "#1E3A8A",
    "#60A5FA",
    "#0EA5E9",
    "#7C3AED",
    "#059669",
    "#EF4444",
    "#F59E0B",
    "#14B8A6",
  ];

  const { update, getPublicSetting } = useSettings();

  function updateSettingsLoaded(key, value) {
    if (
      key === "primaryColorLight" ||
      key === "primaryColorDark" ||
      key === "appName"
    ) {
      localStorage.setItem(key, value);
    }
    const newSettings = { ...settingsLoaded };
    newSettings[key] = value;
    setSettingsLoaded(newSettings);
  }

  function updateFaviconHref(url) {
    try {
      const link =
        document.querySelector("link[rel*='icon']") ||
        document.createElement("link");
      link.type = "image/x-icon";
      link.rel = "shortcut icon";
      link.href = url;
      if (!link.parentNode) {
        document.getElementsByTagName("head")[0].appendChild(link);
      }
    } catch (_) {}
  }

  function applyColorImmediate(key, value) {
    updateSettingsLoaded(key, value);
    if (key === "primaryColorLight" && colorMode) {
      colorMode.setPrimaryColorLight(value);
      if (document.documentElement && colorMode.mode === "light") {
        document.documentElement.style.setProperty("--primaryColor", value);
      }
    }
    if (key === "primaryColorDark" && colorMode) {
      colorMode.setPrimaryColorDark(value);
      if (document.documentElement && colorMode.mode === "dark") {
        document.documentElement.style.setProperty("--primaryColor", value);
      }
    }
  }

  function saveSettingDebounced(key, value, delay = 500) {
    if (saveTimersRef.current[key]) {
      clearTimeout(saveTimersRef.current[key]);
    }
    saveTimersRef.current[key] = setTimeout(async () => {
      try {
        await update({ key, value });
      } catch (error) {
        // ignorar
      }
    }, delay);
  }

  useEffect(() => {
    getCurrentUserInfo().then((u) => setCurrentUser(u));
  }, [getCurrentUserInfo]);

  const loadLandingPageSettings = async () => {
    // Buscar configurações de landing page da API pública (companyId: 1)
    const publicLandingKeys = [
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
      "landingFooterShow",
      "landingColorBackground",
      "landingColorPrimary",
      "landingColorTextPrimary",
      "landingColorTextSecondary",
      "landingColorBorder"
    ];

    try {
      const publicSettings = await Promise.all(
        publicLandingKeys.map(key => getPublicSetting(key).then(value => ({ key, value })))
      );

      const publicSettingsMap = {};
      publicSettings.forEach(({ key, value }) => {
        publicSettingsMap[key] = value;
      });

      return publicSettingsMap;
    } catch (error) {
      console.error('Erro ao carregar configurações públicas de landing page:', error);
      return {};
    }
  };

  useEffect(() => {

    const initializeSettings = async () => {
      if (Array.isArray(settings) && settings.length) {
        const primaryColorLight = settings.find(
          (s) => s.key === "primaryColorLight"
        )?.value;
        const primaryColorDark = settings.find(
          (s) => s.key === "primaryColorDark"
        )?.value;
        const appLogoLight = settings.find(
          (s) => s.key === "appLogoLight"
        )?.value;
        const appLogoDark = settings.find((s) => s.key === "appLogoDark")?.value;
        const appLogoFavicon = settings.find(
          (s) => s.key === "appLogoFavicon"
        )?.value;
        const appNameValue = settings.find((s) => s.key === "appName")?.value;
        
        // Carregar configurações de landing page da API pública
        const publicLandingSettings = await loadLandingPageSettings();
        
        // Landing Page Settings (da API pública)
        const landingHeroTitle = publicLandingSettings["landingHeroTitle"];
        const landingHeroSubtitle = publicLandingSettings["landingHeroSubtitle"];
        const landingHeroDescription = publicLandingSettings["landingHeroDescription"];
        const landingCtaText = publicLandingSettings["landingCtaText"];
        const landingFeaturesTitle = publicLandingSettings["landingFeaturesTitle"];
        const landingPlansTitle = publicLandingSettings["landingPlansTitle"];
        const landingPlansSubtitle = publicLandingSettings["landingPlansSubtitle"];
        const landingHeroImage = publicLandingSettings["landingHeroImage"];
        const landingFeatureImage1 = publicLandingSettings["landingFeatureImage1"];
        const landingFeatureImage2 = publicLandingSettings["landingFeatureImage2"];
        const landingFeatureImage3 = publicLandingSettings["landingFeatureImage3"];
        const landingShowPlans = publicLandingSettings["landingShowPlans"];
        const landingShowFeatures = publicLandingSettings["landingShowFeatures"];
        const landingFooterDescription = publicLandingSettings["landingFooterDescription"];
        const landingFooterCopyright = publicLandingSettings["landingFooterCopyright"];
        const landingFooterIcon = publicLandingSettings["landingFooterIcon"];
        const landingFooterShow = publicLandingSettings["landingFooterShow"];
        const landingColorBackground = publicLandingSettings["landingColorBackground"];
        const landingColorPrimary = publicLandingSettings["landingColorPrimary"];
        const landingColorTextPrimary = publicLandingSettings["landingColorTextPrimary"];
        const landingColorTextSecondary = publicLandingSettings["landingColorTextSecondary"];
        const landingColorBorder = publicLandingSettings["landingColorBorder"];

      setAppName(appNameValue || "");
      setSettingsLoaded({
        primaryColorLight,
        primaryColorDark,
        appLogoLight,
        appLogoDark,
        appLogoFavicon,
        appName: appNameValue,
        landingHeroTitle,
        landingHeroSubtitle,
        landingHeroDescription,
        landingCtaText,
        landingFeaturesTitle,
        landingPlansTitle,
        landingPlansSubtitle,
        landingHeroImage,
        landingFeatureImage1,
        landingFeatureImage2,
        landingFeatureImage3,
        landingShowPlans,
        landingShowFeatures,
          landingFooterDescription,
          landingFooterCopyright,
          landingFooterIcon,
          landingFooterShow,
        landingColorBackground,
        landingColorPrimary,
        landingColorTextPrimary,
        landingColorTextSecondary,
        landingColorBorder,
      });
      }
    };

    initializeSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, getPublicSetting]);

  async function handleRestoreDefaultColors() {
    try {
      const defaultColors = {
        landingColorBackground: "#0f172a",
        landingColorPrimary: "#10b981",
        landingColorTextPrimary: "#ffffff",
        landingColorTextSecondary: "#94a3b8",
        landingColorBorder: "#1e293b"
      };

      // Salvar todas as cores padrão
      await Promise.all(
        Object.entries(defaultColors).map(([key, value]) => 
          update({ key, value })
        )
      );

      // Atualizar o estado local
      setSettingsLoaded(prev => ({
        ...prev,
        ...defaultColors
      }));

      // Recarregar da API pública para garantir sincronização
      const publicLandingSettings = await loadLandingPageSettings();
      setSettingsLoaded(prev => ({
        ...prev,
        landingColorBackground: publicLandingSettings["landingColorBackground"] || defaultColors.landingColorBackground,
        landingColorPrimary: publicLandingSettings["landingColorPrimary"] || defaultColors.landingColorPrimary,
        landingColorTextPrimary: publicLandingSettings["landingColorTextPrimary"] || defaultColors.landingColorTextPrimary,
        landingColorTextSecondary: publicLandingSettings["landingColorTextSecondary"] || defaultColors.landingColorTextSecondary,
        landingColorBorder: publicLandingSettings["landingColorBorder"] || defaultColors.landingColorBorder,
      }));

      toast.success("Cores padrão restauradas com sucesso.");
    } catch (error) {
      console.error('Erro ao restaurar cores padrão:', error);
      toast.error("Erro ao restaurar cores padrão.");
    }
  }

  async function handleSaveSetting(key, value) {
    try {
      console.log('Salvando configuração:', { key, value });
      await update({ key, value });
      updateSettingsLoaded(key, value);

      // Se for uma configuração de landing page, recarregar da API pública
      const publicLandingKeys = [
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
        "landingFooterShow",
        "landingColorBackground",
        "landingColorPrimary",
        "landingColorTextPrimary",
        "landingColorTextSecondary",
        "landingColorBorder"
      ];

      if (publicLandingKeys.includes(key)) {
        // Recarregar a configuração específica da API pública para garantir sincronização
        const publicValue = await getPublicSetting(key);
        if (publicValue !== null && publicValue !== undefined) {
          updateSettingsLoaded(key, publicValue);
          console.log(`[Whitelabel] Recarregado ${key} da API pública:`, publicValue);
        }
      }

      if (key === "primaryColorLight" && colorMode) {
        colorMode.setPrimaryColorLight(value);
        if (document.documentElement && colorMode.mode === "light") {
          document.documentElement.style.setProperty("--primaryColor", value);
        }
      }

      if (key === "primaryColorDark" && colorMode) {
        colorMode.setPrimaryColorDark(value);
        if (document.documentElement && colorMode.mode === "dark") {
          document.documentElement.style.setProperty("--primaryColor", value);
        }
      }

      toast.success("Operação atualizada com sucesso.");
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      toast.error("Erro ao salvar configuração.");
    }
  }

  const uploadLogo = async (e, mode) => {
    if (!e.target.files) return;

    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("typeArch", "logo");
    formData.append("mode", mode);
    formData.append("file", file);

    setUploading((prev) => ({ ...prev, [mode]: true }));
    setUploadProgress((prev) => ({ ...prev, [mode]: 0 }));
    const infoId = toast.info("Enviando imagem...", {
      persistent: true,
      pauseOnHover: false,
    });

    try {
      const response = await api.post("/settings-whitelabel/logo", formData, {
        onUploadProgress: (event) => {
          const total = event.total || 1;
          const progress = Math.round((event.loaded * 100) / total);
          setUploadProgress((prev) => ({ ...prev, [mode]: progress }));
        },
      });
      const filename = response.data;
      updateSettingsLoaded(`appLogo${mode}`, filename);
      setLogoVersion((prev) => ({ ...prev, [mode]: Date.now() }));
      const fullUrl = `${getBackendUrl()}/public/${filename}?v=${Date.now()}`;
      colorMode[`setAppLogo${mode}`](fullUrl);
      if (mode === "Favicon") {
        updateFaviconHref(fullUrl);
      }
      toast.success("Imagem enviada com sucesso.");
    } catch (err) {
      console.error("Erro ao enviar imagem:", err);
      toast.error("Erro ao enviar imagem.");
    } finally {
      try {
        toast.removeToast(infoId);
      } catch (_) {}
      setUploading((prev) => ({ ...prev, [mode]: false }));
      setUploadProgress((prev) => ({ ...prev, [mode]: 0 }));
    }
  };

  const uploadLandingImage = async (e, imageType) => {
    if (!e.target.files) return;

    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("imageType", imageType);
    formData.append("typeArch", "logo"); // Usar "logo" para salvar na raiz da pasta public
    formData.append("file", file);

    const infoId = toast.info("Enviando imagem...", {
      persistent: true,
      pauseOnHover: false,
    });

    try {
      const response = await api.post("/settings-whitelabel/landing-image", formData);
      const filename = response.data;
      let settingKey = "";
      switch (imageType) {
        case "Hero":
          settingKey = "landingHeroImage";
          break;
        case "Feature1":
          settingKey = "landingFeatureImage1";
          break;
        case "Feature2":
          settingKey = "landingFeatureImage2";
          break;
        case "Feature3":
          settingKey = "landingFeatureImage3";
          break;
      }
      updateSettingsLoaded(settingKey, filename);
      // Forçar atualização do estado para garantir que a imagem apareça
      setSettingsLoaded(prev => ({
        ...prev,
        [settingKey]: filename
      }));
      toast.success("Imagem enviada com sucesso.");
    } catch (err) {
      console.error("Erro ao enviar imagem:", err);
      toast.error("Erro ao enviar imagem.");
    } finally {
      try {
        toast.removeToast(infoId);
      } catch (_) {}
    }
  };

  return (
    <>
      <Grid spacing={3} container className={classes.container}>
        <OnlyForSuperUser
          user={currentUser}
          yes={() => (
            <>
              <Grid item xs={12}>
                <Paper className={classes.sectionPaper} elevation={0}>
                  <div className={classes.sectionHeader}>
                    <Typography variant="h6" className={classes.sectionTitle}>
                      Identidade Visual
                    </Typography>
                    <Typography className={classes.sectionDescription}>
                      Defina cores e o nome que identificam seu produto.
                    </Typography>
                  </div>
                  <Divider />
                  <Grid
                    container
                    spacing={2}
                    className={classes.controlSpacing}
                  >
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="primary-color-light-field"
                          label="Cor Primária Modo Claro"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.primaryColorLight || ""}
                          onClick={() => setPrimaryColorLightModalOpen(true)}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor:
                                      settingsLoaded.primaryColorLight,
                                  }}
                                  className={classes.colorAdorment}
                                  onClick={(e) =>
                                    setAnchorLight(e.currentTarget)
                                  }
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      setPrimaryColorLightModalOpen(true)
                                    }
                                    aria-label="Escolher cor clara"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting(
                                        "primaryColorLight",
                                        "#1E3A8A"
                                      )
                                    }
                                    aria-label="Restaurar cor clara"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                        />
                        <Popover
                          open={Boolean(anchorLight)}
                          anchorEl={anchorLight}
                          onClose={() => setAnchorLight(null)}
                          anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "left",
                          }}
                          transformOrigin={{
                            vertical: "top",
                            horizontal: "left",
                          }}
                        >
                          <div className={classes.colorGrid}>
                            {presetColors.map((c) => (
                              <div
                                key={c}
                                className={classes.colorSwatch}
                                style={{ backgroundColor: c }}
                                onClick={() => {
                                  applyColorImmediate("primaryColorLight", c);
                                  saveSettingDebounced(
                                    "primaryColorLight",
                                    c,
                                    600
                                  );
                                  setAnchorLight(null);
                                }}
                              />
                            ))}
                          </div>
                        </Popover>
                        {primaryColorLightModalOpen && (
                          <ColorBoxModal
                            open={primaryColorLightModalOpen}
                            handleClose={() =>
                              setPrimaryColorLightModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "primaryColorLight",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.primaryColorLight}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="primary-color-dark-field"
                          label="Cor Primária Modo Escuro"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.primaryColorDark || ""}
                          onClick={() => setPrimaryColorDarkModalOpen(true)}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor:
                                      settingsLoaded.primaryColorDark,
                                  }}
                                  className={classes.colorAdorment}
                                  onClick={(e) =>
                                    setAnchorDark(e.currentTarget)
                                  }
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      setPrimaryColorDarkModalOpen(true)
                                    }
                                    aria-label="Escolher cor escura"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting(
                                        "primaryColorDark",
                                        "#60A5FA"
                                      )
                                    }
                                    aria-label="Restaurar cor escura"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                        />
                        <Popover
                          open={Boolean(anchorDark)}
                          anchorEl={anchorDark}
                          onClose={() => setAnchorDark(null)}
                          anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "left",
                          }}
                          transformOrigin={{
                            vertical: "top",
                            horizontal: "left",
                          }}
                        >
                          <div className={classes.colorGrid}>
                            {presetColors.map((c) => (
                              <div
                                key={c}
                                className={classes.colorSwatch}
                                style={{ backgroundColor: c }}
                                onClick={() => {
                                  applyColorImmediate("primaryColorDark", c);
                                  saveSettingDebounced(
                                    "primaryColorDark",
                                    c,
                                    600
                                  );
                                  setAnchorDark(null);
                                }}
                              />
                            ))}
                          </div>
                        </Popover>
                        {primaryColorDarkModalOpen && (
                          <ColorBoxModal
                            open={primaryColorDarkModalOpen}
                            handleClose={() =>
                              setPrimaryColorDarkModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "primaryColorDark",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.primaryColorDark}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="appname-field"
                          label="Nome do sistema"
                          variant="outlined"
                          size="small"
                          name="appName"
                          value={appName}
                          inputRef={appNameInput}
                          onChange={(e) => setAppName(e.target.value)}
                          onBlur={async () => {
                            await handleSaveSetting("appName", appName);
                            colorMode.setAppName(appName || "Onticket");
                          }}
                          InputLabelProps={{ shrink: true }}
                        />
                      </FormControl>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              <Grid item xs={12}>
                <Paper className={classes.sectionPaper} elevation={0}>
                  <div className={classes.sectionHeader}>
                    <Typography variant="h6" className={classes.sectionTitle}>
                      Logotipos
                    </Typography>
                    <Typography className={classes.sectionDescription}>
                      Envie versões para fundo claro, escuro e o favicon.
                    </Typography>
                  </div>
                  <Divider />
                  <Grid
                    container
                    spacing={2}
                    className={classes.controlSpacing}
                  >
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="logo-light-upload-field"
                          label="Logotipo claro"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.appLogoLight || ""}
                          disabled={uploading.Light}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            endAdornment: (
                              <>
                                {settingsLoaded.appLogoLight && (
                                  <Tooltip title="Remover">
                                    <span>
                                      <IconButton
                                        size="small"
                                        color="default"
                                        onClick={() => {
                                          handleSaveSetting("appLogoLight", "");
                                          colorMode.setAppLogoLight(
                                            `${defaultLogoLight}?v=${Date.now()}`
                                          );
                                          setLogoVersion((prev) => ({
                                            ...prev,
                                            Light: Date.now(),
                                          }));
                                        }}
                                        aria-label="Remover logotipo claro"
                                      >
                                        <Trash2 size={18} />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                )}
                                <input
                                  type="file"
                                  id="upload-logo-light-button"
                                  ref={logoLightInput}
                                  className={classes.uploadInput}
                                  onChange={(e) => uploadLogo(e, "Light")}
                                />
                              </>
                            ),
                          }}
                        />
                        <div
                          className={`${classes.dropArea} ${
                            dragging.Light ? classes.dropAreaActive : ""
                          }`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!dragging.Light)
                              setDragging((p) => ({ ...p, Light: true }));
                          }}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragging((p) => ({ ...p, Light: true }));
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragging((p) => ({ ...p, Light: false }));
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const file =
                              e.dataTransfer.files && e.dataTransfer.files[0];
                            if (file) {
                              const fakeEvent = { target: { files: [file] } };
                              uploadLogo(fakeEvent, "Light");
                            }
                            setDragging((p) => ({ ...p, Light: false }));
                          }}
                          onClick={() =>
                            logoLightInput.current &&
                            logoLightInput.current.click()
                          }
                        >
                          {dragging.Light
                            ? "Solte para enviar"
                            : "Arraste e solte o arquivo aqui ou clique para selecionar"}
                        </div>
                        <FormHelperText>
                          PNG/SVG recomendado. Altura ~72px.
                        </FormHelperText>
                        {uploading.Light && (
                          <LinearProgress
                            variant="determinate"
                            value={uploadProgress.Light}
                            className={classes.controlSpacing}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="logo-dark-upload-field"
                          label="Logotipo escuro"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.appLogoDark || ""}
                          disabled={uploading.Dark}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            endAdornment: (
                              <>
                                {settingsLoaded.appLogoDark && (
                                  <Tooltip title="Remover">
                                    <span>
                                      <IconButton
                                        size="small"
                                        color="default"
                                        onClick={() => {
                                          handleSaveSetting("appLogoDark", "");
                                          colorMode.setAppLogoDark(
                                            `${defaultLogoDark}?v=${Date.now()}`
                                          );
                                          setLogoVersion((prev) => ({
                                            ...prev,
                                            Dark: Date.now(),
                                          }));
                                        }}
                                        aria-label="Remover logotipo escuro"
                                      >
                                        <Trash2 size={18} />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                )}
                                <input
                                  type="file"
                                  id="upload-logo-dark-button"
                                  ref={logoDarkInput}
                                  className={classes.uploadInput}
                                  onChange={(e) => uploadLogo(e, "Dark")}
                                />
                              </>
                            ),
                          }}
                        />
                        <div
                          className={`${classes.dropArea} ${
                            dragging.Dark ? classes.dropAreaActive : ""
                          }`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!dragging.Dark)
                              setDragging((p) => ({ ...p, Dark: true }));
                          }}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragging((p) => ({ ...p, Dark: true }));
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragging((p) => ({ ...p, Dark: false }));
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const file =
                              e.dataTransfer.files && e.dataTransfer.files[0];
                            if (file) {
                              const fakeEvent = { target: { files: [file] } };
                              uploadLogo(fakeEvent, "Dark");
                            }
                            setDragging((p) => ({ ...p, Dark: false }));
                          }}
                          onClick={() =>
                            logoDarkInput.current &&
                            logoDarkInput.current.click()
                          }
                        >
                          {dragging.Dark
                            ? "Solte para enviar"
                            : "Arraste e solte o arquivo aqui ou clique para selecionar"}
                        </div>
                        <FormHelperText>
                          PNG/SVG recomendado. Altura ~72px.
                        </FormHelperText>
                        {uploading.Dark && (
                          <LinearProgress
                            variant="determinate"
                            value={uploadProgress.Dark}
                            className={classes.controlSpacing}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="logo-favicon-upload-field"
                          label="Favicon"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.appLogoFavicon || ""}
                          disabled={uploading.Favicon}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            endAdornment: (
                              <>
                                {settingsLoaded.appLogoFavicon && (
                                  <Tooltip title="Remover">
                                    <span>
                                      <IconButton
                                        size="small"
                                        color="default"
                                        onClick={() => {
                                          handleSaveSetting(
                                            "appLogoFavicon",
                                            ""
                                          );
                                          const defFav = `${defaultLogoFavicon}?v=${Date.now()}`;
                                          colorMode.setAppLogoFavicon(defFav);
                                          updateFaviconHref(defFav);
                                          setLogoVersion((prev) => ({
                                            ...prev,
                                            Favicon: Date.now(),
                                          }));
                                        }}
                                        aria-label="Remover favicon"
                                      >
                                        <Trash2 size={18} />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                )}
                                <input
                                  type="file"
                                  id="upload-logo-favicon-button"
                                  ref={logoFaviconInput}
                                  className={classes.uploadInput}
                                  onChange={(e) => uploadLogo(e, "Favicon")}
                                />
                              </>
                            ),
                          }}
                        />
                        <div
                          className={`${classes.dropArea} ${
                            dragging.Favicon ? classes.dropAreaActive : ""
                          }`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!dragging.Favicon)
                              setDragging((p) => ({ ...p, Favicon: true }));
                          }}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragging((p) => ({ ...p, Favicon: true }));
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragging((p) => ({ ...p, Favicon: false }));
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const file =
                              e.dataTransfer.files && e.dataTransfer.files[0];
                            if (file) {
                              const fakeEvent = { target: { files: [file] } };
                              uploadLogo(fakeEvent, "Favicon");
                            }
                            setDragging((p) => ({ ...p, Favicon: false }));
                          }}
                          onClick={() =>
                            logoFaviconInput.current &&
                            logoFaviconInput.current.click()
                          }
                        >
                          {dragging.Favicon
                            ? "Solte para enviar"
                            : "Arraste e solte o arquivo aqui ou clique para selecionar"}
                        </div>
                        <FormHelperText>
                          ICO/PNG 32x32 recomendado.
                        </FormHelperText>
                        {uploading.Favicon && (
                          <LinearProgress
                            variant="determinate"
                            value={uploadProgress.Favicon}
                            className={classes.controlSpacing}
                          />
                        )}
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} sm={6} md={4}>
                      <div className={classes.appLogoLightPreviewDiv}>
                        <img
                          className={classes.appLogoLightPreviewImg}
                          src={
                            settingsLoaded.appLogoLight
                              ? `${getBackendUrl()}/public/${
                                  settingsLoaded.appLogoLight
                                }?v=${logoVersion.Light}`
                              : `${defaultLogoLight}?v=${logoVersion.Light}`
                          }
                          alt="light-logo-preview"
                        />
                      </div>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <div className={classes.appLogoDarkPreviewDiv}>
                        <img
                          className={classes.appLogoDarkPreviewImg}
                          src={
                            settingsLoaded.appLogoDark
                              ? `${getBackendUrl()}/public/${
                                  settingsLoaded.appLogoDark
                                }?v=${logoVersion.Dark}`
                              : `${defaultLogoDark}?v=${logoVersion.Dark}`
                          }
                          alt="dark-logo-preview"
                        />
                      </div>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <div className={classes.appLogoFaviconPreviewDiv}>
                        <img
                          className={classes.appLogoFaviconPreviewImg}
                          src={
                            settingsLoaded.appLogoFavicon
                              ? `${getBackendUrl()}/public/${
                                  settingsLoaded.appLogoFavicon
                                }?v=${logoVersion.Favicon}`
                              : `${defaultLogoFavicon}?v=${logoVersion.Favicon}`
                          }
                          alt="favicon-preview"
                        />
                      </div>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Seção Landing Page */}
              <Grid item xs={12}>
                <Paper className={classes.sectionPaper} elevation={0}>
                  <div className={classes.sectionHeader}>
                    <Typography variant="h6" className={classes.sectionTitle}>
                      Landing Page
                    </Typography>
                    <Typography className={classes.sectionDescription}>
                      Configure textos, imagens e seções da página inicial.
                    </Typography>
                  </div>
                  <Divider />
                  <Grid
                    container
                    spacing={2}
                    className={classes.controlSpacing}
                  >
                    {/* Textos da Landing */}
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" style={{ marginBottom: 16, fontWeight: 600 }}>
                        Textos
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Título Principal"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingHeroTitle || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingHeroTitle: value }));
                          clearTimeout(saveTimersRef.current.landingHeroTitle);
                          saveTimersRef.current.landingHeroTitle = setTimeout(() => {
                            handleSaveSetting("landingHeroTitle", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Subtítulo"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingHeroSubtitle || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingHeroSubtitle: value }));
                          clearTimeout(saveTimersRef.current.landingHeroSubtitle);
                          saveTimersRef.current.landingHeroSubtitle = setTimeout(() => {
                            handleSaveSetting("landingHeroSubtitle", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        label="Descrição"
                        variant="outlined"
                        size="small"
                        fullWidth
                        multiline
                        rows={3}
                        value={settingsLoaded.landingHeroDescription || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingHeroDescription: value }));
                          clearTimeout(saveTimersRef.current.landingHeroDescription);
                          saveTimersRef.current.landingHeroDescription = setTimeout(() => {
                            handleSaveSetting("landingHeroDescription", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Texto do Botão CTA"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingCtaText || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingCtaText: value }));
                          clearTimeout(saveTimersRef.current.landingCtaText);
                          saveTimersRef.current.landingCtaText = setTimeout(() => {
                            handleSaveSetting("landingCtaText", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Título Seção Features"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingFeaturesTitle || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingFeaturesTitle: value }));
                          clearTimeout(saveTimersRef.current.landingFeaturesTitle);
                          saveTimersRef.current.landingFeaturesTitle = setTimeout(() => {
                            handleSaveSetting("landingFeaturesTitle", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Título Seção Planos"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingPlansTitle || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingPlansTitle: value }));
                          clearTimeout(saveTimersRef.current.landingPlansTitle);
                          saveTimersRef.current.landingPlansTitle = setTimeout(() => {
                            handleSaveSetting("landingPlansTitle", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Subtítulo Seção Planos"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingPlansSubtitle || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingPlansSubtitle: value }));
                          clearTimeout(saveTimersRef.current.landingPlansSubtitle);
                          saveTimersRef.current.landingPlansSubtitle = setTimeout(() => {
                            handleSaveSetting("landingPlansSubtitle", value);
                          }, 1000);
                        }}
                      />
                    </Grid>

                    {/* Imagens da Landing */}
                    <Grid item xs={12}>
                      <Divider style={{ margin: "24px 0" }} />
                      <Typography variant="subtitle2" style={{ marginBottom: 16, fontWeight: 600 }}>
                        Imagens
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          label="Imagem Hero (Fundo)"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingHeroImage || ""}
                          InputProps={{
                            readOnly: true,
                            endAdornment: (
                              <>
                                  <input
                                  type="file"
                                  id="upload-landing-hero"
                                  className={classes.uploadInput}
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      uploadLandingImage(e, "Hero");
                                    }
                                  }}
                                />
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const input = document.getElementById("upload-landing-hero");
                                    if (input) input.click();
                                  }}
                                >
                                  <Pipette size={18} />
                                </IconButton>
                              </>
                            ),
                          }}
                        />
                        {settingsLoaded.landingHeroImage && (
                          <Box style={{ marginTop: 8, textAlign: 'center' }}>
                            <img
                              src={`${getBackendUrl()}/public/${settingsLoaded.landingHeroImage}`}
                              alt="Preview Hero"
                              style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          </Box>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          label="Imagem Feature 1"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingFeatureImage1 || ""}
                          InputProps={{
                            readOnly: true,
                            endAdornment: (
                              <>
                                <input
                                  type="file"
                                  id="upload-landing-feature1"
                                  className={classes.uploadInput}
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      uploadLandingImage(e, "Feature1");
                                    }
                                  }}
                                />
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const input = document.getElementById("upload-landing-feature1");
                                    if (input) input.click();
                                  }}
                                >
                                  <Pipette size={18} />
                                </IconButton>
                              </>
                            ),
                          }}
                        />
                        {settingsLoaded.landingFeatureImage1 && (
                          <Box style={{ marginTop: 8, textAlign: 'center' }}>
                            <img
                              src={`${getBackendUrl()}/public/${settingsLoaded.landingFeatureImage1}`}
                              alt="Preview Feature 1"
                              style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          </Box>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          label="Imagem Feature 2"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingFeatureImage2 || ""}
                          InputProps={{
                            readOnly: true,
                            endAdornment: (
                              <>
                                <input
                                  type="file"
                                  id="upload-landing-feature2"
                                  className={classes.uploadInput}
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      uploadLandingImage(e, "Feature2");
                                    }
                                  }}
                                />
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const input = document.getElementById("upload-landing-feature2");
                                    if (input) input.click();
                                  }}
                                >
                                  <Pipette size={18} />
                                </IconButton>
                              </>
                            ),
                          }}
                        />
                        {settingsLoaded.landingFeatureImage2 && (
                          <Box style={{ marginTop: 8, textAlign: 'center' }}>
                            <img
                              src={`${getBackendUrl()}/public/${settingsLoaded.landingFeatureImage2}`}
                              alt="Preview Feature 2"
                              style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          </Box>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          label="Imagem Feature 3"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingFeatureImage3 || ""}
                          InputProps={{
                            readOnly: true,
                            endAdornment: (
                              <>
                                <input
                                  type="file"
                                  id="upload-landing-feature3"
                                  className={classes.uploadInput}
                                  accept="image/*"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      uploadLandingImage(e, "Feature3");
                                    }
                                  }}
                                />
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const input = document.getElementById("upload-landing-feature3");
                                    if (input) input.click();
                                  }}
                                >
                                  <Pipette size={18} />
                                </IconButton>
                              </>
                            ),
                          }}
                        />
                        {settingsLoaded.landingFeatureImage3 && (
                          <Box style={{ marginTop: 8, textAlign: 'center' }}>
                            <img
                              src={`${getBackendUrl()}/public/${settingsLoaded.landingFeatureImage3}`}
                              alt="Preview Feature 3"
                              style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          </Box>
                        )}
                      </FormControl>
                    </Grid>

                    {/* Configurações de Exibição */}
                    <Grid item xs={12}>
                      <Divider style={{ margin: "24px 0" }} />
                      <Typography variant="subtitle2" style={{ marginBottom: 16, fontWeight: 600 }}>
                        Exibição
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={settingsLoaded.landingShowPlans === "true" || settingsLoaded.landingShowPlans === true}
                            onChange={(e) => {
                              const value = e.target.checked ? "true" : "false";
                              setSettingsLoaded(prev => ({ ...prev, landingShowPlans: value }));
                              handleSaveSetting("landingShowPlans", value);
                            }}
                          />
                        }
                        label="Mostrar Seção de Planos"
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={settingsLoaded.landingShowFeatures === "true" || settingsLoaded.landingShowFeatures === true}
                            onChange={(e) => {
                              const value = e.target.checked ? "true" : "false";
                              setSettingsLoaded(prev => ({ ...prev, landingShowFeatures: value }));
                              handleSaveSetting("landingShowFeatures", value);
                            }}
                          />
                        }
                        label="Mostrar Seção de Features"
                      />
                    </Grid>

                    {/* Configurações do Footer */}
                    <Grid item xs={12}>
                      <Divider style={{ margin: "24px 0" }} />
                      <Typography variant="subtitle2" style={{ marginBottom: 16, fontWeight: 600 }}>
                        Rodapé (Footer)
                      </Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        label="Descrição do Footer"
                        variant="outlined"
                        size="small"
                        fullWidth
                        multiline
                        rows={3}
                        value={settingsLoaded.landingFooterDescription || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingFooterDescription: value }));
                          clearTimeout(saveTimersRef.current.landingFooterDescription);
                          saveTimersRef.current.landingFooterDescription = setTimeout(() => {
                            handleSaveSetting("landingFooterDescription", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Texto de Copyright"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={settingsLoaded.landingFooterCopyright || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingFooterCopyright: value }));
                          clearTimeout(saveTimersRef.current.landingFooterCopyright);
                          saveTimersRef.current.landingFooterCopyright = setTimeout(() => {
                            handleSaveSetting("landingFooterCopyright", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Ícone do Footer (emoji ou texto)"
                        variant="outlined"
                        size="small"
                        fullWidth
                        placeholder="💬"
                        helperText="Digite um emoji ou texto para o ícone do footer"
                        value={settingsLoaded.landingFooterIcon || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSettingsLoaded(prev => ({ ...prev, landingFooterIcon: value }));
                          clearTimeout(saveTimersRef.current.landingFooterIcon);
                          saveTimersRef.current.landingFooterIcon = setTimeout(() => {
                            handleSaveSetting("landingFooterIcon", value);
                          }, 1000);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={settingsLoaded.landingFooterShow === "true" || settingsLoaded.landingFooterShow === true}
                            onChange={(e) => {
                              const value = e.target.checked ? "true" : "false";
                              setSettingsLoaded(prev => ({ ...prev, landingFooterShow: value }));
                              handleSaveSetting("landingFooterShow", value);
                            }}
                          />
                        }
                        label="Mostrar Footer"
                      />
                    </Grid>

                    {/* Configurações de Cores */}
                    <Grid item xs={12}>
                      <Divider style={{ margin: "24px 0" }} />
                      <Box display="flex" justifyContent="space-between" alignItems="center" style={{ marginBottom: 16 }}>
                        <Typography variant="subtitle2" style={{ fontWeight: 600 }}>
                          Cores da Landing Page
                        </Typography>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<RotateCcw size={18} />}
                          onClick={handleRestoreDefaultColors}
                          style={{ textTransform: "none" }}
                        >
                          Restaurar Cores Padrão
                        </Button>
                      </Box>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="landing-color-background-field"
                          label="Cor de Fundo"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingColorBackground || "#0f172a"}
                          onClick={() => setPrimaryColorLightModalOpen(true)}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor: settingsLoaded.landingColorBackground || "#0f172a",
                                  }}
                                  className={classes.colorAdorment}
                                  onClick={(e) => setAnchorLight(e.currentTarget)}
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() => {
                                      setLandingColorBackgroundModalOpen(true);
                                    }}
                                    aria-label="Escolher cor de fundo"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting("landingColorBackground", "#0f172a")
                                    }
                                    aria-label="Restaurar cor de fundo"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSettingsLoaded(prev => ({ ...prev, landingColorBackground: value }));
                            clearTimeout(saveTimersRef.current.landingColorBackground);
                            saveTimersRef.current.landingColorBackground = setTimeout(() => {
                              handleSaveSetting("landingColorBackground", value);
                            }, 1000);
                          }}
                        />
                        {landingColorBackgroundModalOpen && (
                          <ColorBoxModal
                            open={landingColorBackgroundModalOpen}
                            handleClose={() =>
                              setLandingColorBackgroundModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "landingColorBackground",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.landingColorBackground || "#0f172a"}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="landing-color-primary-field"
                          label="Cor Primária (Destaque)"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingColorPrimary || "#10b981"}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor: settingsLoaded.landingColorPrimary || "#10b981",
                                  }}
                                  className={classes.colorAdorment}
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() => {
                                      setLandingColorPrimaryModalOpen(true);
                                    }}
                                    aria-label="Escolher cor primária"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting("landingColorPrimary", "#10b981")
                                    }
                                    aria-label="Restaurar cor primária"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSettingsLoaded(prev => ({ ...prev, landingColorPrimary: value }));
                            clearTimeout(saveTimersRef.current.landingColorPrimary);
                            saveTimersRef.current.landingColorPrimary = setTimeout(() => {
                              handleSaveSetting("landingColorPrimary", value);
                            }, 1000);
                          }}
                        />
                        {landingColorPrimaryModalOpen && (
                          <ColorBoxModal
                            open={landingColorPrimaryModalOpen}
                            handleClose={() =>
                              setLandingColorPrimaryModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "landingColorPrimary",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.landingColorPrimary || "#10b981"}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="landing-color-text-primary-field"
                          label="Cor de Texto Principal"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingColorTextPrimary || "#ffffff"}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor: settingsLoaded.landingColorTextPrimary || "#ffffff",
                                  }}
                                  className={classes.colorAdorment}
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() => setLandingColorTextPrimaryModalOpen(true)}
                                    aria-label="Escolher cor de texto principal"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting("landingColorTextPrimary", "#ffffff")
                                    }
                                    aria-label="Restaurar cor de texto principal"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSettingsLoaded(prev => ({ ...prev, landingColorTextPrimary: value }));
                            clearTimeout(saveTimersRef.current.landingColorTextPrimary);
                            saveTimersRef.current.landingColorTextPrimary = setTimeout(() => {
                              handleSaveSetting("landingColorTextPrimary", value);
                            }, 1000);
                          }}
                        />
                        {landingColorTextPrimaryModalOpen && (
                          <ColorBoxModal
                            open={landingColorTextPrimaryModalOpen}
                            handleClose={() =>
                              setLandingColorTextPrimaryModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "landingColorTextPrimary",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.landingColorTextPrimary || "#ffffff"}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="landing-color-text-secondary-field"
                          label="Cor de Texto Secundário"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingColorTextSecondary || "#94a3b8"}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor: settingsLoaded.landingColorTextSecondary || "#94a3b8",
                                  }}
                                  className={classes.colorAdorment}
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() => setLandingColorTextSecondaryModalOpen(true)}
                                    aria-label="Escolher cor de texto secundário"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting("landingColorTextSecondary", "#94a3b8")
                                    }
                                    aria-label="Restaurar cor de texto secundário"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSettingsLoaded(prev => ({ ...prev, landingColorTextSecondary: value }));
                            clearTimeout(saveTimersRef.current.landingColorTextSecondary);
                            saveTimersRef.current.landingColorTextSecondary = setTimeout(() => {
                              handleSaveSetting("landingColorTextSecondary", value);
                            }, 1000);
                          }}
                        />
                        {landingColorTextSecondaryModalOpen && (
                          <ColorBoxModal
                            open={landingColorTextSecondaryModalOpen}
                            handleClose={() =>
                              setLandingColorTextSecondaryModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "landingColorTextSecondary",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.landingColorTextSecondary || "#94a3b8"}
                          />
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <FormControl className={classes.selectContainer}>
                        <TextField
                          id="landing-color-border-field"
                          label="Cor de Borda"
                          variant="outlined"
                          size="small"
                          value={settingsLoaded.landingColorBorder || "#1e293b"}
                          InputLabelProps={{ shrink: true }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <div
                                  style={{
                                    backgroundColor: settingsLoaded.landingColorBorder || "#1e293b",
                                  }}
                                  className={classes.colorAdorment}
                                />
                              </InputAdornment>
                            ),
                            endAdornment: (
                              <>
                                <Tooltip title="Escolher cor">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() => setLandingColorBorderModalOpen(true)}
                                    aria-label="Escolher cor de borda"
                                  >
                                    <Pipette size={18} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Restaurar padrão">
                                  <IconButton
                                    size="small"
                                    color="default"
                                    onClick={() =>
                                      handleSaveSetting("landingColorBorder", "#1e293b")
                                    }
                                    aria-label="Restaurar cor de borda"
                                  >
                                    <RotateCcw size={18} />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ),
                          }}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSettingsLoaded(prev => ({ ...prev, landingColorBorder: value }));
                            clearTimeout(saveTimersRef.current.landingColorBorder);
                            saveTimersRef.current.landingColorBorder = setTimeout(() => {
                              handleSaveSetting("landingColorBorder", value);
                            }, 1000);
                          }}
                        />
                        {landingColorBorderModalOpen && (
                          <ColorBoxModal
                            open={landingColorBorderModalOpen}
                            handleClose={() =>
                              setLandingColorBorderModalOpen(false)
                            }
                            commitOnOk
                            onChange={(color) => {
                              try {
                                const colorValue = color?.hex?.startsWith("#")
                                  ? color.hex
                                  : `#${color.hex}`;
                                handleSaveSetting(
                                  "landingColorBorder",
                                  colorValue
                                );
                              } catch (error) {
                                toast.error("Erro ao alterar cor");
                              }
                            }}
                            currentColor={settingsLoaded.landingColorBorder || "#1e293b"}
                          />
                        )}
                      </FormControl>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            </>
          )}
        />
      </Grid>
    </>
  );
}
