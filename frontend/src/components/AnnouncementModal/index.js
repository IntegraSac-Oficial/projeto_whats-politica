import React, { useState, useEffect, useRef, useContext } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import TextField from "@material-ui/core/TextField";

import { i18n } from "../../translate/i18n";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import {
  Box,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Typography,
} from "@material-ui/core";
import ConfirmationModal from "../ConfirmationModal";
import StandardModal from "../ui/StandardModal";
import { AuthContext } from "../../context/Auth/AuthContext";
import { useDropzone } from "react-dropzone";
import {
  CloudUpload as CloudUploadIcon,
  DeleteOutline as DeleteOutlineIcon,
  InsertDriveFile as InsertDriveFileIcon,
  Storage as StorageIcon,
} from "@material-ui/icons";
import { getBackendUrl } from "../../config";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexWrap: "wrap",
  },
  multFieldLine: {
    display: "flex",
    "& > *:not(:last-child)": {
      marginRight: theme.spacing(1),
    },
  },
  btnWrapper: {
    position: "relative",
  },
  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  formControl: {
    margin: theme.spacing(1),
    minWidth: 120,
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  colorAdorment: {
    width: 20,
    height: 20,
  },
  actionButton: {
    borderRadius: "10px",
  },
  textField: {
    width: "100%",
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  select: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  previewImage: {
    width: "100%",
    maxHeight: 160,
    objectFit: "contain",
    borderRadius: theme.shape.borderRadius,
    border: "1px solid #ccc",
  },
  dropzone: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: 130,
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
  quotaExceededDropzone: {
    border: `2px dashed ${theme.palette.error.main}`,
    backgroundColor: theme.palette.error.light + "10",
    cursor: "not-allowed",
    "&:hover": {
      borderColor: theme.palette.error.main,
      backgroundColor: theme.palette.error.light + "10",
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
    height: 130,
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
}));

const AnnouncementSchema = Yup.object().shape({
  title: Yup.string().required("Obrigatório"),
  text: Yup.string().required("Obrigatório"),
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

function truncateFileName(filename, maxLength = 25) {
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

const AnnouncementModal = ({ open, onClose, announcementId, reload }) => {
  const classes = useStyles();

  const toast = useToast();
  const { user } = useContext(AuthContext);
  const backendUrl = getBackendUrl();

  const initialState = {
    title: "",
    text: "",
    priority: 3,
    status: true,
  };

  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [announcement, setAnnouncement] = useState(initialState);
  const [attachment, setAttachment] = useState(null);
  const [fileSize, setFileSize] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [diskQuotaExceeded, setDiskQuotaExceeded] = useState(false);
  const [diskUsageInfo, setDiskUsageInfo] = useState(null);
  const formikRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    if (!announcementId) {
      setAnnouncement(initialState);
      setAttachment(null);
      setFileUrl(null);
      setFileSize(null);
      return;
    }
    try {
      (async () => {
        const { data } = await api.get(`/announcements/${announcementId}`);
        setAnnouncement((prevState) => ({ ...prevState, ...data }));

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
  }, [announcementId, open, backendUrl]);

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

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/*": [],
    },
    onDrop: (acceptedFiles) => {
      if (diskQuotaExceeded) {
        toast.error(i18n.t("announcements.fileExceedsQuota"));
        return;
      }

      if (acceptedFiles && acceptedFiles.length > 0) {
        const file = acceptedFiles[0];

        // Verificar se o arquivo excederá a quota
        if (diskUsageInfo && diskUsageInfo.diskQuota > 0) {
          const remainingSpace =
            diskUsageInfo.diskQuota - diskUsageInfo.diskUsage;
          if (file.size > remainingSpace) {
            toast.error(i18n.t("announcements.fileExceedsQuota"));
            return;
          }
        }

        setAttachment(file);
        setFileSize(formatFileSize(file.size));
      }
    },
    disabled: diskQuotaExceeded,
  });

  const handleClose = () => {
    setAnnouncement(initialState);
    setAttachment(null);
    setFileUrl(null);
    setFileSize(null);
    setIsSubmitting(false);
    onClose();
  };

  const handleSaveAnnouncement = async (values) => {
    setIsSubmitting(true);
    const announcementData = { ...values };

    try {
      if (announcementId && !attachment && announcement.mediaPath) {
        await api.delete(`/announcements/${announcementId}/media-upload`);
      }

      if (announcementId) {
        await api.put(`/announcements/${announcementId}`, announcementData);
        if (attachment && typeof attachment !== "string") {
          const formData = new FormData();
          formData.append("typeArch", "announcements");
          formData.append("file", attachment);
          await api.post(
            `/announcements/${announcementId}/media-upload`,
            formData
          );
        }
      } else {
        const { data } = await api.post("/announcements", announcementData);
        if (attachment && typeof attachment !== "string") {
          const formData = new FormData();
          formData.append("typeArch", "announcements");
          formData.append("file", attachment);
          await api.post(`/announcements/${data.id}/media-upload`, formData);
        }
      }

      toast.success(i18n.t("announcements.toasts.success"));

      if (typeof reload === "function") {
        reload();
      } else {
        const socket = window.socket;
        if (socket && announcementId) {
          const { data: updatedAnnouncement } = await api.get(
            `/announcements/${announcementId}`
          );
          socket.emit("company-announcement-update", {
            action: "update",
            record: updatedAnnouncement,
          });
        }
      }
      handleClose();
    } catch (err) {
      toastError(err);
      setIsSubmitting(false);
    }
  };

  const deleteMedia = async () => {
    try {
      if (attachment) {
        setAttachment(null);
        setFileSize(null);
        setFileUrl(null);
      }

      if (announcement.mediaPath && announcement.id) {
        await api.delete(`/announcements/${announcement.id}/media-upload`);
        if (formikRef.current) {
          formikRef.current.setFieldValue("mediaPath", null);
          formikRef.current.setFieldValue("mediaName", null);
        }
        toast.success(i18n.t("announcements.toasts.deleted"));
        if (typeof reload === "function") {
          reload();
        }
      }
    } catch (err) {
      toastError(err);
    } finally {
      setConfirmationOpen(false);
    }
  };

  const handleConfirm = () => {
    if (formikRef.current) {
      formikRef.current.submitForm();
    }
  };

  const renderPreviewByFileType = (filename, url, mimeType) => {
    if (!filename) return <InsertDriveFileIcon />;

    if (isImageFile(filename, mimeType)) {
      return <img src={url} alt={filename} className={classes.filePreview} />;
    }

    return <InsertDriveFileIcon />;
  };

  const renderAttachmentSection = () => {
    const dropzoneClasses = `${classes.dropzone} ${
      isDragActive ? classes.dropzoneActive : ""
    } ${diskQuotaExceeded ? classes.quotaExceededDropzone : ""}`;

    if (announcement.mediaPath || attachment) {
      const filename = attachment ? attachment.name : announcement.mediaName;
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
                ? i18n.t("announcements.quotaExceededDropzone")
                : isDragActive
                ? i18n.t("userModal.avatarModal.dropHere")
                : i18n.t("scheduleModal.dropzoneText")}
            </Typography>
          </div>
        </div>
      </Box>
    );
  };

  return (
    <div className={classes.root}>
      <ConfirmationModal
        title={i18n.t("announcements.confirmationModal.deleteTitle")}
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        onConfirm={deleteMedia}
      >
        {i18n.t("announcements.confirmationModal.deleteMessage")}
      </ConfirmationModal>

      <Formik
        innerRef={formikRef}
        initialValues={announcement}
        enableReinitialize={true}
        validationSchema={AnnouncementSchema}
        onSubmit={handleSaveAnnouncement}
      >
        {({ touched, errors, values, handleSubmit }) => (
          <StandardModal
            open={open}
            onClose={handleClose}
            onConfirm={handleConfirm}
            closeOnConfirm={false}
            title={
              announcementId
                ? `${i18n.t("announcements.dialog.edit")}`
                : `${i18n.t("announcements.dialog.add")}`
            }
            maxWidth="xs"
            primaryButton={{
              text: announcementId
                ? `${i18n.t("announcements.dialog.buttons.edit")}`
                : `${i18n.t("announcements.dialog.buttons.add")}`,
              color: "primary",
              disabled: isSubmitting,
              loading: isSubmitting,
            }}
            secondaryButton={{
              text: i18n.t("announcements.dialog.buttons.cancel"),
              color: "secondary",
              disabled: isSubmitting,
            }}
          >
            <Form>
              <Grid spacing={2} container>
                <Grid xs={12} item>
                  <Field
                    as={TextField}
                    label={i18n.t("announcements.dialog.form.title")}
                    name="title"
                    error={touched.title && Boolean(errors.title)}
                    helperText={touched.title && errors.title}
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.textField}
                  />
                </Grid>
                <Grid xs={12} item>
                  <Field
                    as={TextField}
                    label={i18n.t("announcements.dialog.form.text")}
                    name="text"
                    error={touched.text && Boolean(errors.text)}
                    helperText={touched.text && errors.text}
                    variant="outlined"
                    margin="dense"
                    multiline={true}
                    rows={7}
                    fullWidth
                    className={classes.textField}
                  />
                </Grid>
                <Grid xs={12} item>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.select}
                  >
                    <InputLabel id="status-selection-label">
                      {i18n.t("announcements.dialog.form.status")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("announcements.dialog.form.status")}
                      placeholder={i18n.t("announcements.dialog.form.status")}
                      labelId="status-selection-label"
                      id="status"
                      name="status"
                      error={touched.status && Boolean(errors.status)}
                    >
                      <MenuItem value={true}>
                        {i18n.t("announcements.dialog.form.active")}
                      </MenuItem>
                      <MenuItem value={false}>
                        {i18n.t("announcements.dialog.form.inactive")}
                      </MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid xs={12} item>
                  <FormControl
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    className={classes.select}
                  >
                    <InputLabel id="priority-selection-label">
                      {i18n.t("announcements.dialog.form.priority")}
                    </InputLabel>
                    <Field
                      as={Select}
                      label={i18n.t("announcements.dialog.form.priority")}
                      placeholder={i18n.t("announcements.dialog.form.priority")}
                      labelId="priority-selection-label"
                      id="priority"
                      name="priority"
                      error={touched.priority && Boolean(errors.priority)}
                    >
                      <MenuItem value={1}>
                        {i18n.t("announcements.dialog.form.high")}
                      </MenuItem>
                      <MenuItem value={2}>
                        {i18n.t("announcements.dialog.form.medium")}
                      </MenuItem>
                      <MenuItem value={3}>
                        {i18n.t("announcements.dialog.form.low")}
                      </MenuItem>
                    </Field>
                  </FormControl>
                </Grid>
                <Grid xs={12} item>
                  {renderAttachmentSection()}
                </Grid>
              </Grid>
            </Form>
          </StandardModal>
        )}
      </Formik>
    </div>
  );
};

export default AnnouncementModal;
