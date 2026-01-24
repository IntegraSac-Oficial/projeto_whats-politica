import React, {
  useState,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { useToast } from "../../hooks/useToast";
import { format, parseISO } from "date-fns";

import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import PopupState, { bindTrigger, bindMenu } from "material-ui-popup-state";
import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import {
  Button,
  IconButton,
  Typography,
  CircularProgress,
  Box,
  Paper,
  Tooltip,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  FormHelperText,
} from "@material-ui/core";
import {
  Edit,
  SignalCellularConnectedNoInternet2Bar,
  SignalCellularConnectedNoInternet0Bar,
  SignalCellular4Bar,
  CropFree,
  DeleteOutline,
  Facebook,
  Instagram,
  WhatsApp,
  Language,
} from "@material-ui/icons";
import StopIcon from "@material-ui/icons/Stop";
import AutorenewIcon from "@material-ui/icons/Autorenew";
import PauseIcon from "@material-ui/icons/Pause";
import PlayArrowIcon from "@material-ui/icons/PlayArrow";

import FacebookLogin from "../../components/FacebookLoginWrapper";
import {
  getNumberSupport,
  getFacebookAppId,
  getRequireBusinessManagement,
} from "../../config";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";

import api from "../../services/api";
import WhatsAppModal from "../../components/WhatsAppModal";
import WebsiteModal from "../../components/WebsiteModal";
import ConfirmationModal from "../../components/ConfirmationModal";
import QrcodeModal from "../../components/QrcodeModal";
import { i18n } from "../../translate/i18n";
import { WhatsAppsContext } from "../../context/WhatsApp/WhatsAppsContext";
import toastError from "../../errors/toastError";
import formatSerializedId from "../../utils/formatSerializedId";
import { AuthContext } from "../../context/Auth/AuthContext";
import usePlans from "../../hooks/usePlans";
import ForbiddenPage from "../../components/ForbiddenPage";
import { Can } from "../../components/Can";

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    padding: theme.spacing(1),
    overflowY: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
  },
  button: {
    borderRadius: "10px",
  },
  titleContainer: {
    margin: theme.spacing(0),
  },
  tooltip: {
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.primary.main,
    fontSize: theme.typography.pxToRem(14),
    border: `1px solid ${theme.palette.divider}`,
    maxWidth: 300,
    padding: theme.spacing(0.75),
    borderRadius: theme.borderRadius.small,
    boxShadow: theme.palette.shadow.light,
  },
  tooltipPopper: {
    textAlign: "center",
  },
  tooltipTitle: {
    fontWeight: 600,
    fontSize: theme.typography.pxToRem(13),
    marginBottom: theme.spacing(0.25),
    color: theme.palette.primary.main,
  },
  tooltipContent: {
    fontSize: theme.typography.pxToRem(12),
    color: theme.palette.text.secondary,
  },
  buttonProgress: {
    color: green[500],
  },
  connectionCard: {
    position: "relative",
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.palette.background.dark,
    boxShadow: theme.palette.shadow.light,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    height: 160,
  },
  cardHeader: {
    padding: theme.spacing(1, 1.5),
    backgroundColor: theme.palette.background.contrast,
    borderBottom: `1px solid ${theme.palette.divider}`,
    display: "flex",
    alignItems: "center",
    minHeight: 52,
    gap: theme.spacing(1.5),
  },
  cardContent: {
    padding: theme.spacing(0.5),
    flex: 1,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    height: 130,
  },
  statusHeader: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(0.5),
    padding: theme.spacing(0, 0.5),
  },
  statusActions: {
    display: "flex",
    alignItems: "center",
  },
  channelAvatar: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.palette.background.default,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerContent: {
    flex: 1,
    minWidth: 0,
  },
  connectionName: {
    fontSize: "0.9rem",
    fontWeight: 500,
    margin: 0,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  connectionNumber: {
    fontSize: "0.75rem",
    marginTop: theme.spacing(0),
    color: theme.palette.text.secondary,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  providerText: {
    fontSize: "0.65rem",
    fontWeight: 600,
    marginTop: theme.spacing(0.25),
    marginBottom: theme.spacing(0.25),
    textTransform: "uppercase",
    letterSpacing: "0.8px",
  },
  statusBadge: {
    display: "flex",
    alignItems: "center",
    fontSize: "0.75rem",
    padding: theme.spacing(0.25, 0.5),
    borderRadius: theme.borderRadius.medium,
    fontWeight: 500,
    width: "fit-content",
  },
  statusIcon: {
    width: 12,
    height: 12,
    marginRight: theme.spacing(0.5),
    marginBottom: theme.spacing(0.25),
  },
  lastUpdate: {
    display: "flex",
    alignItems: "center",
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    margin: theme.spacing(0.5, 0),
    justifyContent: "center",
  },
  updateLabel: {
    marginRight: theme.spacing(0.5),
  },
  actionButtons: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    gap: theme.spacing(0.5),
    width: "100%",
    marginTop: theme.spacing(0.5),
    padding: theme.spacing(0, 0.5),
  },
  actionButton: {
    fontSize: "0.7rem",
    margin: theme.spacing(0, 0.5),
    padding: theme.spacing(0.25, 0.5),
    borderRadius: theme.spacing(0.75),
    textTransform: "none",
    minHeight: "24px",
    flex: 1,
  },
  iconButton: {
    padding: theme.spacing(0.5),
  },
  defaultBadge: {
    position: "absolute",
    top: theme.spacing(0.5),
    right: theme.spacing(0.5),
    backgroundColor: green[500],
    color: "white",
    fontSize: "0.65rem",
    padding: theme.spacing(0.25, 0.5),
    borderRadius: theme.borderRadius.small,
    zIndex: 1,
  },
  divider: {
    margin: theme.spacing(0.5, 0),
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
    gap: theme.spacing(1.5),
    padding: theme.spacing(1.5),
    [theme.breakpoints.down("sm")]: {
      gridTemplateColumns: "1fr",
    },
  },
  loadingCard: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "0.75rem",
    padding: theme.spacing(0.5, 1),
    borderRadius: "10px",
  },
  progressBar: {
    height: 10,
    borderRadius: 20,
    backgroundColor: theme.palette.background.default,
    "& .MuiLinearProgress-bar": {
      borderRadius: 20,
    },
  },
  importContainer: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    padding: theme.spacing(1),
    overflow: "hidden",
    position: "relative",
  },
  importStatusText: {
    fontSize: "0.8rem",
    textAlign: "center",
    fontWeight: 500,
  },
  importProgressInfo: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  preparingAnimation: {
    marginBottom: theme.spacing(1),
  },
  progressWrapper: {
    width: "100%",
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
  },
  stopImportButton: {
    marginTop: theme.spacing(1),
    backgroundColor: theme.palette.error.main,
    color: theme.palette.error.contrastText,
    "&:hover": {
      backgroundColor: theme.palette.error.dark,
    },
    fontSize: "0.7rem",
    padding: theme.spacing(0.5, 1),
    borderRadius: theme.spacing(0.75),
    textTransform: "none",
  },
  stopImportIconButton: {
    position: "absolute",
    top: theme.spacing(0.2),
    right: theme.spacing(0.2),
    padding: theme.spacing(0.5),
    borderColor: theme.palette.error.main,
    color: theme.palette.error.main,
    width: 20,
    height: 20,
    minHeight: "auto",
  },
}));

const CustomToolTip = ({ title, content, children }) => {
  const classes = useStyles();

  return (
    <Tooltip
      arrow
      classes={{
        tooltip: classes.tooltip,
        popper: classes.tooltipPopper,
        arrow: classes.tooltipArrow,
      }}
      title={
        <React.Fragment>
          <Typography
            gutterBottom
            color="inherit"
            className={classes.tooltipTitle}
          >
            {title}
          </Typography>
          {content && (
            <Typography className={classes.tooltipContent}>
              {content}
            </Typography>
          )}
        </React.Fragment>
      }
    >
      {children}
    </Tooltip>
  );
};

const IconChannel = (channel) => {
  switch (channel) {
    case "facebook":
      return <Facebook style={{ color: "#3b5998" }} />;
    case "instagram":
      return <Instagram style={{ color: "#e1306c" }} />;
    case "whatsapp":
      return <WhatsApp style={{ color: "#25d366" }} />;
    case "website":
      return <Language style={{ color: "#1976d2" }} />;
    default:
      return "error";
  }
};

const getProviderDisplay = (provider) => {
  if (!provider) return null;
  
  switch (provider.toLowerCase()) {
    case "whatsmeow":
      return {
        name: "WhatsMeow",
        color: "#00ADD8" // Azul do Go
      };
    case "baileys":
      return {
        name: "Whaileys",
        color: "#83CD29" // Verde do Node.js
      };
    default:
      return null;
  }
};

const Connections = () => {
  const classes = useStyles();
  const toast = useToast();

  const { whatsApps, loading, setWhatsApps } = useContext(WhatsAppsContext);
  const [localWhatsApps, setLocalWhatsApps] = useState([]);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [websiteModalOpen, setWebsiteModalOpen] = useState(false);
  const [statusImport, setStatusImport] = useState([]);
  const [preparationProgress, setPreparationProgress] = useState({});
  const [forceImportLoading, setForceImportLoading] = useState({});
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedWhatsApp, setSelectedWhatsApp] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const confirmationModalInitialState = {
    action: "",
    title: "",
    message: "",
    whatsAppId: "",
    open: false,
    connection: null,
    transferWhatsappId: "",
  };
  const [confirmModalInfo, setConfirmModalInfo] = useState(
    confirmationModalInitialState
  );
  const [planConfig, setPlanConfig] = useState(false);

  const { user, socket } = useContext(AuthContext);

  const companyId = user.companyId;

  const { getPlanCompany } = usePlans();

  const requireBusinessManagement =
    getRequireBusinessManagement()?.toUpperCase() === "TRUE";

  const facebookScopePermissions = requireBusinessManagement
    ? "public_profile,pages_messaging,pages_show_list,pages_manage_metadata,pages_read_engagement,business_management"
    : "public_profile,pages_messaging,pages_show_list,pages_manage_metadata,pages_read_engagement";

  const instagramScopePermissions = requireBusinessManagement
    ? "public_profile,instagram_basic,instagram_manage_messages,pages_messaging,pages_show_list,pages_manage_metadata,pages_read_engagement,business_management"
    : "public_profile,instagram_basic,instagram_manage_messages,pages_messaging,pages_show_list,pages_manage_metadata,pages_read_engagement";

  const updateWhatsApps = useCallback(
    (updater) => {
      if (typeof setWhatsApps === "function") {
        setWhatsApps(updater);
      } else {
        if (typeof updater === "function") {
          setLocalWhatsApps(updater(localWhatsApps));
        } else {
          setLocalWhatsApps(updater);
        }
      }
    },
    [setWhatsApps, localWhatsApps]
  );

  // Processar callback OAuth Meta
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const metaStatus = urlParams.get('meta');
    
    if (metaStatus === 'connected') {
      toast.success('Meta API conectada com sucesso!');
      // Limpar URL
      window.history.replaceState({}, document.title, window.location.pathname);
      // Recarregar conexões
      const fetchWhatsApps = async () => {
        try {
          const { data } = await api.get("/whatsapp");
          updateWhatsApps(data);
        } catch (err) {
          console.error("Erro ao recarregar conexões:", err);
        }
      };
      fetchWhatsApps();
    } else if (metaStatus === 'error') {
      const error = urlParams.get('error');
      toast.error(`Erro ao conectar Meta API: ${error || 'Erro desconhecido'}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setLocalWhatsApps(whatsApps);
  }, [whatsApps]);

  const whatsAppsToUse =
    typeof setWhatsApps === "function" ? whatsApps : localWhatsApps;

  const transferOptions = useMemo(() => {
    if (confirmModalInfo.action !== "delete" || !confirmModalInfo.connection) {
      return [];
    }

    const isMetaChannel =
      confirmModalInfo.connection.channel === "facebook" ||
      confirmModalInfo.connection.channel === "instagram";

    return whatsAppsToUse.filter(
      (item) =>
        item.id !== confirmModalInfo.connection.id &&
        item.companyId === confirmModalInfo.connection.companyId &&
        item.channel === confirmModalInfo.connection.channel &&
        (!isMetaChannel ||
          item.facebookUserToken !==
            confirmModalInfo.connection.facebookUserToken)
    );
  }, [confirmModalInfo.action, confirmModalInfo.connection, whatsAppsToUse]);

  useEffect(() => {
    async function fetchData() {
      const planConfigs = await getPlanCompany(undefined, companyId);
      setPlanConfig(planConfigs);
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (
      confirmModalInfo.action === "delete" &&
      confirmModalInfo.connection &&
      transferOptions.length === 1 &&
      !confirmModalInfo.transferWhatsappId
    ) {
      setConfirmModalInfo((prev) => ({
        ...prev,
        transferWhatsappId: transferOptions[0].id,
      }));
    }
  }, [
    confirmModalInfo.action,
    confirmModalInfo.connection,
    confirmModalInfo.transferWhatsappId,
    setConfirmModalInfo,
    transferOptions,
  ]);

  useEffect(() => {
    const handleImportMessages = (data) => {
      if (data.action === "refresh") {
        setStatusImport({});
        setPreparationProgress((prev) => {
          const newProgress = { ...prev };
          if (data.whatsappId) {
            delete newProgress[data.whatsappId];
          }
          return newProgress;
        });

        if (data.whatsappId) {
          updateWhatsApps((prevWhatsApps) =>
            prevWhatsApps.map((wa) =>
              wa.id === data.whatsappId
                ? {
                    ...wa,
                    statusImportMessages: null,
                    _lastImportingTime: null,
                    _lastPreparingTime: null,
                  }
                : wa
            )
          );
        } else {
          const fetchWhatsApps = async () => {
            try {
              const { data } = await api.get("/whatsapp");
              updateWhatsApps(data);
            } catch (err) {
              toastError(err);
            }
          };
          fetchWhatsApps();
        }
      }
      if (data.action === "update") {
        const whatsappId = data.whatsappId || data.status?.whatsappId;
        
        setStatusImport({
          ...data.status,
          whatsappId: whatsappId,
        });

        // Atualizar progresso de preparação se disponível
        if (data.status && whatsappId) {
          setPreparationProgress((prev) => ({
            ...prev,
            [whatsappId]: {
              messagesCollected: data.status.messagesCollected || 0,
              lastEventTime: data.status.lastEventTime || Date.now(),
              startTime: data.status.startTime || Date.now(),
              messagesPerSecond: data.status.messagesPerSecond || 0,
              isStalled: data.status.isStalled || false,
            },
          }));
        }

        // Não atualizar whatsApps aqui para evitar re-renderizações desnecessárias
        // O status já está sendo atualizado via socket em company-whatsappSession
      }
      if (data.action === "preparing") {
        toast.info(i18n.t("connections.toasts.importStarted"));

        updateWhatsApps((prevWhatsApps) =>
          prevWhatsApps.map((wa) =>
            wa.id === data.whatsappId
              ? {
                  ...wa,
                  statusImportMessages: data.timestamp || Date.now(),
                }
              : wa
          )
        );
      }
    };

    const handleStatusChange = (data) => {
      if (data.status === "CONNECTED") {
        const whatsApp = whatsAppsToUse.find((wa) => wa.id === data.id);
        if (
          whatsApp &&
          (whatsApp.importOldMessages || whatsApp.importRecentMessages)
        ) {
          toast.success(i18n.t("connections.toasts.qrCodeScanned"));

          updateWhatsApps((prevWhatsApps) =>
            prevWhatsApps.map((wa) =>
              wa.id === data.id
                ? {
                    ...wa,
                    status: data.status,
                    statusImportMessages: Date.now(),
                  }
                : wa
            )
          );

          setTimeout(async () => {
            try {
              const { data: whatsAppData } = await api.get(
                `/whatsapp/${data.id}?session=0`
              );
              if (whatsAppData.statusImportMessages) {
                updateWhatsApps((prevWhatsApps) =>
                  prevWhatsApps.map((wa) =>
                    wa.id === data.id
                      ? {
                          ...wa,
                          statusImportMessages:
                            whatsAppData.statusImportMessages,
                        }
                      : wa
                  )
                );
              }
            } catch (err) {}
          }, 1000);
        } else {
          updateWhatsApps((prevWhatsApps) =>
            prevWhatsApps.map((wa) =>
              wa.id === data.id ? { ...wa, status: data.status } : wa
            )
          );
        }
      } else {
        updateWhatsApps((prevWhatsApps) =>
          prevWhatsApps.map((wa) =>
            wa.id === data.id ? { ...wa, status: data.status } : wa
          )
        );
      }
    };

    // Só configurar listeners se socket existir
    if (!socket) {
      return;
    }
    
    socket.on(`importMessages-${user.companyId}`, handleImportMessages);
    socket.on(`whatsapp-status-${user.companyId}`, handleStatusChange);

    return () => {
      if (socket) {
        socket.off(`importMessages-${user.companyId}`, handleImportMessages);
        socket.off(`whatsapp-status-${user.companyId}`, handleStatusChange);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.companyId, socket]); // Socket como dependência para evitar re-registros

  useEffect(() => {
    const checkInitialStatus = async () => {
      try {
        for (const wa of whatsAppsToUse) {
          if (wa.status === "CONNECTED") {
            try {
              const { data } = await api.get(`/whatsapp/${wa.id}?session=0`);

              if (data.statusImportMessages && !wa.statusImportMessages) {
                updateWhatsApps((prevWhatsApps) =>
                  prevWhatsApps.map((prevWa) =>
                    prevWa.id === wa.id
                      ? {
                          ...prevWa,
                          statusImportMessages: data.statusImportMessages,
                        }
                      : prevWa
                  )
                );
              }
            } catch (err) {}
          }
        }
      } catch (err) {}
    };

    checkInitialStatus();
  }, [whatsAppsToUse, updateWhatsApps]);

  useEffect(() => {
    const checkImportStatus = async () => {
      try {
        // Usar whatsAppsToUse atual via closure
        const currentWhatsApps = whatsAppsToUse;
        
        // Verificar apenas WhatsApps que realmente precisam de atualização
        const relevantWhatsApps = currentWhatsApps.filter(
          (wa) =>
            wa.status === "CONNECTED" &&
            (wa.importOldMessages || wa.importRecentMessages) &&
            wa.statusImportMessages // Só verificar se tem status de importação
        );

        // Limitar a 1 verificação por vez para evitar sobrecarga
        if (relevantWhatsApps.length === 0) return;

        for (const wa of relevantWhatsApps) {
          try {
            const { data } = await api.get(`/whatsapp/${wa.id}?session=0`);

            const currentStatus = wa.statusImportMessages;
            const newStatus = data.statusImportMessages;

            // Só atualizar se houver mudança significativa
            if (
              (currentStatus === null && newStatus !== null) ||
              (currentStatus !== null && newStatus === null) ||
              (currentStatus === "renderButtonCloseTickets" &&
                newStatus !== "renderButtonCloseTickets") ||
              (currentStatus !== "renderButtonCloseTickets" &&
                newStatus === "renderButtonCloseTickets") ||
              (currentStatus === "Running" && newStatus !== "Running")
            ) {
              updateWhatsApps((prevWhatsApps) =>
                prevWhatsApps.map((prevWa) =>
                  prevWa.id === wa.id
                    ? {
                        ...prevWa,
                        statusImportMessages: data.statusImportMessages,
                      }
                    : prevWa
                )
              );
            }
          } catch (err) {
            // Silenciar erros para não poluir console
          }
        }
      } catch (err) {
        // Silenciar erros para não poluir console
      }
    };

    // Reduzir frequência de polling para 30 segundos e usar socket como primário
    // Socket é responsável por updates em tempo real, este é apenas fallback
    const interval = setInterval(checkImportStatus, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [whatsAppsToUse]); // Usar whatsAppsToUse como dependência para ter versão atualizada

  const responseFacebook = (response) => {
    if (response.status !== "unknown") {
      const { accessToken, id } = response;

      api
        .post("/facebook", {
          facebookUserId: id,
          facebookUserToken: accessToken,
        })
        .then((response) => {
          toast.success(i18n.t("connections.facebook.success"));
        })
        .catch((error) => {
          toastError(error);
        });
    }
  };

  const responseInstagram = (response) => {
    if (response.status !== "unknown") {
      const { accessToken, id } = response;

      api
        .post("/facebook", {
          addInstagram: true,
          facebookUserId: id,
          facebookUserToken: accessToken,
        })
        .then((response) => {
          toast.success(i18n.t("connections.facebook.success"));
        })
        .catch((error) => {
          toastError(error);
        });
    }
  };

  const handleStartWhatsAppSession = async (whatsAppId) => {
    try {
      await api.post(`/whatsappsession/${whatsAppId}`);
    } catch (err) {
      toastError(err);
    }
  };

  const handleRequestNewQrCode = async (whatsAppId) => {
    try {
      await api.put(`/whatsappsession/${whatsAppId}`);
    } catch (err) {
      toastError(err);
    }
  };

  const handleOpenWhatsAppModal = () => {
    setSelectedWhatsApp(null);
    setWhatsAppModalOpen(true);
  };

  const handleOpenWebsiteModal = () => {
    setSelectedWhatsApp(null);
    setWebsiteModalOpen(true);
  };

  const handleCloseWebsiteModal = useCallback(() => {
    setWebsiteModalOpen(false);
    setSelectedWhatsApp(null);
  }, []);

  const handleCloseWhatsAppModal = useCallback(() => {
    setWhatsAppModalOpen(false);
    setSelectedWhatsApp(null);
  }, [setSelectedWhatsApp, setWhatsAppModalOpen]);

  const handleOpenQrModal = (whatsApp) => {
    setSelectedWhatsApp(whatsApp);
    setQrModalOpen(true);
  };

  const handleConnectMeta = async (whatsApp) => {
    // Abrir modal de edição para conectar Meta
    setSelectedWhatsApp(whatsApp);
    setWhatsAppModalOpen(true);
  };

  const handleCloseQrModal = useCallback(() => {
    setSelectedWhatsApp(null);
    setQrModalOpen(false);
  }, [setQrModalOpen, setSelectedWhatsApp]);

  const handleEditWhatsApp = (whatsApp) => {
    setSelectedWhatsApp(whatsApp);
    if (whatsApp.channel === "website") {
      setWebsiteModalOpen(true);
    } else {
      setWhatsAppModalOpen(true);
    }
  };

  const openInNewTab = (url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleOpenConfirmationModal = (action, whatsAppId) => {
    const selectedConnection = whatsAppsToUse.find(
      (item) => item.id === whatsAppId
    );

    if (action === "disconnect") {
      setConfirmModalInfo({
        action,
        title: i18n.t("connections.confirmationModal.disconnectTitle"),
        message: i18n.t("connections.confirmationModal.disconnectMessage"),
        whatsAppId,
        connection: null,
        transferWhatsappId: "",
      });
    }

    if (action === "delete") {
      setConfirmModalInfo({
        action,
        title: i18n.t("connections.confirmationModal.deleteTitle"),
        message: i18n.t("connections.confirmationModal.deleteMessage"),
        whatsAppId,
        connection: selectedConnection || null,
        transferWhatsappId: "",
      });
    }
    if (action === "closedImported") {
      setConfirmModalInfo({
        action,
        title: i18n.t("connections.confirmationModal.closedImportedTitle"),
        message: i18n.t("connections.confirmationModal.closedImportedMessage"),
        whatsAppId,
        connection: null,
        transferWhatsappId: "",
      });
    }
    setConfirmModalOpen(true);
  };

  const handleTransferSelection = (event) => {
    const value = event.target.value;
    setConfirmModalInfo((prev) => ({
      ...prev,
      transferWhatsappId: value,
    }));
  };

  const handleSubmitConfirmationModal = async () => {
    if (confirmModalInfo.action === "disconnect") {
      try {
        await api.delete(`/whatsappsession/${confirmModalInfo.whatsAppId}`);
        await fetchAndUpdateWhatsApp(confirmModalInfo.whatsAppId);
      } catch (err) {
        toastError(err);
      }
    }

    if (confirmModalInfo.action === "delete") {
      try {
        await api.delete(`/whatsapp/${confirmModalInfo.whatsAppId}`, {
          data: {
            transferWhatsappId: Number(confirmModalInfo.transferWhatsappId),
          },
        });
        toast.success(i18n.t("connections.toasts.deleted"));
      } catch (err) {
        toastError(err);
      }
    }
    if (confirmModalInfo.action === "closedImported") {
      try {
        await api.post(`/closedimported/${confirmModalInfo.whatsAppId}`);
        toast.success(i18n.t("connections.toasts.closedimported"));
      } catch (err) {
        toastError(err);
      }
    }

    setConfirmModalInfo(confirmationModalInitialState);
    setConfirmModalOpen(false);
  };

  const handleStopImport = async (whatsAppId) => {
    try {
      await api.post(`/stopimport/${whatsAppId}`);
      toast.success(i18n.t("connections.toasts.importStopped"));

      updateWhatsApps((prevWhatsApps) =>
        prevWhatsApps.map((wa) =>
          wa.id === whatsAppId
            ? {
                ...wa,
                statusImportMessages: null,
                _lastImportingTime: null,
                _lastPreparingTime: null,
              }
            : wa
        )
      );

      setStatusImport({});
      setPreparationProgress((prev) => {
        const newProgress = { ...prev };
        delete newProgress[whatsAppId];
        return newProgress;
      });

      await fetchAndUpdateWhatsApp(whatsAppId);
    } catch (err) {
      toastError(err);
    }
  };

  const handleForceStartImport = async (whatsAppId) => {
    // Prevenir cliques múltiplos
    if (forceImportLoading[whatsAppId]) {
      return;
    }

    setForceImportLoading((prev) => ({ ...prev, [whatsAppId]: true }));

    try {
      await api.post(`/whatsapp/${whatsAppId}/force-start-import`);
      
      toast.success(
        i18n.t("connections.toasts.importForced") ||
          "Importação iniciada com sucesso"
      );

      // Atualizar estado imediatamente
      updateWhatsApps((prevWhatsApps) =>
        prevWhatsApps.map((wa) =>
          wa.id === whatsAppId
            ? {
                ...wa,
                statusImportMessages: "Running",
              }
            : wa
        )
      );

      // Limpar progresso de preparação
      setPreparationProgress((prev) => {
        const newProgress = { ...prev };
        delete newProgress[whatsAppId];
        return newProgress;
      });

      // Limpar statusImport para este WhatsApp
      setStatusImport((prev) => {
        if (prev.whatsappId === whatsAppId) {
          return {};
        }
        return prev;
      });
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message || "Erro ao forçar início da importação";
      toastError(errorMessage);
    } finally {
      setForceImportLoading((prev) => ({ ...prev, [whatsAppId]: false }));
    }
  };

  const formatElapsedTime = (startTime) => {
    if (!startTime) return "";
    const elapsed = Date.now() - startTime;
    const minutes = Math.floor(elapsed / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const fetchAndUpdateWhatsApp = useCallback(
    async (whatsAppId) => {
      try {
        const { data } = await api.get(`/whatsapp/${whatsAppId}?session=0`);
        updateWhatsApps((prevWhatsApps) =>
          prevWhatsApps.map((wa) => (wa.id === whatsAppId ? { ...data } : wa))
        );
      } catch (err) {
        console.error("Erro ao buscar estado atualizado:", err);
      }
    },
    [updateWhatsApps]
  );

  const isMetaChannel = (channel) =>
    channel === "facebook" || channel === "instagram";


  const renderCardContent = (whatsApp) => {
    // isImporting só é true se all > 0 (não -1 que indica preparação)
    const isImporting =
      statusImport?.all &&
      statusImport.all > 0 &&
      statusImport.whatsappId === whatsApp.id;

    // Verificar se statusImportMessages é um timestamp válido
    const statusIsTimestamp =
      whatsApp.statusImportMessages &&
      whatsApp.statusImportMessages !== "renderButtonCloseTickets" &&
      whatsApp.statusImportMessages !== "Running" &&
      whatsApp.statusImportMessages !== null &&
      !isNaN(parseInt(whatsApp.statusImportMessages));

    // Lógica simplificada: se tem importOldMessages/importRecentMessages E statusImportMessages não é null/Running/renderButtonCloseTickets, está preparando
    const isPreparing =
      !isImporting &&
      whatsApp.status === "CONNECTED" &&
      (whatsApp.importOldMessages || whatsApp.importRecentMessages) &&
      whatsApp.statusImportMessages !== null &&
      whatsApp.statusImportMessages !== "Running" &&
      whatsApp.statusImportMessages !== "renderButtonCloseTickets";

    // Logs removidos para evitar re-renderizações

    // Usar statusImport para determinar se está importando/preparando
    // Se statusImport tem dados, está importando
    // Se statusImportMessages é timestamp e não está importando, está preparando
    const now = Date.now();
    const recentlyImporting = isImporting; // Se tem statusImport, está importando recentemente
    const recentlyPreparing = isPreparing; // Se está preparando, está preparando recentemente

    // Verificar se está travado (preparando há mais de 5 minutos sem atualização)
    const preparationTimeout = 5 * 60 * 1000; // 5 minutos (reduzido para detectar mais rápido)
    const statusTimestamp = statusIsTimestamp
      ? parseInt(whatsApp.statusImportMessages)
      : null;
    const timeSinceLastUpdate = statusTimestamp
      ? now - statusTimestamp
      : Infinity;
    const isStuck =
      isPreparing &&
      timeSinceLastUpdate > preparationTimeout;

    const shouldShowImporting = isImporting || recentlyImporting;
    // Mostrar preparando se estiver preparando e não estiver importando
    // Fallback: se tem importOldMessages/importRecentMessages e não está importando, mostrar preparando
    const hasImportConfig = whatsApp.importOldMessages || whatsApp.importRecentMessages;
    const shouldShowPreparing =
      ((isPreparing || recentlyPreparing) && !shouldShowImporting) ||
      (!isImporting && hasImportConfig && whatsApp.status === "CONNECTED" && whatsApp.statusImportMessages && whatsApp.statusImportMessages !== "Running" && whatsApp.statusImportMessages !== "renderButtonCloseTickets");
    
    // Logs removidos para evitar re-renderizações

    if (isImporting) {
      const progressValue = (statusImport?.this / statusImport?.all) * 100;

      return (
        <div className={classes.importContainer}>
          <CustomToolTip title={i18n.t("connections.buttons.stopImport")}>
            <IconButton
              size="small"
              className={classes.stopImportIconButton}
              onClick={() => handleStopImport(whatsApp.id)}
            >
              <StopIcon fontSize="small" />
            </IconButton>
          </CustomToolTip>
          <Typography className={classes.importStatusText}>
            {i18n.t("connections.buttons.importing")}
          </Typography>
          <div className={classes.progressWrapper}>
            <LinearProgress
              variant="determinate"
              value={progressValue}
              className={classes.progressBar}
            />
          </div>
          <Typography
            variant="caption"
            className={classes.importProgressInfo}
            noWrap
          >
            {`${Math.round(progressValue)}% - ${
              statusImport?.this
            } ${i18n.t(`connections.typography.in`)} ${statusImport?.all}`}
          </Typography>
        </div>
      );
    } else if (isPreparing) {
      const progress = preparationProgress[whatsApp.id] || {};
      const messagesCollected = progress.messagesCollected || 0;
      const elapsedTime = formatElapsedTime(progress.startTime);
      const isStalled = progress.isStalled || false;
      const messagesPerSecond = progress.messagesPerSecond || 0;
      const now = Date.now();
      const statusTimestamp = statusIsTimestamp ? parseInt(whatsApp.statusImportMessages) : null;
      const timeSinceLastUpdate = statusTimestamp ? now - statusTimestamp : Infinity;
      const isStuck = timeSinceLastUpdate > 5 * 60 * 1000; // 5 minutos

      return (
        <div className={classes.importContainer}>
          <div className={classes.preparingAnimation}>
            <CircularProgress size={24} />
          </div>
          <Typography className={classes.importStatusText}>
            {i18n.t("connections.importStatus.preparing")}
          </Typography>
          <Typography variant="caption" className={classes.importProgressInfo}>
            {i18n.t("connections.typography.analyzingMessages")}
          </Typography>
          {messagesCollected > 0 ? (
            <>
              <Typography
                variant="caption"
                className={classes.importProgressInfo}
                style={{ marginTop: 4 }}
              >
                {messagesCollected} mensagens coletadas
              </Typography>
              {elapsedTime && (
                <Typography
                  variant="caption"
                  className={classes.importProgressInfo}
                >
                  Tempo decorrido: {elapsedTime}
                </Typography>
              )}
              {messagesPerSecond > 0 && (
                <Typography
                  variant="caption"
                  className={classes.importProgressInfo}
                >
                  Taxa: {messagesPerSecond.toFixed(2)} msg/s
                </Typography>
              )}
              {isStalled && (
                <Typography
                  variant="caption"
                  className={classes.importProgressInfo}
                  style={{ color: "#ff9800", marginTop: 4, fontWeight: 500 }}
                >
                  ⚠️ Progresso lento detectado
                </Typography>
              )}
            </>
          ) : (
            <Typography
              variant="caption"
              className={classes.importProgressInfo}
              style={{ marginTop: 4 }}
            >
              Aguardando mensagens... {statusTimestamp ? Math.round(timeSinceLastUpdate / 1000) : 0}s
            </Typography>
          )}
          <Button
            size="small"
            variant="outlined"
            color="primary"
            onClick={() => handleForceStartImport(whatsApp.id)}
            disabled={forceImportLoading[whatsApp.id]}
            className={classes.stopImportButton}
            style={{
              marginTop: 8,
              fontSize: "0.7rem",
              padding: "4px 12px",
            }}
          >
            {forceImportLoading[whatsApp.id] ? (
              <>
                <CircularProgress size={14} style={{ marginRight: 8 }} />
                Iniciando...
              </>
            ) : messagesCollected > 0 ? (
              `Iniciar Importação (${messagesCollected} msgs)`
            ) : (
              "Forçar Início da Importação"
            )}
          </Button>
          {isStuck && (
            <Typography
              variant="caption"
              className={classes.importProgressInfo}
              style={{ color: "#f44336", marginTop: 4, fontWeight: 500 }}
            >
              ⚠️ Preparação travada há mais de 5 minutos
            </Typography>
          )}
        </div>
      );
    } else {
      return (
        <>
          <div className={classes.statusHeader}>
            <CustomToolTip
              title={
                whatsApp.channel === "website"
                  ? i18n.t("connections.toolTips.connected.title") || "Conectado"
                  : whatsApp.status === "DISCONNECTED"
                  ? i18n.t("connections.toolTips.disconnected.title")
                  : whatsApp.status === "OPENING"
                  ? i18n.t("connections.toolTips.qrcode.title")
                  : whatsApp.status === "qrcode"
                  ? i18n.t("connections.toolTips.qrcode.title")
                  : whatsApp.status === "CONNECTED"
                  ? i18n.t("connections.toolTips.connected.title")
                  : i18n.t("connections.toolTips.timeout.title")
              }
              content={
                whatsApp.channel === "website"
                  ? "Conexão website ativa. O widget está pronto para receber mensagens."
                  : whatsApp.status === "DISCONNECTED"
                  ? i18n.t("connections.toolTips.disconnected.content")
                  : whatsApp.status === "OPENING"
                  ? i18n.t("connections.buttons.connecting")
                  : whatsApp.status === "qrcode"
                  ? i18n.t("connections.toolTips.qrcode.content")
                  : whatsApp.status === "CONNECTED"
                  ? ""
                  : i18n.t("connections.toolTips.timeout.content")
              }
            >
              <div
                className={classes.statusBadge}
                style={{
                  color: getStatusColor(whatsApp.status, whatsApp.channel),
                  backgroundColor: getStatusBackgroundColor(whatsApp.status, whatsApp.channel),
                }}
              >
                {renderStatusIcon(whatsApp)}
                {getStatusText(whatsApp.status, whatsApp.channel)}
              </div>
            </CustomToolTip>

            <div className={classes.statusActions}>
              <Can
                role={user.profile}
                perform="connections-page:addConnection"
                yes={() => {
                  // Para website, mostrar apenas editar e deletar
                  if (whatsApp.channel === "website") {
                    return (
                      <>
                        <IconButton
                          size="small"
                          onClick={() => handleEditWhatsApp(whatsApp)}
                          className={classes.iconButton}
                          color="primary"
                        >
                          <Edit fontSize="small" />
                        </IconButton>

                        <IconButton
                          size="small"
                          onClick={() => {
                            handleOpenConfirmationModal("delete", whatsApp.id);
                          }}
                          className={classes.iconButton}
                          color="secondary"
                        >
                          <DeleteOutline fontSize="small" />
                        </IconButton>
                      </>
                    );
                  }

                  const isMeta = isMetaChannel(whatsApp.channel);

                  return (
                    <>
                      {isMeta ? (
                        <FacebookLogin
                          appId={getFacebookAppId()}
                          autoLoad={false}
                          fields="name,email,picture"
                          version="v18.0"
                          scope={
                            whatsApp.channel === "instagram"
                              ? instagramScopePermissions
                              : facebookScopePermissions
                          }
                          callback={
                            whatsApp.channel === "instagram"
                              ? responseInstagram
                              : responseFacebook
                          }
                          render={({ onClick, isLoading, isReady }) => (
                            <Tooltip
                              title={
                                i18n.t("connections.buttons.restart") ||
                                "Reiniciar"
                              }
                            >
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    if (!isReady || isLoading) return;
                                    onClick();
                                  }}
                                  className={classes.iconButton}
                                  color="primary"
                                  disabled={!isReady || isLoading}
                                >
                                  {isLoading ? (
                                    <CircularProgress
                                      size={16}
                                      className={classes.buttonProgress}
                                    />
                                  ) : (
                                    <AutorenewIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                        />
                      ) : (
                        <Tooltip
                          title={
                            i18n.t("connections.buttons.restart") || "Reiniciar"
                          }
                        >
                          <IconButton
                            size="small"
                            onClick={() => restartWhatsapp(whatsApp.id)}
                            className={classes.iconButton}
                            color="primary"
                          >
                            <AutorenewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {whatsApp.status === "PAUSED" && (
                        <Tooltip
                          title={
                            i18n.t("connections.buttons.resume") || "Retomar"
                          }
                        >
                          <IconButton
                            size="small"
                            onClick={() => resumeWhatsapp(whatsApp.id)}
                            className={classes.iconButton}
                            color="primary"
                          >
                            <PlayArrowIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {!isMeta && whatsApp.status !== "PAUSED" && (
                        <Tooltip
                          title={
                            i18n.t("connections.buttons.pause") || "Pausar"
                          }
                        >
                          <IconButton
                            size="small"
                            onClick={() => pauseWhatsapp(whatsApp.id)}
                            className={classes.iconButton}
                            color="primary"
                            disabled={whatsApp.status !== "CONNECTED"}
                          >
                            <PauseIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      <IconButton
                        size="small"
                        onClick={() => handleEditWhatsApp(whatsApp)}
                        className={classes.iconButton}
                        color="primary"
                      >
                        <Edit fontSize="small" />
                      </IconButton>

                      <IconButton
                        size="small"
                        onClick={() => {
                          handleOpenConfirmationModal("delete", whatsApp.id);
                        }}
                        className={classes.iconButton}
                        color="secondary"
                      >
                        <DeleteOutline fontSize="small" />
                      </IconButton>
                    </>
                  );
                }}
              />
            </div>
          </div>

          <div className={classes.lastUpdate}>
            <span className={classes.updateLabel}>
              {i18n.t("connections.table.lastUpdate")}:
            </span>
            {format(parseISO(whatsApp.updatedAt), "dd/MM/yy HH:mm")}
          </div>

          {renderActionButtons(whatsApp)}
        </>
      );
    }
  };

  const renderStatusIcon = (whatsApp) => {
    // Para website, sempre mostrar como conectado
    if (whatsApp.channel === "website") {
      return (
        <SignalCellular4Bar
          fontSize="small"
          style={{ color: green[500] }}
          className={classes.statusIcon}
        />
      );
    }

    if (whatsApp.status === "DISCONNECTED") {
      return (
        <SignalCellularConnectedNoInternet0Bar
          color="secondary"
          fontSize="small"
          className={classes.statusIcon}
        />
      );
    }
    if (whatsApp.status === "OPENING") {
      return <CircularProgress size={16} className={classes.buttonProgress} />;
    }
    if (whatsApp.status === "qrcode") {
      return <CropFree fontSize="small" className={classes.statusIcon} />;
    }
    if (whatsApp.status === "CONNECTED") {
      return (
        <SignalCellular4Bar
          fontSize="small"
          style={{ color: green[500] }}
          className={classes.statusIcon}
        />
      );
    }
    if (whatsApp.status === "TIMEOUT" || whatsApp.status === "PAIRING") {
      return (
        <SignalCellularConnectedNoInternet2Bar
          fontSize="small"
          color="secondary"
          className={classes.statusIcon}
        />
      );
    }
    return null;
  };

  const getStatusText = (status, channel) => {
    // Para website, sempre retornar "Conectado"
    if (channel === "website") {
      return i18n.t("connections.status.connected") || "Conectado";
    }

    switch (status) {
      case "CONNECTED":
        return i18n.t("connections.status.connected");
      case "DISCONNECTED":
        return i18n.t("connections.status.disconnected");
      case "OPENING":
        return i18n.t("connections.status.opening");
      case "qrcode":
        return i18n.t("connections.status.qrcode");
      case "TIMEOUT":
        return i18n.t("connections.status.timeout");
      case "PAIRING":
        return i18n.t("connections.status.pairing");
      default:
        return status;
    }
  };

  const getStatusColor = (status, channel) => {
    // Para website, sempre retornar verde (conectado)
    if (channel === "website") {
      return green[500];
    }

    switch (status) {
      case "CONNECTED":
        return green[500];
      case "DISCONNECTED":
        return "error";
      case "OPENING":
        return "default";
      case "qrcode":
        return "primary";
      case "TIMEOUT":
      case "PAIRING":
        return "warning";
      default:
        return "default";
    }
  };

  const getStatusBackgroundColor = (status, channel) => {
    // Para website, sempre retornar verde (conectado)
    if (channel === "website") {
      return "rgba(76, 175, 80, 0.15)";
    }

    switch (status) {
      case "CONNECTED":
        return "rgba(76, 175, 80, 0.15)";
      case "DISCONNECTED":
        return "rgba(244, 67, 54, 0.15)";
      case "OPENING":
        return "rgba(255, 152, 0, 0.15)";
      case "qrcode":
        return "rgba(33, 150, 243, 0.15)";
      case "TIMEOUT":
      case "PAIRING":
        return "rgba(255, 152, 0, 0.15)";
      default:
        return "rgba(158, 158, 158, 0.15)";
    }
  };

  const restartWhatsapps = async () => {
    try {
      await api.post(`/whatsapp-restart/`);
      toast.success(i18n.t("connections.waitConnection"));
    } catch (err) {
      toastError(err);
    }
  };

  const restartWhatsapp = async (whatsAppId) => {
    try {
      await api.post(`/whatsapp-restart/`, { whatsappId: whatsAppId });
      toast.success(i18n.t("connections.waitConnection"));
    } catch (err) {
      toastError(err);
    }
  };

  const pauseWhatsapp = async (whatsAppId) => {
    try {
      await api.post(`/whatsapp/${whatsAppId}/pause`);
      toast.success(i18n.t("connections.toasts.paused"));
      updateWhatsApps((prev) =>
        prev.map((wa) =>
          wa.id === whatsAppId ? { ...wa, status: "PAUSED" } : wa
        )
      );
    } catch (err) {
      toastError(err);
    }
  };

  const resumeWhatsapp = async (whatsAppId) => {
    try {
      await api.post(`/whatsapp/${whatsAppId}/resume`);
      toast.success(i18n.t("connections.toasts.resumed"));
      updateWhatsApps((prev) =>
        prev.map((wa) =>
          wa.id === whatsAppId ? { ...wa, status: "CONNECTED" } : wa
        )
      );
    } catch (err) {
      toastError(err);
    }
  };

  const renderActionButtons = (whatsApp) => {
    // Para website, não mostrar botões de ação (QR code, tentar novamente, etc)
    // Apenas os ícones padrão (editar, deletar) já são suficientes
    if (whatsApp.channel === "website") {
      return null;
    }

    return (
      <div className={classes.actionButtons}>
        {whatsApp.status === "qrcode" && whatsApp.provider === "meta" && (
          <Can
            role={
              user.profile === "user" && user.allowConnections === "enabled"
                ? "admin"
                : user.profile
            }
            perform="connections-page:addConnection"
            yes={() => (
              <Button
                size="small"
                variant="contained"
                color="primary"
                onClick={() => handleConnectMeta(whatsApp)}
                className={classes.actionButton}
                startIcon={<Facebook />}
              >
                Conectar Meta API
              </Button>
            )}
          />
        )}
        {whatsApp.status === "qrcode" && whatsApp.provider !== "meta" && (
          <Can
            role={
              user.profile === "user" && user.allowConnections === "enabled"
                ? "admin"
                : user.profile
            }
            perform="connections-page:addConnection"
            yes={() => (
              <Button
                size="small"
                variant="outlined"
                color="primary"
                onClick={() => handleOpenQrModal(whatsApp)}
                className={classes.actionButton}
              >
                {i18n.t("connections.buttons.qrcode")}
              </Button>
            )}
          />
        )}
        {whatsApp.status === "DISCONNECTED" && whatsApp.provider === "meta" && (
          <Can
            role={
              user.profile === "user" && user.allowConnections === "enabled"
                ? "admin"
                : user.profile
            }
            perform="connections-page:addConnection"
            yes={() => (
              <Button
                size="small"
                variant="contained"
                color="primary"
                onClick={() => handleConnectMeta(whatsApp)}
                className={classes.actionButton}
                startIcon={<Facebook />}
              >
                Conectar Meta API
              </Button>
            )}
          />
        )}
        {whatsApp.status === "DISCONNECTED" && whatsApp.provider !== "meta" && (
          <Can
            role={
              user.profile === "user" && user.allowConnections === "enabled"
                ? "admin"
                : user.profile
            }
            perform="connections-page:addConnection"
            yes={() => (
              <>
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  onClick={() => handleStartWhatsAppSession(whatsApp.id)}
                  className={classes.actionButton}
                >
                  {i18n.t("connections.buttons.tryAgain")}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="secondary"
                  onClick={() => handleRequestNewQrCode(whatsApp.id)}
                  className={classes.actionButton}
                >
                  {i18n.t("connections.buttons.newQr")}
                </Button>
              </>
            )}
          />
        )}
        {(whatsApp.status === "CONNECTED" ||
          whatsApp.status === "PAIRING" ||
          whatsApp.status === "TIMEOUT") && (
          <Can
            role={user.profile}
            perform="connections-page:addConnection"
            yes={() => (
              <>
                <Button
                  size="small"
                  variant="outlined"
                  color="secondary"
                  onClick={() => {
                    handleOpenConfirmationModal("disconnect", whatsApp.id);
                  }}
                  className={classes.actionButton}
                >
                  {i18n.t("connections.buttons.disconnect")}
                </Button>
                {whatsApp?.statusImportMessages ===
                  "renderButtonCloseTickets" && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={() => {
                      handleOpenConfirmationModal(
                        "closedImported",
                        whatsApp.id
                      );
                    }}
                    className={classes.actionButton}
                  >
                    {i18n.t("connections.buttons.closedImported")}
                  </Button>
                )}
              </>
            )}
          />
        )}
        {whatsApp.status === "OPENING" && (
          <Button
            size="small"
            variant="outlined"
            disabled
            className={classes.actionButton}
          >
            <CircularProgress
              size={10}
              className={classes.buttonProgress}
              style={{ marginRight: 5 }}
            />
            {i18n.t("connections.buttons.connecting")}
          </Button>
        )}
      </div>
    );
  };

  const isDeleteAction = confirmModalInfo.action === "delete";
  // Permitir exclusão mesmo sem outras conexões disponíveis
  // O backend vai automaticamente setar as referências como NULL
  const disableDeleteConfirm =
    isDeleteAction &&
    transferOptions.length > 0 &&
    !confirmModalInfo.transferWhatsappId;

  return (
    <MainContainer>
      <ConfirmationModal
        title={confirmModalInfo.title}
        open={confirmModalOpen}
        onClose={() => {
          setConfirmModalOpen(false);
          setConfirmModalInfo(confirmationModalInitialState);
        }}
        onConfirm={handleSubmitConfirmationModal}
        confirmDisabled={isDeleteAction ? disableDeleteConfirm : false}
      >
        <Typography variant="body2">{confirmModalInfo.message}</Typography>

        {isDeleteAction && (
          <Box mt={2}>
            {transferOptions.length > 0 ? (
              <FormControl fullWidth>
                <InputLabel id="transfer-whatsapp-select">
                  {i18n.t("connections.confirmationModal.transferLabel")}
                </InputLabel>
                <Select
                  labelId="transfer-whatsapp-select"
                  value={confirmModalInfo.transferWhatsappId || ""}
                  onChange={handleTransferSelection}
                >
                  {transferOptions.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.name || option.number || option.id}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>
                  {i18n.t("connections.confirmationModal.transferHelper")}
                </FormHelperText>
              </FormControl>
            ) : (
              <Typography variant="body2" color="textSecondary">
                {i18n.t("connections.confirmationModal.transferUnavailable")}
                <br />
                <small>
                  {i18n.t("connections.confirmationModal.noTransferNeeded") || 
                   "As referências serão mantidas, mas sem conexão associada."}
                </small>
              </Typography>
            )}
          </Box>
        )}
      </ConfirmationModal>
      {qrModalOpen && (
        <QrcodeModal
          open={qrModalOpen}
          onClose={handleCloseQrModal}
          whatsAppId={!whatsAppModalOpen && selectedWhatsApp?.id}
        />
      )}
      <WhatsAppModal
        open={whatsAppModalOpen}
        onClose={handleCloseWhatsAppModal}
        whatsAppId={!qrModalOpen && selectedWhatsApp?.id}
      />
      <WebsiteModal
        open={websiteModalOpen}
        onClose={handleCloseWebsiteModal}
        whatsAppId={selectedWhatsApp?.id}
      />
      {user.profile === "user" && user.allowConnections === "disabled" ? (
        <ForbiddenPage />
      ) : (
        <>
          <MainHeader>
            <div className={classes.titleContainer}>
              <Title>
                {i18n.t("connections.title")} ({whatsApps.length})
              </Title>
            </div>
            <MainHeaderButtonsWrapper>
              <Button
                variant="contained"
                color="primary"
                onClick={restartWhatsapps}
                className={classes.button}
              >
                {i18n.t("connections.restartConnections")}
              </Button>

              <Button
                variant="contained"
                color="primary"
                className={classes.button}
                onClick={() =>
                  openInNewTab(`https://wa.me/${getNumberSupport()}`)
                }
              >
                {i18n.t("connections.callSupport")}
              </Button>
              <PopupState variant="popover" popupId="demo-popup-menu">
                {(popupState) => (
                  <React.Fragment>
                    <Can
                      role={user.profile}
                      perform="connections-page:addConnection"
                      yes={() => (
                        <>
                          <Button
                            variant="contained"
                            color="primary"
                            className={classes.button}
                            {...bindTrigger(popupState)}
                          >
                            {i18n.t("connections.newConnection")}
                          </Button>
                          <Menu {...bindMenu(popupState)}>
                            {/* WHATSAPP */}
                            <MenuItem
                              disabled={
                                planConfig?.plan?.useWhatsapp ? false : true
                              }
                              onClick={() => {
                                handleOpenWhatsAppModal();
                                popupState.close();
                              }}
                            >
                              <WhatsApp
                                fontSize="small"
                                style={{
                                  marginRight: "10px",
                                  color: "#25D366",
                                }}
                              />
                              WhatsApp
                            </MenuItem>
                            {/* FACEBOOK */}
                            <FacebookLogin
                              appId={getFacebookAppId()}
                              autoLoad={false}
                              fields="name,email,picture"
                              version="v18.0"
                              scope={facebookScopePermissions}
                              callback={responseFacebook}
                              render={(renderProps) => (
                                <MenuItem
                                  disabled={
                                    planConfig?.plan?.useFacebook ? false : true
                                  }
                                  onClick={renderProps.onClick}
                                >
                                  <Facebook
                                    fontSize="small"
                                    style={{
                                      marginRight: "10px",
                                      color: "#3b5998",
                                    }}
                                  />
                                  Facebook
                                </MenuItem>
                              )}
                            />
                            {/* INSTAGRAM */}
                            <FacebookLogin
                              appId={getFacebookAppId()}
                              autoLoad={false}
                              fields="name,email,picture"
                              version="v18.0"
                              scope={instagramScopePermissions}
                              callback={responseInstagram}
                              render={(renderProps) => (
                                <MenuItem
                                  disabled={
                                    planConfig?.plan?.useInstagram
                                      ? false
                                      : true
                                  }
                                  onClick={renderProps.onClick}
                                >
                                  <Instagram
                                    fontSize="small"
                                    style={{
                                      marginRight: "10px",
                                      color: "#e1306c",
                                    }}
                                  />
                                  Instagram
                                </MenuItem>
                              )}
                            />
                            {/* WEBSITE */}
                            <MenuItem
                              onClick={() => {
                                handleOpenWebsiteModal();
                                popupState.close();
                              }}
                            >
                              <Language
                                fontSize="small"
                                style={{
                                  marginRight: "10px",
                                  color: "#1976d2",
                                }}
                              />
                              Website
                            </MenuItem>
                          </Menu>
                        </>
                      )}
                    />
                  </React.Fragment>
                )}
              </PopupState>
            </MainHeaderButtonsWrapper>
          </MainHeader>

          <Paper className={classes.mainPaper} variant="outlined">
            {loading ? (
              <Box className={classes.loadingCard}>
                <CircularProgress />
              </Box>
            ) : (
              <div className={classes.grid}>
                {whatsAppsToUse?.length > 0 &&
                  whatsAppsToUse.map((whatsApp) => (
                    <div key={whatsApp.id} className={classes.connectionCard}>
                      {whatsApp.isDefault && (
                        <div className={classes.defaultBadge}>
                          {i18n.t("connections.badges.default")}
                        </div>
                      )}

                      {/* Card Header */}
                      <div className={classes.cardHeader}>
                        <div className={classes.channelAvatar}>
                          {IconChannel(whatsApp.channel)}
                        </div>
                        <div className={classes.headerContent}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <Typography className={classes.connectionName}>
                              {whatsApp.name}
                            </Typography>
                            <Typography className={classes.connectionNumber}>
                              {whatsApp.number && whatsApp.channel === "whatsapp"
                                ? formatSerializedId(whatsApp.number)
                                : whatsApp.number}
                            </Typography>
                          </div>
                          {whatsApp.channel === "whatsapp" && whatsApp.provider && (() => {
                            const providerInfo = getProviderDisplay(whatsApp.provider);
                            return providerInfo ? (
                              <Typography 
                                className={classes.providerText}
                                style={{ color: providerInfo.color }}
                              >
                                {providerInfo.name}
                              </Typography>
                            ) : null;
                          })()}
                          {whatsApp.channel === "website" && whatsApp.websiteUrl && (
                            <Typography 
                              className={classes.providerText}
                              style={{ color: "#f44336" }}
                            >
                              {whatsApp.websiteUrl}
                            </Typography>
                          )}
                        </div>
                      </div>

                      {/* Card Content */}
                      <div className={classes.cardContent}>
                        {renderCardContent(whatsApp)}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </Paper>
        </>
      )}
    </MainContainer>
  );
};

export default Connections;
