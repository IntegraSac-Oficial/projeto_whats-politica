import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  useCallback,
} from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";
import { isNil } from "lodash";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";

import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import moment from "moment";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Switch,
  FormControlLabel,
  Grid,
  Tabs,
  Tab,
  Box,
  Typography,
  IconButton,
  Button,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  InputAdornment,
  CircularProgress,
} from "@material-ui/core";

import {
  Autorenew,
  FileCopy,
  Settings as SettingsIcon,
  ExpandMore as ExpandMoreIcon,
  Colorize,
} from "@material-ui/icons";

import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import toastError from "../../errors/toastError";
import QueueSelect from "../QueueSelect";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import SchedulesForm from "../SchedulesForm";
import usePlans from "../../hooks/usePlans";
import { AuthContext } from "../../context/Auth/AuthContext";
import StandardModal from "../ui/StandardModal";
import MetaConfigModal from "../MetaConfigModal";
import { Alert } from "@material-ui/lab";
import { Facebook } from "@material-ui/icons";
import ColorBoxModal from "../ColorBoxModal";
import CreateTemplateModal from "../CreateTemplateModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  mainPaper: {
    width: "100%",
    borderRadius: 10,
  },
  tabPanel: {
    padding: theme.spacing(1),
  },
  formControl: {
    width: "100%",
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  btnWrapper: {
    position: "relative",
  },
  select: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  container: {
    padding: theme.spacing(1),
  },
  multFieldLine: {
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(1),
  },
  importMessage: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(2),
    border: "solid grey 2px",
    borderRadius: 10,
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(1),
  },
  tokenRefresh: {
    minWidth: "auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: theme.spacing(1),
  },
  sectionContainer: {
    padding: theme.spacing(1),
    borderRadius: 10,
    background: theme.palette.background.default,
  },
  sectionTitle: {
    fontWeight: 500,
    marginBottom: theme.spacing(1),
    color: theme.palette.text.primary,
  },
}));

function TabPanelContainer(props) {
  const { children, value, name } = props;
  const classes = useStyles();

  return (
    <div
      role="tabpanel"
      hidden={value !== name}
      id={`whatsapp-tabpanel-${name}`}
      aria-labelledby={`whatsapp-tab-${name}`}
      className={classes.tabPanel}
    >
      {value === name && <Box>{children}</Box>}
    </div>
  );
}

const SessionSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Too Short!")
    .max(50, "Too Long!")
    .required("Required"),
});

const WhatsAppModal = ({ open, onClose, whatsAppId }) => {
  const classes = useStyles();

  const toast = useToast();
  const [autoToken, setAutoToken] = useState("");
  const [, setIsSubmitting] = useState(false);

  const inputFileRef = useRef(null);

  const [attachment, setAttachment] = useState(null);
  const [attachmentName, setAttachmentName] = useState("");

  const initialState = {
    name: "",
    greetingMessage: "",
    complationMessage: "",
    outOfHoursMessage: "",
    ratingMessage: "",
    isDefault: false,
    token: "",
    maxUseBotQueues: 3,
    provider: "baileys", // Padrão: Whaileys (valores "stable" e "beta" são normalizados para "baileys" no backend)
    expiresTicket: 0,
    allowGroup: false,
    enableImportMessage: false,
    groupAsTicket: "disabled",
    timeUseBotQueues: "0",
    timeSendQueue: "0",
    sendIdQueue: 0,
    expiresTicketNPS: "0",
    expiresInactiveMessage: "",
    timeInactiveMessage: "",
    inactiveMessage: "",
    maxUseBotQueuesNPS: 3,
    whenExpiresTicket: 0,
    timeCreateNewTicket: 0,
    greetingMediaAttachment: "",
    importRecentMessages: "",
    importOldMessages: "",
    importOldMessagesGroups: "",
    integrationId: "",
    collectiveVacationEnd: "",
    collectiveVacationStart: "",
    collectiveVacationMessage: "",
    queueIdImportMessages: null,
    flowIdWelcome: null,
    flowIdReturning: null,
    // Meta API fields
    metaAppId: "",
    metaAppSecret: "",
    tagColor: "",
  };
  const [whatsApp, setWhatsApp] = useState(initialState);
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);
  const [queues, setQueues] = useState([]);
  const [tab, setTab] = useState("general");
  const [enableImportMessage, setEnableImportMessage] = useState(false);
  const [importOldMessagesGroups, setImportOldMessagesGroups] = useState(false);
  const [closedTicketsPostImported, setClosedTicketsPostImported] =
    useState(false);
  const [importOldMessages, setImportOldMessages] = useState(
    moment().add(-1, "days").format("YYYY-MM-DDTHH:mm")
  );
  const [importRecentMessages, setImportRecentMessages] = useState(
    moment().add(-1, "minutes").format("YYYY-MM-DDTHH:mm")
  );
  const [copied, setCopied] = useState(false);
  const [integrations, setIntegrations] = useState([]);
  const [schedulesEnabled, setSchedulesEnabled] = useState(false);
  const [NPSEnabled, setNPSEnabled] = useState(false);
  const [showOpenAi, setShowOpenAi] = useState(false);
  const [showIntegrations, setShowIntegrations] = useState(false);
  const { user } = useContext(AuthContext);
  const [flows, setFlows] = useState([]);
  const [flowIdWelcome, setFlowIdWelcome] = useState(null);
  const [flowIdReturning, setFlowIdReturning] = useState(null);
  
  // Meta API states
  const [metaConfigModalOpen, setMetaConfigModalOpen] = useState(false);
  const [metaAccessToken, setMetaAccessToken] = useState(null);
  const [showAdvancedMeta, setShowAdvancedMeta] = useState(false);
  const [metaAdvancedAccessToken, setMetaAdvancedAccessToken] = useState("");
  const [metaAdvancedPhoneNumberId, setMetaAdvancedPhoneNumberId] = useState("");
  const [metaAdvancedWabaId, setMetaAdvancedWabaId] = useState("");
  const [colorPickerModalOpen, setColorPickerModalOpen] = useState(false);
  
  // Templates Meta API
  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [createTemplateModalOpen, setCreateTemplateModalOpen] = useState(false);

  const [schedules, setSchedules] = useState([
    {
      weekday: i18n.t("queueModal.serviceHours.monday"),
      weekdayEn: "monday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
    {
      weekday: i18n.t("queueModal.serviceHours.tuesday"),
      weekdayEn: "tuesday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
    {
      weekday: i18n.t("queueModal.serviceHours.wednesday"),
      weekdayEn: "wednesday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
    {
      weekday: i18n.t("queueModal.serviceHours.thursday"),
      weekdayEn: "thursday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
    {
      weekday: i18n.t("queueModal.serviceHours.friday"),
      weekdayEn: "friday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
    {
      weekday: "Sábado",
      weekdayEn: "saturday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
    {
      weekday: "Domingo",
      weekdayEn: "sunday",
      startTimeA: "08:00",
      endTimeA: "12:00",
      startTimeB: "13:00",
      endTimeB: "18:00",
    },
  ]);

  const { get: getSetting } = useCompanySettings();
  const { getPlanCompany } = usePlans();

  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [prompts, setPrompts] = useState([]);

  const isMounted = useRef(true);

  useEffect(() => {
    if (!whatsAppId && !whatsApp.token) {
      setAutoToken(generateRandomCode(30));
    } else if (whatsAppId && !whatsApp.token) {
      setAutoToken(generateRandomCode(30));
    } else {
      setAutoToken(whatsApp.token);
    }
  }, [whatsAppId, whatsApp.token]);

  useEffect(() => {
    async function fetchData() {
      const companyId = user.companyId;
      const planConfigs = await getPlanCompany(undefined, companyId);

      setShowOpenAi(planConfigs.plan.useOpenAi);
      setShowIntegrations(planConfigs.plan.useIntegrations);
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/prompt");
        setPrompts(data.prompts);
      } catch (err) {
        toastError(err);
      }
    })();
  }, [whatsAppId]);
  function AutoEnableAllowGroup({ values, setFieldValue }) {
    React.useEffect(() => {
      try {
        if (values?.groupAsTicket === "enabled" && !values?.allowGroup) {
          setFieldValue("allowGroup", true, false);
        }
      } catch (e) {
        // noop
      }
    }, [values?.groupAsTicket, values?.allowGroup, setFieldValue]);
    return null;
  }

  const safeGetSetting = useCallback(getSetting, [getSetting]);
  useEffect(() => {
    const fetchData = async () => {
      const settingSchedules = await safeGetSetting({
        column: "scheduleType",
      });
      setSchedulesEnabled(settingSchedules.scheduleType === "connection");
      const settingNPS = await safeGetSetting({
        column: "userRating",
      });
      setNPSEnabled(settingNPS.userRating === "enabled");
    };
    fetchData();
  }, [safeGetSetting]);

  const handleEnableImportMessage = async (e) => {
    setEnableImportMessage(e.target.checked);
  };

  // Processar callback OAuth Meta (se retornou com múltiplas WABAs)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const metaStatus = urlParams.get('meta');
    
    if (metaStatus === 'connected' && whatsAppId) {
      // OAuth foi bem-sucedido e configurou automaticamente
      toast.success('Meta API conectada com sucesso!');
      // Limpar URL
      window.history.replaceState({}, document.title, window.location.pathname);
      // Recarregar dados
      api.get(`whatsapp/${whatsAppId}?session=0`).then(({ data }) => {
        setWhatsApp(data);
      });
    } else if (metaStatus === 'error') {
      const error = urlParams.get('error');
      toast.error(`Erro ao conectar Meta API: ${error || 'Erro desconhecido'}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [whatsAppId, toast]);

  useEffect(() => {
    const fetchSession = async () => {
      if (!whatsAppId) return;

      try {
        const { data } = await api.get(`whatsapp/${whatsAppId}?session=0`);
        console.log('📥 [WhatsAppModal] Dados recebidos do backend:', { tagColor: data.tagColor, data });
        setWhatsApp(data);
        setAttachmentName(data.greetingMediaAttachment);
        setAutoToken(data.token);
        data.promptId
          ? setSelectedPrompt(data.promptId)
          : setSelectedPrompt(null);
        const whatsQueueIds = data.queues?.map((queue) => queue.id);
        setSelectedQueueIds(whatsQueueIds);
        setSchedules(data.schedules);
        
        // Set FlowBuilder IDs - garantir que sejam números
        console.log('📥 [WhatsAppModal] Carregando dados do WhatsApp:', {
          flowIdWelcome: data.flowIdWelcome,
          flowIdReturning: data.flowIdReturning,
          flowIdWelcomeType: typeof data.flowIdWelcome,
          flowIdReturningType: typeof data.flowIdReturning
        });
        
        if (data.flowIdWelcome) {
          const flowId = Number(data.flowIdWelcome);
          console.log('📥 [WhatsAppModal] Definindo flowIdWelcome:', flowId);
          setFlowIdWelcome(flowId);
        } else {
          setFlowIdWelcome(null);
        }
        if (data.flowIdReturning) {
          const flowId = Number(data.flowIdReturning);
          console.log('📥 [WhatsAppModal] Definindo flowIdReturning:', flowId);
          setFlowIdReturning(flowId);
        } else {
          setFlowIdReturning(null);
        }
        
        if (!isNil(data?.importOldMessages)) {
          setEnableImportMessage(true);
          setImportOldMessages(data?.importOldMessages);
          setImportRecentMessages(data?.importRecentMessages);
          setClosedTicketsPostImported(data?.closedTicketsPostImported);
          setImportOldMessagesGroups(data?.importOldMessagesGroups);
        }
      } catch (err) {
        toastError(err);
      }
    };
    fetchSession();
  }, [whatsAppId]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/queue");
        setQueues(data);
      } catch (err) {
        toastError(err);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/queueIntegration");

        setIntegrations(data.queueIntegrations);
      } catch (err) {
        toastError(err);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/flowbuilder");
        const flowsList = data.flows || [];
        console.log('📋 [WhatsAppModal] Fluxos carregados:', flowsList);
        console.log('📋 [WhatsAppModal] Total de fluxos:', flowsList.length);
        setFlows(flowsList);
      } catch (err) {
        toastError(err);
      }
    })();
  }, []);

  const handleChangeQueue = (e) => {
    setSelectedQueueIds(e);
    setSelectedPrompt(null);
  };

  const handleChangePrompt = (e) => {
    setSelectedPrompt(e.target.value);
    setSelectedQueueIds([]);
  };

  const handleClose = () => {
    if (!isMounted.current) return;

    setAttachment(null);
    setAttachmentName("");
    setWhatsApp(initialState);
    setCopied(false);
    onClose();
  };

  const handleSaveWhatsApp = async (values) => {
    if (!whatsAppId) setAutoToken(generateRandomCode(30));
    setIsSubmitting(true);

    if (NPSEnabled) {
      if (isNil(values.ratingMessage) || values.ratingMessage.trim() === "") {
        toastError(i18n.t("whatsappModal.errorRatingMessage"));
        setIsSubmitting(false);
        return;
      }

      if (
        isNil(values.expiresTicketNPS) ||
        values.expiresTicketNPS === "0" ||
        values.expiresTicketNPS === "" ||
        parseInt(values.expiresTicketNPS) === 0
      ) {
        toastError(i18n.t("whatsappModal.errorExpiresNPS"));
        setIsSubmitting(false);
        return;
      }
    }

    if (values.timeSendQueue === "") values.timeSendQueue = "0";

    if (
      (values.sendIdQueue === 0 ||
        values.sendIdQueue === "" ||
        isNil(values.sendIdQueue)) &&
      values.timeSendQueue !== 0 &&
      values.timeSendQueue !== "0"
    ) {
      toastError(i18n.t("whatsappModal.errorSendQueue"));
      setIsSubmitting(false);
      return;
    }

    if (enableImportMessage) {
      const oldMessages = moment(importOldMessages);
      const recentMessages = moment(importRecentMessages);

      if (!oldMessages.isValid() || !recentMessages.isValid()) {
        toastError(
          i18n.t("whatsappModal.invalidDate") || "Data de importação inválida"
        );
        setIsSubmitting(false);
        return;
      }

      if (recentMessages.isBefore(oldMessages)) {
        toastError(
          i18n.t("whatsappModal.dateError") ||
            "A data final deve ser posterior à data inicial"
        );
        setIsSubmitting(false);
        return;
      }

      if (
        values.queueIdImportMessages === null ||
        values.queueIdImportMessages === 0
      ) {
        toastError(
          i18n.t("whatsappModal.queueRequired") ||
            "É necessário selecionar uma fila para importação"
        );
        setIsSubmitting(false);
        return;
      }
    }

    if (
      values.collectiveVacationMessage &&
      values.collectiveVacationMessage.trim() !== ""
    ) {
      if (!values.collectiveVacationStart || !values.collectiveVacationEnd) {
        toastError(
          i18n.t("whatsappModal.vacationDatesRequired") ||
            "As datas de início e fim de férias coletivas são obrigatórias"
        );
        setIsSubmitting(false);
        return;
      }

      const startDate = new Date(values.collectiveVacationStart);
      const endDate = new Date(values.collectiveVacationEnd);

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        toastError(
          i18n.t("whatsappModal.invalidDates") ||
            "Datas de férias coletivas inválidas"
        );
        setIsSubmitting(false);
        return;
      }

      if (endDate < startDate) {
        toastError(
          i18n.t("whatsappModal.endDateBeforeStart") ||
            "A data de término deve ser posterior à data de início"
        );
        setIsSubmitting(false);
        return;
      }
    }

    if (values.groupAsTicket === "enabled" && !values.allowGroup) {
      values.allowGroup = true;
    }

    // Garantir que flowIdWelcome e flowIdReturning sempre sejam enviados
    // Se for null ou undefined, enviar explicitamente como null
    const flowIdWelcomeValue = (flowIdWelcome !== null && flowIdWelcome !== undefined) 
      ? Number(flowIdWelcome) 
      : null;
    const flowIdReturningValue = (flowIdReturning !== null && flowIdReturning !== undefined) 
      ? Number(flowIdReturning) 
      : null;

    const whatsappData = {
      ...values,
      queueIds: selectedQueueIds,
      importOldMessages: enableImportMessage ? importOldMessages : null,
      importRecentMessages: enableImportMessage ? importRecentMessages : null,
      importOldMessagesGroups: importOldMessagesGroups
        ? importOldMessagesGroups
        : null,
      closedTicketsPostImported: closedTicketsPostImported
        ? closedTicketsPostImported
        : null,
      token: autoToken ? autoToken : null,
      schedules,
      promptId: selectedPrompt ? selectedPrompt : null,
      // Sempre incluir os campos, mesmo quando null, para garantir atualização no backend
      flowIdWelcome: flowIdWelcomeValue,
      flowIdReturning: flowIdReturningValue,
      // Meta API fields (se preenchidos)
      metaAppId: values.metaAppId || whatsApp?.metaAppId || null,
      metaAppSecret: values.metaAppSecret || whatsApp?.metaAppSecret || null,
      // Tag Color
      tagColor: values.tagColor || null,
    };
    delete whatsappData["queues"];
    delete whatsappData["session"];

    console.log('💾 [WhatsAppModal] Salvando dados do WhatsApp:', {
      flowIdWelcome: {
        original: flowIdWelcome,
        tipoOriginal: typeof flowIdWelcome,
        valorEnviado: whatsappData.flowIdWelcome,
        tipoEnviado: typeof whatsappData.flowIdWelcome
      },
      flowIdReturning: {
        original: flowIdReturning,
        tipoOriginal: typeof flowIdReturning,
        valorEnviado: whatsappData.flowIdReturning,
        tipoEnviado: typeof whatsappData.flowIdReturning
      },
      tagColor: {
        valuesTagColor: values.tagColor,
        whatsappDataTagColor: whatsappData.tagColor,
        tipo: typeof whatsappData.tagColor
      }
    });

    try {
      if (whatsAppId) {
        if (
          whatsAppId &&
          enableImportMessage &&
          whatsApp?.status === "CONNECTED"
        ) {
          try {
            setWhatsApp({ ...whatsApp, status: "qrcode" });
            await api.delete(`/whatsappsession/${whatsApp.id}`);
            toast.info(
              i18n.t("whatsappModal.importInfo") ||
                "A conexão será reiniciada para importar mensagens"
            );
          } catch (err) {
            console.error(err);
            toastError(err);
          }
        }

        await api.put(`/whatsapp/${whatsAppId}`, whatsappData);
        if (attachment != null) {
          const formData = new FormData();
          formData.append("file", attachment);
          await api.post(`/whatsapp/${whatsAppId}/media-upload`, formData);
        }
        if (!attachmentName && whatsApp.greetingMediaAttachment !== null) {
          await api.delete(`/whatsapp/${whatsAppId}/media-upload`);
        }
      } else {
        const { data } = await api.post("/whatsapp", whatsappData);
        if (attachment != null) {
          const formData = new FormData();
          formData.append("file", attachment);
          await api.post(`/whatsapp/${data.id}/media-upload`, formData);
        }
      }
      toast.success(i18n.t("whatsappModal.success"));

      handleClose();
    } catch (err) {
      console.error(err);
      toastError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  function generateRandomCode(length) {
    const charset =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyvz0123456789";
    let code = "";

    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * charset.length);
      code += charset.charAt(randomIndex);
    }
    return code;
  }

  const handleRefreshToken = () => {
    setAutoToken(generateRandomCode(30));
  };

  const handleCopyToken = () => {
    navigator.clipboard.writeText(autoToken);
    setCopied(true);
  };

  const handleSaveSchedules = async (values) => {
    toast.success("Clique em salvar para registrar as alterações");
    setSchedules(values);
  };

  // ========== META API FUNCTIONS ==========

  const handleConnectMeta = async (appId, appSecret) => {
    try {
      if (!appId || !appSecret) {
        toast.error("App ID e App Secret são obrigatórios");
        return;
      }

      // Se não tem whatsAppId, precisa salvar primeiro
      if (!whatsAppId) {
        toast.info("Por favor, salve a conexão primeiro clicando em 'Adicionar', depois clique novamente em 'Conectar com Meta API'");
        return;
      }

      // Salvar App ID e Secret primeiro (se ainda não salvos)
      if (!whatsApp.metaAppId || !whatsApp.metaAppSecret || 
          whatsApp.metaAppId !== appId || whatsApp.metaAppSecret !== appSecret) {
        try {
          await api.put(`/whatsapp/${whatsAppId}`, {
            metaAppId: appId,
            metaAppSecret: appSecret
          });
          // Recarregar dados
          const { data } = await api.get(`whatsapp/${whatsAppId}?session=0`);
          setWhatsApp(data);
        } catch (err) {
          toastError(err);
          return;
        }
      }

      // Iniciar OAuth
      const response = await api.post(`/whatsapp/${whatsAppId}/meta/connect`, {
        appId: appId || whatsApp.metaAppId,
        appSecret: appSecret || whatsApp.metaAppSecret
      });
      
      const { oauthUrl } = response.data;
      
      // Abrir OAuth em nova janela ou redirecionar
      window.location.href = oauthUrl;
    } catch (error) {
      const errorMsg = error.response?.data?.error || "Erro ao iniciar conexão com Meta API";
      toastError(error);
      console.error("Erro ao conectar Meta:", error);
    }
  };

  const handleSaveAdvancedMeta = async (formValues) => {
    try {
      if (!whatsAppId) {
        toast.error("Salve a conexão primeiro");
        return;
      }

      if (!metaAdvancedAccessToken || !metaAdvancedPhoneNumberId || !metaAdvancedWabaId) {
        toast.error("Preencha todos os campos: Access Token, Phone Number ID e WABA ID");
        return;
      }

      // Configuração manual independente - não requer App ID/Secret
      // App ID e Secret são opcionais (usados apenas para OAuth)
      await api.post(`/whatsapp/${whatsAppId}/meta/configure`, {
        accessToken: metaAdvancedAccessToken,
        phoneNumberId: metaAdvancedPhoneNumberId,
        wabaId: metaAdvancedWabaId
      });

      toast.success("Meta API configurada manualmente com sucesso!");
      
      // Recarregar dados
      const { data } = await api.get(`whatsapp/${whatsAppId}?session=0`);
      setWhatsApp(data);
      setShowAdvancedMeta(false);
      
      // Limpar campos
      setMetaAdvancedAccessToken("");
      setMetaAdvancedPhoneNumberId("");
      setMetaAdvancedWabaId("");
    } catch (error) {
      toastError(error);
      console.error("Erro ao configurar Meta manualmente:", error);
    }
  };

  const handleDisconnectMeta = async () => {
    try {
      await api.post(`/whatsapp/${whatsAppId}/meta/disconnect`);
      toast.success("Meta API desconectada com sucesso");
      
      // Recarregar dados
      const { data } = await api.get(`whatsapp/${whatsAppId}?session=0`);
      setWhatsApp(data);
    } catch (error) {
      const errorMsg = error.response?.data?.error || "Erro ao desconectar Meta API";
      toastError(error);
      console.error("Erro ao desconectar Meta:", error);
    }
  };

  const handleLoadTemplates = async () => {
    if (!whatsAppId) {
      toast.error("Salve a conexão primeiro");
      return;
    }

    setTemplatesLoading(true);
    try {
      const { data } = await api.get(`/whatsapp/${whatsAppId}/meta/templates`);
      setTemplates(data || []);
      toast.success(`${data?.length || 0} template(s) carregado(s)`);
    } catch (error) {
      toastError(error);
      console.error("Erro ao carregar templates:", error);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleDeleteTemplate = async (templateName) => {
    if (!whatsAppId || !templateName) {
      return;
    }

    if (!window.confirm(`Tem certeza que deseja deletar o template "${templateName}"?`)) {
      return;
    }

    setTemplatesLoading(true);
    try {
      await api.delete(`/whatsapp/${whatsAppId}/meta/templates/${templateName}`);
      toast.success("Template deletado com sucesso");
      // Recarregar lista
      await handleLoadTemplates();
    } catch (error) {
      toastError(error);
      console.error("Erro ao deletar template:", error);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleOpenCreateTemplate = () => {
    console.log("🔵 handleOpenCreateTemplate chamado, whatsAppId:", whatsAppId);
    console.log("🔵 Estado atual createTemplateModalOpen:", createTemplateModalOpen);
    setCreateTemplateModalOpen(true);
    console.log("🔵 Estado após setCreateTemplateModalOpen(true)");
  };

  const handleTabChange = (event, newValue) => {
    setTab(newValue);
  };

  const handleFileUpload = () => {
    const file = inputFileRef.current.files[0];

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast.error(
        i18n.t("whatsappModal.invalidFileType") ||
          "Tipo de arquivo inválido. Apenas imagens e vídeos são permitidos."
      );
      inputFileRef.current.value = null;
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(
        i18n.t("whatsappModal.fileTooLarge") ||
          "Arquivo muito grande. O tamanho máximo permitido é 5MB."
      );
      inputFileRef.current.value = null;
      return;
    }

    setAttachment(file);
    setAttachmentName(file.name);
    inputFileRef.current.value = null;
  };

  const handleDeleteFile = () => {
    setAttachment(null);
    setAttachmentName(null);
  };

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const renderDialogContent = ({ touched, errors, values, setFieldValue }) => {
    return (
      <Box>
        <Box>
          <Paper className={classes.mainPaper} elevation={0} variant="outlined">
            <Tabs
              value={tab}
              indicatorColor="primary"
              textColor="primary"
              scrollButtons="on"
              variant="scrollable"
              onChange={handleTabChange}
            >
              <Tab
                label={i18n.t("whatsappModal.tabs.general")}
                value={"general"}
              />
              <Tab
                label={i18n.t("whatsappModal.tabs.integrations")}
                value={"integrations"}
              />
              <Tab
                label={i18n.t("whatsappModal.tabs.messages")}
                value={"messages"}
              />
              <Tab label="Chatbot" value={"chatbot"} />
              <Tab label="FlowBuilder" value={"flowbuilder"} />
              <Tab
                label={i18n.t("whatsappModal.tabs.assessments")}
                value={"nps"}
              />
              {schedulesEnabled && (
                <Tab
                  label={i18n.t("whatsappModal.tabs.schedules")}
                  value={"schedules"}
                />
              )}
              {/* Aba Templates - apenas para Meta API */}
              {(whatsApp?.provider === "meta" || values.provider === "meta") && (
                <Tab
                  label="Templates Meta"
                  value={"templates"}
                />
              )}
            </Tabs>
          </Paper>
        </Box>
        <Box>
          <TabPanelContainer value={tab} name={"general"}>
            <Box className={classes.container}>
              {attachmentName && (
                <Box display="flex" justifyContent="flex-end">
                  <Button
                    variant="outlined"
                    color="primary"
                    endIcon={<DeleteOutlineIcon />}
                    onClick={handleDeleteFile}
                    style={{ borderRadius: 10 }}
                  >
                    {attachmentName}
                  </Button>
                </Box>
              )}
              <Box display="flex" flexDirection="column" mb={2}>
                <input
                  type="file"
                  accept="video/*,image/*"
                  ref={inputFileRef}
                  style={{ display: "none" }}
                  onChange={handleFileUpload}
                />
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => inputFileRef.current.click()}
                  style={{ borderRadius: 10 }}
                >
                  {i18n.t("userModal.buttons.addImage")}
                </Button>
              </Box>
              <Grid container spacing={1}>
                <Grid item xs={12} md={4}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.name")}
                    autoFocus
                    name="name"
                    error={touched.name && Boolean(errors.name)}
                    helpertext={touched.name && errors.name}
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    size="small"
                    className={classes.textField}
                  />
                </Grid>
                <Grid item xs={12} md={4} container alignItems="center">
                  <FormControlLabel
                    control={
                      <Field
                        as={Switch}
                        color="primary"
                        name="isDefault"
                        checked={values.isDefault}
                      />
                    }
                    label={i18n.t("whatsappModal.form.default")}
                  />
                  <FormControlLabel
                    control={
                      <Field
                        as={Switch}
                        color="primary"
                        name="allowGroup"
                        checked={values.allowGroup}
                      />
                    }
                    label={i18n.t("whatsappModal.form.group")}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    size="small"
                    className={classes.formControl}
                  >
                    <InputLabel id="groupAsTicket-selection-label">
                      {i18n.t("whatsappModal.form.groupAsTicket")}
                    </InputLabel>
                    <Field
                      as={Select}
                      name="groupAsTicket"
                      id="groupAsTicket"
                      value={values.groupAsTicket || ""}
                      required
                      label={i18n.t("whatsappModal.form.groupAsTicket")}
                      placeholder={i18n.t("whatsappModal.form.groupAsTicket")}
                      labelId="groupAsTicket-selection-label"
                      className={classes.select}
                    >
                      <MenuItem value={"disabled"}>
                        {i18n.t("whatsappModal.menuItem.disabled")}
                      </MenuItem>
                      <MenuItem value={"enabled"}>
                        {i18n.t("whatsappModal.menuItem.enabled")}
                      </MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    size="small"
                    className={classes.formControl}
                  >
                    <InputLabel id="provider-selection-label">
                      Provider WhatsApp
                    </InputLabel>
                    <Field
                      as={Select}
                      name="provider"
                      id="provider"
                      value={values.provider || "baileys"}
                      label="Provider WhatsApp"
                      labelId="provider-selection-label"
                      className={classes.select}
                    >
                      <MenuItem value={"baileys"}>Whaileys</MenuItem>
                      <MenuItem value={"whatsmeow"}>WhatsMeow</MenuItem>
                      <MenuItem value={"meta"}>Meta API (Oficial)</MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Field
                    as={TextField}
                    label="Cor da Tag"
                    name="tagColor"
                    fullWidth
                    variant="outlined"
                    margin="dense"
                    size="small"
                    className={classes.textField}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <div
                            style={{
                              backgroundColor: values.tagColor || "#7D7D7D",
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              border: "1px solid #ccc",
                            }}
                          ></div>
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            color="default"
                            onClick={() => setColorPickerModalOpen(!colorPickerModalOpen)}
                          >
                            <Colorize />
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    helperText="Cor da tag que aparece na lista de tickets"
                  />
                  {colorPickerModalOpen && (
                    <ColorBoxModal
                      open={colorPickerModalOpen}
                      currentColor={values.tagColor || ""}
                      onChange={(val) => {
                        setFieldValue("tagColor", `#${val.hex}`);
                      }}
                      handleClose={() => setColorPickerModalOpen(false)}
                    />
                  )}
                </Grid>
              </Grid>
              
              {/* Configuração Meta API */}
              {values.provider === "meta" && (
                <Box mt={2} p={2} border={1} borderColor="divider" borderRadius={1}>
                  <Typography variant="h6" gutterBottom style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Facebook color="primary" />
                    Configuração Meta API
                  </Typography>
                  
                  {whatsAppId && whatsApp?.metaAccessToken ? (
                    <Box>
                      <Alert severity="success" style={{ marginBottom: 8 }}>
                        ✅ Conectado à Meta API
                      </Alert>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        <strong>WABA ID:</strong> {whatsApp.metaWabaId || "N/A"}
                      </Typography>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        <strong>Phone Number ID:</strong> {whatsApp.metaPhoneNumberId || "N/A"}
                      </Typography>
                      <Button
                        variant="outlined"
                        color="error"
                        onClick={handleDisconnectMeta}
                        style={{ marginTop: 8 }}
                        fullWidth
                      >
                        Desconectar Meta API
                      </Button>
                    </Box>
                  ) : (
                    <Box>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        Configure suas credenciais do Facebook Developers para conectar com a Meta API oficial.
                      </Typography>
                      
                      <Box mt={2}>
                        <Field
                          as={TextField}
                          label="Meta App ID"
                          name="metaAppId"
                          value={values.metaAppId || whatsApp?.metaAppId || ""}
                          variant="outlined"
                          margin="dense"
                          fullWidth
                          size="small"
                          helperText="Obtenha em: https://developers.facebook.com/apps/ → Configurações → Básico"
                          className={classes.textField}
                        />
                      </Box>
                      
                      <Box mt={1}>
                        <Field
                          as={TextField}
                          label="Meta App Secret"
                          name="metaAppSecret"
                          type="password"
                          value={values.metaAppSecret || whatsApp?.metaAppSecret || ""}
                          variant="outlined"
                          margin="dense"
                          fullWidth
                          size="small"
                          helperText="Obtenha em: Configurações → Básico → Chave secreta do aplicativo"
                          className={classes.textField}
                        />
                      </Box>
                      
                      <Box mt={2}>
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={() => handleConnectMeta(values.metaAppId || whatsApp?.metaAppId, values.metaAppSecret || whatsApp?.metaAppSecret)}
                          fullWidth
                          startIcon={<Facebook />}
                          disabled={false} // Permite conexão manual sem App ID/Secret
                        >
                          Conectar com Meta API
                        </Button>
                        <Typography variant="caption" color="textSecondary" style={{ marginTop: 8, display: "block" }}>
                          {!whatsAppId 
                            ? "⚠️ Primeiro clique em 'Adicionar' para salvar a conexão, depois clique novamente em 'Conectar com Meta API'."
                            : "Você será redirecionado para autorizar no Facebook."}
                        </Typography>
                      </Box>
                      
                      <Box mt={2}>
                        <Accordion>
                          <AccordionSummary
                            expandIcon={<ExpandMoreIcon />}
                            aria-controls="advanced-meta-content"
                            id="advanced-meta-header"
                          >
                            <Typography variant="body2">
                              <strong>Opção Avançada</strong> - Configuração Manual
                            </Typography>
                          </AccordionSummary>
                          <AccordionDetails>
                            <Box width="100%">
                              <Typography variant="body2" color="textSecondary" gutterBottom>
                                Se você já tem um Access Token, Phone Number ID e WABA ID, pode configurar manualmente:
                              </Typography>
                              
                              <Box mt={2}>
                                <TextField
                                  label="Access Token"
                                  value={metaAdvancedAccessToken}
                                  onChange={(e) => setMetaAdvancedAccessToken(e.target.value)}
                                  variant="outlined"
                                  margin="dense"
                                  fullWidth
                                  size="small"
                                  type="password"
                                  helperText="Token de acesso da Meta API"
                                />
                              </Box>
                              
                              <Box mt={1}>
                                <TextField
                                  label="Phone Number ID"
                                  value={metaAdvancedPhoneNumberId}
                                  onChange={(e) => setMetaAdvancedPhoneNumberId(e.target.value)}
                                  variant="outlined"
                                  margin="dense"
                                  fullWidth
                                  size="small"
                                  helperText="ID do número de telefone WhatsApp Business"
                                />
                              </Box>
                              
                              <Box mt={1}>
                                <TextField
                                  label="WABA ID"
                                  value={metaAdvancedWabaId}
                                  onChange={(e) => setMetaAdvancedWabaId(e.target.value)}
                                  variant="outlined"
                                  margin="dense"
                                  fullWidth
                                  size="small"
                                  helperText="ID da WhatsApp Business Account"
                                />
                              </Box>
                              
                              <Box mt={2}>
                                <Button
                                  variant="outlined"
                                  color="primary"
                                  onClick={() => handleSaveAdvancedMeta(values)}
                                  fullWidth
                                  disabled={
                                    !whatsAppId || 
                                    !metaAdvancedAccessToken || 
                                    !metaAdvancedPhoneNumberId || 
                                    !metaAdvancedWabaId
                                  }
                                >
                                  Salvar Configuração Manual
                                </Button>
                                {(!whatsAppId) && (
                                  <Typography variant="caption" color="error" style={{ marginTop: 4, display: "block" }}>
                                    Salve a conexão primeiro antes de configurar manualmente.
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          </AccordionDetails>
                        </Accordion>
                      </Box>
                    </Box>
                  )}
                </Box>
              )}
              <Box className={classes.importMessage}>
                <Box display="flex" flexWrap="wrap" alignItems="center" gap={1}>
                  <FormControlLabel
                    label={i18n.t("whatsappModal.form.importOldMessagesEnable")}
                    labelPlacement="end"
                    control={
                      <Switch
                        size="medium"
                        checked={enableImportMessage}
                        onChange={handleEnableImportMessage}
                        name="importOldMessagesEnable"
                        color="primary"
                      />
                    }
                  />

                  {enableImportMessage && (
                    <>
                      <FormControlLabel
                        label={i18n.t(
                          "whatsappModal.form.importOldMessagesGroups"
                        )}
                        labelPlacement="end"
                        control={
                          <Switch
                            size="medium"
                            checked={importOldMessagesGroups}
                            onChange={(e) =>
                              setImportOldMessagesGroups(e.target.checked)
                            }
                            name="importOldMessagesGroups"
                            color="primary"
                          />
                        }
                      />

                      <FormControlLabel
                        label={i18n.t(
                          "whatsappModal.form.closedTicketsPostImported"
                        )}
                        labelPlacement="end"
                        control={
                          <Switch
                            size="medium"
                            checked={closedTicketsPostImported}
                            onChange={(e) =>
                              setClosedTicketsPostImported(e.target.checked)
                            }
                            name="closedTicketsPostImported"
                            color="primary"
                          />
                        }
                      />
                    </>
                  )}
                </Box>

                {enableImportMessage && (
                  <Grid container spacing={1} alignItems="center">
                    <Grid item xs={12} md={4}>
                      <Field
                        fullWidth
                        as={TextField}
                        label={i18n.t("whatsappModal.form.importOldMessages")}
                        type="datetime-local"
                        name="importOldMessages"
                        inputProps={{
                          max: moment()
                            .add(0, "minutes")
                            .format("YYYY-MM-DDTHH:mm"),
                          min: moment()
                            .add(-2, "years")
                            .format("YYYY-MM-DDTHH:mm"),
                        }}
                        InputLabelProps={{
                          shrink: true,
                        }}
                        error={
                          touched.importOldMessages &&
                          Boolean(errors.importOldMessages)
                        }
                        helpertext={
                          touched.importOldMessages && errors.importOldMessages
                        }
                        variant="outlined"
                        size="small"
                        className={classes.textField}
                        value={moment(importOldMessages).format(
                          "YYYY-MM-DDTHH:mm"
                        )}
                        onChange={(e) => {
                          setImportOldMessages(e.target.value);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Field
                        fullWidth
                        as={TextField}
                        label={i18n.t(
                          "whatsappModal.form.importRecentMessages"
                        )}
                        type="datetime-local"
                        name="importRecentMessages"
                        inputProps={{
                          max: moment()
                            .add(0, "minutes")
                            .format("YYYY-MM-DDTHH:mm"),
                          min: moment(importOldMessages).format(
                            "YYYY-MM-DDTHH:mm"
                          ),
                        }}
                        InputLabelProps={{
                          shrink: true,
                        }}
                        error={
                          touched.importRecentMessages &&
                          Boolean(errors.importRecentMessages)
                        }
                        helpertext={
                          touched.importRecentMessages &&
                          errors.importRecentMessages
                        }
                        variant="outlined"
                        size="small"
                        className={classes.textField}
                        value={moment(importRecentMessages).format(
                          "YYYY-MM-DDTHH:mm"
                        )}
                        onChange={(e) => {
                          setImportRecentMessages(e.target.value);
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={4} style={{ marginTop: "-4px" }}>
                      <FormControl
                        variant="outlined"
                        margin="dense"
                        className={classes.formControl}
                        fullWidth
                        size="small"
                      >
                        <InputLabel id="queueIdImportMessages-selection-label">
                          {i18n.t("whatsappModal.form.queueIdImportMessages")}
                        </InputLabel>
                        <Field
                          as={Select}
                          name="queueIdImportMessages"
                          id="queueIdImportMessages"
                          value={values.queueIdImportMessages || ""}
                          required={enableImportMessage}
                          label={i18n.t(
                            "whatsappModal.form.queueIdImportMessages"
                          )}
                          placeholder={i18n.t(
                            "whatsappModal.form.queueIdImportMessages"
                          )}
                          labelId="queueIdImportMessages-selection-label"
                          className={classes.select}
                        >
                          <MenuItem value={0}>&nbsp;</MenuItem>
                          {queues.map((queue) => (
                            <MenuItem key={queue.id} value={queue.id}>
                              {queue.name}
                            </MenuItem>
                          ))}
                        </Field>
                      </FormControl>
                    </Grid>
                  </Grid>
                )}
              </Box>
              {enableImportMessage && (
                <Typography variant="body2" color="error">
                  {i18n.t("whatsappModal.form.importAlert")}
                </Typography>
              )}

              <Box display="flex" alignItems="center">
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.token")}
                    type="text"
                    fullWidth
                    value={autoToken}
                    variant="outlined"
                    margin="dense"
                    size="small"
                    disabled
                    className={classes.textField}
                  />
                </Grid>
                <IconButton
                  onClick={handleRefreshToken}
                  className={classes.tokenRefresh}
                >
                  <Autorenew style={{ color: "green" }} />
                </IconButton>
                <IconButton
                  onClick={handleCopyToken}
                  className={classes.tokenRefresh}
                >
                  <FileCopy style={{ color: copied ? "blue" : "inherit" }} />
                </IconButton>
              </Box>

              <Box>
                <Typography variant="h6">
                  {i18n.t("whatsappModal.form.queueRedirection")}
                </Typography>
                <Typography variant="body2">
                  {i18n.t("whatsappModal.form.queueRedirectionDesc")}
                </Typography>
                <Grid container spacing={1}>
                  <Grid item xs={12} md={6}>
                    <FormControl
                      variant="outlined"
                      margin="dense"
                      className={classes.formControl}
                      fullWidth
                      size="small"
                    >
                      <InputLabel id="sendIdQueue-selection-label">
                        {i18n.t("whatsappModal.form.sendIdQueue")}
                      </InputLabel>
                      <Field
                        as={Select}
                        name="sendIdQueue"
                        id="sendIdQueue"
                        value={values.sendIdQueue || "0"}
                        required={values.timeSendQueue > 0}
                        label={i18n.t("whatsappModal.form.sendIdQueue")}
                        placeholder={i18n.t("whatsappModal.form.sendIdQueue")}
                        labelId="sendIdQueue-selection-label"
                        className={classes.select}
                      >
                        <MenuItem value={0}>&nbsp;</MenuItem>
                        {queues.map((queue) => (
                          <MenuItem key={queue.id} value={queue.id}>
                            {queue.name}
                          </MenuItem>
                        ))}
                      </Field>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Field
                      as={TextField}
                      label={i18n.t("whatsappModal.form.timeSendQueue")}
                      fullWidth
                      name="timeSendQueue"
                      variant="outlined"
                      margin="dense"
                      size="small"
                      error={
                        touched.timeSendQueue && Boolean(errors.timeSendQueue)
                      }
                      helpertext={touched.timeSendQueue && errors.timeSendQueue}
                      className={classes.textField}
                    />
                  </Grid>
                </Grid>
              </Box>
            </Box>
          </TabPanelContainer>

          {/* Integrations Tab */}
          <TabPanelContainer value={tab} name={"integrations"}>
            <Box className={classes.container}>
              {/* Queue Selection */}
              <QueueSelect
                selectedQueueIds={selectedQueueIds}
                onChange={(selectedIds) => handleChangeQueue(selectedIds)}
              />
              {showIntegrations && (
                <FormControl
                  variant="outlined"
                  margin="dense"
                  className={classes.formControl}
                  fullWidth
                  size="small"
                >
                  <InputLabel id="integrationId-selection-label">
                    {i18n.t("queueModal.form.integrationId")}
                  </InputLabel>
                  <Field
                    as={Select}
                    label={i18n.t("queueModal.form.integrationId")}
                    name="integrationId"
                    id="integrationId"
                    value={values.integrationId || ""}
                    variant="outlined"
                    margin="dense"
                    placeholder={i18n.t("queueModal.form.integrationId")}
                    labelId="integrationId-selection-label"
                    className={classes.select}
                  >
                    <MenuItem value={null}>{"Desabilitado"}</MenuItem>
                    {integrations.map((integration) => (
                      <MenuItem key={integration.id} value={integration.id}>
                        {integration.name}
                      </MenuItem>
                    ))}
                  </Field>
                </FormControl>
              )}
              {showOpenAi && (
                <FormControl
                  margin="dense"
                  variant="outlined"
                  fullWidth
                  size="small"
                  className={classes.formControl}
                >
                  <InputLabel>{i18n.t("whatsappModal.form.prompt")}</InputLabel>
                  <Select
                    labelId="dialog-select-prompt-label"
                    id="dialog-select-prompt"
                    name="promptId"
                    value={selectedPrompt || ""}
                    onChange={handleChangePrompt}
                    label={i18n.t("whatsappModal.form.prompt")}
                    fullWidth
                    className={classes.select}
                  >
                    {prompts.map((prompt) => (
                      <MenuItem key={prompt.id} value={prompt.id}>
                        {prompt.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Box>
          </TabPanelContainer>

          {/* Messages Tab */}
          <TabPanelContainer value={tab} name={"messages"}>
            <Box className={classes.container}>
              <Grid container>
                {/* Greeting Message */}
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.greetingMessage")}
                    multiline
                    rows={3}
                    fullWidth
                    name="greetingMessage"
                    error={
                      touched.greetingMessage && Boolean(errors.greetingMessage)
                    }
                    helpertext={
                      touched.greetingMessage && errors.greetingMessage
                    }
                    variant="outlined"
                    margin="dense"
                    size="small"
                    className={classes.textField}
                  />
                </Grid>

                {/* Completion Message */}
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.complationMessage")}
                    multiline
                    rows={3}
                    fullWidth
                    name="complationMessage"
                    error={
                      touched.complationMessage &&
                      Boolean(errors.complationMessage)
                    }
                    helpertext={
                      touched.complationMessage && errors.complationMessage
                    }
                    variant="outlined"
                    margin="dense"
                    size="small"
                    className={classes.textField}
                  />
                </Grid>

                {/* Out of Hours Message */}
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.outOfHoursMessage")}
                    multiline
                    rows={3}
                    fullWidth
                    name="outOfHoursMessage"
                    error={
                      touched.outOfHoursMessage &&
                      Boolean(errors.outOfHoursMessage)
                    }
                    helpertext={
                      touched.outOfHoursMessage && errors.outOfHoursMessage
                    }
                    variant="outlined"
                    margin="dense"
                    size="small"
                    className={classes.textField}
                  />
                </Grid>

                {/* Collective Vacation Message */}
                <Grid item xs={12} style={{ marginBottom: "10px" }}>
                  <Field
                    as={TextField}
                    label={i18n.t(
                      "whatsappModal.form.collectiveVacationMessage"
                    )}
                    multiline
                    rows={3}
                    fullWidth
                    name="collectiveVacationMessage"
                    error={
                      touched.collectiveVacationMessage &&
                      Boolean(errors.collectiveVacationMessage)
                    }
                    helpertext={
                      touched.collectiveVacationMessage &&
                      errors.collectiveVacationMessage
                    }
                    variant="outlined"
                    margin="dense"
                    size="small"
                    className={classes.textField}
                  />
                </Grid>

                {/* Collective Vacation Dates */}
                <Grid container spacing={1}>
                  <Grid item xs={12} md={6}>
                    <Field
                      fullWidth
                      as={TextField}
                      label={i18n.t(
                        "whatsappModal.form.collectiveVacationStart"
                      )}
                      type="date"
                      name="collectiveVacationStart"
                      required={values.collectiveVacationMessage?.length > 0}
                      inputProps={{
                        min: moment().add(-10, "days").format("YYYY-MM-DD"),
                      }}
                      InputLabelProps={{
                        shrink: true,
                      }}
                      error={
                        touched.collectiveVacationStart &&
                        Boolean(errors.collectiveVacationStart)
                      }
                      helpertext={
                        touched.collectiveVacationStart &&
                        errors.collectiveVacationStart
                      }
                      variant="outlined"
                      size="small"
                      className={classes.textField}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Field
                      fullWidth
                      as={TextField}
                      label={i18n.t("whatsappModal.form.collectiveVacationEnd")}
                      type="date"
                      name="collectiveVacationEnd"
                      required={values.collectiveVacationMessage?.length > 0}
                      inputProps={{
                        min: moment().add(-10, "days").format("YYYY-MM-DD"),
                      }}
                      InputLabelProps={{
                        shrink: true,
                      }}
                      error={
                        touched.collectiveVacationEnd &&
                        Boolean(errors.collectiveVacationEnd)
                      }
                      helpertext={
                        touched.collectiveVacationEnd &&
                        errors.collectiveVacationEnd
                      }
                      variant="outlined"
                      size="small"
                      className={classes.textField}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Box>
          </TabPanelContainer>

          {/* Chatbot Tab */}
          <TabPanelContainer value={tab} name={"chatbot"}>
            <Box className={classes.container}>
              <Grid container spacing={1}>
                {/* Time to Create New Ticket */}
                <Grid item xs={12} md={4}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.timeCreateNewTicket")}
                    fullWidth
                    name="timeCreateNewTicket"
                    variant="outlined"
                    margin="dense"
                    size="small"
                    error={
                      touched.timeCreateNewTicket &&
                      Boolean(errors.timeCreateNewTicket)
                    }
                    helpertext={
                      touched.timeCreateNewTicket && errors.timeCreateNewTicket
                    }
                    className={classes.textField}
                  />
                </Grid>

                {/* Max Uses of Bot Queues */}
                <Grid item xs={12} md={4}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.maxUseBotQueues")}
                    fullWidth
                    name="maxUseBotQueues"
                    variant="outlined"
                    margin="dense"
                    size="small"
                    error={
                      touched.maxUseBotQueues && Boolean(errors.maxUseBotQueues)
                    }
                    helpertext={
                      touched.maxUseBotQueues && errors.maxUseBotQueues
                    }
                    className={classes.textField}
                  />
                </Grid>

                {/* Time to Use Bot Queues */}
                <Grid item xs={12} md={4}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.timeUseBotQueues")}
                    fullWidth
                    name="timeUseBotQueues"
                    variant="outlined"
                    margin="dense"
                    size="small"
                    error={
                      touched.timeUseBotQueues &&
                      Boolean(errors.timeUseBotQueues)
                    }
                    helpertext={
                      touched.timeUseBotQueues && errors.timeUseBotQueues
                    }
                    className={classes.textField}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={1}>
                {/* Expires Ticket */}
                <Grid item xs={12} md={6}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.expiresTicket")}
                    fullWidth
                    name="expiresTicket"
                    required={values.timeInactiveMessage > 0}
                    variant="outlined"
                    margin="dense"
                    size="small"
                    error={
                      touched.expiresTicket && Boolean(errors.expiresTicket)
                    }
                    helpertext={touched.expiresTicket && errors.expiresTicket}
                    className={classes.textField}
                  />
                </Grid>

                {/* When Expires Ticket */}
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    size="small"
                    className={classes.formControl}
                  >
                    <InputLabel id="whenExpiresTicket-selection-label">
                      {i18n.t("whatsappModal.form.whenExpiresTicket")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("whatsappModal.form.whenExpiresTicket")}
                      labelId="whenExpiresTicket-selection-label"
                      id="whenExpiresTicket"
                      name="whenExpiresTicket"
                      className={classes.select}
                    >
                      <MenuItem value={"0"}>
                        {i18n.t("whatsappModal.form.closeLastMessageOptions1")}
                      </MenuItem>
                      <MenuItem value={"1"}>
                        {i18n.t("whatsappModal.form.closeLastMessageOptions2")}
                      </MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
              </Grid>

              {/* Expires Inactive Message */}
              <Box>
                <Field
                  as={TextField}
                  label={i18n.t("whatsappModal.form.expiresInactiveMessage")}
                  multiline
                  rows={3}
                  fullWidth
                  name="expiresInactiveMessage"
                  error={
                    touched.expiresInactiveMessage &&
                    Boolean(errors.expiresInactiveMessage)
                  }
                  helpertext={
                    touched.expiresInactiveMessage &&
                    errors.expiresInactiveMessage
                  }
                  variant="outlined"
                  margin="dense"
                  size="small"
                  className={classes.textField}
                />
              </Box>

              {/* Time Inactive Message */}
              <Box>
                <Field
                  as={TextField}
                  label={i18n.t("whatsappModal.form.timeInactiveMessage")}
                  fullWidth
                  name="timeInactiveMessage"
                  variant="outlined"
                  margin="dense"
                  size="small"
                  error={
                    touched.timeInactiveMessage &&
                    Boolean(errors.timeInactiveMessage)
                  }
                  helpertext={
                    touched.timeInactiveMessage && errors.timeInactiveMessage
                  }
                  className={classes.textField}
                />
              </Box>

              {/* Inactive Message */}
              <Box>
                <Field
                  as={TextField}
                  label={i18n.t("whatsappModal.form.inactiveMessage")}
                  multiline
                  rows={3}
                  fullWidth
                  name="inactiveMessage"
                  error={
                    touched.inactiveMessage && Boolean(errors.inactiveMessage)
                  }
                  helpertext={touched.inactiveMessage && errors.inactiveMessage}
                  variant="outlined"
                  margin="dense"
                  size="small"
                  className={classes.textField}
                />
              </Box>
            </Box>
          </TabPanelContainer>

          {/* NPS Tab */}
          <TabPanelContainer value={tab} name={"nps"}>
            <Box className={classes.container}>
              {/* Rating Message */}
              <Box>
                <Field
                  as={TextField}
                  label={i18n.t("whatsappModal.form.ratingMessage")}
                  multiline
                  rows={3}
                  fullWidth
                  name="ratingMessage"
                  error={touched.ratingMessage && Boolean(errors.ratingMessage)}
                  helpertext={touched.ratingMessage && errors.ratingMessage}
                  variant="outlined"
                  margin="dense"
                  size="small"
                  className={classes.textField}
                />
              </Box>
              <Grid container spacing={1}>
                {/* Max Uses of Bot Queues NPS */}
                <Grid item xs={12} md={6}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.maxUseBotQueuesNPS")}
                    fullWidth
                    name="maxUseBotQueuesNPS"
                    variant="outlined"
                    margin="dense"
                    size="small"
                    error={
                      touched.maxUseBotQueuesNPS &&
                      Boolean(errors.maxUseBotQueuesNPS)
                    }
                    helpertext={
                      touched.maxUseBotQueuesNPS && errors.maxUseBotQueuesNPS
                    }
                    className={classes.textField}
                  />
                </Grid>

                {/* Expires Ticket NPS */}
                <Grid item xs={12} md={6}>
                  <Field
                    as={TextField}
                    label={i18n.t("whatsappModal.form.expiresTicketNPS")}
                    fullWidth
                    name="expiresTicketNPS"
                    variant="outlined"
                    margin="dense"
                    size="small"
                    error={
                      touched.expiresTicketNPS &&
                      Boolean(errors.expiresTicketNPS)
                    }
                    helpertext={
                      touched.expiresTicketNPS && errors.expiresTicketNPS
                    }
                    className={classes.textField}
                  />
                </Grid>
              </Grid>
            </Box>
          </TabPanelContainer>

          {/* Templates Tab - apenas para Meta API */}
          {(whatsApp?.provider === "meta" || values.provider === "meta") && (
            <TabPanelContainer value={tab} name={"templates"}>
              <Box className={classes.container}>
                <Typography variant="h6" style={{ marginBottom: 16 }}>
                  Gerenciar Templates Meta API
                </Typography>
                <Alert severity="info" style={{ marginBottom: 16 }}>
                  Templates são necessários para iniciar conversas ou enviar mensagens para contatos inativos (fora da janela de 24 horas).
                </Alert>
                {whatsAppId && (
                  <Box>
                    <Box display="flex" gap={1} style={{ marginBottom: 16 }}>
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={handleLoadTemplates}
                        disabled={templatesLoading}
                      >
                        {templatesLoading ? <CircularProgress size={24} style={{ marginRight: 8 }} /> : null}
                        Carregar Templates
                      </Button>
                      <Button
                        variant="outlined"
                        color="primary"
                        onClick={handleOpenCreateTemplate}
                      >
                        Criar Template
                      </Button>
                    </Box>
                    {templates.length > 0 && (
                      <Box>
                        <Typography variant="subtitle1" style={{ marginTop: 16, marginBottom: 8 }}>
                          Templates Disponíveis ({templates.length})
                        </Typography>
                        {templates.map((template) => (
                          <Paper key={template.id || template.name} style={{ padding: 16, marginBottom: 8 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                              <Box flex={1}>
                                <Typography variant="body1" style={{ fontWeight: "bold" }}>
                                  {template.name}
                                </Typography>
                                <Typography variant="body2" color="textSecondary" style={{ marginTop: 4 }}>
                                  Idioma: {template.language} | Categoria: {template.category} | Status:{" "}
                                  <span style={{ 
                                    color: template.status === "APPROVED" ? "green" : 
                                           template.status === "REJECTED" ? "red" : 
                                           template.status === "PENDING" ? "orange" : "gray",
                                    fontWeight: "bold"
                                  }}>
                                    {template.status}
                                  </span>
                                </Typography>
                                {template.status === "REJECTED" && template.rejectionReason && (
                                  <Alert severity="error" style={{ marginTop: 8, fontSize: "0.875rem" }}>
                                    <Typography variant="body2" style={{ fontWeight: "bold", marginBottom: 4 }}>
                                      Motivo da Rejeição:
                                    </Typography>
                                    <Typography variant="body2">
                                      {template.rejectionReason}
                                    </Typography>
                                  </Alert>
                                )}
                                {template.status === "PENDING" && (
                                  <Alert severity="info" style={{ marginTop: 8, fontSize: "0.875rem" }}>
                                    <Typography variant="body2">
                                      Template aguardando aprovação da Meta. Isso pode levar de 1 a 48 horas.
                                    </Typography>
                                  </Alert>
                                )}
                              </Box>
                              <IconButton
                                size="small"
                                color="secondary"
                                onClick={() => handleDeleteTemplate(template.name)}
                                disabled={templatesLoading}
                                style={{ marginLeft: 8 }}
                              >
                                <DeleteOutlineIcon />
                              </IconButton>
                            </Box>
                          </Paper>
                        ))}
                      </Box>
                    )}
                    {templates.length === 0 && !templatesLoading && (
                      <Typography variant="body2" color="textSecondary">
                        Nenhum template encontrado. Crie templates no Facebook Developer Console.
                      </Typography>
                    )}
                  </Box>
                )}
                {!whatsAppId && (
                  <Alert severity="warning">
                    Salve a conexão primeiro para gerenciar templates.
                  </Alert>
                )}
              </Box>
            </TabPanelContainer>
          )}

          {/* Schedules Tab */}
          {tab === "schedules" && schedulesEnabled && (
            <TabPanelContainer value={tab} name={"schedules"}>
              <Box className={classes.container}>
                <SchedulesForm
                  loading={false}
                  onSubmit={handleSaveSchedules}
                  initialValues={schedules}
                  labelSaveButton={i18n.t("whatsappModal.buttons.okAdd")}
                />
              </Box>
            </TabPanelContainer>
          )}

          {/* FlowBuilder Tab */}
          <TabPanelContainer value={tab} name={"flowbuilder"}>
            <Box className={classes.container}>
              <Box className={classes.sectionContainer}>
                <Typography variant="h6" className={classes.sectionTitle}>
                  Fluxo de Boas-Vindas
                </Typography>
                <Typography variant="body2" color="textSecondary" style={{ marginBottom: 12 }}>
                  Fluxo que será executado quando o cliente enviar a primeira mensagem
                </Typography>
                <FormControl variant="outlined" margin="dense" className={classes.formControl} fullWidth>
                  <InputLabel>Fluxo de Boas-Vindas</InputLabel>
                  <Select
                    value={flowIdWelcome !== null && flowIdWelcome !== undefined ? String(flowIdWelcome) : ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      console.log('🔵 [WhatsAppModal] Fluxo de Boas-Vindas selecionado:', value);
                      console.log('🔵 [WhatsAppModal] Fluxo encontrado:', flows.find(f => String(f.id) === value));
                      const selectedFlow = flows.find(f => String(f.id) === value);
                      if (value === "") {
                        setFlowIdWelcome(null);
                      } else if (selectedFlow) {
                        const flowId = Number(selectedFlow.id);
                        console.log('🔵 [WhatsAppModal] Definindo flowIdWelcome como:', flowId);
                        setFlowIdWelcome(flowId);
                      } else {
                        console.warn('🔵 [WhatsAppModal] Fluxo não encontrado para value:', value);
                        setFlowIdWelcome(value ? parseInt(value, 10) : null);
                      }
                    }}
                    label="Fluxo de Boas-Vindas"
                  >
                    <MenuItem value="">Desabilitado</MenuItem>
                    {flows.map((flow) => (
                      <MenuItem key={flow.id} value={String(flow.id)}>
                        {flow.name} {flow.active !== undefined && (flow.active ? '(Ativo)' : '(Desativado)')}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box className={classes.sectionContainer} style={{ marginTop: 16 }}>
                <Typography variant="h6" className={classes.sectionTitle}>
                  Fluxo de Segunda Interação
                </Typography>
                <Typography variant="body2" color="textSecondary" style={{ marginBottom: 12 }}>
                  Fluxo que será executado quando o cliente já tiver enviado mensagem antes (não é a primeira mensagem)
                </Typography>
                <FormControl variant="outlined" margin="dense" className={classes.formControl} fullWidth>
                  <InputLabel>Fluxo de Segunda Interação</InputLabel>
                  <Select
                    value={flowIdReturning !== null && flowIdReturning !== undefined ? String(flowIdReturning) : ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      console.log('🟢 [WhatsAppModal] Fluxo de Segunda Interação selecionado:', value);
                      console.log('🟢 [WhatsAppModal] Fluxo encontrado:', flows.find(f => String(f.id) === value));
                      const selectedFlow = flows.find(f => String(f.id) === value);
                      if (value === "") {
                        setFlowIdReturning(null);
                      } else if (selectedFlow) {
                        const flowId = Number(selectedFlow.id);
                        console.log('🟢 [WhatsAppModal] Definindo flowIdReturning como:', flowId);
                        setFlowIdReturning(flowId);
                      } else {
                        console.warn('🟢 [WhatsAppModal] Fluxo não encontrado para value:', value);
                        setFlowIdReturning(value ? parseInt(value, 10) : null);
                      }
                    }}
                    label="Fluxo de Segunda Interação"
                  >
                    <MenuItem value="">Desabilitado</MenuItem>
                    {flows.map((flow) => (
                      <MenuItem key={flow.id} value={String(flow.id)}>
                        {flow.name} {flow.active !== undefined && (flow.active ? '(Ativo)' : '(Desativado)')}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </TabPanelContainer>
        </Box>
      </Box>
    );
  };

  return (
    <>
    <Formik
      initialValues={whatsApp}
      enableReinitialize={true}
      validationSchema={SessionSchema}
      onSubmit={(values, actions) => {
        setTimeout(() => {
          handleSaveWhatsApp(values);
          actions.setSubmitting(false);
        }, 400);
      }}
    >
      {({ touched, errors, isSubmitting, values, setFieldValue }) => (
        <StandardModal
          open={open}
          onClose={handleClose}
          maxWidth="md"
          title={
            whatsAppId
              ? i18n.t("whatsappModal.title.edit")
              : i18n.t("whatsappModal.title.add")
          }
          titleIcon={<SettingsIcon />}
          showFooter={true}
          primaryButton={{
            text: whatsAppId
              ? i18n.t("whatsappModal.buttons.okEdit")
              : i18n.t("whatsappModal.buttons.okAdd"),
            color: "primary",
            onClick: () => {
              document
                .getElementById("whatsappForm")
                .dispatchEvent(
                  new Event("submit", { cancelable: true, bubbles: true })
                );
            },
            disabled: isSubmitting,
            loading: isSubmitting,
          }}
          secondaryButton={{
            text: i18n.t("whatsappModal.buttons.cancel"),
            color: "secondary",
            onClick: handleClose,
            disabled: isSubmitting,
          }}
        >
          <Form id="whatsappForm">
            <AutoEnableAllowGroup
              values={values}
              setFieldValue={setFieldValue}
            />
            {renderDialogContent({ touched, errors, values, setFieldValue })}
          </Form>
        </StandardModal>
      )}
    </Formik>
    
    {/* Modal de seleção de WABA/Número (se múltiplas WABAs) - Fora do Formik */}
    <MetaConfigModal
      open={metaConfigModalOpen}
      onClose={(success) => {
        setMetaConfigModalOpen(false);
        if (success) {
          // Recarregar dados do WhatsApp
          if (whatsAppId) {
            api.get(`whatsapp/${whatsAppId}?session=0`).then(({ data }) => {
              setWhatsApp(data);
            });
          }
        }
      }}
      whatsappId={whatsAppId}
      accessToken={metaAccessToken}
    />
    
    {/* Modal de criação de template */}
    <CreateTemplateModal
      open={createTemplateModalOpen}
      onClose={() => setCreateTemplateModalOpen(false)}
      whatsappId={whatsAppId}
      onTemplateCreated={() => {
        // Recarregar templates após criação
        if (whatsAppId) {
          handleLoadTemplates();
        }
      }}
    />
  </>
  );
};

export default React.memo(WhatsAppModal);
