import React, { useState, useEffect, useContext } from "react";

import * as Yup from "yup";
import { Formik, Form, Field, FieldArray } from "formik";
import { useToast } from "../../hooks/useToast";

import {
  Button,
  Grid,
  makeStyles,
  TextField,
  Typography,
  Paper,
  IconButton,
  Box,
} from "@material-ui/core";
import {
  DeleteOutline as DeleteOutlineIcon,
  AttachFile as AttachFileIcon,
  Storage as StorageIcon,
  List as ListIcon,
  CloudUpload as CloudUploadIcon,
  InsertDriveFile as InsertDriveFileIcon,
  Description as DescriptionIcon,
  Warning as WarningIcon,
} from "@material-ui/icons";

import { green } from "@material-ui/core/colors";

import { i18n } from "../../translate/i18n";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import StandardModal from "../ui/StandardModal";
import ConfirmationModal from "../ConfirmationModal";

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
      padding: "10px 14px",
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 12px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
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
  sectionTitle: {
    fontWeight: 600,
    fontSize: "0.95rem",
    marginBottom: theme.spacing(1),
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1.1rem",
      color: theme.palette.primary.main,
    },
  },
  gridContainer: {
    marginTop: theme.spacing(0.5),
  },
  gridSpacing: {
    padding: theme.spacing(0, 0.5),
  },
  deleteButton: {
    width: 32,
    height: 32,
    minWidth: 32,
    minHeight: 32,
    borderRadius: 16,
    padding: 0,
    color: theme.palette.error.main,
    "&:hover": {
      backgroundColor: theme.palette.error.light + "20",
    },
    marginLeft: theme.spacing(0.5),
  },
  fileItemPaper: {
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
    borderRadius: 10,
    border: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.default,
  },
  fileNameContainer: {
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  fileInputContainer: {
    display: "flex",
    alignItems: "center",
  },
  fileActionsContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    marginLeft: theme.spacing(1),
  },
  fileSize: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    backgroundColor: theme.palette.action.hover,
    padding: theme.spacing(0.2, 0.5),
    borderRadius: 8,
    minWidth: "40px",
    textAlign: "center",
    display: "inline-block",
  },
  attachButton: {
    borderRadius: 16,
    width: 32,
    height: 32,
    minWidth: 32,
    minHeight: 32,
    padding: 0,
    marginLeft: theme.spacing(0.5),
  },
  addButton: {
    borderRadius: 8,
    padding: theme.spacing(0.5, 2),
    margin: theme.spacing(1, 0),
    textTransform: "none",
    fontWeight: 500,
  },
  messageField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
    },
  },
  fileIcon: {
    display: "flex",
    alignItems: "center",
    marginRight: theme.spacing(1),
  },
  fileInfoContainer: {
    display: "flex",
    alignItems: "center",
    marginTop: theme.spacing(0.5),
    padding: theme.spacing(0.5, 1),
    borderRadius: 12,
    backgroundColor: theme.palette.background.paper,
    width: "100%",
  },
  fileNameDisplay: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "calc(100% - 25px)",
    marginLeft: theme.spacing(1),
  },
  fileInfoLeft: {
    display: "flex",
    alignItems: "center",
    overflow: "hidden",
    flex: 1,
  },
  fileInfoRow: {
    display: "flex",
    alignItems: "center",
    marginTop: theme.spacing(0.5),
    padding: theme.spacing(0.5, 0),
    borderRadius: 12,
    backgroundColor: theme.palette.background.paper,
  },
  fileDetails: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    padding: theme.spacing(0, 0.5),
  },
  placeholderSize: {
    fontSize: "0.7rem",
    color: theme.palette.text.disabled,
    backgroundColor: theme.palette.action.disabledBackground,
    padding: theme.spacing(0.2, 0.5),
    borderRadius: 8,
    minWidth: "40px",
    textAlign: "center",
  },
  quotaExceededInput: {
    border: `1px solid ${theme.palette.error.main}`,
    color: theme.palette.error.main,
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

const FileListSchema = Yup.object().shape({
  name: Yup.string().min(3, "nome muito curto").required("Obrigatório"),
  message: Yup.string().required("Obrigatório"),
});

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

const FilesModal = ({ open, onClose, fileListId, reload }) => {
  const classes = useStyles();

  const toast = useToast();
  const { user } = useContext(AuthContext);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState({
    index: null,
    remove: null,
  });
  const [diskQuotaExceeded, setDiskQuotaExceeded] = useState(false);
  const [diskUsageInfo, setDiskUsageInfo] = useState(null);

  const [selectedFileNames, setSelectedFileNames] = useState([]);

  const initialState = {
    name: "",
    message: "",
    options: [{ name: "", path: "", mediaType: "", file: null }],
  };

  const [fileList, setFileList] = useState(initialState);

  useEffect(() => {
    try {
      (async () => {
        if (!fileListId) return;

        const { data } = await api.get(`/files/${fileListId}`);
        setFileList(data);

        if (data.options && data.options.length > 0) {
          const fileNames = data.options.map((option) =>
            option.path ? option.path.split("/").pop() : ""
          );
          setSelectedFileNames(fileNames);
        }
      })();
    } catch (err) {
      toastError(err);
    }
  }, [fileListId, open]);

  useEffect(() => {
    if (open) {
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

      checkDiskQuota();
    }
  }, [open, user.companyId]);

  const handleClose = () => {
    setFileList(initialState);
    onClose();
  };

  const handleDeleteItem = (index, remove) => {
    setItemToDelete({ index, remove });
    setConfirmationOpen(true);
  };

  const handleConfirmDelete = () => {
    setConfirmationOpen(false);
    if (itemToDelete.index !== null && itemToDelete.remove) {
      const updatedSelectedFileNames = [...selectedFileNames];
      updatedSelectedFileNames.splice(itemToDelete.index, 1);
      setSelectedFileNames(updatedSelectedFileNames);

      itemToDelete.remove(itemToDelete.index);

      setItemToDelete({ index: null, remove: null });
    }
  };

  const handleSaveFileList = async (values) => {
    setIsSubmitting(true);

    const uploadFiles = async (options, filesOptions, id) => {
      const formData = new FormData();
      formData.append("fileId", id);
      formData.append("typeArch", "fileList");

      let hasFiles = false;
      let totalSize = 0;

      filesOptions.forEach((fileOption) => {
        if (fileOption.file) {
          totalSize += fileOption.file.size;
        }
      });

      if (diskUsageInfo && diskUsageInfo.diskQuota > 0) {
        const remainingSpace =
          diskUsageInfo.diskQuota - diskUsageInfo.diskUsage;
        if (totalSize > remainingSpace) {
          toast.error(i18n.t("scheduleModal.fileExceedsQuota"));
          return null;
        }
      }

      filesOptions.forEach((fileOption, index) => {
        if (fileOption.file) {
          formData.append("files", fileOption.file);
          formData.append("mediaType", fileOption.file.type);
          formData.append("name", options[index].name);
          formData.append("id", options[index].id);
          hasFiles = true;
        }
      });

      if (!hasFiles) return null;

      try {
        const { data } = await api.post(`/files/uploadList/${id}`, formData);
        return data;
      } catch (err) {
        toastError(err);
      }
      return null;
    };

    const fileData = { ...values, userId: user.id };

    try {
      if (fileListId) {
        const { data } = await api.put(`/files/${fileListId}`, fileData);
        if (data.options.length > 0) {
          await uploadFiles(data.options, values.options, fileListId);
        }
      } else {
        const { data } = await api.post("/files", fileData);
        if (data.options.length > 0) {
          await uploadFiles(data.options, values.options, data.id);
        }
      }
      toast.success(i18n.t("fileModal.success"));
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

  const renderFormContent = ({ touched, errors, values, setFieldValue }) => (
    <>
      <Typography className={classes.sectionTitle}>
        <ListIcon />
        {i18n.t("fileModal.form.name")}
      </Typography>

      <Grid container className={classes.gridContainer}>
        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("fileModal.form.name")}
            name="name"
            autoFocus
            error={touched.name && Boolean(errors.name)}
            helpertext={touched.name && errors.name}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
          />
        </Grid>

        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("fileModal.form.message")}
            name="message"
            multiline
            rows={3}
            error={touched.message && Boolean(errors.message)}
            helpertext={touched.message && errors.message}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.messageField}
          />
        </Grid>
      </Grid>

      <Box mt={2}>
        <Typography className={classes.sectionTitle}>
          <StorageIcon />
          {i18n.t("fileModal.form.fileOptions")}
        </Typography>

        <FieldArray name="options">
          {({ push, remove }) => (
            <div>
              {values.options &&
                values.options.length > 0 &&
                values.options.map((option, index) => (
                  <Paper
                    key={index}
                    className={classes.fileItemPaper}
                    variant="outlined"
                  >
                    <Grid container spacing={1}>
                      <Grid item xs={12}>
                        <div className={classes.fileInputContainer}>
                          <div className={classes.fileNameContainer}>
                            <Field
                              as={TextField}
                              label={i18n.t("fileModal.form.extraName")}
                              name={`options[${index}].name`}
                              variant="outlined"
                              margin="dense"
                              fullWidth
                              className={classes.textField}
                            />
                          </div>
                          <div className={classes.fileActionsContainer}>
                            <input
                              type="file"
                              onChange={(e) => {
                                const selectedFile = e.target.files[0];
                                if (selectedFile) {
                                  if (
                                    diskUsageInfo &&
                                    diskUsageInfo.diskQuota > 0
                                  ) {
                                    const remainingSpace =
                                      diskUsageInfo.diskQuota -
                                      diskUsageInfo.diskUsage;
                                    if (selectedFile.size > remainingSpace) {
                                      toast.error(
                                        i18n.t("scheduleModal.fileExceedsQuota")
                                      );
                                      return;
                                    }
                                  }

                                  setFieldValue(
                                    `options[${index}].file`,
                                    selectedFile
                                  );

                                  const updatedFileNames = [
                                    ...selectedFileNames,
                                  ];
                                  updatedFileNames[index] = selectedFile.name;
                                  setSelectedFileNames(updatedFileNames);
                                }
                              }}
                              style={{ display: "none" }}
                              id={`file-upload-${index}`}
                              disabled={diskQuotaExceeded}
                            />
                            <label htmlFor={`file-upload-${index}`}>
                              <IconButton
                                component="span"
                                className={classes.attachButton}
                                size="small"
                                title={i18n.t("quickMessages.buttons.attach")}
                                disabled={diskQuotaExceeded}
                              >
                                <AttachFileIcon
                                  fontSize="small"
                                  color={
                                    diskQuotaExceeded ? "disabled" : "inherit"
                                  }
                                />
                              </IconButton>
                            </label>
                            <IconButton
                              size="small"
                              className={classes.deleteButton}
                              onClick={() => handleDeleteItem(index, remove)}
                              title={i18n.t("quickMessages.buttons.cancel")}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </div>
                        </div>
                        {diskQuotaExceeded && (
                          <Typography className={classes.quotaWarning}>
                            <WarningIcon fontSize="small" />
                            {i18n.t("quickMessages.quotaExceededDropzone")}
                          </Typography>
                        )}
                      </Grid>
                      {(option.file || option.path) && (
                        <Grid item xs={12}>
                          <div className={classes.fileInfoContainer}>
                            <div className={classes.fileIcon}>
                              {option.path ? (
                                getFileIconByType(option.path.split("/").pop())
                              ) : selectedFileNames[index] ? (
                                getFileIconByType(selectedFileNames[index])
                              ) : (
                                <InsertDriveFileIcon fontSize="small" />
                              )}
                            </div>
                            <Typography
                              className={classes.fileNameDisplay}
                              title={
                                option.path
                                  ? option.path.split("/").pop()
                                  : selectedFileNames[index] || ""
                              }
                            >
                              {option.path
                                ? truncateFileName(
                                    option.path.split("/").pop(),
                                    30
                                  )
                                : selectedFileNames[index]
                                ? truncateFileName(selectedFileNames[index], 30)
                                : ""}
                            </Typography>
                          </div>
                        </Grid>
                      )}
                    </Grid>
                  </Paper>
                ))}

              <Button
                variant="outlined"
                color="primary"
                startIcon={<CloudUploadIcon />}
                onClick={() => {
                  push({ name: "", path: "", mediaType: "", file: null });
                  setSelectedFileNames([...selectedFileNames, ""]);
                }}
                className={classes.addButton}
                fullWidth
                disabled={diskQuotaExceeded}
              >
                {i18n.t("fileModal.buttons.fileOptions")}
              </Button>
            </div>
          )}
        </FieldArray>
      </Box>
    </>
  );

  return (
    <div className={classes.root}>
      <ConfirmationModal
        title={i18n.t("quickMessages.confirmationModal.deleteTitle")}
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        onConfirm={handleConfirmDelete}
      >
        {i18n.t("quickMessages.confirmationModal.deleteMessage")}
      </ConfirmationModal>

      <Formik
        initialValues={fileList}
        enableReinitialize={true}
        validationSchema={FileListSchema}
        onSubmit={(values, actions) => {
          handleSaveFileList(values);
          actions.setSubmitting(false);
        }}
      >
        {(formikProps) => (
          <Form className={classes.root}>
            <StandardModal
              open={open}
              onClose={handleClose}
              title={
                fileListId
                  ? i18n.t("fileModal.title.edit")
                  : i18n.t("fileModal.title.add")
              }
              maxWidth="md"
              titleIcon={<StorageIcon />}
              showFooter={true}
              primaryButton={{
                text: fileListId
                  ? i18n.t("fileModal.buttons.okEdit")
                  : i18n.t("fileModal.buttons.okAdd"),
                color: "primary",
                onClick: () => formikProps.handleSubmit(),
                disabled: isSubmitting,
                loading: isSubmitting,
              }}
              secondaryButton={{
                text: i18n.t("fileModal.buttons.cancel"),
                color: "secondary",
                onClick: handleClose,
                disabled: isSubmitting,
              }}
            >
              {renderFormContent(formikProps)}
            </StandardModal>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default FilesModal;
