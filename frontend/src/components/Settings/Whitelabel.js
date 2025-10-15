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
import { IconButton, InputAdornment } from "@material-ui/core";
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

  const { update } = useSettings();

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

  useEffect(() => {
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

      setAppName(appNameValue || "");
      setSettingsLoaded({
        primaryColorLight,
        primaryColorDark,
        appLogoLight,
        appLogoDark,
        appLogoFavicon,
        appName: appNameValue,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  async function handleSaveSetting(key, value) {
    try {
      await update({ key, value });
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

      toast.success("Operação atualizada com sucesso.");
    } catch (error) {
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
            </>
          )}
        />
      </Grid>
    </>
  );
}
