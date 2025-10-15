import React, { useContext, useState, useEffect, useRef } from "react";

import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import {
  TextField,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Box,
  Typography,
  IconButton,
  Paper,
} from "@material-ui/core";
import {
  DeleteOutline as DeleteOutlineIcon,
  Message as MessageIcon,
  InsertDriveFile as InsertDriveFileIcon,
  Description as DescriptionIcon,
  CloudUpload as CloudUploadIcon,
  Storage as StorageIcon,
} from "@material-ui/icons";

import { getBackendUrl } from "../../config";
import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import MessageVariablesPicker from "../MessageVariablesPicker";
import ConfirmationModal from "../ConfirmationModal";
import StandardModal from "../ui/StandardModal";
import { useDropzone } from "react-dropzone";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.5),
  },
  formControl: {
    marginBottom: theme.spacing(0.5),
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
    "& .MuiOutlinedInput-input": {
      padding: "8px 14px",
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 10px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  select: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      height: 36,
      minHeight: 36,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
    "& .MuiSelect-select": {
      paddingTop: 5,
      paddingBottom: 5,
      fontSize: "0.8rem",
    },
    "& .MuiFormLabel-root": {
      fontSize: "0.8rem",
      transform: "translate(14px, 10px) scale(1)",
      "&.MuiInputLabel-shrink": {
        transform: "translate(14px, -6px) scale(0.75)",
      },
    },
  },
  sectionTitle: {
    fontWeight: 600,
    fontSize: "0.95rem",
    marginTop: theme.spacing(0.25),
    marginBottom: theme.spacing(0.25),
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1.1rem",
      color: theme.palette.primary.main,
    },
  },
  btnWrapper: {
    position: "relative",
  },
  buttonProgress: {
    color: theme.palette.success.main,
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  addButton: {
    borderRadius: 8,
    padding: theme.spacing(0.2, 1.5),
    fontSize: "0.85rem",
    fontWeight: 500,
    textTransform: "none",
    boxShadow: "none",
    minWidth: 72,
  },
  deleteButton: {
    width: 24,
    height: 24,
    minWidth: 24,
    minHeight: 24,
    borderRadius: 12,
    padding: 0,
    marginLeft: theme.spacing(1),
    color: theme.palette.error.main,
    "&:hover": {
      backgroundColor: theme.palette.error.light + "20",
    },
  },
  attachmentInfo: {
    display: "flex",
    alignItems: "center",
    backgroundColor: theme.palette.background.default,
    borderRadius: 8,
    padding: theme.spacing(0.25, 0.75),
    marginTop: theme.spacing(0.5),
    border: `1px solid ${theme.palette.divider}`,
  },
  messageVarContainer: {
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(0, 0.5),
  },
  dialogActions: {
    padding: theme.spacing(0.5, 1),
  },
  gridContainer: {
    marginTop: theme.spacing(0.25),
  },
  gridSpacing: {
    marginBottom: theme.spacing(1),
    padding: theme.spacing(0, 0.5),
  },
  messageField: {
    "& .MuiInputBase-root": {
      height: "100%",
    },
    "& .MuiOutlinedInput-root": {
      height: "100%",
    },
    "& .MuiOutlinedInput-inputMultiline": {
      height: "100%",
      overflow: "auto",
    },
  },
  dropzone: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    border: `2px dashed ${theme.palette.divider}`,
    borderRadius: 10,
    backgroundColor: theme.palette.background.default,
    cursor: "pointer",
    transition: "all 0.3s",
    padding: theme.spacing(1),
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
    fontSize: "0.8rem",
    marginTop: theme.spacing(1),
    wordBreak: "break-word",
  },
  iconText: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    "& svg": {
      fontSize: 28,
      color: theme.palette.primary.main,
      opacity: 0.7,
    },
  },
  attachmentContainer: {
    width: "100%",
    height: "100%",
  },
  attachmentPreview: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    height: "100%",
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
    height: "60%",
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
    height: "40%",
    borderTop: `1px solid ${theme.palette.divider}`,
    padding: theme.spacing(1, 0, 0, 0),
  },
  fileDetails: {
    marginBottom: theme.spacing(0.5),
  },
  fileFooter: {
    display: "flex",
    justifyContent: "space-between",
  },
  fileType: {
    fontSize: "0.8rem",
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
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  messageContainer: {
    height: 150,
    marginBottom: theme.spacing(1),
  },
  messageColumnContainer: {
    height: "100%",
    padding: theme.spacing(0, 0.5),
  },
  dropzoneColumnContainer: {
    height: "100%",
    padding: theme.spacing(0, 0.5),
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
}));

const QuickeMessageSchema = Yup.object().shape({
  shortcode: Yup.string().required("Obrigatório"),
});

const QuickMessageDialog = ({ open, onClose, quickemessageId, reload }) => {
  const classes = useStyles();

  const toast = useToast();
  const { user } = useContext(AuthContext);

  const messageInputRef = useRef();

  const initialState = {
    shortcode: "",
    message: "",
    geral: false,
    status: true,
  };

  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [quickemessage, setQuickemessage] = useState(initialState);
  const [attachment, setAttachment] = useState(null);
  const [fileSize, setFileSize] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [diskQuotaExceeded, setDiskQuotaExceeded] = useState(false);
  const [diskUsageInfo, setDiskUsageInfo] = useState(null);
  const backendUrl = getBackendUrl();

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
    try {
      (async () => {
        if (!quickemessageId) return;

        const { data } = await api.get(`/quick-messages/${quickemessageId}`);

        setQuickemessage((prevState) => {
          return { ...prevState, ...data };
        });

        if (data.mediaPath) {
          const mediaPath = data.mediaPath.startsWith("http")
            ? data.mediaPath
            : `${backendUrl}/public/${data.mediaPath.replace(
                /^\/public\//,
                ""
              )}`;

          setFileUrl(mediaPath);

          try {
            const response = await fetch(mediaPath, {
              method: "HEAD",
            });
            if (response.ok) {
              const size = response.headers.get("content-length");
              if (size) {
                setFileSize(formatFileSize(parseInt(size)));
              }
            } else {
              console.warn("Arquivo não encontrado na URL:", mediaPath);
            }
          } catch (error) {
            console.error("Erro ao obter informações do arquivo", error);
          }
        }
      })();
    } catch (err) {
      toastError(err);
    }
  }, [quickemessageId, open, backendUrl]);

  const handleClose = () => {
    setQuickemessage(initialState);
    setAttachment(null);
    setFileSize(null);
    setFileUrl(null);
    onClose();
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {},
    onDrop: (acceptedFiles) => {
      if (acceptedFiles && acceptedFiles.length > 0) {
        const file = acceptedFiles[0];

        if (diskUsageInfo && diskUsageInfo.diskQuota > 0) {
          const remainingSpace =
            diskUsageInfo.diskQuota - diskUsageInfo.diskUsage;
          if (file.size > remainingSpace) {
            toast.error(i18n.t("quickMessages.fileExceedsQuota"));
            return;
          }
        }

        setAttachment(file);
        setFileSize(formatFileSize(file.size));
      }
    },
    disabled: diskQuotaExceeded,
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

  const getBasename = (url) => {
    if (!url) return "";
    const urlWithoutQuery = url.split("?")[0];
    const segments = urlWithoutQuery.split("/");
    return segments[segments.length - 1];
  };

  const handleSaveQuickeMessage = async (values) => {
    setIsSubmitting(true);

    if (!values.shortcode) {
      toast.error(i18n.t("quickMessages.toasts.shortcodeRequired"));
      setIsSubmitting(false);
      return;
    }

    const quickemessageData = {
      ...values,
      isMedia: true,
      mediaPath: attachment
        ? String(attachment.name).replace(/ /g, "_")
        : values.mediaPath
        ? getBasename(values.mediaPath).replace(/ /g, "_")
        : null,
    };

    try {
      if (quickemessageId) {
        await api.put(`/quick-messages/${quickemessageId}`, quickemessageData);
        if (attachment != null) {
          const formData = new FormData();
          formData.append("typeArch", "quickMessage");
          formData.append("file", attachment);
          await api.post(
            `/quick-messages/${quickemessageId}/media-upload`,
            formData
          );
        }
      } else {
        const { data } = await api.post("/quick-messages", quickemessageData);
        if (attachment != null) {
          const formData = new FormData();
          formData.append("typeArch", "quickMessage");
          formData.append("file", attachment);
          await api.post(`/quick-messages/${data.id}/media-upload`, formData);
        }
      }
      toast.success(i18n.t("quickMessages.toasts.success"));
      if (typeof reload == "function") {
        reload();
      }
      handleClose();
    } catch (err) {
      toastError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteMedia = async () => {
    try {
      if (attachment) {
        setAttachment(null);
      }

      if (quickemessage.mediaPath && quickemessage.id) {
        try {
          await api.delete(`/quick-messages/${quickemessage.id}/media-upload`);
          setQuickemessage((prev) => ({
            ...prev,
            mediaPath: null,
            mediaName: null,
          }));
          setFileUrl(null);
          setFileSize(null);
          toast.success(i18n.t("quickMessages.toasts.deleted"));
          if (typeof reload == "function") {
            reload();
          }
        } catch (err) {
          toastError(err);
        }
      }
    } catch (error) {
      console.error("Erro ao excluir mídia:", error);
      toastError(error);
    }
  };

  const handleClickMsgVar = async (msgVar, setValueFunc) => {
    const el = messageInputRef.current;
    const firstHalfText = el.value.substring(0, el.selectionStart);
    const secondHalfText = el.value.substring(el.selectionEnd);
    const newCursorPos = el.selectionStart + msgVar.length;

    setValueFunc("message", `${firstHalfText}${msgVar}${secondHalfText}`);

    await new Promise((r) => setTimeout(r, 100));
    messageInputRef.current.setSelectionRange(newCursorPos, newCursorPos);
  };

  const renderAttachmentSection = () => {
    const dropzoneClasses = `${classes.dropzone} ${
      isDragActive ? classes.dropzoneActive : ""
    } ${diskQuotaExceeded ? classes.quotaExceededDropzone : ""}`;

    if (quickemessage.mediaPath || attachment) {
      const filename = attachment ? attachment.name : quickemessage.mediaName;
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
              <IconButton
                className={classes.removeButton}
                size="small"
                onClick={() => setConfirmationOpen(true)}
              >
                <DeleteOutlineIcon fontSize="small" color="error" />
              </IconButton>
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
              {diskQuotaExceeded
                ? i18n.t("quickMessages.quotaExceededDropzone")
                : isDragActive
                ? i18n.t("userModal.avatarModal.dropHere")
                : i18n.t("quickMessages.dropzoneText")}
            </Typography>
          </div>
        </div>
      </Box>
    );
  };

  const renderPreviewByFileType = (filename, url, mimeType) => {
    if (!filename) return getFileIconByType(filename);

    if (isImageFile(filename, mimeType)) {
      return <img src={url} alt={filename} className={classes.filePreview} />;
    }

    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {getFileIconByType(filename)}
        <Typography variant="caption" style={{ marginTop: 8 }}>
          {truncateFileName(filename, 15)}
        </Typography>
      </div>
    );
  };

  const renderFormContent = ({ touched, errors, setFieldValue, values }) => (
    <>
      <Typography className={classes.sectionTitle} variant="subtitle1">
        <MessageIcon fontSize="small" />
        {i18n.t("quickMessages.dialog.info")}
      </Typography>

      <Grid container className={classes.gridContainer}>
        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            autoFocus
            label={i18n.t("quickMessages.dialog.shortcode")}
            name="shortcode"
            disabled={
              quickemessageId &&
              values.visao &&
              !values.geral &&
              values.userId !== user.id
            }
            error={touched.shortcode && Boolean(errors.shortcode)}
            helperText={touched.shortcode && errors.shortcode}
            variant="outlined"
            className={classes.textField}
            margin="dense"
            fullWidth
            size="small"
          />
        </Grid>

        <Grid container item xs={12} className={classes.messageContainer}>
          <Grid item xs={12} md={8} className={classes.messageColumnContainer}>
            <Field
              as={TextField}
              label={i18n.t("quickMessages.dialog.message")}
              name="message"
              inputRef={messageInputRef}
              error={touched.message && Boolean(errors.message)}
              helperText={touched.message && errors.message}
              variant="outlined"
              className={`${classes.textField} ${classes.messageField}`}
              margin="none"
              disabled={
                quickemessageId &&
                values.visao &&
                !values.geral &&
                values.userId !== user.id
              }
              multiline={true}
              rows={6}
              fullWidth
              size="small"
            />
          </Grid>

          <Grid item xs={12} md={4} className={classes.dropzoneColumnContainer}>
            {renderAttachmentSection()}
          </Grid>
        </Grid>

        <Grid item xs={12} className={classes.messageVarContainer}>
          <MessageVariablesPicker
            disabled={
              isSubmitting ||
              (quickemessageId &&
                values.visao &&
                !values.geral &&
                values.userId !== user.id)
            }
            onClick={(value) => handleClickMsgVar(value, setFieldValue)}
          />
        </Grid>

        <Grid xs={12} item className={classes.gridSpacing}>
          <FormControl
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.select}
            size="small"
          >
            <InputLabel id="visao-selection-label">
              {i18n.t("quickMessages.dialog.visao")}
            </InputLabel>
            <Field
              as={Select}
              label={i18n.t("quickMessages.dialog.visao")}
              placeholder={i18n.t("quickMessages.dialog.visao")}
              labelId="visao-selection-label"
              id="visao"
              disabled={
                quickemessageId &&
                values.visao &&
                !values.geral &&
                values.userId !== user.id
              }
              name="visao"
              onChange={(e) => {
                setFieldValue("visao", e.target.value === "true");
              }}
              error={touched.visao && Boolean(errors.visao)}
              value={values.visao ? "true" : "false"}
            >
              <MenuItem value={"true"}>
                {i18n.t("announcements.active")}
              </MenuItem>
              <MenuItem value={"false"}>
                {i18n.t("announcements.inactive")}
              </MenuItem>
            </Field>
          </FormControl>
        </Grid>

        {values.visao === true && (
          <Grid xs={12} item className={classes.gridSpacing}>
            <FormControl
              variant="outlined"
              margin="dense"
              fullWidth
              className={classes.select}
              size="small"
            >
              <InputLabel id="geral-selection-label">
                {i18n.t("quickMessages.dialog.geral")}
              </InputLabel>
              <Field
                as={Select}
                label={i18n.t("quickMessages.dialog.geral")}
                placeholder={i18n.t("quickMessages.dialog.geral")}
                labelId="novo-item-selection-label"
                id="geral"
                name="geral"
                disabled={
                  quickemessageId &&
                  values.visao &&
                  !values.geral &&
                  values.userId !== user.id
                }
                onChange={(e) => {
                  setFieldValue("geral", e.target.value === "true");
                }}
                value={values.geral ? "true" : "false"}
                error={touched.geral && Boolean(errors.geral)}
              >
                <MenuItem value={"true"}>
                  {i18n.t("announcements.active")}
                </MenuItem>
                <MenuItem value={"false"}>
                  {i18n.t("announcements.inactive")}
                </MenuItem>
              </Field>
            </FormControl>
          </Grid>
        )}
      </Grid>
    </>
  );

  const isDisabled = (values) => {
    return (
      quickemessageId &&
      values.visao &&
      !values.geral &&
      values.userId !== user.id
    );
  };

  return (
    <div className={classes.root}>
      <ConfirmationModal
        title={i18n.t("quickMessages.confirmationModal.deleteTitle")}
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        onConfirm={deleteMedia}
      >
        {i18n.t("quickMessages.confirmationModal.deleteMessage")}
      </ConfirmationModal>

      <Formik
        initialValues={quickemessage}
        enableReinitialize={true}
        validationSchema={QuickeMessageSchema}
        onSubmit={(values, actions) => {
          handleSaveQuickeMessage(values);
          actions.setSubmitting(false);
        }}
      >
        {(formikProps) => {
          const {
            values,
            isSubmitting,
            touched,
            errors,
            setFieldValue,
            handleSubmit,
          } = formikProps;

          return (
            <Form className={classes.root}>
              <StandardModal
                open={open}
                onClose={handleClose}
                title={
                  quickemessageId
                    ? `${i18n.t("quickMessages.dialog.edit")}`
                    : `${i18n.t("quickMessages.dialog.add")}`
                }
                maxWidth="md"
                titleIcon={<MessageIcon />}
                showFooter={true}
                primaryButton={{
                  text: quickemessageId
                    ? i18n.t("quickMessages.buttons.edit")
                    : i18n.t("quickMessages.buttons.add"),
                  color: "primary",
                  onClick: () => handleSubmit(),
                  disabled: isDisabled(values) || isSubmitting,
                  loading: isSubmitting,
                }}
                secondaryButton={{
                  text: i18n.t("quickMessages.buttons.cancel"),
                  color: "secondary",
                  onClick: handleClose,
                  disabled: isSubmitting,
                }}
              >
                {renderFormContent({ touched, errors, setFieldValue, values })}
              </StandardModal>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};

export default QuickMessageDialog;
