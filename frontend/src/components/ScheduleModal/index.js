import React, { useState, useEffect, useContext, useRef } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import {
  TextField,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  Typography,
  IconButton,
  Tabs,
  Tab,
  Box,
  Paper,
} from "@material-ui/core";
import Autocomplete, {
  createFilterOptions,
} from "@material-ui/lab/Autocomplete";
import moment from "moment";
import { AuthContext } from "../../context/Auth/AuthContext";
import { isArray } from "lodash";
import {
  DeleteOutline as DeleteOutlineIcon,
  Facebook,
  Instagram,
  WhatsApp,
  Schedule as ScheduleIcon,
  CloudUpload as CloudUploadIcon,
  Description as DescriptionIcon,
  InsertDriveFile as InsertDriveFileIcon,
  Storage as StorageIcon,
} from "@material-ui/icons";
import ConfirmationModal from "../ConfirmationModal";
import MessageVariablesPicker from "../MessageVariablesPicker";
import useQueues from "../../hooks/useQueues";
import UserStatusIcon from "../UserModal/statusIcon";
import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import StandardModal from "../ui/StandardModal";
import TabPanel from "../TabPanel";
import { useDropzone } from "react-dropzone";
import { getBackendUrl } from "../../config";
import "moment/locale/pt-br";
import "react-big-calendar/lib/css/react-big-calendar.css";

const backendUrl = getBackendUrl();

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  mainPaper: {
    width: "100%",
    marginBottom: theme.spacing(1),
    borderRadius: 10,
  },
  tab: {
    borderRadius: 10,
  },
  tabContent: {
    padding: theme.spacing(0),
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(1),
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
  sectionTitleSignature: {
    marginBottom: theme.spacing(1),
    fontSize: "0.9rem",
    color: theme.palette.text.primary,
  },
  subSection: {
    padding: theme.spacing(1),
    borderRadius: 10,
    background: theme.palette.background.default,
  },
  subSectionTitle: {
    fontWeight: 500,
    marginBottom: theme.spacing(1),
    fontSize: "0.9rem",
    color: theme.palette.text.primary,
  },
  recurrenceDescription: {
    fontSize: "0.8rem",
    marginBottom: theme.spacing(1),
    color: theme.palette.text.secondary,
  },
  formControl: {
    width: "100%",
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  messageField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  select: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  autocomplete: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  messageVarContainer: {
    marginBottom: theme.spacing(1),
  },
  attachmentSection: {
    padding: theme.spacing(1),
    display: "flex",
    flexDirection: "column",
    height: "100%",
    borderRadius: 10,
    background: theme.palette.background.default,
  },
  attachFileButton: {
    borderRadius: 10,
  },
  attachmentInfo: {
    display: "flex",
    alignItems: "center",
    borderRadius: 8,
    padding: theme.spacing(0.5, 1),
  },
  deleteButton: {
    width: 24,
    height: 24,
    minWidth: 24,
    minHeight: 24,
    borderRadius: 12,
    padding: 0,
    color: theme.palette.error.main,
    "&:hover": {
      backgroundColor: theme.palette.error.light + "20",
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
  dropzone: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: 158,
    border: `2px dashed ${theme.palette.divider}`,
    borderRadius: 10,
    backgroundColor: theme.palette.background.default,
    cursor: "pointer",
    transition: "all 0.3s",
    padding: theme.spacing(2),
    "&:hover": {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.action.hover,
    },
  },
  dropzoneActive: {
    borderColor: theme.palette.success.main,
    backgroundColor: theme.palette.success.light + "30",
  },
  dropzoneText: {
    textAlign: "center",
    color: theme.palette.text.secondary,
    fontSize: "0.9rem",
    marginTop: theme.spacing(1),
  },
  iconText: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    "& svg": {
      fontSize: 36,
      color: theme.palette.primary.main,
      opacity: 0.7,
    },
  },
  attachmentPreview: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    height: 158,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 10,
    padding: theme.spacing(1),
    position: "relative",
    overflow: "hidden",
  },
  removeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    zIndex: 10,
    padding: 4,
    "&:hover": {
      backgroundColor: "rgba(255, 255, 255, 0.95)",
    },
    boxShadow: theme.shadows[2],
    width: 28,
    height: 28,
    minWidth: 28,
    minHeight: 28,
  },
  filePreviewContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "70%",
    width: "100%",
    overflow: "hidden",
    marginBottom: theme.spacing(1),
    position: "relative",
  },
  filePreview: {
    maxWidth: "100%",
    maxHeight: "100%",
    objectFit: "contain",
    borderRadius: 4,
  },
  fileInfoContainer: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "30%",
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  fileDetails: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  fileFooter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: theme.spacing(0.5),
  },
  fileType: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    textTransform: "uppercase",
    backgroundColor: theme.palette.action.hover,
    padding: theme.spacing(0.2, 0.8),
    borderRadius: 12,
  },
  fileSize: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
  },
  truncatedFileName: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "90%",
  },
  quotaExceededDropzone: {
    border: `2px dashed ${theme.palette.error.main}`,
    backgroundColor: theme.palette.error.light + "10",
    cursor: "not-allowed",
    "&:hover": {
      borderColor: theme.palette.error.main,
      backgroundColor: theme.palette.error.light + "10",
    },
  },
  quotaWarning: {
    color: theme.palette.error.main,
    display: "flex",
    alignItems: "center",
    fontSize: "0.75rem",
    marginTop: theme.spacing(0.5),
    "& svg": {
      fontSize: "1rem",
      marginRight: theme.spacing(0.5),
    },
  },
  readOnlyDropzone: {
    cursor: "not-allowed",
    opacity: 0.6,
    "&:hover": {
      borderColor: theme.palette.divider,
      backgroundColor: theme.palette.background.default,
    },
  },
}));

function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getFileType(filename) {
  if (!filename) return "";
  const extension = filename.split(".").pop().toLowerCase();
  return extension;
}

function getFileIconByType(filename) {
  if (!filename) return <InsertDriveFileIcon />;

  const extension = filename.split(".").pop().toLowerCase();

  if (["jpg", "jpeg", "png", "gif", "svg", "webp"].includes(extension)) {
    return <InsertDriveFileIcon style={{ color: "#4CAF50" }} />;
  } else if (["pdf"].includes(extension)) {
    return <DescriptionIcon style={{ color: "#F44336" }} />;
  } else if (["xlsx", "xls", "csv", "doc", "docx"].includes(extension)) {
    return <InsertDriveFileIcon style={{ color: "#4285F4" }} />;
  } else if (["mp4", "avi", "mov", "wmv"].includes(extension)) {
    return <InsertDriveFileIcon style={{ color: "#FF5722" }} />;
  } else if (["mp3", "wav", "ogg"].includes(extension)) {
    return <InsertDriveFileIcon style={{ color: "#9C27B0" }} />;
  } else {
    return <InsertDriveFileIcon />;
  }
}

function truncateFileName(filename, maxLength = 20) {
  if (!filename) return "";
  if (filename.length <= maxLength) return filename;

  const extension = filename.includes(".") ? filename.split(".").pop() : "";
  const nameWithoutExtension = filename.includes(".")
    ? filename.substring(0, filename.lastIndexOf("."))
    : filename;

  if (nameWithoutExtension.length <= maxLength - 5) {
    return filename;
  }

  const start = nameWithoutExtension.substring(
    0,
    Math.floor((maxLength - 3) / 2)
  );
  const end = nameWithoutExtension.substring(
    nameWithoutExtension.length - Math.ceil((maxLength - 3) / 2)
  );

  return extension ? `${start}...${end}.${extension}` : `${start}...${end}`;
}

function isImageFile(filename, mimeType) {
  if (!filename) return false;

  if (mimeType && mimeType.startsWith("image/")) {
    return true;
  }

  const extension = filename.split(".").pop().toLowerCase();
  return ["jpg", "jpeg", "png", "gif", "svg", "webp"].includes(extension);
}

const ScheduleSchema = Yup.object().shape({
  body: Yup.string().min(5, "Mensagem muito curta").required("Obrigatório"),
  contactId: Yup.number().required("Obrigatório"),
  sendAt: Yup.string().required("Obrigatório"),
});

const ScheduleModal = ({
  open,
  onClose,
  scheduleId,
  contactId,
  cleanContact,
  reload,
  lockContactSelection = false,
}) => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();
  const { user } = useContext(AuthContext);
  const isMounted = useRef(true);
  const { companyId } = user;
  const submitTimeoutRef = useRef(null);

  const initialScheduleState = {
    body: "",
    contactId: "",
    sendAt: moment().add(1, "hour").format("YYYY-MM-DDTHH:mm"),
    sentAt: "",
    openTicket: "enabled",
    ticketUserId: "",
    queueId: "",
    statusTicket: "closed",
    intervalo: 1,
    valorIntervalo: 0,
    enviarQuantasVezes: 1,
    tipoDias: 4,
    assinar: false,
  };

  const initialContactState = {
    id: "",
    name: "",
    channel: "",
  };

  const [schedule, setSchedule] = useState(initialScheduleState);
  const [currentContact, setCurrentContact] = useState(initialContactState);
  const [contacts, setContacts] = useState([initialContactState]);
  const [intervalo, setIntervalo] = useState(1);
  const [tipoDias, setTipoDias] = useState(4);
  const [attachment, setAttachment] = useState(null);
  const [fileSize, setFileSize] = useState(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const messageInputRef = useRef();
  const [channelFilter, setChannelFilter] = useState("whatsapp");
  const [whatsapps, setWhatsapps] = useState([]);
  const [selectedWhatsappId, setSelectedWhatsappId] = useState([]);
  const [loading, setLoading] = useState(false);
  const [queues, setQueues] = useState([]);
  const [allQueues, setAllQueues] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const { findAll: findAllQueues } = useQueues();
  const [userOptions, setUserOptions] = useState([]);
  const [searchParam, setSearchParam] = useState("");
  const [tab, setTab] = useState("message");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileUrl, setFileUrl] = useState(null);
  const [diskQuotaExceeded, setDiskQuotaExceeded] = useState(false);
  const [diskUsageInfo, setDiskUsageInfo] = useState(null);

  const normalizedStatus = (schedule.status || "").toString().toUpperCase();
  const isScheduleSent = ["ENVIADA", "ENVIADO", "SENT"].includes(
    normalizedStatus
  );
  const isReadOnlySchedule = isScheduleSent || Boolean(schedule.sentAt);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const checkDiskQuota = async () => {
      try {
        const { data } = await api.get(
          `/companies/${user.companyId}/disk-usage`
        );
        const quotaExceeded =
          data.diskQuota > 0 && data.diskUsage >= data.diskQuota;
        setDiskQuotaExceeded(quotaExceeded);
        setDiskUsageInfo(data);
      } catch (err) {
        console.error("Erro ao verificar quota de disco:", err);
      }
    };

    if (open) {
      checkDiskQuota();
    }
  }, [open, user.companyId]);

  useEffect(() => {
    let isActive = true;
    const loadQueues = async () => {
      try {
        const list = await findAllQueues();
        if (isActive) {
          setAllQueues(list);
          setQueues(list);
        }
      } catch (error) {}
    };
    loadQueues();
    return () => {
      isActive = false;
    };
  }, [findAllQueues]);

  useEffect(() => {
    if (searchParam.length < 3) {
      setLoading(false);
      if (!scheduleId) {
        setSelectedQueueId("");
      }
      return;
    }
    let isActive = true;
    const delayDebounceFn = setTimeout(() => {
      setLoading(true);
      const fetchUsers = async () => {
        try {
          const { data } = await api.get("/users/");
          if (isActive) {
            setUserOptions(data.users);
            setLoading(false);
          }
        } catch (error) {
          if (isActive) {
            setLoading(false);
            toastError(error);
          }
        }
      };

      fetchUsers();
    }, 500);

    return () => {
      isActive = false;
      clearTimeout(delayDebounceFn);
    };
  }, [searchParam, scheduleId]);

  useEffect(() => {
    let isActive = true;
    api
      .get(`/whatsapp/filter`, {
        params: { session: 0, channel: channelFilter },
      })
      .then(({ data }) => {
        if (!isActive) return;
        const mappedWhatsapps = data.map((whatsapp) => ({
          ...whatsapp,
          selected: false,
        }));
        setWhatsapps(mappedWhatsapps);
        if (mappedWhatsapps.length === 1) {
          setSelectedWhatsappId(mappedWhatsapps[0].id);
        }
      })
      .catch((err) => {
        if (isActive) {
          console.error(err);
        }
      });
    return () => {
      isActive = false;
    };
  }, [currentContact, channelFilter]);

  useEffect(() => {
    if (contactId && contacts.length) {
      const contact = contacts.find((c) => c.id === contactId);
      if (contact) {
        setCurrentContact(contact);
      }
    }
  }, [contactId, contacts]);

  useEffect(() => {
    if (open) {
      let isActive = true;
      const loadData = async () => {
        try {
          const { data: contactList } = await api.get("/contacts/list", {
            params: { companyId },
          });
          const customContactList = contactList.map((c) => ({
            id: c.id,
            name: c.name,
            channel: c.channel,
          }));
          if (isActive && isArray(customContactList)) {
            setContacts([
              { id: "", name: "", channel: "" },
              ...customContactList,
            ]);
          }
          if (contactId && isActive) {
            setSchedule((prevState) => ({
              ...prevState,
              contactId,
            }));
          }
          if (!scheduleId) return;

          const { data } = await api.get(`/schedules/${scheduleId}`);
          if (isActive && isMounted.current) {
            setSchedule((prevState) => ({
              ...prevState,
              ...data,
              sendAt: moment(data.sendAt).format("YYYY-MM-DDTHH:mm"),
            }));

            if (data.whatsapp) {
              setSelectedWhatsappId(data.whatsapp.id);
            }

            if (data.ticketUser) {
              setSelectedUser(data.ticketUser);
            }

            if (data.queueId) {
              setSelectedQueueId(data.queueId);
            }

            if (data.intervalo) {
              setIntervalo(data.intervalo);
            }

            if (data.tipoDias) {
              setTipoDias(data.tipoDias);
            }

            setCurrentContact(data.contact);

            if (data.mediaPath) {
              const correctFileUrl = `${backendUrl}/public/${data.mediaPath}`;
              setFileUrl(correctFileUrl);

              try {
                const response = await fetch(correctFileUrl, {
                  method: "HEAD",
                });
                if (response.ok) {
                  const size = response.headers.get("content-length");
                  if (size) {
                    setFileSize(formatFileSize(parseInt(size)));
                  }
                } else {
                  console.warn(
                    "Arquivo não encontrado na URL:",
                    correctFileUrl
                  );
                }
              } catch (error) {
                console.error("Erro ao obter informações do arquivo", error);
              }
            }
          }
        } catch (error) {
          if (isActive && isMounted.current) {
            toastError(error);
          }
        }
      };
      loadData();
      return () => {
        isActive = false;
      };
    }
  }, [scheduleId, contactId, open, companyId, user.companyId]);

  useEffect(() => {
    return () => {
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
      }
    };
  }, []);

  const filterOptions = createFilterOptions({
    trim: true,
  });

  const handleClose = () => {
    if (!isMounted.current) return;

    setAttachment(null);
    setFileSize(null);
    setSchedule(initialScheduleState);
    setCurrentContact(initialContactState);
    onClose();
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      // Imagens
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/gif": [".gif"],
      "image/svg+xml": [".svg"],
      "image/webp": [".webp"],

      // Documentos
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [".docx"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "text/csv": [".csv"],

      // Vídeos
      "video/mp4": [".mp4"],
      "video/x-msvideo": [".avi"],
      "video/quicktime": [".mov"],
      "video/x-ms-wmv": [".wmv"],

      // Áudio
      "audio/mpeg": [".mp3"],
      "audio/wav": [".wav"],
      "audio/ogg": [".ogg"],

      // 'application/octet-stream': ['.bin', '.exe', '.dll', '.dmg', '.iso', '.img', '.msi', '.sys'],
    },
    onDrop: (acceptedFiles) => {
      if (isReadOnlySchedule) {
        return;
      }
      if (diskQuotaExceeded) {
        toast.error(i18n.t("scheduleModal.fileExceedsQuota"));
        return;
      }

      if (acceptedFiles && acceptedFiles.length > 0) {
        const file = acceptedFiles[0];

        // Verificar se o arquivo excederá a quota
        if (diskUsageInfo && diskUsageInfo.diskQuota > 0) {
          const remainingSpace =
            diskUsageInfo.diskQuota - diskUsageInfo.diskUsage;
          if (file.size > remainingSpace) {
            toast.error(i18n.t("scheduleModal.fileExceedsQuota"));
            return;
          }
        }

        setAttachment(file);
        setFileSize(formatFileSize(file.size));
      }
    },
    disabled: diskQuotaExceeded || isReadOnlySchedule,
  });

  const IconChannel = (channel) => {
    switch (channel) {
      case "facebook":
        return (
          <Facebook style={{ color: "#3b5998", verticalAlign: "middle" }} />
        );
      case "instagram":
        return (
          <Instagram style={{ color: "#e1306c", verticalAlign: "middle" }} />
        );
      case "whatsapp":
        return (
          <WhatsApp style={{ color: "#25d366", verticalAlign: "middle" }} />
        );
      default:
        return null;
    }
  };

  const renderOption = (option) => {
    if (option.name) {
      return (
        <>
          {IconChannel(option.channel)}
          <Typography
            component="span"
            style={{
              fontSize: 14,
              marginLeft: "10px",
              display: "inline-flex",
              alignItems: "center",
              lineHeight: "2",
            }}
          >
            {option.name}
          </Typography>
        </>
      );
    } else {
      return `${i18n.t("newTicketModal.add")} ${option.name}`;
    }
  };

  const handleSaveSchedule = async (values) => {
    if (!isMounted.current) return;
    if (isReadOnlySchedule) return;

    setIsSubmitting(true);
    const scheduleData = {
      ...values,
      userId: user.id,
      whatsappId: selectedWhatsappId,
      ticketUserId: selectedUser?.id || null,
      queueId: selectedQueueId || null,
      intervalo: intervalo || 1,
      tipoDias: tipoDias || 4,
    };

    try {
      if (scheduleId) {
        await api.put(`/schedules/${scheduleId}`, scheduleData);
        if (attachment != null) {
          const formData = new FormData();
          formData.append("file", attachment);
          await api.post(`/schedules/${scheduleId}/media-upload`, formData);
        }
      } else {
        const { data } = await api.post("/schedules", scheduleData);
        if (attachment != null && isMounted.current) {
          const formData = new FormData();
          formData.append("file", attachment);
          await api.post(`/schedules/${data.id}/media-upload`, formData);
        }
      }

      if (isMounted.current) {
        toast.success(i18n.t("scheduleModal.success"));
      }

      if (typeof reload === "function") {
        reload();
      }

      if (contactId && typeof cleanContact === "function") {
        cleanContact();
        history.push("/schedules");
      }
    } catch (error) {
      if (isMounted.current) {
        toastError(error);
      }
    }

    if (isMounted.current) {
      setIsSubmitting(false);
      handleClose();
    }
  };

  const isInsertingVariable = useRef(false);

  const handleClickMsgVar = async (msgVar, setValueFunc) => {
    if (isReadOnlySchedule) {
      return;
    }
    if (isInsertingVariable.current) {
      return;
    }
    const inputElement = messageInputRef.current;
    if (!inputElement) {
      return;
    }

    isInsertingVariable.current = true;
    const firstHalfText = inputElement.value.substring(
      0,
      inputElement.selectionStart
    );
    const secondHalfText = inputElement.value.substring(
      inputElement.selectionEnd
    );
    const newCursorPosition = inputElement.selectionStart + msgVar.length;

    setValueFunc("body", `${firstHalfText}${msgVar}${secondHalfText}`);

    await new Promise((resolve) => setTimeout(resolve, 100));

    if (messageInputRef.current) {
      messageInputRef.current.setSelectionRange(
        newCursorPosition,
        newCursorPosition
      );
    }

    isInsertingVariable.current = false;
  };

  const deleteMedia = async () => {
    if (isReadOnlySchedule) {
      return;
    }
    try {
      if (attachment) {
        setAttachment(null);
        setFileSize(null);
        setFileUrl(null);
      }

      if (schedule.mediaPath && schedule.id) {
        await api.delete(`/schedules/${schedule.id}/media-upload`, {
          data: {
            companyId: user.companyId,
            mediaPath: schedule.mediaPath,
          },
        });

        if (isMounted.current) {
          setSchedule((prev) => ({
            ...prev,
            mediaPath: null,
            mediaName: null,
          }));

          toast.success(i18n.t("scheduleModal.toasts.deleted"));
        }

        if (typeof reload === "function") {
          reload();
        }
      }
    } catch (err) {
      if (isMounted.current) {
        console.error(err);
        toastError(err);
      }
    }
  };

  const handleTabChange = (event, newValue) => {
    setTab(newValue);
  };

  const renderPreviewByFileType = (filename, url, mimeType) => {
    if (!filename) return getFileIconByType(filename);

    if (isImageFile(filename, mimeType)) {
      return <img src={url} alt={filename} className={classes.filePreview} />;
    }

    return getFileIconByType(filename);
  };

  const renderAttachmentSection = () => {
    const dropzoneClasses = `${classes.dropzone} ${
      isDragActive ? classes.dropzoneActive : ""
    } ${diskQuotaExceeded ? classes.quotaExceededDropzone : ""} ${
      isReadOnlySchedule ? classes.readOnlyDropzone : ""
    }`;

    if (schedule.mediaPath || attachment) {
      const filename = attachment ? attachment.name : schedule.mediaName;
      const size = attachment
        ? formatFileSize(attachment.size)
        : fileSize || "";
      const fileType = getFileType(filename);
      const displayUrl = attachment ? URL.createObjectURL(attachment) : fileUrl;
      const truncatedName = truncateFileName(filename, 25);
      const mimeType = attachment ? attachment.type : null;

      return (
        <Box className={classes.attachmentContainer}>
          <Paper variant="outlined" className={classes.attachmentPreview}>
            <div className={classes.filePreviewContainer}>
              {!isReadOnlySchedule && (
                <IconButton
                  className={classes.removeButton}
                  size="small"
                  onClick={() => setConfirmationOpen(true)}
                >
                  <DeleteOutlineIcon fontSize="small" color="error" />
                </IconButton>
              )}
              {renderPreviewByFileType(filename, displayUrl, mimeType)}
            </div>

            <div className={classes.fileInfoContainer}>
              <div className={classes.fileDetails}>
                <Typography
                  variant="subtitle2"
                  className={classes.truncatedFileName}
                  title={filename}
                >
                  {truncatedName}
                </Typography>
              </div>
              <div className={classes.fileFooter}>
                <Typography className={classes.fileType}>{fileType}</Typography>
                <Typography className={classes.fileSize}>{size}</Typography>
              </div>
            </div>
          </Paper>
        </Box>
      );
    }

    return (
      <Box className={classes.attachmentContainer}>
        <div {...getRootProps({ className: dropzoneClasses })}>
          <input {...getInputProps()} />
          <div className={classes.iconText}>
            {diskQuotaExceeded ? (
              <StorageIcon style={{ color: "#f44336" }} />
            ) : (
              <CloudUploadIcon />
            )}
            <Typography variant="body2" className={classes.dropzoneText}>
              {isReadOnlySchedule
                ? i18n.t("scheduleModal.readOnlyAttachments")
                : diskQuotaExceeded
                ? i18n.t("scheduleModal.quotaExceededDropzone")
                : isDragActive
                ? i18n.t("userModal.avatarModal.dropHere")
                : i18n.t("scheduleModal.dropzoneText")}
            </Typography>
          </div>
        </div>
      </Box>
    );
  };

  const renderTabsContent = ({ touched, errors, values, setFieldValue }) => {
    return (
      <>
        <Paper className={classes.mainPaper} elevation={0} variant="outlined">
          <Tabs
            value={tab}
            indicatorColor="primary"
            textColor="primary"
            scrollButtons="auto"
            variant="fullWidth"
            onChange={handleTabChange}
            className={classes.tab}
          >
            <Tab
              label={i18n.t("scheduleModal.tabs.message")}
              value={"message"}
            />
            <Tab
              label={i18n.t("scheduleModal.tabs.settings")}
              value={"settings"}
            />
          </Tabs>
        </Paper>

        <Box className={classes.tabContent}>
          <TabPanel value={tab} name={"message"}>
            <Paper variant="outlined" className={classes.sectionContainer}>
              <Typography variant="subtitle2" className={classes.sectionTitle}>
                {i18n.t("scheduleModal.sections.message")}
              </Typography>

              <Grid container spacing={1}>
                <Grid item xs={12} md={4}>
                  <Grid container direction="column" spacing={1}>
                    <Grid item>
                      <FormControl
                        variant="outlined"
                        fullWidth
                        size="small"
                        className={classes.formControl}
                      >
                        <Autocomplete
                          fullWidth
                          size="small"
                          value={currentContact}
                          options={contacts}
                          disableClearable={
                            lockContactSelection || isReadOnlySchedule
                          }
                          disabled={lockContactSelection || isReadOnlySchedule}
                          onChange={(event, contact) => {
                            if (lockContactSelection || isReadOnlySchedule)
                              return;
                            const contactIdValue = contact ? contact.id : "";

                            setFieldValue("contactId", contactIdValue);
                            setSchedule((prevSchedule) => ({
                              ...prevSchedule,
                              ...values,
                              contactId: contactIdValue,
                            }));
                            setCurrentContact(
                              contact ? contact : initialContactState
                            );
                            setChannelFilter(
                              contact ? contact.channel : "whatsapp"
                            );
                          }}
                          getOptionLabel={(option) => option.name}
                          renderOption={renderOption}
                          getOptionSelected={(option, value) => {
                            return value.id === option.id;
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              variant="outlined"
                              label={i18n.t("scheduleModal.form.contact")}
                              className={classes.autocomplete}
                              disabled={
                                lockContactSelection || isReadOnlySchedule
                              }
                            />
                          )}
                        />
                      </FormControl>
                    </Grid>

                    <Grid item>
                      <MessageVariablesPicker
                        disabled={isSubmitting || isReadOnlySchedule}
                        onClick={(value) =>
                          handleClickMsgVar(value, setFieldValue)
                        }
                      />
                    </Grid>

                    <Grid item>{renderAttachmentSection()}</Grid>
                  </Grid>
                </Grid>

                <Grid item xs={12} md={8}>
                  <Field
                    as={TextField}
                    rows={16}
                    multiline={true}
                    label={i18n.t("scheduleModal.form.body")}
                    name="body"
                    inputRef={messageInputRef}
                    error={touched.body && Boolean(errors.body)}
                    helperText={touched.body && errors.body}
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.messageField}
                    disabled={isReadOnlySchedule}
                    InputProps={{ readOnly: isReadOnlySchedule }}
                  />
                </Grid>
              </Grid>
            </Paper>
          </TabPanel>

          <TabPanel value={tab} name={"settings"}>
            <Grid container spacing={1}>
              <Grid item xs={12}>
                <Paper variant="outlined" className={classes.subSection}>
                  <Grid container spacing={1}>
                    <Grid item xs={12} md={6}>
                      <Typography
                        variant="subtitle2"
                        className={classes.sectionTitleSignature}
                      >
                        {i18n.t("scheduleModal.sections.settings")}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControlLabel
                        control={
                          <Field
                            as={Switch}
                            color="primary"
                            name="assinar"
                            checked={values.assinar}
                            disabled={
                              values.openTicket === "disabled" ||
                              isReadOnlySchedule
                            }
                          />
                        }
                        label={i18n.t("scheduleModal.form.assinar")}
                      />
                    </Grid>
                  </Grid>
                  <Grid container spacing={1}>
                    <Grid item xs={12} md={6}>
                      <FormControl
                        variant="outlined"
                        fullWidth
                        size="small"
                        className={classes.select}
                      >
                        <InputLabel id="whatsapp-selection-label">
                          {i18n.t("campaigns.dialog.form.whatsapp")}
                        </InputLabel>
                        <Field
                          as={Select}
                          label={i18n.t("campaigns.dialog.form.whatsapp")}
                          labelId="whatsapp-selection-label"
                          id="whatsappIds"
                          name="whatsappIds"
                          required
                          error={
                            touched.whatsappId && Boolean(errors.whatsappId)
                          }
                          value={selectedWhatsappId}
                          onChange={(event) => {
                            if (isReadOnlySchedule) return;
                            setSelectedWhatsappId(event.target.value);
                          }}
                          disabled={isReadOnlySchedule}
                        >
                          {whatsapps &&
                            whatsapps.map((whatsapp) => (
                              <MenuItem key={whatsapp.id} value={whatsapp.id}>
                                {whatsapp.name}
                              </MenuItem>
                            ))}
                        </Field>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Field
                        as={TextField}
                        label={i18n.t("scheduleModal.form.sendAt")}
                        type="datetime-local"
                        name="sendAt"
                        error={touched.sendAt && Boolean(errors.sendAt)}
                        helperText={touched.sendAt && errors.sendAt}
                        variant="outlined"
                        fullWidth
                        size="small"
                        InputLabelProps={{
                          shrink: true,
                        }}
                        className={classes.textField}
                        disabled={isReadOnlySchedule}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FormControl
                        variant="outlined"
                        fullWidth
                        size="small"
                        className={classes.select}
                      >
                        <InputLabel id="openTicket-selection-label">
                          {i18n.t("scheduleModal.form.openTicket")}
                        </InputLabel>
                        <Field
                          as={Select}
                          label={i18n.t("scheduleModal.form.openTicket")}
                          labelId="openTicket-selection-label"
                          id="openTicket"
                          name="openTicket"
                          error={
                            touched.openTicket && Boolean(errors.openTicket)
                          }
                          disabled={isReadOnlySchedule}
                        >
                          <MenuItem value={"enabled"}>
                            {i18n.t("scheduleModal.form.enabledOpenTicket")}
                          </MenuItem>
                          <MenuItem value={"disabled"}>
                            {i18n.t("scheduleModal.form.disabledOpenTicket")}
                          </MenuItem>
                        </Field>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl
                        variant="outlined"
                        fullWidth
                        size="small"
                        className={classes.select}
                      >
                        <InputLabel id="statusTicket-selection-label">
                          {i18n.t("scheduleModal.form.statusTicket")}
                        </InputLabel>
                        <Field
                          as={Select}
                          disabled={
                            values.openTicket === "disabled" ||
                            isReadOnlySchedule
                          }
                          label={i18n.t("scheduleModal.form.statusTicket")}
                          labelId="statusTicket-selection-label"
                          id="statusTicket"
                          name="statusTicket"
                          error={
                            touched.statusTicket && Boolean(errors.statusTicket)
                          }
                        >
                          <MenuItem value={"closed"}>
                            {i18n.t("scheduleModal.form.closedTicketStatus")}
                          </MenuItem>
                          <MenuItem value={"open"}>
                            {i18n.t("scheduleModal.form.openTicketStatus")}
                          </MenuItem>
                        </Field>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Autocomplete
                        variant="outlined"
                        margin="dense"
                        className={classes.formControl}
                        getOptionLabel={(option) => `${option.name}`}
                        value={selectedUser}
                        size="small"
                        onChange={(e, newValue) => {
                          if (isReadOnlySchedule) return;
                          setSelectedUser(newValue);
                          if (
                            newValue != null &&
                            Array.isArray(newValue.queues)
                          ) {
                            if (newValue.queues.length === 1) {
                              setSelectedQueueId(newValue.queues[0].id);
                            }
                            setQueues(newValue.queues);
                          } else {
                            setQueues(allQueues);
                            setSelectedQueueId("");
                          }
                        }}
                        options={userOptions}
                        filterOptions={filterOptions}
                        freeSolo
                        fullWidth
                        disabled={
                          values.openTicket === "disabled" || isReadOnlySchedule
                        }
                        autoHighlight
                        noOptionsText={i18n.t("transferTicketModal.noOptions")}
                        loading={loading}
                        renderOption={(option) => (
                          <span>
                            <UserStatusIcon user={option} /> {option.name}
                          </span>
                        )}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={i18n.t("transferTicketModal.fieldLabel")}
                            variant="outlined"
                            size="small"
                            onChange={(e) => {
                              if (!isReadOnlySchedule) {
                                setSearchParam(e.target.value);
                              }
                            }}
                            InputProps={{
                              ...params.InputProps,
                              endAdornment: (
                                <React.Fragment>
                                  {loading ? (
                                    <CircularProgress
                                      color="inherit"
                                      size={20}
                                    />
                                  ) : null}
                                  {params.InputProps.endAdornment}
                                </React.Fragment>
                              ),
                            }}
                            disabled={
                              values.openTicket === "disabled" ||
                              isReadOnlySchedule
                            }
                          />
                        )}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl
                        variant="outlined"
                        fullWidth
                        size="small"
                        className={classes.select}
                      >
                        <InputLabel>
                          {i18n.t("transferTicketModal.fieldQueueLabel")}
                        </InputLabel>
                        <Select
                          value={selectedQueueId ?? ""}
                          onChange={(e) => {
                            if (isReadOnlySchedule) return;
                            const newValue = e.target.value;
                            setSelectedQueueId(newValue);
                            setFieldValue("queueId", newValue);
                          }}
                          label={i18n.t(
                            "transferTicketModal.fieldQueuePlaceholder"
                          )}
                          disabled={
                            values.openTicket === "disabled" ||
                            isReadOnlySchedule
                          }
                        >
                          {queues.map((queue) => (
                            <MenuItem key={queue.id} value={queue.id}>
                              {queue.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              <Grid item xs={12}>
                <Paper variant="outlined" className={classes.subSection}>
                  <Typography
                    variant="subtitle2"
                    className={classes.subSectionTitle}
                  >
                    {i18n.t("scheduleModal.sections.recurrence")}
                  </Typography>
                  <Typography
                    variant="body2"
                    className={classes.recurrenceDescription}
                  >
                    {i18n.t("scheduleModal.sections.recurrenceDescription")}
                  </Typography>

                  <Grid container spacing={1}>
                    <Grid item xs={12} md={4}>
                      <FormControl
                        variant="outlined"
                        fullWidth
                        size="small"
                        className={classes.select}
                      >
                        <InputLabel id="intervalo-label">
                          {i18n.t("scheduleModal.form.interval")}
                        </InputLabel>
                        <Select
                          labelId="intervalo-label"
                          id="intervalo"
                          value={intervalo}
                          onChange={(e) => {
                            if (isReadOnlySchedule) return;
                            setIntervalo(e.target.value || 1);
                          }}
                          label={i18n.t("scheduleModal.form.interval")}
                          disabled={isReadOnlySchedule}
                        >
                          <MenuItem value={1}>
                            {i18n.t("scheduleModal.form.days")}
                          </MenuItem>
                          <MenuItem value={2}>
                            {i18n.t("scheduleModal.form.weeks")}
                          </MenuItem>
                          <MenuItem value={3}>
                            {i18n.t("scheduleModal.form.months")}
                          </MenuItem>
                          <MenuItem value={4}>
                            {i18n.t("scheduleModal.form.minutes")}
                          </MenuItem>
                        </Select>
                        <FormHelperText>
                          {i18n.t("scheduleModal.helper.interval")}
                        </FormHelperText>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Field
                        as={TextField}
                        label={i18n.t("scheduleModal.form.intervalValue")}
                        name="valorIntervalo"
                        size="small"
                        error={
                          touched.valorIntervalo &&
                          Boolean(errors.valorIntervalo)
                        }
                        helperText={
                          touched.valorIntervalo && errors.valorIntervalo
                            ? errors.valorIntervalo
                            : i18n.t("scheduleModal.helper.intervalValue")
                        }
                        InputLabelProps={{ shrink: true }}
                        variant="outlined"
                        fullWidth
                        className={classes.textField}
                        disabled={isReadOnlySchedule}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Field
                        as={TextField}
                        label={i18n.t("scheduleModal.form.sendTimes")}
                        name="enviarQuantasVezes"
                        size="small"
                        error={
                          touched.enviarQuantasVezes &&
                          Boolean(errors.enviarQuantasVezes)
                        }
                        helperText={
                          touched.enviarQuantasVezes &&
                          errors.enviarQuantasVezes
                            ? errors.enviarQuantasVezes
                            : i18n.t("scheduleModal.helper.sendTimes")
                        }
                        variant="outlined"
                        fullWidth
                        className={classes.textField}
                        disabled={isReadOnlySchedule}
                      />
                    </Grid>

                    <Grid item xs={12}>
                      <FormControl
                        size="small"
                        fullWidth
                        variant="outlined"
                        className={classes.select}
                      >
                        <InputLabel id="tipoDias-label">
                          {i18n.t("scheduleModal.form.sendType")}
                        </InputLabel>
                        <Select
                          labelId="tipoDias-label"
                          id="tipoDias"
                          value={tipoDias}
                          onChange={(e) => {
                            if (isReadOnlySchedule) return;
                            setTipoDias(e.target.value || 4);
                          }}
                          label={i18n.t("scheduleModal.form.sendType")}
                          disabled={isReadOnlySchedule}
                        >
                          <MenuItem value={4}>
                            {i18n.t("scheduleModal.form.sendNormally")}
                          </MenuItem>
                          <MenuItem value={5}>
                            {i18n.t("scheduleModal.form.sendBeforeWorkday")}
                          </MenuItem>
                          <MenuItem value={6}>
                            {i18n.t("scheduleModal.form.sendAfterWorkday")}
                          </MenuItem>
                        </Select>
                        <FormHelperText>
                          {i18n.t("scheduleModal.helper.dayType")}
                        </FormHelperText>
                      </FormControl>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            </Grid>
          </TabPanel>
        </Box>
      </>
    );
  };

  return (
    <>
      <ConfirmationModal
        title={i18n.t("scheduleModal.confirmationModal.deleteTitle")}
        open={confirmationOpen && !isReadOnlySchedule}
        onClose={() => isMounted.current && setConfirmationOpen(false)}
        onConfirm={deleteMedia}
      >
        {i18n.t("scheduleModal.confirmationModal.deleteMessage")}
      </ConfirmationModal>

      <Formik
        initialValues={schedule}
        enableReinitialize={true}
        validationSchema={ScheduleSchema}
        onSubmit={(values, actions) => {
          if (isReadOnlySchedule) {
            actions.setSubmitting(false);
            return;
          }
          submitTimeoutRef.current = setTimeout(() => {
            handleSaveSchedule(values);
            if (isMounted.current) {
              actions.setSubmitting(false);
            }
          }, 400);
        }}
      >
        {({ touched, errors, isSubmitting, values, setFieldValue }) => (
          <StandardModal
            open={open}
            onClose={handleClose}
            maxWidth="md"
            title={
              schedule.status === "ERRO"
                ? i18n.t("scheduleModal.title.error")
                : scheduleId
                ? i18n.t("scheduleModal.title.edit")
                : i18n.t("scheduleModal.title.add")
            }
            titleIcon={<ScheduleIcon />}
            showFooter={true}
            primaryButton={{
              text: scheduleId
                ? i18n.t("scheduleModal.buttons.okEdit")
                : i18n.t("scheduleModal.buttons.okAdd"),
              color: "primary",
              disabled: isSubmitting,
              loading: isSubmitting,
              onClick: () => {
                if (document.getElementById("scheduleForm")) {
                  document
                    .getElementById("scheduleForm")
                    .dispatchEvent(
                      new Event("submit", { cancelable: true, bubbles: true })
                    );
                }
              },
            }}
            secondaryButton={{
              text: i18n.t("scheduleModal.buttons.cancel"),
              color: "secondary",
              disabled: isSubmitting,
              onClick: handleClose,
            }}
          >
            <Form id="scheduleForm">
              {renderTabsContent({ touched, errors, values, setFieldValue })}
            </Form>
          </StandardModal>
        )}
      </Formik>
    </>
  );
};

export default ScheduleModal;
