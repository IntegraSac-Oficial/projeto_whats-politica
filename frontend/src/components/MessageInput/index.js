import React, {
  useState,
  useEffect,
  useContext,
  useRef,
  useCallback,
} from "react";
import "emoji-mart/css/emoji-mart.css";
import { Picker } from "emoji-mart";
import { useMediaQuery, useTheme } from "@material-ui/core";
import { isNil, isString, isEmpty } from "lodash";
import {
  CircularProgress,
  ClickAwayListener,
  IconButton,
  makeStyles,
  Paper,
  Tooltip,
  Fade,
  Portal,
} from "@material-ui/core";
import {
  CornerUpLeft,
  Paperclip,
  Smile,
  Send,
  Mic,
  CheckCircle,
  XCircle,
  X,
  MessageSquareLock,
  FileText,
  PencilLine,
  Images,
  User,
  Video,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Quote,
  Camera,
  CalendarClock,
  PenTool,
  ShoppingCart,
  Receipt,
  GitBranch,
} from "lucide-react";
import clsx from "clsx";
import axios from "axios";
import getCaretCoordinates from "textarea-caret";

import { ReplyMessageContext } from "../../context/ReplyingMessage/ReplyingMessageContext";
import { AuthContext } from "../../context/Auth/AuthContext";
import { ForwardMessageContext } from "../../context/ForwarMessage/ForwardMessageContext";
import { EditMessageContext } from "../../context/EditingMessage/EditingMessageContext";
import { Can } from "../Can";
import { i18n } from "../../translate/i18n";
import toastError from "../../errors/toastError";
import useToast from "../../hooks/useToast";
import api from "../../services/api";
import RecordingTimer from "./RecordingTimer";
import useQuickMessages from "../../hooks/useQuickMessages";
import ContactSendModal from "../ContactSendModal";
import CameraModal from "../CameraModal";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import usePlans from "../../hooks/usePlans";
import useTextCorrector from "../../hooks/useTextCorrector";
import MessageUploadMedias from "../MessageUploadMedias";
import ScheduleModal from "../ScheduleModal";
import AudioWaveform from "./AudioWaveform";
import ForwardMessageBar from "../ForwardMessageBar";
import ProductSelectorModal from "../ProductSelectorModal";
import OrderModal from "../OrderModal";
import DispatchFlowModal from "../DispatchFlowModal";

const useStyles = makeStyles((theme) => ({
  mainWrapper: {
    background: "transparent",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    position: "relative",
    [theme.breakpoints.down("sm")]: {
      position: "relative",
      bottom: 0,
      width: "100%",
    },
  },
  avatar: {
    width: "50px",
    height: "50px",
    borderRadius: "25%",
  },
  dropInfo: {
    background: "#eee",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
    padding: 15,
    left: 0,
    right: 0,
  },
  dropInfoOut: {
    display: "none",
  },
  gridFiles: {
    maxHeight: "100%",
    overflow: "scroll",
  },
  newMessageBox: {
    background: "transparent",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.75),
    gap: theme.spacing(1),
    position: "relative",
  },
  composeContainer: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    border: `1px solid ${theme.palette.action.disabledBackground}`,
    borderRadius: 16,
    background: theme.mode === "dark" ? "rgba(22,22,22)" : "rgba(255,255,255)",
    "&:focus-within": {
      borderColor: theme.palette.primary.main,
    },
  },
  messageInputWrapper: {
    padding: theme.spacing(1.5),
    background: "transparent",
    display: "flex",
    borderRadius: 16,
    position: "relative",
  },
  messageInputWrapperPrivate: {
    padding: theme.spacing(1.5),
    background: "rgba(255, 193, 7, 0.32)",
    display: "flex",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    position: "relative",
  },
  messageInputWrapperEditing: {
    padding: theme.spacing(1.5),
    display: "flex",
    borderRadius: 16,
    position: "relative",
  },
  messageInput: {
    width: "100%",
    minHeight: "auto",
    maxHeight: "none",
    resize: "none",
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: "0.95rem",
    fontFamily: theme.typography.fontFamily,
    lineHeight: theme.typography.body1?.lineHeight || 1.5,
    color: theme.palette.text.primary,
    paddingRight: theme.spacing(1),
    overflowY: "hidden",
    "&::placeholder": {
      color: theme.palette.text.secondary,
      opacity: 0.8,
    },
  },
  messageInputPrivate: {
    width: "100%",
    minHeight: "auto",
    maxHeight: "none",
    resize: "none",
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: "0.95rem",
    fontFamily: theme.typography.fontFamily,
    lineHeight: theme.typography.body1?.lineHeight || 1.5,
    color: theme.palette.text.secondary,
    overflowY: "hidden",
    "&::placeholder": {
      color: theme.palette.text.secondary,
      opacity: 0.8,
    },
  },
  actionBar: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    height: 48,
    padding: theme.spacing(1),
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  sendMessageIcons: {
    color: theme.palette.text.secondary,
  },
  uploadInput: {
    display: "none",
  },
  viewMediaInputWrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(33, 33, 33, 0.5)",
    zIndex: 1000,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  emojiBox: {
    position: "absolute",
    bottom: 63,
    width: 40,
    borderTop: "1px solid #e8e8e8",
  },
  circleLoading: {
    color: theme.palette.primary.main,
    opacity: "70%",
    position: "absolute",
    top: "20%",
    left: "50%",
    marginLeft: -12,
  },
  audioLoading: {
    color: theme.palette.primary.main,
    opacity: "70%",
  },
  recorderWrapper: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    background: theme.palette.background.paper,
    borderRadius: 20,
    padding: "0 8px",
    position: "relative",
    minHeight: 48,
  },
  recordingInfo: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: theme.palette.text.secondary,
    fontSize: "0.875rem",
    fontWeight: 500,
  },
  recordingActions: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  cancelAudioIcon: {
    color: theme.palette.error.main,
  },
  sendAudioIcon: {
    color: theme.palette.success.main,
  },
  replyginMsgWrapper: {
    width: "100%",
    padding: theme.spacing(1, 1, 0),
    backgroundColor: "transparent",
    maxWidth: "100%",
  },
  replyginMsgContainer: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 12,
    display: "flex",
    position: "relative",
    boxShadow: theme.shadows[1],
    minWidth: 0,
  },
  replyginMsgBody: {
    padding: "8px 36px 8px 12px",
    height: "auto",
    maxHeight: 72,
    whiteSpace: "pre-wrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    width: "100%",
    fontSize: "0.92rem",
    display: "-webkit-box",
    "-webkit-line-clamp": "3",
    "-webkit-box-orient": "vertical",
  },
  replyginContactMsgSideColor: {
    flex: "none",
    width: "4px",
    backgroundColor: "#35cd96",
  },
  replyginSelfMsgSideColor: {
    flex: "none",
    width: "4px",
    backgroundColor: "#6bcbef",
  },
  messageContactName: {
    display: "flex",
    color: theme.palette.primary.main,
    fontWeight: 500,
    fontSize: "0.85rem",
    marginBottom: 2,
    textOverflow: "ellipsis",
    overflow: "hidden",
    whiteSpace: "nowrap",
    maxWidth: "100%",
  },
  messageActionButton: {
    position: "absolute",
    top: 10,
    right: 10,
    padding: 4,
    color: theme.palette.text.secondary,
    "&:hover": {
      color: theme.palette.text.primary,
      backgroundColor: theme.palette.action.hover,
    },
  },
  messageActionIcon: {
    width: 16,
    height: 16,
  },
  messageQuickAnswersWrapper: {
    margin: 0,
    position: "absolute",
    bottom: "57px",
    background: theme.palette.background.paper,
    borderRadius: "12px",
    boxShadow: "0 -4px 20px rgba(0, 0, 0, 0.08)",
    border: `1px solid ${theme.palette.divider}`,
    left: 0,
    right: 0,
    maxHeight: "300px",
    overflowY: "auto",
    zIndex: 1000,
    [theme.breakpoints.down("sm")]: {
      maxHeight: "250px",
    },
    "& li": {
      listStyle: "none",
    },
    "&::-webkit-scrollbar": {
      width: "6px",
    },
    "&::-webkit-scrollbar-track": {
      background: "transparent",
    },
    "&::-webkit-scrollbar-thumb": {
      background: theme.palette.action.disabled,
      borderRadius: "3px",
      "&:hover": {
        background: theme.palette.action.hover,
      },
    },
  },
  quickAnswerItem: {
    display: "flex",
    alignItems: "center",
    padding: "4px 8px",
    minHeight: 40,
    background: "none",
    border: "none",
    borderBottom: `1px solid ${theme.palette.divider}`,
    width: "100%",
    cursor: "pointer",
    textAlign: "left",
    position: "relative",
    "&:hover": {
      background: theme.palette.action.hover,
    },
    "&:last-child": {
      borderBottom: "none",
    },
  },
  quickAnswerContent: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  quickAnswerLabel: {
    display: "inline",
    fontWeight: 600,
    fontSize: "0.85rem",
    color: theme.palette.text.primary,
    whiteSpace: "nowrap",
  },
  quickAnswerValue: {
    display: "inline",
    fontSize: "0.825rem",
    color: theme.palette.text.secondary,
    lineHeight: 1.2,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    flex: 1,
  },
  quickAnswerIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: theme.palette.action.selected,
    color: theme.palette.primary.main,
    marginRight: 10,
    flexShrink: 0,
    fontSize: "0.8rem",
  },
  quickAnswersHeader: {
    padding: "12px 16px 8px",
    borderBottom: `1px solid ${theme.palette.divider}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.palette.background.default,
    position: "sticky",
    top: 0,
    zIndex: 1,
  },
  quickAnswersTitle: {
    fontSize: "0.875rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
    margin: 0,
    display: "flex",
    alignItems: "center",
    gap: "6px",
    "&::before": {
      content: '"/"',
      display: "inline-block",
      width: "18px",
      height: "18px",
      borderRadius: "4px",
      backgroundColor: theme.palette.primary.main,
      color: "#fff",
      fontSize: "0.75rem",
      fontWeight: 700,
      lineHeight: "18px",
      textAlign: "center",
    },
  },
  quickAnswersCount: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    backgroundColor: theme.palette.action.hover,
    padding: "2px 8px",
    borderRadius: "12px",
    fontWeight: 500,
  },
  quickAnswerText: {
    display: "block",
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    width: "100%",
  },
  attachmentBadge: {
    marginLeft: 8,
    color: theme.palette.text.secondary,
    flex: "none",
  },
  formatTextMenu: {
    padding: theme.spacing(1),
    display: "flex",
    gap: theme.spacing(1),
    backgroundColor: theme.palette.background.paper,
    borderRadius: theme.spacing(1),
    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.1)",
    zIndex: 1300,
  },
  formatButton: {
    padding: theme.spacing(0.5),
    minWidth: 0,
    borderRadius: theme.spacing(0.5),
    color: theme.palette.text.secondary,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
      color: theme.palette.primary.main,
    },
  },
  formatButtonActive: {
    backgroundColor: theme.palette.action.selected,
    color: theme.palette.primary.main,
  },
  signToggleButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "0 12px",
    height: 32,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 600,
    border: `1px solid ${theme.palette.action.disabled}`,
    color: theme.palette.text.secondary,
    background: "transparent",
    cursor: "pointer",
    transition: "all .2s ease",
    "&:hover": { background: theme.palette.action.hover },
  },
  signToggleButtonActive: {
    borderColor: theme.palette.primary.main,
    color: theme.palette.primary.main,
    background: theme.palette.action.selected,
  },
  emojiPickerContainer: {
    position: "absolute",
    bottom: 107,
    left: 10,
    zIndex: 1200,
    borderRadius: 12,
  },
  sendFabMobile: {
    position: "absolute",
    right: theme.spacing(1),
    bottom: theme.spacing(1),
    zIndex: 1,
    backgroundColor: theme.palette.primary.main,
    color: "#fff",
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  menuContainer: {
    display: "flex",
    gap: 4,
    alignItems: "center",
    flex: "none",
  },
  mobileMenuContainer: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    [theme.breakpoints.down("sm")]: {
      display: "none",
    },
  },
  mobileMenuButton: {
    display: "none",
    [theme.breakpoints.down("sm")]: {
      display: "flex",
    },
  },
  desktopActionButton: {
    [theme.breakpoints.down("sm")]: {
      display: "none",
    },
  },
  actionIconButton: {
    padding: 8,
    marginRight: 5,
    color: theme.palette.text.secondary,
    "&:hover": {
      color: theme.palette.primary.main,
      transform: "scale(1.1)",
    },
  },
  primaryCircleButton: {
    width: 36,
    height: 36,
    borderRadius: "50%",
    backgroundColor: theme.palette.primary.main,
    color: "#fff",
    boxShadow: theme.shadows[2],
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  attachButton: {
    padding: 8,
    borderRadius: 8,
    color: theme.palette.text.secondary,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },

  mobileActionMenu: {
    padding: theme.spacing(0.5),
    "& .MuiMenuItem-root": {
      padding: theme.spacing(0.5),
      minHeight: "auto",
      justifyContent: "center",
    },
    "& .MuiList-padding": {
      padding: theme.spacing(0.5),
    },
  },

  mobileMenuItem: {
    minWidth: 0,
    margin: 0,
  },

  mobileMenuIcon: {
    margin: 0,
    padding: 0,
  },

  attachmentWrapper: {
    position: "relative",
    display: "inline-flex",
  },

  attachmentMenu: {
    position: "absolute",
    bottom: "90px",
    left: 0,
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(0.5),
    boxShadow: "0 6px 24px rgba(0,0,0,0.12)",
    minWidth: 180,
    border: `1px solid ${theme.palette.divider}`,
  },

  attachmentMenuItem: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(1),
    borderRadius: "10px",
    cursor: "pointer",
    gap: theme.spacing(0.5),
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
      transform: "scale(1.02)",
    },
  },

  attachmentItem: {
    fontSize: 14,
    padding: theme.spacing(0.5),
    borderRadius: "10px",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  attachmentIcon: {
    fontSize: 16,
  },

  attachmentText: {
    fontSize: "0.9rem",
    color: theme.palette.text.primary,
  },

  toggleButton: {
    transition: "transform 0.3s ease",
  },

  toggleButtonOpen: {
    transform: "rotate(45deg)",
  },
  emojiButton: {
    [theme.breakpoints.down("sm")]: {
      display: "none",
    },
  },
  editingIndicator: {
    display: "flex",
    alignItems: "center",
    padding: "0 8px",
    color: theme.palette.warning.main,
    fontWeight: 500,
    fontSize: "0.75rem",
    position: "absolute",
    top: -30,
    left: 10,
    background: theme.palette.action.hover,
    borderRadius: 8,
    zIndex: 1,
    "& svg": {
      fontSize: 14,
      marginRight: 4,
    },
  },
}));

const MessageInput = ({
  ticketId,
  ticketStatus,
  droppedFiles,
  contactId,
  ticketChannel,
}) => {
  const classes = useStyles();
  const theme = useTheme();
  const [mediasUpload, setMediasUpload] = useState([]);
  const isMounted = useRef(true);

  const [inputMessage, setInputMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [quickAnswers, setQuickAnswer] = useState([]);
  const [typeBar, setTypeBar] = useState(false);
  const inputRef = useRef();
  const inputContainerRef = useRef();
  const [onDragEnter, setOnDragEnter] = useState(false);
  const { setReplyingMessage, replyingMessage } =
    useContext(ReplyMessageContext);
  const { setEditingMessage, editingMessage } = useContext(EditMessageContext);
  const { user } = useContext(AuthContext);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  const [signMessagePar, setSignMessagePar] = useState(false);
  const { get: getSetting, getAll: getCompanySettings } = useCompanySettings();
  const { getPlanCompany } = usePlans();
  const { correct: correctText, isLoading: isCorrectingText } = useTextCorrector();
  const [textCorrectorEnabledOnPlan, setTextCorrectorEnabledOnPlan] = useState(false);
  const [textCorrectorEnabledOnCompany, setTextCorrectorEnabledOnCompany] = useState(false);
  const [signMessage, setSignMessage] = useState(true);
  const [privateMessage, setPrivateMessage] = useState(false);
  const [privateMessageInputVisible, setPrivateMessageInputVisible] =
    useState(false);
  const [senVcardModalOpen, setSenVcardModalOpen] = useState(false);
  const [showModalMedias, setShowModalMedias] = useState(false);
  const [productSelectorModalOpen, setProductSelectorModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [dispatchFlowModalOpen, setDispatchFlowModalOpen] = useState(false);

  const { list: listQuickMessages } = useQuickMessages();

  const isMobile = useMediaQuery("(max-width: 767px)");
  const [placeholderText, setPlaceHolderText] = useState("");

  const [isFormatMenuOpen, setIsFormatMenuOpen] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftTimeout, setDraftTimeout] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [hasSelection, setHasSelection] = useState(false);
  const [lastSelectionStart, setLastSelectionStart] = useState(0);
  const [lastSelectionEnd, setLastSelectionEnd] = useState(0);

  const recorderRef = useRef(null);
  const recordedAudioRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);

  useEffect(() => {
    let baseText = "";

    if (ticketStatus === "open" || ticketStatus === "group") {
      baseText = i18n.t("messagesInput.placeholderOpen");
    } else {
      baseText = i18n.t("messagesInput.placeholderClosed");
    }

    if (isMobile && baseText && baseText.length > 20) {
      setPlaceHolderText(baseText.substring(0, 20) + "...");
    } else {
      setPlaceHolderText(baseText);
    }
  }, [ticketStatus, isMobile]);

  const { showSelectMessageCheckbox } = useContext(ForwardMessageContext);

  useEffect(() => {
    if (droppedFiles && droppedFiles.length > 0) {
      const selectedMedias = Array.from(droppedFiles);
      setMediasUpload(selectedMedias);
      setShowModalMedias(true);
    }
  }, [droppedFiles]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    inputRef.current.focus();
    if (editingMessage) {
      setInputMessage(editingMessage.body);
    }
  }, [replyingMessage, editingMessage]);

  useEffect(() => {
    inputRef.current.focus();
    return () => {
      setInputMessage("");
      setShowEmoji(false);
      setMediasUpload([]);
      setReplyingMessage(null);
      setPrivateMessage(false);
      setPrivateMessageInputVisible(false);
      setEditingMessage(null);
    };
  }, [ticketId, setReplyingMessage, setEditingMessage]);

  useEffect(() => {
    setTimeout(() => {
      if (isMounted.current) setOnDragEnter(false);
    }, 1000);
    // eslint-disable-next-line
  }, [onDragEnter === true]);

  useEffect(() => {
    const fetchSettings = async () => {
      const setting = await getSetting({ column: "sendSignMessage" });
      if (!isMounted.current) return;
      if (setting.sendSignMessage === "enabled") {
        setSignMessagePar(true);
        const signMessageStorage = JSON.parse(
          localStorage.getItem("persistentSignMessage")
        );
        if (isNil(signMessageStorage)) {
          setSignMessage(true);
        } else {
          setSignMessage(signMessageStorage);
        }
      } else {
        setSignMessagePar(false);
      }
    };
    fetchSettings();
  }, [getSetting]);

  useEffect(() => {
    const checkTextCorrectorAccess = async () => {
      if (!user?.companyId) return;

      try {
        const planConfigs = await getPlanCompany({}, user.companyId);
        setTextCorrectorEnabledOnPlan(planConfigs?.plan?.useTextCorrector || false);

        const settings = await getCompanySettings();
        setTextCorrectorEnabledOnCompany(settings?.useTextCorrector === "enabled");
      } catch (error) {
        console.error("Error checking text corrector access:", error);
        setTextCorrectorEnabledOnPlan(false);
        setTextCorrectorEnabledOnCompany(false);
      }
    };

    checkTextCorrectorAccess();
  }, [user?.companyId, getPlanCompany, getCompanySettings]);

  const handleSendLinkVideo = async () => {
    const link = `https://meet.jit.si/${ticketId}`;
    setInputMessage(link);
  };

  const handleCorrectText = async () => {
    if (!inputMessage || !inputMessage.trim() || isCorrectingText) {
      return;
    }

    try {
      const result = await correctText(inputMessage);
      if (result && result.text) {
        setInputMessage(result.text);
        toast.success("Texto corrigido com sucesso!");
      }
    } catch (error) {
      console.error("Error correcting text:", error);
      toast.error("Erro ao corrigir texto. Tente novamente.");
    }
  };

  const handleChangeInput = (e) => {
    setInputMessage(e.target.value);
  };

  // Ajusta a altura do textarea até 4 linhas e aplica scroll interno após o limite
  const adjustTextareaHeight = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;

    // Reset para recalcular corretamente
    input.style.height = "auto";

    const computed = window.getComputedStyle(input);
    let lineHeightPx = parseFloat(computed.lineHeight);
    if (!lineHeightPx || Number.isNaN(lineHeightPx)) {
      lineHeightPx = 20; // fallback seguro
    }
    const paddingTop = parseFloat(computed.paddingTop) || 0;
    const paddingBottom = parseFloat(computed.paddingBottom) || 0;
    const borderTop = parseFloat(computed.borderTopWidth) || 0;
    const borderBottom = parseFloat(computed.borderBottomWidth) || 0;
    const oneLine =
      lineHeightPx + paddingTop + paddingBottom + borderTop + borderBottom;
    const maxHeight =
      lineHeightPx * 4 + paddingTop + paddingBottom + borderTop + borderBottom;

    if (!inputMessage || inputMessage.length === 0) {
      input.style.height = `${oneLine}px`;
      input.style.overflowY = "hidden";
      return;
    }

    const newHeight = Math.min(input.scrollHeight, maxHeight);
    input.style.height = `${newHeight}px`;
    input.style.overflowY = input.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [inputMessage]);

  useEffect(() => {
    // Ajusta ao montar e a cada alteração do conteúdo/visibilidade
    adjustTextareaHeight();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputMessage, privateMessageInputVisible]);

  const handleKeyDown = (e) => {
    if (loading || e.shiftKey) return;

    if (e.key === "Escape") {
      if (replyingMessage) {
        setReplyingMessage(null);
        return;
      }

      if (editingMessage) {
        setEditingMessage(null);
        setInputMessage("");
        return;
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handlePrivateMessage = (e) => {
    setPrivateMessage(!privateMessage);
    setPrivateMessageInputVisible(!privateMessageInputVisible);

    setTimeout(() => {
      if (inputRef.current && isMounted.current) {
        inputRef.current.focus();
      }
    }, 100);
  };

  const toast = useToast();

  const handleQuickAnswersClick = async (value) => {
    if (value.mediaPath) {
      try {
        const { data } = await axios.get(value.mediaPath, {
          responseType: "blob",
        });

        handleUploadQuickMessageMedia(data, value.value);
        setInputMessage("");
        return;
      } catch (err) {
        const status = err?.response?.status;
        if (status === 404) {
          toast.warning(
            "Anexo da resposta rápida não encontrado. Apenas o texto foi aplicado."
          );
        } else {
          toast.error("Falha ao carregar anexo da resposta rápida");
        }
      }
    }

    setInputMessage("");
    setInputMessage(value.value);
    setTypeBar(false);

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const handleAddEmoji = (e) => {
    let emoji = e.native;
    setInputMessage((prevState) => prevState + emoji);
  };

  const [modalCameraOpen, setModalCameraOpen] = useState(false);

  const handleCapture = (imageData) => {
    if (imageData) {
      handleUploadCamera(imageData);
    }
  };

  const handleChangeMedias = (e) => {
    if (!e.target.files) {
      return;
    }
    const selectedMedias = Array.from(e.target.files);
    setMediasUpload(selectedMedias);
    setShowModalMedias(true);
  };

  const handleChangeSign = (e) => {
    getStatusSingMessageLocalstogare();

    setTimeout(() => {
      if (inputRef.current && isMounted.current) {
        inputRef.current.focus();
      }
    }, 100);
  };

  const getStatusSingMessageLocalstogare = () => {
    const signMessageStorage = JSON.parse(
      localStorage.getItem("persistentSignMessage")
    );
    if (signMessageStorage !== null) {
      if (signMessageStorage) {
        localStorage.setItem("persistentSignMessage", false);
        setSignMessage(false);
      } else {
        localStorage.setItem("persistentSignMessage", true);
        setSignMessage(true);
      }
    } else {
      localStorage.setItem("persistentSignMessage", false);
      setSignMessage(false);
    }
  };

  const handleInputPaste = (e) => {
    if (e.clipboardData.files[0]) {
      const selectedMedias = Array.from(e.clipboardData.files);
      setMediasUpload(selectedMedias);
      setShowModalMedias(true);
    }
  };

  const handleInputDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) {
      const selectedMedias = Array.from(e.dataTransfer.files);
      setMediasUpload(selectedMedias);
      setShowModalMedias(true);
    }
  };

  const handleUploadMedia = async (mediasUpload) => {
    setLoading(true);
    if (!mediasUpload.length) {
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("fromMe", true);
    formData.append("isPrivate", privateMessage ? "true" : "false");
    mediasUpload.forEach((media) => {
      formData.append("body", media.caption);
      formData.append("medias", media.file);
    });

    try {
      await api.post(`/messages/${ticketId}`, formData);
    } catch (err) {
      toastError(err);
    }

    setLoading(false);
    setMediasUpload([]);
    setShowModalMedias(false);
    setPrivateMessage(false);
    setPrivateMessageInputVisible(false);

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const handleSendContatcMessage = async (vcard) => {
    setSenVcardModalOpen(false);
    setLoading(true);

    if (isNil(vcard)) {
      setLoading(false);
      return;
    }

    const message = {
      read: 1,
      fromMe: true,
      mediaUrl: "",
      body: null,
      quotedMsg: replyingMessage,
      isPrivate: privateMessage ? "true" : "false",
      vCard: vcard,
    };
    try {
      await api.post(`/messages/${ticketId}`, message);
    } catch (err) {
      toastError(err);
    }

    setInputMessage("");
    setShowEmoji(false);
    setLoading(false);
    setReplyingMessage(null);
    setEditingMessage(null);
    setPrivateMessage(false);
    setPrivateMessageInputVisible(false);

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const handleSendMessage = async () => {
    if (inputMessage.trim() === "") return;
    setLoading(true);

    const userName = privateMessage
      ? `${user.name} - Mensagem Privada`
      : user.name;

    const sendMessage = inputMessage.trim();

    const message = {
      read: 1,
      fromMe: true,
      mediaUrl: "",
      body:
        (signMessage || privateMessage) && !editingMessage
          ? `*${userName}:*\n${sendMessage}`
          : sendMessage,
      quotedMsg: replyingMessage,
      isPrivate: privateMessage ? "true" : "false",
    };

    try {
      if (editingMessage !== null) {
        await api.post(`/messages/edit/${editingMessage.id}`, {
          ...message,
          ticketId: ticketId,
        });
      } else {
        await api.post(`/messages/${ticketId}`, message);
      }
    } catch (err) {
      toastError(err);
    }

    setInputMessage("");
    setShowEmoji(false);
    setLoading(false);
    setReplyingMessage(null);
    setPrivateMessage(false);
    setEditingMessage(null);
    setPrivateMessageInputVisible(false);
    handleMenuItemClick();

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const handleStartRecording = async () => {
    setLoading(true);
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
        mediaStreamRef.current = null;
      }

      if (recorderRef.current) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }

      if (sourceRef.current) {
        try {
          sourceRef.current.disconnect();
        } catch (error) {
          console.warn("Erro ao desconectar fonte:", error);
        }
        sourceRef.current = null;
      }

      if (audioContextRef.current) {
        try {
          await audioContextRef.current.close();
        } catch (error) {
          console.warn("Erro ao fechar contexto:", error);
        }
        audioContextRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;

      if (stream.active) {
        const options = {
          mimeType: "audio/webm",
        };

        if (
          MediaRecorder.isTypeSupported &&
          !MediaRecorder.isTypeSupported(options.mimeType)
        ) {
          options.mimeType = "audio/ogg; codecs=opus";
          if (
            MediaRecorder.isTypeSupported &&
            !MediaRecorder.isTypeSupported(options.mimeType)
          ) {
            options.mimeType = "";
          }
        }

        const chunks = [];
        const recorder = new MediaRecorder(stream, options);

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = () => {
          if (chunks.length > 0) {
            const blob = new Blob(chunks, {
              type: options.mimeType || "audio/webm",
            });
            recordedAudioRef.current = blob;
          }
        };

        recorderRef.current = recorder;
        recorder.start(1000);
        setRecording(true);

        setLoading(false);
      } else {
        toastError("Não foi possível acessar o microfone");
        setLoading(false);
      }
    } catch (err) {
      console.error("Erro ao acessar microfone:", err);
      toastError(
        "Erro ao acessar o microfone. Verifique as permissões do navegador."
      );
      setLoading(false);
    }
  };

  const handleCancelAudio = async () => {
    try {
      if (recording) {
        setRecording(false);

        if (recorderRef.current && recorderRef.current.state !== "inactive") {
          recorderRef.current.stop();
        }

        cleanupAudioResources();
      }
    } catch (err) {
      console.error("Erro ao cancelar gravação:", err);
      toastError("Erro ao cancelar a gravação.");
      setRecording(false);

      cleanupAudioResources();
    }
  };

  const handleUploadAudio = async () => {
    setLoading(true);
    try {
      if (!recorderRef.current) {
        toastError("Erro na gravação. Por favor, tente novamente.");
        setLoading(false);
        setRecording(false);
        return;
      }

      setRecording(false);

      if (recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }

      cleanupAudioResources();

      setTimeout(async () => {
        const blob = recordedAudioRef.current;

        if (!blob) {
          toastError("Não foi possível processar o áudio gravado.");
          setLoading(false);
          return;
        }

        if (blob.size < 10000) {
          toastError(
            "Áudio muito curto. Por favor, grave uma mensagem mais longa."
          );
          setLoading(false);
          return;
        }

        const formData = new FormData();
        const filename =
          ticketChannel === "whatsapp"
            ? `${new Date().getTime()}.mp3`
            : `${new Date().getTime()}.m4a`;

        formData.append("medias", blob, filename);
        formData.append("body", filename);
        formData.append("fromMe", true);

        if (isMounted.current) {
          try {
            await api.post(`/messages/${ticketId}`, formData);
          } catch (err) {
            console.error("Erro ao enviar áudio:", err);
            toastError("Falha ao enviar o áudio. Por favor, tente novamente.");
          } finally {
            if (isMounted.current) {
              setLoading(false);

              if (inputRef.current) {
                setTimeout(() => inputRef.current.focus(), 100);
              }
            }
          }
        }
      }, 500);
    } catch (err) {
      console.error("Erro ao enviar áudio:", err);
      toastError("Falha ao enviar o áudio. Por favor, tente novamente.");

      setLoading(false);
      setRecording(false);
    }
  };

  const cleanupAudioResources = () => {
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch((err) => {
        console.warn("Erro ao fechar AudioContext:", err);
      });
      audioContextRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      mediaStreamRef.current = null;
    }

    recorderRef.current = null;
    recordedAudioRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupAudioResources();
    };
  }, []);

  useEffect(() => {
    async function fetchData() {
      const companyId = user.companyId;
      const messages = await listQuickMessages({ companyId, userId: user.id });
      const options = messages.map((m) => {
        let truncatedMessage = m.message;
        if (isString(truncatedMessage) && truncatedMessage.length > 90) {
          truncatedMessage = m.message.substring(0, 90) + "...";
        }
        return {
          value: m.message,
          label: `/${m.shortcode} - ${truncatedMessage}`,
          mediaPath: m.mediaPath,
          shortcode: m.shortcode,
        };
      });
      if (isMounted.current) {
        setQuickAnswer(options);
      }
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (
      isString(inputMessage) &&
      !isEmpty(inputMessage) &&
      inputMessage.length >= 1
    ) {
      const firstWord = inputMessage.charAt(0);

      if (firstWord === "/") {
        setTypeBar(firstWord.indexOf("/") > -1);

        const filteredOptions = quickAnswers.filter(
          (m) => m.label.toLowerCase().indexOf(inputMessage.toLowerCase()) > -1
        );
        setTypeBar(filteredOptions);
      } else {
        setTypeBar(false);
      }
    } else {
      setTypeBar(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputMessage]);

  const disableOption = () => {
    return (
      loading ||
      recording ||
      (ticketStatus !== "open" && ticketStatus !== "group")
    );
  };

  const handleUploadCamera = async (blob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      const filename = `${new Date().getTime()}.png`;
      formData.append("medias", blob, filename);
      formData.append("body", privateMessage ? `\u200d` : "");
      formData.append("fromMe", true);

      await api.post(`/messages/${ticketId}`, formData);
    } catch (err) {
      toastError(err);
      setLoading(false);
    }
    setLoading(false);

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const handleUploadQuickMessageMedia = async (blob, message) => {
    setLoading(true);
    try {
      const extension = blob.type.split("/")[1];

      const formData = new FormData();
      const filename = `${new Date().getTime()}.${extension}`;
      formData.append("medias", blob, filename);
      formData.append("body", privateMessage ? `\u200d${message}` : message);
      formData.append("fromMe", true);

      if (isMounted.current) {
        await api.post(`/messages/${ticketId}`, formData);
      }
    } catch (err) {
      toastError(err);
    } finally {
      if (isMounted.current) {
        setLoading(false);

        if (inputRef.current) {
          setTimeout(() => inputRef.current.focus(), 100);
        }
      }
    }
  };

  const handleCloseModalMedias = () => {
    setShowModalMedias(false);

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const handleMenuItemClick = () => {};

  const handleSendContactModalOpen = () => {
    setSenVcardModalOpen(true);
  };

  const handleCameraModalOpen = () => {
    setModalCameraOpen(true);
  };

  const handleCancelSelection = () => {
    setMediasUpload([]);
    setShowModalMedias(false);

    if (inputRef.current && isMounted.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  const renderReplyingMessage = (message) => {
    const truncateText = (text, maxLength = 100) => {
      if (!text || text.length <= maxLength) return text;
      return text.substring(0, maxLength) + "...";
    };

    return (
      <div className={classes.replyginMsgWrapper}>
        <div className={classes.replyginMsgContainer}>
          <span
            className={clsx(classes.replyginContactMsgSideColor, {
              [classes.replyginSelfMsgSideColor]: !message.fromMe,
            })}
          ></span>
          {replyingMessage && (
            <div className={classes.replyginMsgBody}>
              {!message.fromMe && (
                <span className={classes.messageContactName}>
                  {truncateText(message.contact?.name, 35)}
                </span>
              )}
              {message.mediaType === "contactMessage" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: "5px",
                  }}
                >
                  <User
                    size={16}
                    color="#9e9e9e"
                    style={{ marginRight: "5px" }}
                  />
                  <span style={{ fontWeight: 500, fontSize: "0.85rem" }}>
                    Contato
                  </span>
                </div>
              )}
              {message.mediaType === "contactsArrayMessage" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: "5px",
                  }}
                >
                  <User
                    size={16}
                    color="#9e9e9e"
                    style={{ marginRight: "5px" }}
                  />
                  <span style={{ fontWeight: 500, fontSize: "0.85rem" }}>
                    Contatos
                  </span>
                </div>
              )}
              {message.mediaType !== "contactMessage" &&
                message.mediaType !== "contactsArrayMessage" &&
                truncateText(message.body)}
            </div>
          )}
        </div>
        <IconButton
          aria-label="cancelReply"
          component="span"
          disabled={disableOption()}
          onClick={() => {
            setReplyingMessage(null);
            setEditingMessage(null);
            setInputMessage("");
          }}
          className={classes.messageActionButton}
          style={{ flexShrink: 0 }}
        >
          <X size={18} className={classes.messageActionIcon} />
        </IconButton>
      </div>
    );
  };

  const extractShortcode = (opt) => {
    if (!opt) return "";
    if (opt.shortcode) return String(opt.shortcode);
    if (typeof opt.label === "string") {
      const label = opt.label.trim();
      const match = label.match(/^\/?([^\s-]+)/);
      if (match && match[1]) return match[1];
    }
    return "";
  };

  const handleTextSelection = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;

    const start = input.selectionStart;
    const end = input.selectionEnd;

    if (start !== end) {
      setLastSelectionStart(start);
      setLastSelectionEnd(end);
      setHasSelection(true);

      const coords = getCaretCoordinates(input, start);
      const inputRect = input.getBoundingClientRect();

      const menuWidth = 180;
      const offset = menuWidth / 2;

      const top = inputRect.top + coords.top - 60;
      const left = Math.max(10, inputRect.left + coords.left - offset);

      setMenuPosition({ top, left });
      setIsFormatMenuOpen(true);
    } else {
      setHasSelection(false);
      setIsFormatMenuOpen(false);
    }
  }, []);

  const handleInputFocus = () => {
    if (hasSelection && document.activeElement === inputRef.current) {
      const input = inputRef.current;
      if (!input) return;

      if (input.selectionStart !== input.selectionEnd) {
        const coords = getCaretCoordinates(input, input.selectionStart);
        const inputRect = input.getBoundingClientRect();

        const menuWidth = 180;
        const offset = menuWidth / 2;

        const top = inputRect.top + coords.top - 60;
        const left = Math.max(10, inputRect.left + coords.left - offset);

        setMenuPosition({ top, left });
        setIsFormatMenuOpen(true);
      }
    }
  };

  const handleClickOutside = (e) => {
    if (inputRef.current && !inputRef.current.contains(e.target)) {
      setHasSelection(false);
      setIsFormatMenuOpen(false);
    }
  };

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelectionChange = useCallback(() => {
    if (document.activeElement === inputRef.current) {
      handleTextSelection();
    } else {
      setIsFormatMenuOpen(false);
    }
  }, [inputRef, handleTextSelection]);

  useEffect(() => {
    document.addEventListener("selectionchange", handleSelectionChange);

    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [handleSelectionChange]);

  const formatSelectedText = (formatType) => {
    if (!inputRef.current) return;

    const start = lastSelectionStart;
    const end = lastSelectionEnd;

    let prefix, suffix;
    switch (formatType) {
      case "bold":
        prefix = "*";
        suffix = "*";
        break;
      case "italic":
        prefix = "_";
        suffix = "_";
        break;
      case "strikethrough":
        prefix = "~";
        suffix = "~";
        break;
      case "code":
        prefix = "`";
        suffix = "`";
        break;
      case "quote":
        prefix = "> ";
        suffix = "";
        break;
      default:
        return;
    }

    const text = inputMessage;
    const formattedText =
      text.substring(0, start) +
      prefix +
      text.substring(start, end) +
      suffix +
      text.substring(end);

    setInputMessage(formattedText);
    setIsFormatMenuOpen(false);

    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        const newSelectionStart = start + prefix.length;
        const newSelectionEnd = end + prefix.length;
        inputRef.current.setSelectionRange(newSelectionStart, newSelectionEnd);
      }
    }, 0);
  };

  useEffect(() => {
    if (inputMessage.length > 0 && !isDrafting) {
      setIsDrafting(true);

      if (draftTimeout) {
        clearTimeout(draftTimeout);
      }

      const timeout = setTimeout(() => {
        setIsDrafting(false);
      }, 3000);

      setDraftTimeout(timeout);
    }

    return () => {
      if (draftTimeout) {
        clearTimeout(draftTimeout);
      }
    };
  }, [inputMessage, isDrafting, draftTimeout]);

  const renderFormatMenu = () => {
    if (!isFormatMenuOpen) return null;

    return (
      <Portal>
        <Paper
          className={classes.formatTextMenu}
          style={{
            position: "fixed",
            zIndex: 2000,
            top: menuPosition.top,
            left: menuPosition.left,
          }}
          onMouseDown={(e) => {
            e.preventDefault();
          }}
        >
          <div className={classes.menuContainer}>
            <Tooltip title="Negrito" placement="top">
              <IconButton
                className={classes.formatButton}
                size="small"
                onMouseDown={(e) => {
                  e.preventDefault();
                  formatSelectedText("bold");
                }}
              >
                <Bold size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Itálico" placement="top">
              <IconButton
                className={classes.formatButton}
                size="small"
                onMouseDown={(e) => {
                  e.preventDefault();
                  formatSelectedText("italic");
                }}
              >
                <Italic size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Tachado" placement="top">
              <IconButton
                className={classes.formatButton}
                size="small"
                onMouseDown={(e) => {
                  e.preventDefault();
                  formatSelectedText("strikethrough");
                }}
              >
                <Strikethrough size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Código" placement="top">
              <IconButton
                className={classes.formatButton}
                size="small"
                onMouseDown={(e) => {
                  e.preventDefault();
                  formatSelectedText("code");
                }}
              >
                <Code size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Citação" placement="top">
              <IconButton
                className={classes.formatButton}
                size="small"
                onMouseDown={(e) => {
                  e.preventDefault();
                  formatSelectedText("quote");
                }}
              >
                <Quote size={18} />
              </IconButton>
            </Tooltip>
          </div>
        </Paper>
      </Portal>
    );
  };

  const renderAudioRecording = () => {
    if (loading) {
      return (
        <div
          style={{
            padding: "10px",
            display: "flex",
            justifyContent: "center",
            width: "100%",
          }}
        >
          <CircularProgress size={24} />
        </div>
      );
    }

    return (
      <div className={classes.recorderWrapper}>
        <div className={classes.recordingInfo}>
          <RecordingTimer isRecording={recording} />
        </div>

        {recording && mediaStreamRef.current && (
          <AudioWaveform
            isRecording={recording}
            stream={mediaStreamRef.current}
          />
        )}

        <div className={classes.recordingActions}>
          <IconButton
            className={classes.actionIconButton}
            disabled={loading}
            onClick={handleCancelAudio}
          >
            <XCircle size={22} className={classes.cancelAudioIcon} />
          </IconButton>

          <IconButton
            className={classes.actionIconButton}
            onClick={handleUploadAudio}
            disabled={loading}
          >
            <CheckCircle size={22} className={classes.sendAudioIcon} />
          </IconButton>
        </div>
      </div>
    );
  };

  const AttachmentMenu = ({ disabled }) => {
    const classes = useStyles();
    const { user: attachmentUser } = useContext(AuthContext);
    const [open, setOpen] = useState(false);
    const attachmentRef = useRef(null);

    const handleClose = () => {
      setOpen(false);
    };

    const attachmentActions = [
      {
        icon: <ShoppingCart className={classes.attachmentIcon} size={16} />,
        name: "Produtos",
        action: () => setProductSelectorModalOpen(true),
        color: "#25D366",
        permission: "products:send",
      },
      {
        icon: <Receipt className={classes.attachmentIcon} size={16} />,
        name: "Criar Pedido",
        action: () => setOrderModalOpen(true),
        color: "#FF9800",
        permission: "orders:create",
      },
      {
        icon: <FileText className={classes.attachmentIcon} size={16} />,
        name: i18n.t("messageInput.buttons.document"),
        action: () => document.getElementById("upload-button").click(),
        color: "#7950F2",
      },
      {
        icon: <Camera className={classes.attachmentIcon} size={16} />,
        name: i18n.t("messageInput.buttons.camera"),
        action: handleCameraModalOpen,
        color: "#FF4B4B",
      },
      {
        icon: <User className={classes.attachmentIcon} size={16} />,
        name: i18n.t("messageInput.buttons.contact"),
        action: handleSendContactModalOpen,
        color: "#0288D1",
      },
      {
        icon: <Images className={classes.attachmentIcon} size={16} />,
        name: i18n.t("messageInput.buttons.media"),
        action: () => document.getElementById("upload-button").click(),
        color: "#7950F2",
      },
      {
        icon: <Video className={classes.attachmentIcon} size={16} />,
        name: i18n.t("messageInput.buttons.meet"),
        action: handleSendLinkVideo,
        color: "#00897B",
      },
    ];

    return (
      <ClickAwayListener onClickAway={handleClose}>
        <div className={classes.attachmentWrapper}>
          <Tooltip title="Anexar">
            <span>
              <IconButton
                ref={attachmentRef}
                disabled={disabled}
                onClick={() => setOpen(!open)}
                className={classes.attachButton}
                aria-label="anexar"
              >
                <Paperclip size={18} />
              </IconButton>
            </span>
          </Tooltip>

          <Fade in={open}>
            <div className={classes.attachmentMenu}>
              {attachmentActions.map((action, index) => {
                // Se tiver permissão definida, verificar
                if (action.permission) {
                  return (
                    <Can
                      key={index}
                      role={attachmentUser?.profile}
                      perform={action.permission}
                      yes={() => (
                        <div
                          className={classes.attachmentMenuItem}
                          onClick={() => {
                            action.action();
                            handleClose();
                          }}
                        >
                          <div
                            className={classes.attachmentItem}
                            style={{ backgroundColor: action.color }}
                          >
                            {action.icon}
                          </div>
                          <span className={classes.attachmentText}>{action.name}</span>
                        </div>
                      )}
                    />
                  );
                }
                return (
                  <div
                    key={index}
                    className={classes.attachmentMenuItem}
                    onClick={() => {
                      action.action();
                      handleClose();
                    }}
                  >
                    <div
                      className={classes.attachmentItem}
                      style={{ backgroundColor: action.color }}
                    >
                      {action.icon}
                    </div>
                    <span className={classes.attachmentText}>{action.name}</span>
                  </div>
                );
              })}
            </div>
          </Fade>
        </div>
      </ClickAwayListener>
    );
  };

  if (mediasUpload.length > 0) {
    return (
      <div
        className={classes.viewMediaInputWrapper}
        onDragEnter={() => setOnDragEnter(true)}
        onDrop={(e) => handleInputDrop(e)}
      >
        {showModalMedias && (
          <MessageUploadMedias
            isOpen={showModalMedias}
            files={mediasUpload}
            onClose={handleCloseModalMedias}
            onSend={handleUploadMedia}
            onCancelSelection={handleCancelSelection}
          />
        )}
      </div>
    );
  } else {
    return (
      <>
        {modalCameraOpen && (
          <CameraModal
            isOpen={modalCameraOpen}
            onRequestClose={() => setModalCameraOpen(false)}
            onCapture={handleCapture}
          />
        )}
        {senVcardModalOpen && (
          <ContactSendModal
            modalOpen={senVcardModalOpen}
            onClose={(c) => {
              handleSendContatcMessage(c);
            }}
          />
        )}
        <Paper
          square
          elevation={0}
          className={classes.mainWrapper}
          onDragEnter={() => setOnDragEnter(true)}
          onDrop={(e) => handleInputDrop(e)}
        >
          {showSelectMessageCheckbox && <ForwardMessageBar />}

          {!showSelectMessageCheckbox && (
            <>
              {replyingMessage && renderReplyingMessage(replyingMessage)}

              <div className={classes.newMessageBox}>
                {!recording ? (
                  <div className={classes.composeContainer}>
                    <div
                      className={
                        editingMessage
                          ? classes.messageInputWrapperEditing
                          : privateMessageInputVisible
                          ? classes.messageInputWrapperPrivate
                          : classes.messageInputWrapper
                      }
                      ref={inputContainerRef}
                    >
                      {editingMessage && (
                        <div className={classes.editingIndicator}>
                          <PencilLine size={14} />
                          {i18n.t("messageInput.editing")}
                        </div>
                      )}

                      <textarea
                        ref={(input) => {
                          input && (inputRef.current = input);
                        }}
                        className={
                          privateMessageInputVisible
                            ? classes.messageInputPrivate
                            : classes.messageInput
                        }
                        placeholder={
                          editingMessage
                            ? i18n.t("messageInput.editingPlaceholder")
                            : placeholderText
                        }
                        rows={1}
                        value={inputMessage}
                        onChange={handleChangeInput}
                        onInput={adjustTextareaHeight}
                        onSelect={handleTextSelection}
                        onFocus={handleInputFocus}
                        disabled={disableOption()}
                        onPaste={(e) => {
                          (ticketStatus === "open" ||
                            ticketStatus === "group") &&
                            handleInputPaste(e);
                        }}
                        onKeyDown={handleKeyDown}
                      />
                      {typeBar ? (
                        <div className={classes.messageQuickAnswersWrapper}>
                          <div className={classes.quickAnswersHeader}>
                            <h4 className={classes.quickAnswersTitle}>
                              Respostas Rápidas
                            </h4>
                            <span className={classes.quickAnswersCount}>
                              {typeBar.length}
                            </span>
                          </div>
                          <ul style={{ margin: 0, padding: 0 }}>
                            {typeBar.map((value, index) => (
                              <li key={index}>
                                <button
                                  className={classes.quickAnswerItem}
                                  onClick={() => handleQuickAnswersClick(value)}
                                >
                                  <div className={classes.quickAnswerIcon}>
                                    <CornerUpLeft size={16} strokeWidth={2} />
                                  </div>
                                  <div className={classes.quickAnswerContent}>
                                    <span className={classes.quickAnswerText}>
                                      <strong
                                        className={classes.quickAnswerLabel}
                                      >
                                        /
                                        {extractShortcode(value) ||
                                          value.shortcode ||
                                          ""}
                                      </strong>
                                      &nbsp;-&nbsp;
                                      <span
                                        className={classes.quickAnswerValue}
                                      >
                                        {value.value}
                                      </span>
                                    </span>
                                  </div>
                                  {value.mediaPath && (
                                    <span
                                      className={classes.attachmentBadge}
                                      title="Possui anexo"
                                    >
                                      <Paperclip size={16} strokeWidth={2} />
                                    </span>
                                  )}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div className={classes.actionBar}>
                      <AttachmentMenu disabled={disableOption()} />

                      <Tooltip title="Emoji">
                        <span>
                          <IconButton
                            className={classes.attachButton}
                            aria-label="emojiPicker"
                            component="span"
                            disabled={disableOption()}
                            onClick={() => setShowEmoji((prev) => !prev)}
                          >
                            <Smile size={18} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title={i18n.t("messageInput.tooltip.schedule")}>
                        <span>
                          <IconButton
                            className={classes.attachButton}
                            aria-label="scheduleMessage"
                            component="span"
                            disabled={disableOption() || !contactId}
                            onClick={() => {
                              setAppointmentModalOpen(true);
                              if (inputRef.current && isMounted.current) {
                                setTimeout(() => inputRef.current.focus(), 0);
                              }
                            }}
                          >
                            <CalendarClock size={18} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip
                        title={i18n.t("messageInput.tooltip.privateMessage")}
                      >
                        <IconButton
                          className={classes.attachButton}
                          onClick={handlePrivateMessage}
                        >
                          <MessageSquareLock
                            color={
                              privateMessage
                                ? theme.palette.primary.main
                                : undefined
                            }
                            size={18}
                          />
                        </IconButton>
                      </Tooltip>

                      <Tooltip
                        title={i18n.t("messageInput.tooltip.dispatchFlow")}
                      >
                        <span>
                          <IconButton
                            className={classes.attachButton}
                            aria-label="dispatchFlow"
                            component="span"
                            disabled={disableOption()}
                            onClick={() => setDispatchFlowModalOpen(true)}
                          >
                            <GitBranch size={18} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      {signMessagePar && (
                        <button
                          type="button"
                          onClick={handleChangeSign}
                          className={clsx(classes.signToggleButton, {
                            [classes.signToggleButtonActive]: signMessage,
                          })}
                          title={
                            signMessage
                              ? i18n.t("messagesInput.disableSignMessage")
                              : i18n.t("messagesInput.enableSignMessage")
                          }
                        >
                          {i18n.t("messagesInput.signMessage")}
                        </button>
                      )}

                      <input
                        multiple
                        type="file"
                        id="upload-button"
                        disabled={disableOption()}
                        className={classes.uploadInput}
                        onChange={handleChangeMedias}
                      />

                      <div style={{ flex: 1 }} />

                      {inputMessage &&
                        textCorrectorEnabledOnPlan &&
                        textCorrectorEnabledOnCompany && (
                          <Tooltip title="Corrigir Texto">
                            <span>
                              <IconButton
                                className={classes.attachButton}
                                aria-label="correctText"
                                component="span"
                                onClick={handleCorrectText}
                                disabled={loading || isCorrectingText}
                              >
                                {isCorrectingText ? (
                                  <CircularProgress size={18} />
                                ) : (
                                  <PenTool size={18} />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}

                      {inputMessage ? (
                        <Tooltip
                          title={
                            editingMessage
                              ? i18n.t("messageInput.saveEdit")
                              : i18n.t("messageInput.send")
                          }
                        >
                          <span>
                            <IconButton
                              className={classes.primaryCircleButton}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={(e) => {
                                handleSendMessage();
                                if (inputRef.current && isMounted.current) {
                                  setTimeout(() => inputRef.current.focus(), 0);
                                }
                              }}
                              disabled={loading}
                            >
                              <Send size={18} />
                            </IconButton>
                          </span>
                        </Tooltip>
                      ) : (
                        <Tooltip title="Gravar áudio">
                          <span>
                            <IconButton
                              className={classes.primaryCircleButton}
                              disabled={disableOption()}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={(e) => {
                                handleStartRecording();
                                if (inputRef.current && isMounted.current) {
                                  setTimeout(() => inputRef.current.focus(), 0);
                                }
                              }}
                            >
                              <Mic size={18} />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                ) : (
                  renderAudioRecording()
                )}
              </div>
            </>
          )}
        </Paper>

        {showEmoji && (
          <ClickAwayListener onClickAway={() => setShowEmoji(false)}>
            <div className={classes.emojiPickerContainer}>
              <Picker
                i18n={{
                  search: "Pesquisar",
                  clear: "Limpar",
                  notfound: "Emoji não encontrado",
                  skintext: "Escolha seu tom de pele",
                  categories: {
                    search: "Resultados da Pesquisa",
                    recent: "Mais usados",
                    smileys: "Smileys e Emoções",
                    people: "Pessoas e Corpo",
                    nature: "Animais e Natureza",
                    foods: "Comidas e Bebidas",
                    activity: "Atividades",
                    places: "Viagens e Lugares",
                    objects: "Objetos",
                    symbols: "Símbolos",
                    flags: "Bandeiras",
                    custom: "Customizado",
                  },
                  categorieslabel: "Categorias de Emoji",
                }}
                autoFocus={true}
                showPreview={false}
                showSkinTones={false}
                color={theme.palette.primary.main}
                perLine={isMobile ? 8 : 12}
                theme={theme.mode === "dark" ? "dark" : "light"}
                onSelect={handleAddEmoji}
              />
            </div>
          </ClickAwayListener>
        )}

        {renderFormatMenu()}

        {appointmentModalOpen && (
          <ScheduleModal
            open={appointmentModalOpen}
            onClose={() => setAppointmentModalOpen(false)}
            message={inputMessage}
            contactId={contactId}
            lockContactSelection
          />
        )}

        {productSelectorModalOpen && (
          <ProductSelectorModal
            open={productSelectorModalOpen}
            onClose={() => setProductSelectorModalOpen(false)}
            onConfirm={() => {}}
            ticketId={ticketId}
          />
        )}

        {orderModalOpen && (
          <OrderModal
            open={orderModalOpen}
            onClose={() => setOrderModalOpen(false)}
            ticketId={ticketId}
            contactId={contactId}
          />
        )}

        {dispatchFlowModalOpen && (
          <DispatchFlowModal
            modalOpen={dispatchFlowModalOpen}
            onClose={() => setDispatchFlowModalOpen(false)}
            ticketId={ticketId}
            contactId={contactId}
          />
        )}
      </>
    );
  }
};

export default MessageInput;
