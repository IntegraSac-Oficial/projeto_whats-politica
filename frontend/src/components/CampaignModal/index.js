import React, { useState, useEffect, useRef, useContext } from "react";

import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import TextField from "@material-ui/core/TextField";
import CircularProgress from "@material-ui/core/CircularProgress";
import IconButton from "@material-ui/core/IconButton";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import { i18n } from "../../translate/i18n";
import moment from "moment";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import { getBackendUrl } from "../../config";
import {
  Box,
  Button,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Tab,
  Tabs,
  Typography,
  FormHelperText,
} from "@material-ui/core";
import { AuthContext } from "../../context/Auth/AuthContext";
import ConfirmationModal from "../ConfirmationModal";
import UserStatusIcon from "../UserModal/statusIcon";
import Autocomplete, {
  createFilterOptions,
} from "@material-ui/lab/Autocomplete";
import useQueues from "../../hooks/useQueues";
import { useDropzone } from "react-dropzone";
import CloudUploadIcon from "@material-ui/icons/CloudUpload";
import InsertDriveFileIcon from "@material-ui/icons/InsertDriveFile";
import ImageIcon from "@material-ui/icons/Image";
import PictureAsPdfIcon from "@material-ui/icons/PictureAsPdf";
import VideoLibraryIcon from "@material-ui/icons/VideoLibrary";
import MusicNoteIcon from "@material-ui/icons/MusicNote";
import SendOutlinedIcon from "@material-ui/icons/SendOutlined";
import StorageIcon from "@material-ui/icons/Storage";
import VisibilityIcon from "@material-ui/icons/Visibility";
import FileCopyIcon from "@material-ui/icons/FileCopy";
import StandardModal from "../ui/StandardModal";
import CampaignTemplatesModal from "../CampaignTemplatesModal";
import WhatsAppPreview from "../WhatsAppPreview";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexWrap: "wrap",
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 8,
      backgroundColor: theme.palette.background.paper,
    },
  },
  formControl: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 8,
    },
  },
  tabPanel: {
    padding: theme.spacing(2, 0),
  },
  mainPaper: {
    width: "100%",
    marginBottom: theme.spacing(2),
    borderRadius: 8,
    border: "none",
    boxShadow: "none",
  },
  mainTabs: {
    minHeight: 40,
    "& .MuiTab-root": {
      minHeight: 40,
      fontWeight: 600,
      fontSize: "0.85rem",
      textTransform: "none",
    },
    "& .MuiTabs-indicator": {
      height: 3,
      borderRadius: 3,
    },
  },
  dialogPaper: {
    borderRadius: 12,
  },
  sectionTitle: {
    marginBottom: theme.spacing(1.5),
    fontWeight: 600,
    fontSize: "0.9rem",
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    "&::before": {
      content: '""',
      width: 3,
      height: 16,
      backgroundColor: theme.palette.primary.main,
      borderRadius: 2,
      marginRight: theme.spacing(1),
    },
  },
  sectionBox: {
    padding: theme.spacing(2.5),
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: 12,
    border: `1px solid ${theme.palette.divider}`,
  },
  dropzone: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: 80,
    border: `2px dashed ${theme.palette.divider}`,
    borderRadius: 8,
    backgroundColor: theme.palette.background.paper,
    cursor: "pointer",
    transition: "all 0.2s ease",
    padding: theme.spacing(1.5),
    "&:hover": {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.primary.main + "08",
    },
  },
  dropzoneActive: {
    borderColor: theme.palette.success.main,
    backgroundColor: theme.palette.success.light + "20",
  },
  iconText: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    "& svg": {
      fontSize: 28,
      color: theme.palette.primary.main,
      opacity: 0.6,
    },
  },
  attachmentPreview: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    height: 56,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(1),
    position: "relative",
    overflow: "hidden",
    backgroundColor: theme.palette.background.paper,
  },
  fileIcon: {
    fontSize: 28,
    color: theme.palette.primary.main,
    marginRight: theme.spacing(1.5),
  },
  fileInfo: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "hidden",
  },
  fileName: {
    fontWeight: 500,
    fontSize: "0.85rem",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  fileSize: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
  },
  removeButton: {
    color: theme.palette.error.main,
    padding: 6,
    "&:hover": {
      backgroundColor: theme.palette.error.light + "20",
    },
  },
  messageTabs: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 8,
    padding: 4,
    border: `1px solid ${theme.palette.divider}`,
    minHeight: 36,
    width: "100%",
    "& .MuiTab-root": {
      borderRadius: 6,
      minHeight: 32,
      padding: "4px 12px",
      fontWeight: 500,
      fontSize: "0.75rem",
      textTransform: "none",
      flex: 1,
    },
    "& .Mui-selected": {
      backgroundColor: theme.palette.primary.main,
      color: "#fff !important",
    },
    "& .MuiTabs-indicator": {
      display: "none",
    },
  },
  quotaExceededDropzone: {
    border: `2px dashed ${theme.palette.error.main}`,
    backgroundColor: theme.palette.error.light + "08",
    cursor: "not-allowed",
    "&:hover": {
      borderColor: theme.palette.error.main,
      backgroundColor: theme.palette.error.light + "08",
    },
  },
  quotaWarning: {
    color: theme.palette.error.main,
    display: "flex",
    alignItems: "center",
    fontSize: "0.7rem",
    marginTop: theme.spacing(0.5),
    "& svg": {
      fontSize: "0.9rem",
      marginRight: theme.spacing(0.5),
    },
  },
  messageEditorContainer: {
    display: "flex",
    gap: theme.spacing(2),
    alignItems: "flex-start",
  },
  messageInputWrapper: {
    flex: 1,
    minWidth: 0,
  },
  previewWrapper: {
    flexShrink: 0,
    width: 280,
    display: "flex",
    alignItems: "flex-start",
    [theme.breakpoints.down("sm")]: {
      display: "none",
    },
  },
  templateButton: {
    marginTop: theme.spacing(2),
    borderRadius: 8,
    textTransform: "none",
    fontWeight: 500,
  },
  confirmationSection: {
    marginTop: theme.spacing(2),
    paddingTop: theme.spacing(2),
    borderTop: `1px dashed ${theme.palette.divider}`,
  },
}));

const CampaignSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Too Short!")
    .max(50, "Too Long!")
    .required("Required"),
});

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
  const imageTypes = ["jpg", "jpeg", "png", "gif", "svg", "webp"];
  const documentTypes = ["pdf", "doc", "docx", "xls", "xlsx", "csv", "txt"];
  const videoTypes = ["mp4", "avi", "mov", "wmv"];
  const audioTypes = ["mp3", "wav", "ogg"];

  if (imageTypes.includes(extension)) return "Imagem";
  if (documentTypes.includes(extension)) return "Documento";
  if (videoTypes.includes(extension)) return "Vídeo";
  if (audioTypes.includes(extension)) return "Áudio";
  return "Arquivo";
}

function getFileIcon(filename) {
  if (!filename) return <InsertDriveFileIcon />;
  const extension = filename.split(".").pop().toLowerCase();
  const imageTypes = ["jpg", "jpeg", "png", "gif", "svg", "webp"];
  const documentTypes = ["pdf", "doc", "docx", "xls", "xlsx", "csv", "txt"];
  const videoTypes = ["mp4", "avi", "mov", "wmv"];
  const audioTypes = ["mp3", "wav", "ogg"];

  if (imageTypes.includes(extension)) return <ImageIcon />;
  if (extension === "pdf") return <PictureAsPdfIcon />;
  if (documentTypes.includes(extension)) return <InsertDriveFileIcon />;
  if (videoTypes.includes(extension)) return <VideoLibraryIcon />;
  if (audioTypes.includes(extension)) return <MusicNoteIcon />;
  return <InsertDriveFileIcon />;
}

function truncateFileName(filename, maxLength = 25) {
  if (!filename) return "";
  if (filename.length <= maxLength) return filename;

  const extension = filename.split(".").pop();
  const name = filename.substring(0, filename.length - extension.length - 1);

  const truncatedName =
    name.substring(0, maxLength - extension.length - 3) + "...";
  return `${truncatedName}.${extension}`;
}

const CampaignModal = ({
  open,
  onClose,
  campaignId,
  initialValues,
  onSave,
  resetPagination,
}) => {
  const classes = useStyles();

  const toast = useToast();
  const isMounted = useRef(true);
  const { user } = useContext(AuthContext);
  const { companyId } = user;
  const [tab, setTab] = useState("config");

  const initialState = {
    name: "",
    message1: "",
    message2: "",
    message3: "",
    message4: "",
    message5: "",
    confirmationMessage1: "",
    confirmationMessage2: "",
    confirmationMessage3: "",
    confirmationMessage4: "",
    confirmationMessage5: "",
    status: "INATIVA",
    confirmation: false,
    scheduledAt: "",
    contactListId: "",
    tagListId: "",
    companyId,
    statusTicket: "closed",
    openTicket: "disabled",
    confirmationTimeoutHours: "",
    whatsappId: "",
  };

  const [campaign, setCampaign] = useState(initialState);
  const [whatsapps, setWhatsapps] = useState([]);
  const [contactLists, setContactLists] = useState([]);
  const [tagLists, setTagLists] = useState([]);
  const [messageTab, setMessageTab] = useState(0);
  const [attachment, setAttachment] = useState(null);
  const [fileSize, setFileSize] = useState(null);
  const [mediaUrl, setMediaUrl] = useState(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [campaignEditable, setCampaignEditable] = useState(true);
  const [diskQuotaExceeded, setDiskQuotaExceeded] = useState(false);
  const [diskUsageInfo, setDiskUsageInfo] = useState(null);

  const [options, setOptions] = useState([]);
  const [queues, setQueues] = useState([]);
  const [allQueues, setAllQueues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedQueue, setSelectedQueue] = useState(null);
  const [userRequiredError, setUserRequiredError] = useState(false);
  const [queueRequiredError, setQueueRequiredError] = useState(false);
  const { findAll: findAllQueues } = useQueues();
  
  // Templates
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);

  const handleTabChange = (event, newValue) => {
    setTab(newValue);
  };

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
    if (!isMounted.current) return;
    let cancelled = false;
    const loadQueues = async () => {
      try {
        const list = await findAllQueues();
        if (!cancelled) {
          setAllQueues(list);
          setQueues(list);
        }
      } catch (e) {
        // ignore
      }
    };
    const t = setTimeout(loadQueues, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [findAllQueues]);

  useEffect(() => {
    if (searchParam.length < 3) {
      setLoading(false);
      setSelectedQueue("");
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setLoading(true);
      const fetchUsers = async () => {
        try {
          const { data } = await api.get("/users/");
          setOptions(data.users);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      };

      fetchUsers();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchParam]);

  useEffect(() => {
    if (campaign.openTicket === "disabled") {
      setQueues(allQueues);
      setSelectedUser(null);
      setSelectedQueue("");
    }
  }, [campaign.openTicket, allQueues]);

  useEffect(() => {
    if (isMounted.current) {
      if (initialValues) {
        setCampaign((prevState) => {
          return { ...prevState, ...initialValues };
        });
      }

      api
        .get(`/contact-lists/list`, { params: { companyId } })
        .then(({ data }) => setContactLists(data));

      api
        .get(`/whatsapp`, { params: { companyId, session: 0 } })
        .then(({ data }) => {
          const mappedWhatsapps = data.map((whatsapp) => ({
            ...whatsapp,
            selected: false,
          }));
          setWhatsapps(mappedWhatsapps);
        });

      api
        .get(`/tags/list`, { params: { companyId, kanban: 0 } })
        .then(({ data }) => {
          const fetchedTags = data;
          const formattedTagLists = fetchedTags
            .filter((tag) => tag.contacts.length > 0)
            .map((tag) => ({
              id: tag.id,
              name: `${tag.name} (${tag.contacts.length})`,
            }));

          setTagLists(formattedTagLists);
        })
        .catch((error) => {
          toastError(error);
        });

      if (!campaignId) return;

      api
        .get(`/campaigns/${campaignId}/detailed`)
        .then(({ data }) => {
          processLoadedCampaign(data);
        })
        .catch((error) => {
          api
            .get(`/campaigns/${campaignId}`)
            .then(({ data }) => {
              processLoadedCampaign(data);
            })
            .catch((err) => {
              toastError(err);
            });
        });
    }
  }, [campaignId, open, initialValues, companyId]);

  const processLoadedCampaign = (data) => {
    if (data?.user) setSelectedUser(data.user);

    if (data?.queue) setSelectedQueue(data.queue.id);

    if (data?.mediaName) {
      setFileSize(formatFileSize(data?.mediaSize || 0));
    }

    setCampaign((prev) => {
      let prevCampaignData = Object.assign({}, prev);

      Object.entries(data).forEach(([key, value]) => {
        if (key === "scheduledAt" && value !== "" && value !== null) {
          prevCampaignData[key] = moment(value).format("YYYY-MM-DDTHH:mm");
        } else if (key === "tagListId" && value === "Nenhuma") {
          prevCampaignData[key] = "";
        } else {
          prevCampaignData[key] = value === null ? "" : value;
        }
      });

      return prevCampaignData;
    });
  };

  useEffect(() => {
    const now = moment();
    const scheduledAt = moment(campaign.scheduledAt);
    const moreThenAnHour =
      !Number.isNaN(scheduledAt.diff(now)) && scheduledAt.diff(now, "hour") > 1;
    const isEditable =
      campaign.status === "INATIVA" ||
      (campaign.status === "PROGRAMADA" && moreThenAnHour);

    setCampaignEditable(isEditable);
  }, [campaign.status, campaign.scheduledAt]);

  useEffect(() => {
    if (attachment) {
      const url = URL.createObjectURL(attachment);
      setMediaUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else if (campaign.mediaPath) {
      const backendUrl = getBackendUrl();
      setMediaUrl(`${backendUrl}${campaign.mediaPath}`);
    } else {
      setMediaUrl(null);
    }
  }, [attachment, campaign.mediaPath]);

  const handleClose = () => {
    onClose();
    setCampaign(initialState);
    setAttachment(null);
    setFileSize(null);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/gif": [".gif"],
      "image/svg+xml": [".svg"],
      "image/webp": [".webp"],
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [".docx"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "text/csv": [".csv"],
      "video/mp4": [".mp4"],
      "video/x-msvideo": [".avi"],
      "video/quicktime": [".mov"],
      "video/x-ms-wmv": [".wmv"],
      "audio/mpeg": [".mp3"],
      "audio/wav": [".wav"],
      "audio/ogg": [".ogg"],
    },
    onDrop: (acceptedFiles) => {
      if (diskQuotaExceeded) {
        toast.error(i18n.t("campaigns.fileExceedsQuota"));
        return;
      }

      if (acceptedFiles && acceptedFiles.length > 0) {
        const file = acceptedFiles[0];

        if (diskUsageInfo && diskUsageInfo.diskQuota > 0) {
          const remainingSpace =
            diskUsageInfo.diskQuota - diskUsageInfo.diskUsage;
          if (file.size > remainingSpace) {
            toast.error(i18n.t("campaigns.fileExceedsQuota"));
            return;
          }
        }

        setAttachment(file);
        setFileSize(formatFileSize(file.size));
      }
    },
    disabled: diskQuotaExceeded || !campaignEditable,
  });

  const handleSaveCampaign = async (values) => {
    try {
      if (values.openTicket === "enabled" && values.statusTicket === "open") {
        const missingUser = !selectedUser?.id;
        const missingQueue = !selectedQueue;
        setUserRequiredError(missingUser);
        setQueueRequiredError(missingQueue);
        if (missingUser || missingQueue) {
          toast.error(
            missingUser && missingQueue
              ? "Selecione um usuário e uma fila para abrir o ticket."
              : missingUser
              ? "Selecione um usuário para abrir o ticket."
              : "Selecione uma fila para abrir o ticket."
          );
          return;
        }
      }

      const dataValues = {
        ...values,
        userId: selectedUser?.id || null,
        queueId: selectedQueue || null,
      };

      if (!values.whatsappId) {
        toast.error(i18n.t("campaigns.toasts.needWhatsapp"));
        return;
      }

      Object.entries(values).forEach(([key, value]) => {
        if (key === "scheduledAt" && value !== "" && value !== null) {
          dataValues[key] = moment(value).format("YYYY-MM-DD HH:mm:ss");
        } else if (key === "confirmationTimeoutHours") {
          const v = String(value || "").trim();
          dataValues[key] = v === "" ? null : Number(v);
        } else if (key === "whatsappId") {
          dataValues[key] = value === "" ? null : Number(value);
        } else {
          dataValues[key] = value === "" ? null : value;
        }
      });

      if (campaignId) {
        await api.put(`/campaigns/${campaignId}`, dataValues);

        if (attachment != null) {
          const formData = new FormData();
          formData.append("file", attachment);
          await api.post(`/campaigns/${campaignId}/media-upload`, formData);
        }
        handleClose();
      } else {
        const { data } = await api.post("/campaigns", dataValues);

        if (attachment != null) {
          const formData = new FormData();
          formData.append("file", attachment);
          await api.post(`/campaigns/${data.id}/media-upload`, formData);
        }
        if (onSave) {
          onSave(data);
        }
        handleClose();
      }
      toast.success(i18n.t("campaigns.toasts.success"));
    } catch (err) {
      toastError(err);
    }
  };

  const deleteMedia = async () => {
    if (attachment) {
      setAttachment(null);
      setFileSize(null);
    }

    if (campaign.mediaPath) {
      await api.delete(`/campaigns/${campaign.id}/media-upload`);
      setCampaign((prev) => ({ ...prev, mediaPath: null, mediaName: null }));
      toast.success(i18n.t("campaigns.toasts.deleted"));
    }
  };

  const renderAttachmentSection = () => {
    const dropzoneClasses = `${classes.dropzone} ${
      isDragActive ? classes.dropzoneActive : ""
    } ${diskQuotaExceeded ? classes.quotaExceededDropzone : ""}`;

    if (campaign.mediaPath || attachment) {
      const filename = attachment ? attachment.name : campaign.mediaName;
      const size = attachment
        ? formatFileSize(attachment.size)
        : fileSize || "";
      const fileType = getFileType(filename);
      const truncatedName = truncateFileName(filename, 25);
      const fileIcon = getFileIcon(filename);

      return (
        <Paper className={classes.attachmentPreview} variant="outlined">
          <Box className={classes.fileIcon}>{fileIcon}</Box>
          <Box className={classes.fileInfo}>
            <Typography
              variant="body2"
              className={classes.fileName}
              title={filename}
            >
              {truncatedName}
            </Typography>
            <Typography variant="caption" className={classes.fileSize}>
              {fileType} • {size}
            </Typography>
          </Box>
          <IconButton
            className={classes.removeButton}
            size="small"
            onClick={() => setConfirmationOpen(true)}
            disabled={!campaignEditable}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Paper>
      );
    }

    return (
      <Box>
        <div {...getRootProps({ className: dropzoneClasses })}>
          <input {...getInputProps()} />
          <div className={classes.iconText}>
            {diskQuotaExceeded ? (
              <StorageIcon style={{ color: "#f44336" }} />
            ) : (
              <CloudUploadIcon />
            )}
            <Typography
              variant="body2"
              style={{ fontSize: "0.9rem", marginTop: 4 }}
            >
              {diskQuotaExceeded
                ? i18n.t("campaigns.quotaExceededDropzone")
                : isDragActive
                ? i18n.t("scheduleModal.dropzoneText")
                : i18n.t("scheduleModal.dropzoneText")}
            </Typography>
          </div>
        </div>
      </Box>
    );
  };

  const renderMessageField = (identifier, values) => {
    return (
      <Box>
        <Field
          as={TextField}
          id={identifier}
          name={identifier}
          fullWidth
          rows={12}
          label={i18n.t(`campaigns.dialog.form.${identifier}`)}
          placeholder={i18n.t("campaigns.dialog.form.messagePlaceholder")}
          multiline={true}
          variant="outlined"
          size="small"
          className={classes.textField}
          helperText="Variáveis: {nome}, {numero}, {email}"
          disabled={!campaignEditable && campaign.status !== "CANCELADA"}
        />
        <Box mt={2} style={{ width: "100%" }}>
          {campaignEditable && (
            <Box style={{ width: "100%" }}>
              <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8, display: "block", fontSize: "0.7rem", textAlign: "left" }}>
                Anexo (opcional)
              </Typography>
              <Box style={{ width: "100%" }}>
                {renderAttachmentSection()}
              </Box>
            </Box>
          )}
          <Box mt={2} display="flex" justifyContent="center" style={{ width: "100%" }}>
            <Button
              variant="outlined"
              color="primary"
              size="small"
              startIcon={<FileCopyIcon />}
              onClick={() => setTemplatesModalOpen(true)}
              style={{ borderRadius: 8, textTransform: "none" }}
            >
              {campaignId ? "Salvar Template" : "Usar Template"}
            </Button>
          </Box>
        </Box>
      </Box>
    );
  };

  const renderConfirmationMessageField = (identifier) => {
    return (
      <Field
        as={TextField}
        id={identifier}
        name={identifier}
        fullWidth
        rows={6}
        label={i18n.t(`campaigns.dialog.form.${identifier}`)}
        placeholder={i18n.t("campaigns.dialog.form.messagePlaceholder")}
        multiline={true}
        variant="outlined"
        size="small"
        className={classes.textField}
        disabled={!campaignEditable && campaign.status !== "CANCELADA"}
      />
    );
  };

  const cancelCampaign = async () => {
    try {
      await api.post(`/campaigns/${campaign.id}/cancel`);
      toast.success(i18n.t("campaigns.toasts.cancel"));
      setCampaign((prev) => ({ ...prev, status: "CANCELADA" }));
      resetPagination();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const restartCampaign = async () => {
    try {
      await api.post(`/campaigns/${campaign.id}/restart`);
      toast.success(i18n.t("campaigns.toasts.restart"));
      setCampaign((prev) => ({ ...prev, status: "EM_ANDAMENTO" }));
      resetPagination();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSelectTemplate = (template) => {
    // Preencher campos com dados do template
    setCampaign((prev) => ({
      ...prev,
      message1: template.message1 || "",
      message2: template.message2 || "",
      message3: template.message3 || "",
      message4: template.message4 || "",
      message5: template.message5 || "",
      confirmationMessage1: template.confirmationMessage1 || "",
      confirmationMessage2: template.confirmationMessage2 || "",
      confirmationMessage3: template.confirmationMessage3 || "",
      confirmationMessage4: template.confirmationMessage4 || "",
      confirmationMessage5: template.confirmationMessage5 || "",
      confirmation: template.confirmation || false,
      statusTicket: template.statusTicket || "closed",
      openTicket: template.openTicket || "disabled",
      confirmationTimeoutHours: template.confirmationTimeoutHours || "",
    }));
    toast.success(`Template "${template.name}" aplicado!`);
    setTemplatesModalOpen(false);
  };

  const [stopConfirmOpen, setStopConfirmOpen] = useState(false);
  const stopCampaign = async () => {
    try {
      await api.post(`/campaigns/${campaign.id}/stop`);
      toast.success("Campanha finalizada e fila limpa");
      setCampaign((prev) => ({ ...prev, status: "FINALIZADA" }));
      resetPagination();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStopConfirmOpen(false);
    }
  };

  const filterOptions = createFilterOptions({
    trim: true,
  });

  const getModalButtonOptions = () => {
    let primaryButtonOptions = {
      text: campaignId
        ? i18n.t("campaigns.dialog.buttons.edit")
        : i18n.t("campaigns.dialog.buttons.add"),
      color: "primary",
      disabled: false,
      loading: false,
      onClick: () => {
        if (document.getElementById("campaignForm")) {
          document
            .getElementById("campaignForm")
            .dispatchEvent(
              new Event("submit", { cancelable: true, bubbles: true })
            );
        }
      },
    };

    let secondaryButtonOptions = {
      text: i18n.t("campaigns.dialog.buttons.close"),
      color: "secondary",
      disabled: false,
      onClick: handleClose,
    };

    let tertiaryButtonOptions = {
      visible: false,
    };

    if (campaign.status === "CANCELADA") {
      tertiaryButtonOptions = {
        text: i18n.t("campaigns.dialog.buttons.restart"),
        color: "primary",
        onClick: restartCampaign,
        visible: true,
        align: "left",
      };
    } else if (campaign.status === "EM_ANDAMENTO") {
      tertiaryButtonOptions = {
        text: i18n.t("campaigns.dialog.buttons.cancel"),
        color: "primary",
        onClick: cancelCampaign,
        visible: true,
        align: "left",
      };
      secondaryButtonOptions = {
        ...secondaryButtonOptions,
        text: "Parar campanha",
        color: "secondary",
        onClick: () => setStopConfirmOpen(true),
      };
    }

    if (!campaignEditable && campaign.status !== "CANCELADA") {
      primaryButtonOptions.visible = false;
    }

    return {
      primaryButton: primaryButtonOptions,
      secondaryButton: secondaryButtonOptions,
      tertiaryButton: tertiaryButtonOptions,
    };
  };

  const renderTabsContent = ({ touched, errors, values, isSubmitting }) => {
    return (
      <>
        <Paper className={classes.mainPaper} elevation={0}>
          <Tabs
            value={tab}
            indicatorColor="primary"
            textColor="primary"
            variant="fullWidth"
            onChange={handleTabChange}
            className={classes.mainTabs}
          >
            <Tab
              label={i18n.t("campaigns.dialog.form.config")}
              value="config"
            />
            <Tab
              label={i18n.t("campaigns.dialog.form.messages")}
              value="messages"
            />
          </Tabs>
        </Paper>

        {tab === "config" && (
          <Box className={classes.sectionBox}>
            <Typography
              variant="subtitle1"
              className={classes.sectionTitle}
              gutterBottom
            >
              {i18n.t("campaigns.dialog.form.basic")}
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("campaigns.dialog.form.name")}
                  name="name"
                  error={touched.name && Boolean(errors.name)}
                  helperText={touched.name && errors.name}
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  className={classes.textField}
                  disabled={!campaignEditable}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("campaigns.dialog.form.scheduledAt")}
                  name="scheduledAt"
                  error={touched.scheduledAt && Boolean(errors.scheduledAt)}
                  helperText={touched.scheduledAt && errors.scheduledAt}
                  variant="outlined"
                  margin="dense"
                  type="datetime-local"
                  InputLabelProps={{
                    shrink: true,
                  }}
                  fullWidth
                  className={classes.textField}
                  disabled={!campaignEditable}
                />
              </Grid>
            </Grid>

            <Box mt={3}>
              <Typography
                variant="subtitle1"
                className={classes.sectionTitle}
                gutterBottom
              >
                {i18n.t("campaigns.dialog.form.selection")}
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel id="confirmation-selection-label">
                      {i18n.t("campaigns.dialog.form.confirmation")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("campaigns.dialog.form.confirmation")}
                      placeholder={i18n.t("campaigns.dialog.form.confirmation")}
                      labelId="confirmation-selection-label"
                      id="confirmation"
                      name="confirmation"
                      error={
                        touched.confirmation && Boolean(errors.confirmation)
                      }
                      disabled={!campaignEditable}
                    >
                      <MenuItem value={false}>Desabilitada</MenuItem>
                      <MenuItem value={true}>Habilitada</MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Field
                    as={TextField}
                    label={"Timeout de confirmação (minutos)"}
                    name="confirmationTimeoutHours"
                    type="number"
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.textField}
                    helperText="Se preenchido e confirmação estiver habilitada, após esse tempo em minutos sem resposta será marcado como não confirmado."
                    disabled={!campaignEditable}
                    inputProps={{ min: 0 }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel id="contactList-selection-label">
                      {i18n.t("campaigns.dialog.form.contactList")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("campaigns.dialog.form.contactList")}
                      placeholder={i18n.t("campaigns.dialog.form.contactList")}
                      labelId="contactList-selection-label"
                      id="contactListId"
                      name="contactListId"
                      error={
                        touched.contactListId && Boolean(errors.contactListId)
                      }
                      disabled={!campaignEditable}
                    >
                      <MenuItem value="">Nenhuma</MenuItem>
                      {contactLists &&
                        contactLists.map((contactList) => (
                          <MenuItem key={contactList.id} value={contactList.id}>
                            {contactList.name}
                          </MenuItem>
                        ))}
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel id="tagList-selection-label">
                      {i18n.t("campaigns.dialog.form.tagList")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("campaigns.dialog.form.tagList")}
                      placeholder={i18n.t("campaigns.dialog.form.tagList")}
                      labelId="tagList-selection-label"
                      id="tagListId"
                      name="tagListId"
                      error={touched.tagListId && Boolean(errors.tagListId)}
                      disabled={!campaignEditable}
                    >
                      {Array.isArray(tagLists) &&
                        tagLists.map((tagList) => (
                          <MenuItem key={tagList.id} value={tagList.id}>
                            {tagList.name}
                          </MenuItem>
                        ))}
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel id="whatsapp-selection-label">
                      {i18n.t("campaigns.dialog.form.whatsapp")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("campaigns.dialog.form.whatsapp")}
                      placeholder={i18n.t("campaigns.dialog.form.whatsapp")}
                      labelId="whatsapp-selection-label"
                      id="whatsappId"
                      name="whatsappId"
                      required
                      error={touched.whatsappId && Boolean(errors.whatsappId)}
                      disabled={!campaignEditable}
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
              </Grid>
            </Box>

            <Box mt={3}>
              <Typography
                variant="subtitle1"
                className={classes.sectionTitle}
                gutterBottom
              >
                {i18n.t("campaigns.dialog.form.ticket")}
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel id="openTicket-selection-label">
                      {i18n.t("campaigns.dialog.form.openTicket")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("campaigns.dialog.form.openTicket")}
                      placeholder={i18n.t("campaigns.dialog.form.openTicket")}
                      labelId="openTicket-selection-label"
                      id="openTicket"
                      name="openTicket"
                      error={touched.openTicket && Boolean(errors.openTicket)}
                      disabled={!campaignEditable}
                    >
                      <MenuItem value={"enabled"}>
                        {i18n.t("campaigns.dialog.form.enabledOpenTicket")}
                      </MenuItem>
                      <MenuItem value={"disabled"}>
                        {i18n.t("campaigns.dialog.form.disabledOpenTicket")}
                      </MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel id="statusTicket-selection-label">
                      {i18n.t("campaigns.dialog.form.statusTicket")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("campaigns.dialog.form.statusTicket")}
                      placeholder={i18n.t("campaigns.dialog.form.statusTicket")}
                      labelId="statusTicket-selection-label"
                      id="statusTicket"
                      name="statusTicket"
                      error={
                        touched.statusTicket && Boolean(errors.statusTicket)
                      }
                      disabled={
                        !campaignEditable || values.openTicket === "disabled"
                      }
                    >
                      <MenuItem value={"closed"}>
                        {i18n.t("campaigns.dialog.form.closedTicketStatus")}
                      </MenuItem>
                      <MenuItem value={"pending"}>
                        {i18n.t("campaigns.dialog.form.pendingTicketStatus")}
                      </MenuItem>
                      <MenuItem value={"open"}>
                        {i18n.t("campaigns.dialog.form.openTicketStatus")}
                      </MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Autocomplete
                    variant="outlined"
                    margin="dense"
                    getOptionLabel={(option) => `${option.name}`}
                    value={selectedUser}
                    size="small"
                    onChange={(e, newValue) => {
                      setSelectedUser(newValue);
                      setUserRequiredError(false);
                      if (newValue != null && Array.isArray(newValue.queues)) {
                        if (newValue.queues.length === 1) {
                          setSelectedQueue(newValue.queues[0].id);
                          setQueueRequiredError(false);
                        }
                        setQueues(newValue.queues);
                      } else {
                        setQueues(allQueues);
                        setSelectedQueue("");
                      }
                    }}
                    options={options}
                    filterOptions={filterOptions}
                    freeSolo
                    fullWidth
                    autoHighlight
                    disabled={
                      !campaignEditable || values.openTicket === "disabled"
                    }
                    noOptionsText={i18n.t("transferTicketModal.noOptions")}
                    loading={loading}
                    className={classes.formControl}
                    renderOption={(option) => (
                      <span>
                        {" "}
                        <UserStatusIcon user={option} /> {option.name}
                      </span>
                    )}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label={i18n.t("transferTicketModal.fieldLabel")}
                        variant="outlined"
                        margin="dense"
                        onChange={(e) => setSearchParam(e.target.value)}
                        className={classes.textField}
                        error={userRequiredError}
                        helperText={
                          userRequiredError ? "Selecione um usuário" : undefined
                        }
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <React.Fragment>
                              {loading ? (
                                <CircularProgress color="inherit" size={20} />
                              ) : null}
                              {params.InputProps.endAdornment}
                            </React.Fragment>
                          ),
                        }}
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel>
                      {i18n.t("transferTicketModal.fieldQueueLabel")}
                    </InputLabel>
                    <Select
                      value={selectedQueue}
                      onChange={(e) => {
                        setSelectedQueue(e.target.value);
                        setQueueRequiredError(false);
                      }}
                      label={i18n.t(
                        "transferTicketModal.fieldQueuePlaceholder"
                      )}
                      required={
                        values.openTicket === "enabled" &&
                        values.statusTicket === "open"
                      }
                      disabled={
                        !campaignEditable || values.openTicket === "disabled"
                      }
                    >
                      {queues.map((queue) => (
                        <MenuItem key={queue.id} value={queue.id}>
                          {queue.name}
                        </MenuItem>
                      ))}
                    </Select>
                    {queueRequiredError && (
                      <FormHelperText error>Selecione uma fila</FormHelperText>
                    )}
                  </FormControl>
                </Grid>
              </Grid>
            </Box>
          </Box>
        )}

        {tab === "messages" && (
          <Box className={classes.sectionBox}>
            {/* Tabs de mensagens e área de edição */}
            <Box className={classes.messageEditorContainer}>
              <Box className={classes.messageInputWrapper}>
                <Tabs
                  value={messageTab}
                  indicatorColor="primary"
                  textColor="primary"
                  onChange={(e, v) => setMessageTab(v)}
                  className={classes.messageTabs}
                  variant="fullWidth"
                  style={{ marginBottom: 16 }}
                >
                  <Tab label="1" />
                  <Tab label="2" />
                  <Tab label="3" />
                  <Tab label="4" />
                  <Tab label="5" />
                </Tabs>
                
                {/* Área de edição de mensagem */}
                {messageTab === 0 && (
                  values.confirmation ? (
                    <>
                      {renderMessageField("message1", values)}
                      <Box className={classes.confirmationSection}>
                        <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8, display: "block" }}>
                          Mensagem de Confirmação
                        </Typography>
                        {renderConfirmationMessageField("confirmationMessage1")}
                      </Box>
                    </>
                  ) : renderMessageField("message1", values)
                )}
                {messageTab === 1 && (
                  values.confirmation ? (
                    <>
                      {renderMessageField("message2", values)}
                      <Box className={classes.confirmationSection}>
                        <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8, display: "block" }}>
                          Mensagem de Confirmação
                        </Typography>
                        {renderConfirmationMessageField("confirmationMessage2")}
                      </Box>
                    </>
                  ) : renderMessageField("message2", values)
                )}
                {messageTab === 2 && (
                  values.confirmation ? (
                    <>
                      {renderMessageField("message3", values)}
                      <Box className={classes.confirmationSection}>
                        <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8, display: "block" }}>
                          Mensagem de Confirmação
                        </Typography>
                        {renderConfirmationMessageField("confirmationMessage3")}
                      </Box>
                    </>
                  ) : renderMessageField("message3", values)
                )}
                {messageTab === 3 && (
                  values.confirmation ? (
                    <>
                      {renderMessageField("message4", values)}
                      <Box className={classes.confirmationSection}>
                        <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8, display: "block" }}>
                          Mensagem de Confirmação
                        </Typography>
                        {renderConfirmationMessageField("confirmationMessage4")}
                      </Box>
                    </>
                  ) : renderMessageField("message4", values)
                )}
                {messageTab === 4 && (
                  values.confirmation ? (
                    <>
                      {renderMessageField("message5", values)}
                      <Box className={classes.confirmationSection}>
                        <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8, display: "block" }}>
                          Mensagem de Confirmação
                        </Typography>
                        {renderConfirmationMessageField("confirmationMessage5")}
                      </Box>
                    </>
                  ) : renderMessageField("message5", values)
                )}
              </Box>
              <Box className={classes.previewWrapper}>
                <WhatsAppPreview
                  message={values[`message${messageTab + 1}`]}
                  contactListId={values.contactListId}
                  mediaName={campaign.mediaName || attachment?.name}
                  mediaUrl={mediaUrl}
                />
              </Box>
            </Box>
          </Box>
        )}
      </>
    );
  };

  return (
    <>
      <ConfirmationModal
        title={i18n.t("campaigns.confirmationModal.deleteTitle")}
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        onConfirm={deleteMedia}
      >
        {i18n.t("campaigns.confirmationModal.deleteMessage")}
      </ConfirmationModal>

      <Formik
        initialValues={campaign}
        enableReinitialize={true}
        validationSchema={CampaignSchema}
        onSubmit={(values, actions) => {
          setTimeout(() => {
            handleSaveCampaign(values);
            actions.setSubmitting(false);
          }, 400);
        }}
      >
        {({ touched, errors, isSubmitting, values }) => (
          <StandardModal
            open={open}
            onClose={handleClose}
            maxWidth="md"
            title={
              campaignEditable
                ? campaignId
                  ? i18n.t("campaigns.dialog.update")
                  : i18n.t("campaigns.dialog.new")
                : i18n.t("campaigns.dialog.readonly")
            }
            titleIcon={<SendOutlinedIcon />}
            {...getModalButtonOptions()}
          >
            <Form id="campaignForm">
              {renderTabsContent({ touched, errors, values, isSubmitting })}
            </Form>
          </StandardModal>
        )}
      </Formik>

      <ConfirmationModal
        title="Parar campanha"
        open={stopConfirmOpen}
        onClose={() => setStopConfirmOpen(false)}
        onConfirm={stopCampaign}
      >
        Tem certeza que deseja finalizar a campanha e impedir novos envios? Essa
        ação interrompe definitivamente e limpa os envios pendentes.
      </ConfirmationModal>

      <CampaignTemplatesModal
        open={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        onSelectTemplate={handleSelectTemplate}
        currentCampaignId={campaignId}
      />
    </>
  );
};

export default CampaignModal;
