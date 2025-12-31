import React, { useEffect, useState, useContext } from "react";

import Grid from "@material-ui/core/Grid";
import FormControl from "@material-ui/core/FormControl";
import FormHelperText from "@material-ui/core/FormHelperText";
import Radio from "@material-ui/core/Radio";
import InputLabel from "@material-ui/core/InputLabel";
import Select from "@material-ui/core/Select";
import MenuItem from "@material-ui/core/MenuItem";
import Button from "@material-ui/core/Button";
import { Settings as SettingsIcon } from "@material-ui/icons";

import useSettings from "../../hooks/useSettings";

import { makeStyles } from "@material-ui/core/styles";
import { grey, blue } from "@material-ui/core/colors";

import { Tab, Tabs, TextField, Typography, Tooltip } from "@material-ui/core";
import { i18n } from "../../translate/i18n";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import { useToast } from "../../hooks/useToast";
import AiTranscriberModal from "./AiTranscriberModal";
import AiTextCorrectorModal from "./AiTextCorrectorModal";
import usePlans from "../../hooks/usePlans";
import { AuthContext } from "../../context/Auth/AuthContext";
import {
  Users as UsersIcon,
  Star as StarIcon,
  ThumbsUp as ThumbsUpIcon,
  Shuffle as ShuffleIcon,
  ArrowLeftRight as ArrowLeftRightIcon,
  Phone as PhoneIcon,
  Send as SendIcon,
  MessageSquare as MessageSquareIcon,
  ListOrdered as ListOrderedIcon,
  LogOut as LogOutIcon,
  Mic as MicIcon,
  Shield as ShieldIcon,
  Tag as TagIcon,
  Bell as BellIcon,
  Calendar as CalendarIcon,
  Edit as EditIcon,
} from "lucide-react";

const useStyles = makeStyles((theme) => ({
  container: {
    paddingTop: theme.spacing(4),
    paddingBottom: theme.spacing(4),
  },
  fixedHeightPaper: {
    padding: theme.spacing(2),
    display: "flex",
    overflow: "auto",
    flexDirection: "column",
    height: 240,
  },
  cardAvatar: {
    fontSize: "55px",
    color: grey[500],
    backgroundColor: "#ffffff",
    width: theme.spacing(7),
    height: theme.spacing(7),
  },
  cardTitle: {
    fontSize: "18px",
    color: blue[700],
  },
  cardSubtitle: {
    color: grey[600],
    fontSize: "14px",
  },
  alignRight: {
    textAlign: "right",
  },
  fullWidth: {
    width: "100%",
  },
  selectContainer: {
    width: "100%",
    textAlign: "left",
  },
  tab: {
    backgroundColor: theme.mode === "light" ? "#f2f2f2" : "#7f7f7f",
    borderRadius: 4,
    width: "100%",
    "& .MuiTabs-flexContainer": {
      justifyContent: "center",
    },
  },
  optionCard: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    border: `1px solid ${theme.mode === "light" ? "#e0e0e0" : "#333"}`,
    borderRadius: 10,
    padding: theme.spacing(1.25, 1.5),
    height: 88,
    cursor: "pointer",
    backgroundColor: theme.mode === "light" ? "#fff" : "#1e1e1e",
    transition: "background-color 0.15s ease, border-color 0.15s ease",
    "&:hover": {
      backgroundColor:
        theme.mode === "light"
          ? "rgba(30,58,138,0.05)"
          : "rgba(96,165,250,0.08)",
    },
  },
  optionCardActive: {
    borderColor: theme.palette.primary.main,
    backgroundColor:
      theme.mode === "light" ? "rgba(30,58,138,0.06)" : "rgba(96,165,250,0.12)",
  },
  optionInfo: {
    display: "flex",
    alignItems: "center",
    minWidth: 0,
    gap: 10,
  },
  optionIcon: {
    width: 20,
    height: 20,
    flexShrink: 0,
    color: theme.mode === "light" ? "#212121" : "#fff",
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: 500,
    color: theme.mode === "light" ? "#212121" : "#fff",
  },
  optionTextWrap: {
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  optionSubtitle: {
    fontSize: 12,
    color: theme.mode === "light" ? "#616161" : "#bbb",
    overflow: "hidden",
    textOverflow: "ellipsis",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  },
}));

const OptionCard = ({ Icon, title, subtitle, checked, onToggle, disabled, actionButton }) => {
  const classes = useStyles();
  return (
    <div>
      <div
        className={`${classes.optionCard} ${
          checked ? classes.optionCardActive : ""
        }`}
        onClick={() => (!disabled ? onToggle(!checked) : null)}
        role="button"
        aria-pressed={checked}
      >
        <div className={classes.optionInfo}>
          {Icon ? <Icon className={classes.optionIcon} /> : null}
          <div className={classes.optionTextWrap}>
            <div className={classes.optionTitle}>{title}</div>
            {subtitle ? (
              <Tooltip title={subtitle} arrow placement="top">
                <div className={classes.optionSubtitle}>{subtitle}</div>
              </Tooltip>
            ) : null}
          </div>
        </div>
        <Radio color="primary" checked={!!checked} disabled={!!disabled} />
      </div>
      {checked && actionButton && (
        <div 
          style={{ 
            marginTop: 8, 
            display: 'flex', 
            justifyContent: 'flex-end',
            paddingRight: 4
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {actionButton}
        </div>
      )}
    </div>
  );
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function runWithMinDelay(promise, minMs = 500) {
  const started = Date.now();
  const result = await promise;
  const elapsed = Date.now() - started;
  if (elapsed < minMs) {
    await delay(minMs - elapsed);
  }
  return result;
}

export default function Options(props) {
  const { oldSettings, settings, scheduleTypeChanged, user } = props;

  const classes = useStyles();
  const { user: authUser } = useContext(AuthContext);
  const { getPlanCompany } = usePlans();
  const [planAllowsAiTranscriber, setPlanAllowsAiTranscriber] = useState(false);
  const [planAllowsTextCorrector, setPlanAllowsTextCorrector] = useState(false);
  const [userRating, setUserRating] = useState("disabled");
  const [scheduleType, setScheduleType] = useState("disabled");

  const [loadingUserRating, setLoadingUserRating] = useState(false);
  const [loadingScheduleType, setLoadingScheduleType] = useState(false);

  const [userCreation, setUserCreation] = useState("disabled");
  const [loadingUserCreation, setLoadingUserCreation] = useState(false);

  const [SendGreetingAccepted, setSendGreetingAccepted] = useState("enabled");
  const [loadingSendGreetingAccepted, setLoadingSendGreetingAccepted] =
    useState(false);

  const [UserRandom, setUserRandom] = useState("enabled");
  const [loadingUserRandom, setLoadingUserRandom] = useState(false);

  const [SettingsTransfTicket, setSettingsTransfTicket] = useState("enabled");
  const [loadingSettingsTransfTicket, setLoadingSettingsTransfTicket] =
    useState(false);

  const [AcceptCallWhatsapp, setAcceptCallWhatsapp] = useState("enabled");
  const [loadingAcceptCallWhatsapp, setLoadingAcceptCallWhatsapp] =
    useState(false);

  const [sendSignMessage, setSendSignMessage] = useState("enabled");
  const [loadingSendSignMessage, setLoadingSendSignMessage] = useState(false);

  const [sendGreetingMessageOneQueues, setSendGreetingMessageOneQueues] =
    useState("enabled");
  const [
    loadingSendGreetingMessageOneQueues,
    setLoadingSendGreetingMessageOneQueues,
  ] = useState(false);

  const [sendQueuePosition, setSendQueuePosition] = useState("enabled");
  const [loadingSendQueuePosition, setLoadingSendQueuePosition] =
    useState(false);

  const [sendFarewellWaitingTicket, setSendFarewellWaitingTicket] =
    useState("enabled");
  const [
    loadingSendFarewellWaitingTicket,
    setLoadingSendFarewellWaitingTicket,
  ] = useState(false);

  const [acceptAudioMessageContact, setAcceptAudioMessageContact] =
    useState("enabled");
  const [
    loadingAcceptAudioMessageContact,
    setLoadingAcceptAudioMessageContact,
  ] = useState(false);

  //LGPD
  const [enableLGPD, setEnableLGPD] = useState("disabled");
  const [loadingEnableLGPD, setLoadingEnableLGPD] = useState(false);

  const [lgpdMessage, setLGPDMessage] = useState("");
  const [loadinglgpdMessage, setLoadingLGPDMessage] = useState(false);

  const [lgpdLink, setLGPDLink] = useState("");
  const [loadingLGPDLink, setLoadingLGPDLink] = useState(false);

  const [lgpdDeleteMessage, setLGPDDeleteMessage] = useState("disabled");
  const [loadingLGPDDeleteMessage, setLoadingLGPDDeleteMessage] =
    useState(false);

  const [lgpdConsent, setLGPDConsent] = useState("disabled");
  const [loadingLGPDConsent, setLoadingLGPDConsent] = useState(false);

  const [lgpdHideNumber, setLGPDHideNumber] = useState("disabled");
  const [loadingLGPDHideNumber, setLoadingLGPDHideNumber] = useState(false);

  // Tag obrigatoria
  const [requiredTag, setRequiredTag] = useState("enabled");
  const [loadingRequiredTag, setLoadingRequiredTag] = useState(false);

  // Fechar ticket ao transferir para outro setor
  const [closeTicketOnTransfer, setCloseTicketOnTransfer] = useState(false);
  const [loadingCloseTicketOnTransfer, setLoadingCloseTicketOnTransfer] =
    useState(false);

  //MENSAGENS CUSTOMIZADAS
  const [transferMessage, setTransferMessage] = useState("");
  const [loadingTransferMessage, setLoadingTransferMessage] = useState(false);

  const [greetingAcceptedMessage, setGreetingAcceptedMessage] = useState("");
  const [loadingGreetingAcceptedMessage, setLoadingGreetingAcceptedMessage] =
    useState(false);

  const [AcceptCallWhatsappMessage, setAcceptCallWhatsappMessage] =
    useState("");
  const [
    loadingAcceptCallWhatsappMessage,
    setLoadingAcceptCallWhatsappMessage,
  ] = useState(false);

  const [sendQueuePositionMessage, setSendQueuePositionMessage] = useState("");
  const [loadingSendQueuePositionMessage, setLoadingSendQueuePositionMessage] =
    useState(false);

  const [showNotificationPending, setShowNotificationPending] = useState(false);
  const [loadingShowNotificationPending, setLoadingShowNotificationPending] =
    useState(false);

  const [useAiTranscriber, setUseAiTranscriber] = useState("disabled");
  const [loadingUseAiTranscriber, setLoadingUseAiTranscriber] = useState(false);
  const [aiTranscriberModalOpen, setAiTranscriberModalOpen] = useState(false);

  const [useTextCorrector, setUseTextCorrector] = useState("disabled");
  const [loadingUseTextCorrector, setLoadingUseTextCorrector] = useState(false);
  const [textCorrectorModalOpen, setTextCorrectorModalOpen] = useState(false);

  const { update: updateUserCreation } = useSettings();

  const { update } = useCompanySettings();

  const isSuper = () => {
    return user.super;
  };

  useEffect(() => {
    const checkPlanAccess = async () => {
      if (!authUser?.companyId) return;

      try {
        const planConfigs = await getPlanCompany({}, authUser.companyId);
        setPlanAllowsAiTranscriber(planConfigs?.plan?.useAiTranscriber || false);
        setPlanAllowsTextCorrector(planConfigs?.plan?.useTextCorrector || false);
      } catch (error) {
        console.error("Error checking plan access:", error);
        setPlanAllowsAiTranscriber(false);
        setPlanAllowsTextCorrector(false);
      }
    };

    checkPlanAccess();
  }, [authUser?.companyId, getPlanCompany]);

  const toast = useToast();
  const toastToggle = (on) =>
    toast.success(
      on
        ? i18n.t("settings.settings.options.enabled")
        : i18n.t("settings.settings.options.disabled")
    );

  const scheduleOptions = [
    {
      key: "disabled",
      label: i18n.t("settings.settings.options.disabled"),
      Icon: CalendarIcon,
    },
    {
      key: "queue",
      label: i18n.t("settings.settings.options.queueManagement"),
      Icon: CalendarIcon,
    },
    {
      key: "company",
      label: i18n.t("settings.settings.options.companyManagement"),
      Icon: CalendarIcon,
    },
    {
      key: "connection",
      label: i18n.t("settings.settings.options.connectionManagement"),
      Icon: CalendarIcon,
    },
  ];

  useEffect(() => {
    if (Array.isArray(oldSettings) && oldSettings.length) {
      const userPar = oldSettings.find((s) => s.key === "userCreation");

      if (userPar) {
        setUserCreation(userPar.value);
      }
    }
  }, [oldSettings]);

  useEffect(() => {
    for (const [key, value] of Object.entries(settings)) {
      if (key === "userRating") setUserRating(value);
      if (key === "scheduleType") setScheduleType(value);
      if (key === "acceptCallWhatsapp") setAcceptCallWhatsapp(value);
      if (key === "userRandom") setUserRandom(value);
      if (key === "sendGreetingMessageOneQueues")
        setSendGreetingMessageOneQueues(value);
      if (key === "sendSignMessage") setSendSignMessage(value);
      if (key === "sendFarewellWaitingTicket")
        setSendFarewellWaitingTicket(value);
      if (key === "sendGreetingAccepted") setSendGreetingAccepted(value);
      if (key === "sendQueuePosition") setSendQueuePosition(value);
      if (key === "acceptAudioMessageContact")
        setAcceptAudioMessageContact(value);
      if (key === "enableLGPD") setEnableLGPD(value);
      if (key === "requiredTag") setRequiredTag(value);
      if (key === "lgpdDeleteMessage") setLGPDDeleteMessage(value);
      if (key === "lgpdHideNumber") setLGPDHideNumber(value);
      if (key === "lgpdConsent") setLGPDConsent(value);
      if (key === "lgpdMessage") setLGPDMessage(value);
      if (key === "sendMsgTransfTicket") setSettingsTransfTicket(value);
      if (key === "lgpdLink") setLGPDLink(value);
      if (key === "closeTicketOnTransfer") setCloseTicketOnTransfer(value);
      if (key === "transferMessage") setTransferMessage(value);
      if (key === "greetingAcceptedMessage") setGreetingAcceptedMessage(value);
      if (key === "AcceptCallWhatsappMessage")
        setAcceptCallWhatsappMessage(value);
      if (key === "sendQueuePositionMessage")
        setSendQueuePositionMessage(value);
      if (key === "showNotificationPending") setShowNotificationPending(value);
      if (key === "useAiTranscriber") setUseAiTranscriber(value || "disabled");
      if (key === "useTextCorrector") setUseTextCorrector(value || "disabled");
    }
  }, [settings]);

  async function handleChangeUserCreation(value) {
    setUserCreation(value);
    setLoadingUserCreation(true);
    try {
      await runWithMinDelay(
        updateUserCreation({ key: "userCreation", value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingUserCreation(false);
  }

  async function handleChangeUserRating(value) {
    setUserRating(value);
    setLoadingUserRating(true);
    try {
      await runWithMinDelay(update({ column: "userRating", data: value }), 500);
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingUserRating(false);
  }

  async function handleScheduleType(value) {
    setScheduleType(value);
    setLoadingScheduleType(true);
    try {
      await runWithMinDelay(
        update({ column: "scheduleType", data: value }),
        500
      );
      const opt = scheduleOptions.find((o) => o.key === value);
      if (opt)
        toast.success(
          `${i18n.t("settings.settings.options.officeScheduling")}: ${
            opt.label
          }`
        );
    } catch (e) {
      toast.error(e);
    }
    setLoadingScheduleType(false);
    if (typeof scheduleTypeChanged === "function") {
      scheduleTypeChanged(value);
    }
  }

  async function handleLGPDMessage(value) {
    setLGPDMessage(value);
    setLoadingLGPDMessage(true);
    try {
      await runWithMinDelay(
        update({
          column: "lgpdMessage",
          data: value,
        }),
        500
      );
    } catch (e) {
      toast.error(e);
    }
    setLoadingLGPDMessage(false);
  }

  async function handletransferMessage(value) {
    setTransferMessage(value);
    setLoadingTransferMessage(true);
    try {
      await runWithMinDelay(
        update({
          column: "transferMessage",
          data: value,
        }),
        500
      );
    } catch (e) {
      toast.error(e);
    }
    setLoadingTransferMessage(false);
  }

  async function handleGreetingAcceptedMessage(value) {
    setGreetingAcceptedMessage(value);
    setLoadingGreetingAcceptedMessage(true);
    try {
      await runWithMinDelay(
        update({
          column: "greetingAcceptedMessage",
          data: value,
        }),
        500
      );
    } catch (e) {
      toast.error(e);
    }
    setLoadingGreetingAcceptedMessage(false);
  }

  async function handleAcceptCallWhatsappMessage(value) {
    setAcceptCallWhatsappMessage(value);
    setLoadingAcceptCallWhatsappMessage(true);
    try {
      await runWithMinDelay(
        update({
          column: "AcceptCallWhatsappMessage",
          data: value,
        }),
        500
      );
    } catch (e) {
      toast.error(e);
    }
    setLoadingAcceptCallWhatsappMessage(false);
  }

  async function handlesendQueuePositionMessage(value) {
    setSendQueuePositionMessage(value);
    setLoadingSendQueuePositionMessage(true);
    try {
      await runWithMinDelay(
        update({
          column: "sendQueuePositionMessage",
          data: value,
        }),
        500
      );
    } catch (e) {
      toast.error(e);
    }
    setLoadingSendQueuePositionMessage(false);
  }

  async function handleShowNotificationPending(value) {
    setShowNotificationPending(value);
    setLoadingShowNotificationPending(true);
    try {
      await runWithMinDelay(
        update({
          column: "showNotificationPending",
          data: value,
        }),
        500
      );
      toastToggle(!!value);
    } catch (e) {
      toast.error(e);
    }
    setLoadingShowNotificationPending(false);
  }

  async function handleLGPDLink(value) {
    setLGPDLink(value);
    setLoadingLGPDLink(true);
    try {
      await runWithMinDelay(
        update({
          column: "lgpdLink",
          data: value,
        }),
        500
      );
    } catch (e) {
      toast.error(e);
    }
    setLoadingLGPDLink(false);
  }

  async function handleLGPDDeleteMessage(value) {
    setLGPDDeleteMessage(value);
    setLoadingLGPDDeleteMessage(true);
    try {
      await runWithMinDelay(
        update({ column: "lgpdDeleteMessage", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingLGPDDeleteMessage(false);
  }

  async function handleLGPDConsent(value) {
    setLGPDConsent(value);
    setLoadingLGPDConsent(true);
    try {
      await runWithMinDelay(
        update({ column: "lgpdConsent", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingLGPDConsent(false);
  }

  async function handleLGPDHideNumber(value) {
    setLGPDHideNumber(value);
    setLoadingLGPDHideNumber(true);
    try {
      await runWithMinDelay(
        update({ column: "lgpdHideNumber", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingLGPDHideNumber(false);
  }

  async function handleSendGreetingAccepted(value) {
    setSendGreetingAccepted(value);
    setLoadingSendGreetingAccepted(true);
    try {
      await runWithMinDelay(
        update({ column: "sendGreetingAccepted", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingSendGreetingAccepted(false);
  }

  async function handleUserRandom(value) {
    setUserRandom(value);
    setLoadingUserRandom(true);
    try {
      await runWithMinDelay(update({ column: "userRandom", data: value }), 500);
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingUserRandom(false);
  }

  async function handleSettingsTransfTicket(value) {
    setSettingsTransfTicket(value);
    setLoadingSettingsTransfTicket(true);
    try {
      await runWithMinDelay(
        update({ column: "sendMsgTransfTicket", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingSettingsTransfTicket(false);
  }

  async function handleAcceptCallWhatsapp(value) {
    setAcceptCallWhatsapp(value);
    setLoadingAcceptCallWhatsapp(true);
    try {
      await runWithMinDelay(
        update({ column: "acceptCallWhatsapp", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingAcceptCallWhatsapp(false);
  }

  async function handleSendSignMessage(value) {
    setSendSignMessage(value);
    setLoadingSendSignMessage(true);
    try {
      await runWithMinDelay(
        update({ column: "sendSignMessage", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingSendSignMessage(false);
  }

  async function handleSendGreetingMessageOneQueues(value) {
    setSendGreetingMessageOneQueues(value);
    setLoadingSendGreetingMessageOneQueues(true);
    try {
      await runWithMinDelay(
        update({ column: "sendGreetingMessageOneQueues", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingSendGreetingMessageOneQueues(false);
  }

  async function handleSendQueuePosition(value) {
    setSendQueuePosition(value);
    setLoadingSendQueuePosition(true);
    try {
      await runWithMinDelay(
        update({ column: "sendQueuePosition", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingSendQueuePosition(false);
  }

  async function handleSendFarewellWaitingTicket(value) {
    setSendFarewellWaitingTicket(value);
    setLoadingSendFarewellWaitingTicket(true);
    try {
      await runWithMinDelay(
        update({ column: "sendFarewellWaitingTicket", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingSendFarewellWaitingTicket(false);
  }

  async function handleAcceptAudioMessageContact(value) {
    setAcceptAudioMessageContact(value);
    setLoadingAcceptAudioMessageContact(true);
    try {
      await runWithMinDelay(
        update({ column: "acceptAudioMessageContact", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingAcceptAudioMessageContact(false);
  }

  async function handleEnableLGPD(value) {
    setEnableLGPD(value);
    setLoadingEnableLGPD(true);
    try {
      await runWithMinDelay(update({ column: "enableLGPD", data: value }), 500);
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingEnableLGPD(false);
  }

  async function handleRequiredTag(value) {
    setRequiredTag(value);
    setLoadingRequiredTag(true);
    try {
      await runWithMinDelay(
        update({ column: "requiredTag", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingRequiredTag(false);
  }

  async function handleCloseTicketOnTransfer(value) {
    setCloseTicketOnTransfer(value);
    setLoadingCloseTicketOnTransfer(true);
    try {
      await runWithMinDelay(
        update({ column: "closeTicketOnTransfer", data: value }),
        500
      );
      toastToggle(!!value);
    } catch (e) {
      toast.error(e);
    }
    setLoadingCloseTicketOnTransfer(false);
  }

  async function handleUseAiTranscriber(value) {
    setUseAiTranscriber(value);
    setLoadingUseAiTranscriber(true);
    try {
      await runWithMinDelay(
        update({ column: "useAiTranscriber", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingUseAiTranscriber(false);
  }

  async function handleUseTextCorrector(value) {
    setUseTextCorrector(value);
    setLoadingUseTextCorrector(true);
    try {
      await runWithMinDelay(
        update({ column: "useTextCorrector", data: value }),
        500
      );
      toastToggle(value === "enabled");
    } catch (e) {
      toast.error(e);
    }
    setLoadingUseTextCorrector(false);
  }

  return (
    <>
      <Grid spacing={1} container>
        {isSuper() && (
          <Grid xs={12} sm={6} md={4} lg={3} item>
            <FormControl className={classes.selectContainer}>
              <OptionCard
                Icon={UsersIcon}
                title={i18n.t("settings.settings.options.creationCompanyUser")}
                subtitle="Permite criar novas empresas pela pagina de registro."
                checked={userCreation === "enabled"}
                disabled={loadingUserCreation}
                onToggle={(v) =>
                  handleChangeUserCreation(v ? "enabled" : "disabled")
                }
              />
            </FormControl>
          </Grid>
        )}

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={StarIcon}
              title={i18n.t("settings.settings.options.evaluations")}
              subtitle="Habilita avaliação pelo cliente ao finalizar o atendimento. (Necessario configurar na conexão)"
              checked={userRating === "enabled"}
              disabled={loadingUserRating}
              onToggle={(v) =>
                handleChangeUserRating(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={ThumbsUpIcon}
              title={i18n.t("settings.settings.options.sendGreetingAccepted")}
              subtitle="Envia mensagem de saudação quando o atendente aceita o atendimento. (Necessario configurar no input abaixo)"
              checked={SendGreetingAccepted === "enabled"}
              disabled={loadingSendGreetingAccepted}
              onToggle={(v) =>
                handleSendGreetingAccepted(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={ShuffleIcon}
              title={i18n.t("settings.settings.options.userRandom")}
              subtitle="Distribui os atendimentos aleatoriamente entre os usuários online."
              checked={UserRandom === "enabled"}
              disabled={loadingUserRandom}
              onToggle={(v) => handleUserRandom(v ? "enabled" : "disabled")}
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={ArrowLeftRightIcon}
              title={i18n.t("settings.settings.options.sendMsgTransfTicket")}
              subtitle="Envia mensagem automática ao transferir o atendimento entre usuarios/setores. (Necessario configurar no input abaixo)"
              checked={SettingsTransfTicket === "enabled"}
              disabled={loadingSettingsTransfTicket}
              onToggle={(v) =>
                handleSettingsTransfTicket(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={PhoneIcon}
              title={i18n.t("settings.settings.options.acceptCallWhatsapp")}
              subtitle="Envia mensagem automática informando que não aceita ligações. (Configurar no input abaixo)"
              checked={AcceptCallWhatsapp === "enabled"}
              disabled={loadingAcceptCallWhatsapp}
              onToggle={(v) =>
                handleAcceptCallWhatsapp(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={SendIcon}
              title={i18n.t("settings.settings.options.sendSignMessage")}
              subtitle="Permite o atendente habilitar ou desabilitar assinatura nas mensagens enviadas por ele."
              checked={sendSignMessage === "enabled"}
              disabled={loadingSendSignMessage}
              onToggle={(v) =>
                handleSendSignMessage(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={MessageSquareIcon}
              title={i18n.t(
                "settings.settings.options.sendGreetingMessageOneQueues"
              )}
              subtitle="Envia menu de saudação da conexão mesmo com somente uma fila/setor vinculada."
              checked={sendGreetingMessageOneQueues === "enabled"}
              disabled={loadingSendGreetingMessageOneQueues}
              onToggle={(v) =>
                handleSendGreetingMessageOneQueues(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={ListOrderedIcon}
              title={i18n.t("settings.settings.options.sendQueuePosition")}
              subtitle="Informa a posição do cliente na fila de atendimento selecionada."
              checked={sendQueuePosition === "enabled"}
              disabled={loadingSendQueuePosition}
              onToggle={(v) =>
                handleSendQueuePosition(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={LogOutIcon}
              title={i18n.t(
                "settings.settings.options.sendFarewellWaitingTicket"
              )}
              subtitle="Envia mensagem de encerramento caso o atendimento seja fechado ainda no aguardando."
              checked={sendFarewellWaitingTicket === "enabled"}
              disabled={loadingSendFarewellWaitingTicket}
              onToggle={(v) =>
                handleSendFarewellWaitingTicket(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={MicIcon}
              title={i18n.t(
                "settings.settings.options.acceptAudioMessageContact"
              )}
              subtitle="Aceita mensagens de áudio enviadas pelo cliente."
              checked={acceptAudioMessageContact === "enabled"}
              disabled={loadingAcceptAudioMessageContact}
              onToggle={(v) =>
                handleAcceptAudioMessageContact(v ? "enabled" : "disabled")
              }
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={ShieldIcon}
              title={i18n.t("settings.settings.options.enableLGPD")}
              subtitle="Ativa recursos de privacidade (LGPD) no atendimento."
              checked={enableLGPD === "enabled"}
              disabled={loadingEnableLGPD}
              onToggle={(v) => handleEnableLGPD(v ? "enabled" : "disabled")}
            />
          </FormControl>
        </Grid>

        {(planAllowsAiTranscriber || planAllowsTextCorrector) && (
          <>
            {planAllowsTextCorrector && (
              <Grid xs={12} sm={6} md={4} lg={3} item>
                <FormControl className={classes.selectContainer}>
                  <OptionCard
                    Icon={EditIcon}
                    title="✏️ Correção de Texto via IA"
                    subtitle="Habilita correção automática de erros gramaticais e de digitação em mensagens usando inteligência artificial."
                    checked={useTextCorrector === "enabled"}
                    disabled={loadingUseTextCorrector}
                    onToggle={(v) =>
                      handleUseTextCorrector(v ? "enabled" : "disabled")
                    }
                    actionButton={
                      useTextCorrector === "enabled" ? (
                        <Button
                          variant="outlined"
                          size="small"
                          color="primary"
                          startIcon={<SettingsIcon />}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTextCorrectorModalOpen(true);
                          }}
                          style={{ textTransform: 'none' }}
                        >
                          Configurar
                        </Button>
                      ) : null
                    }
                  />
                </FormControl>
              </Grid>
            )}

            {planAllowsAiTranscriber && (
              <Grid xs={12} sm={6} md={4} lg={3} item>
                <FormControl className={classes.selectContainer}>
                  <OptionCard
                    Icon={MicIcon}
                    title="🎤 Transcrição de Áudio via IA"
                    subtitle="Habilita transcrição automática de mensagens de áudio usando inteligência artificial."
                    checked={useAiTranscriber === "enabled"}
                    disabled={loadingUseAiTranscriber}
                    onToggle={(v) =>
                      handleUseAiTranscriber(v ? "enabled" : "disabled")
                    }
                    actionButton={
                      useAiTranscriber === "enabled" ? (
                        <Button
                          variant="outlined"
                          size="small"
                          color="primary"
                          startIcon={<SettingsIcon />}
                          onClick={(e) => {
                            e.stopPropagation();
                            setAiTranscriberModalOpen(true);
                          }}
                          style={{ textTransform: 'none' }}
                        >
                          Configurar
                        </Button>
                      ) : null
                    }
                  />
                </FormControl>
              </Grid>
            )}
          </>
        )}

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={TagIcon}
              title={i18n.t("settings.settings.options.requiredTag")}
              subtitle="Exige tag obrigatória ao encerrar um atendimento."
              checked={requiredTag === "enabled"}
              disabled={loadingRequiredTag}
              onToggle={(v) => handleRequiredTag(v ? "enabled" : "disabled")}
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={ArrowLeftRightIcon}
              title={i18n.t("settings.settings.options.closeTicketOnTransfer")}
              subtitle="Fecha o atendimento ao transferir para outro setor."
              checked={!!closeTicketOnTransfer}
              disabled={loadingCloseTicketOnTransfer}
              onToggle={(v) => handleCloseTicketOnTransfer(v)}
            />
          </FormControl>
        </Grid>

        <Grid xs={12} sm={6} md={4} lg={3} item>
          <FormControl className={classes.selectContainer}>
            <OptionCard
              Icon={BellIcon}
              title={i18n.t(
                "settings.settings.options.showNotificationPending"
              )}
              subtitle="Mostra alerta de notificações sonoros de atendimentos pendentes."
              checked={!!showNotificationPending}
              disabled={loadingShowNotificationPending}
              onToggle={(v) => handleShowNotificationPending(v)}
            />
          </FormControl>
        </Grid>

        <Grid xs={12} item>
          <FormControl className={classes.selectContainer}>
            <Typography variant="body2" style={{ marginBottom: 4 }}>
              {i18n.t("settings.settings.options.officeScheduling")}
            </Typography>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 8,
              }}
            >
              {["disabled", "queue", "company", "connection"].map((key) => {
                const labelMap = {
                  disabled: i18n.t("settings.settings.options.disabled"),
                  queue: i18n.t("settings.settings.options.queueManagement"),
                  company: i18n.t(
                    "settings.settings.options.companyManagement"
                  ),
                  connection: i18n.t(
                    "settings.settings.options.connectionManagement"
                  ),
                };
                const subtitleMap = {
                  disabled: "Sem regras de expediente. Atendimento 24/7.",
                  queue: "Defina horários por fila/setor.",
                  company: "Defina horários globais por empresa.",
                  connection: "Defina horários por conexão/WhatsApp.",
                };
                return (
                  <OptionCard
                    key={key}
                    Icon={CalendarIcon}
                    title={labelMap[key]}
                    subtitle={subtitleMap[key]}
                    checked={scheduleType === key}
                    disabled={loadingScheduleType}
                    onToggle={() => handleScheduleType(key)}
                  />
                );
              })}
            </div>
          </FormControl>
        </Grid>
      </Grid>
      <br></br>
      {/*-----------------LGPD-----------------*/}
      {enableLGPD === "enabled" && (
        <>
          <Grid spacing={3} container style={{ marginBottom: 10 }}>
            <Tabs
              value={0}
              indicatorColor="primary"
              textColor="primary"
              scrollButtons="on"
              variant="scrollable"
              className={classes.tab}
            >
              <Tab label={i18n.t("settings.settings.LGPD.title")} />
            </Tabs>
          </Grid>
          <Grid spacing={1} container>
            <Grid xs={12} sm={6} md={12} item>
              <FormControl className={classes.selectContainer}>
                <TextField
                  id="lgpdMessage"
                  name="lgpdMessage"
                  margin="dense"
                  multiline
                  rows={3}
                  label={i18n.t("settings.settings.LGPD.welcome")}
                  variant="outlined"
                  value={lgpdMessage}
                  onChange={async (e) => {
                    handleLGPDMessage(e.target.value);
                  }}
                ></TextField>
                <FormHelperText>
                  {loadinglgpdMessage &&
                    i18n.t("settings.settings.options.updating")}
                </FormHelperText>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={6} md={12} item>
              <FormControl className={classes.selectContainer}>
                <TextField
                  id="lgpdLink"
                  name="lgpdLink"
                  margin="dense"
                  label={i18n.t("settings.settings.LGPD.linkLGPD")}
                  variant="outlined"
                  value={lgpdLink}
                  onChange={async (e) => {
                    handleLGPDLink(e.target.value);
                  }}
                ></TextField>
                <FormHelperText>
                  {loadingLGPDLink &&
                    i18n.t("settings.settings.options.updating")}
                </FormHelperText>
              </FormControl>
            </Grid>
            {/* LGPD Manter ou nao mensagem deletada pelo contato */}
            <Grid xs={12} sm={6} md={4} item>
              <FormControl className={classes.selectContainer}>
                <InputLabel id="lgpdDeleteMessage-label">
                  {i18n.t("settings.settings.LGPD.obfuscateMessageDelete")}
                </InputLabel>
                <Select
                  labelId="lgpdDeleteMessage-label"
                  value={lgpdDeleteMessage}
                  onChange={async (e) => {
                    handleLGPDDeleteMessage(e.target.value);
                  }}
                >
                  <MenuItem value={"disabled"}>
                    {i18n.t("settings.settings.LGPD.disabled")}
                  </MenuItem>
                  <MenuItem value={"enabled"}>
                    {i18n.t("settings.settings.LGPD.enabled")}
                  </MenuItem>
                </Select>
                <FormHelperText>
                  {loadingLGPDDeleteMessage &&
                    i18n.t("settings.settings.options.updating")}
                </FormHelperText>
              </FormControl>
            </Grid>
            {/* LGPD Sempre solicitar confirmaçao / conscentimento dos dados */}
            <Grid xs={12} sm={6} md={4} item>
              <FormControl className={classes.selectContainer}>
                <InputLabel id="lgpdConsent-label">
                  {i18n.t("settings.settings.LGPD.alwaysConsent")}
                </InputLabel>
                <Select
                  labelId="lgpdConsent-label"
                  value={lgpdConsent}
                  onChange={async (e) => {
                    handleLGPDConsent(e.target.value);
                  }}
                >
                  <MenuItem value={"disabled"}>
                    {i18n.t("settings.settings.LGPD.disabled")}
                  </MenuItem>
                  <MenuItem value={"enabled"}>
                    {i18n.t("settings.settings.LGPD.enabled")}
                  </MenuItem>
                </Select>
                <FormHelperText>
                  {loadingLGPDConsent &&
                    i18n.t("settings.settings.options.updating")}
                </FormHelperText>
              </FormControl>
            </Grid>
            {/* LGPD Ofuscar número telefone para usuários */}
            <Grid xs={12} sm={6} md={4} item>
              <FormControl className={classes.selectContainer}>
                <InputLabel id="lgpdHideNumber-label">
                  {i18n.t("settings.settings.LGPD.obfuscatePhoneUser")}
                </InputLabel>
                <Select
                  labelId="lgpdHideNumber-label"
                  value={lgpdHideNumber}
                  onChange={async (e) => {
                    handleLGPDHideNumber(e.target.value);
                  }}
                >
                  <MenuItem value={"disabled"}>
                    {i18n.t("settings.settings.LGPD.disabled")}
                  </MenuItem>
                  <MenuItem value={"enabled"}>
                    {i18n.t("settings.settings.LGPD.enabled")}
                  </MenuItem>
                </Select>
                <FormHelperText>
                  {loadingLGPDHideNumber &&
                    i18n.t("settings.settings.options.updating")}
                </FormHelperText>
              </FormControl>
            </Grid>
          </Grid>
        </>
      )}
      <Grid spacing={1} container>
        {SettingsTransfTicket === "enabled" && (
          <Grid xs={12} sm={6} md={6} item>
            <FormControl className={classes.selectContainer}>
              <TextField
                id="transferMessage"
                name="transferMessage"
                margin="dense"
                multiline
                rows={3}
                label={i18n.t(
                  "settings.settings.customMessages.transferMessage"
                )}
                variant="outlined"
                value={transferMessage}
                required
                onChange={async (e) => {
                  handletransferMessage(e.target.value);
                }}
              ></TextField>
              <FormHelperText>
                {loadingTransferMessage &&
                  i18n.t("settings.settings.options.updating")}
              </FormHelperText>
            </FormControl>
          </Grid>
        )}

        {SendGreetingAccepted === "enabled" && (
          <Grid xs={12} sm={6} md={6} item>
            <FormControl className={classes.selectContainer}>
              <TextField
                id="greetingAcceptedMessage"
                name="greetingAcceptedMessage"
                margin="dense"
                multiline
                rows={3}
                label={i18n.t(
                  "settings.settings.customMessages.greetingAcceptedMessage"
                )}
                variant="outlined"
                value={greetingAcceptedMessage}
                required
                onChange={async (e) => {
                  handleGreetingAcceptedMessage(e.target.value);
                }}
              ></TextField>
              <FormHelperText>
                {loadingGreetingAcceptedMessage &&
                  i18n.t("settings.settings.options.updating")}
              </FormHelperText>
            </FormControl>
          </Grid>
        )}

        {AcceptCallWhatsapp === "enabled" && (
          <Grid xs={12} sm={6} md={6} item>
            <FormControl className={classes.selectContainer}>
              <TextField
                id="AcceptCallWhatsappMessage"
                name="AcceptCallWhatsappMessage"
                margin="dense"
                multiline
                rows={3}
                label={i18n.t(
                  "settings.settings.customMessages.AcceptCallWhatsappMessage"
                )}
                variant="outlined"
                required
                value={AcceptCallWhatsappMessage}
                onChange={async (e) => {
                  handleAcceptCallWhatsappMessage(e.target.value);
                }}
              ></TextField>
              <FormHelperText>
                {loadingAcceptCallWhatsappMessage &&
                  i18n.t("settings.settings.options.updating")}
              </FormHelperText>
            </FormControl>
          </Grid>
        )}

        {sendQueuePosition === "enabled" && (
          <Grid xs={12} sm={6} md={6} item>
            <FormControl className={classes.selectContainer}>
              <TextField
                id="sendQueuePositionMessage"
                name="sendQueuePositionMessage"
                margin="dense"
                multiline
                required
                rows={3}
                label={i18n.t(
                  "settings.settings.customMessages.sendQueuePositionMessage"
                )}
                variant="outlined"
                value={sendQueuePositionMessage}
                onChange={async (e) => {
                  handlesendQueuePositionMessage(e.target.value);
                }}
              ></TextField>
              <FormHelperText>
                {loadingSendQueuePositionMessage &&
                  i18n.t("settings.settings.options.updating")}
              </FormHelperText>
            </FormControl>
          </Grid>
        )}
      </Grid>

      {/* Modal de Configuração de Transcrição de Áudio via IA */}
      <AiTranscriberModal
        open={aiTranscriberModalOpen}
        onClose={() => setAiTranscriberModalOpen(false)}
        settings={settings}
      />

      {/* Modal de Configuração de Correção de Texto via IA */}
      <AiTextCorrectorModal
        open={textCorrectorModalOpen}
        onClose={() => setTextCorrectorModalOpen(false)}
        settings={settings}
      />
    </>
  );
}
