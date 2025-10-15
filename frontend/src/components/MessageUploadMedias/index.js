import React, { useEffect, useMemo, useState } from "react";
import {
  DialogContent,
  DialogActions,
  Typography,
  IconButton,
  Paper,
  Fade,
  InputBase,
} from "@mui/material";
import { makeStyles } from "@material-ui/core/styles";
import AudioModal from "../AudioModal";
import { Document, Page, pdfjs } from "react-pdf";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  DocumentIcon,
  PhotoIcon,
  VideoCameraIcon,
  MusicalNoteIcon,
  QuestionMarkCircleIcon,
} from "@heroicons/react/24/solid";

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const useStyles = makeStyles((theme) => ({
  modalOverlay: {
    position: "relative",
    width: "100%",
    height: "100%",
    borderRadius: 8,
    backgroundColor: "rgba(33, 33, 33, 0.2)",
    backdropFilter: "blur(2px)",
    zIndex: 1300,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "75%",
    maxWidth: 768,
    height: "70vh",
    borderRadius: 8,
    overflow: "hidden",
    position: "relative",
    backgroundColor: theme.palette.background.paper,
    display: "flex",
    flexDirection: "column",
    "@media (max-width: 600px)": {
      width: "100%",
      height: "100vh",
      borderRadius: 8,
    },
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing(1.5, 2),
    backgroundColor: theme.palette.primary.dark,
    color: "#FFFFFF",
    border: "none",
    height: 60,
  },
  closeButton: {
    backgroundColor: `${theme.palette.background.dark} !important`,
    color: `${theme.palette.text.primary} !important`,
    "&:hover": {
      color: `${theme.palette.text.disabled} !important`,
    },
  },
  headerTitle: {
    fontSize: "1rem",
    fontWeight: 500,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    backgroundColor: theme.palette.background.paper,
    flexGrow: 1,
    overflowY: "auto",
    padding: 0,
    position: "relative",
    border: `1px solid ${theme.palette.divider}`,
  },
  mediaWrapper: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1,
    backgroundColor: theme.palette.background.paper,
    position: "relative",
    overflow: "hidden",
  },
  mediaContent: {
    backgroundColor: theme.palette.background.dark,
    borderRadius: 8,
    maxWidth: "100%",
    maxHeight: "calc(90vh - 180px)",
    objectFit: "contain",
  },
  fileInfoBar: {
    backgroundColor: theme.palette.background.dark,
    borderRadius: 8,
    margin: theme.spacing(1, 0),
    padding: theme.spacing(1.5, 2),
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fileInfo: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1.5),
  },
  fileTypeIcon: {
    width: 24,
    height: 24,
    color: theme.palette.primary.main,
  },
  fileName: {
    fontSize: "0.9rem",
    fontWeight: 500,
    color: theme.palette.text.primary,
    maxWidth: 400,
    textOverflow: "ellipsis",
    overflow: "hidden",
    whiteSpace: "nowrap",
  },
  fileSize: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
  },
  captionContainer: {
    padding: theme.spacing(1),
    borderRadius: 8,
    backgroundColor: theme.palette.background.dark,
  },
  actions: {
    padding: theme.spacing(1.5),
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.palette.background.dark,
    color: `${theme.palette.action.active} !important`,
  },
  actionButton: {
    width: 40,
    height: 40,
    color: `${theme.palette.action.active} !important`,
    borderRadius: "50%",
    "&:hover": {
      color: `${theme.palette.primary.main} !important`,
    },
    "&:disabled": {
      color: `${theme.palette.action.disabled} !important`,
    },
  },
  sendButton: {
    width: 40,
    height: 40,
    color: `${theme.palette.action.active} !important`,
    borderRadius: "50%",
    "&:hover": {
      color: `${theme.palette.primary.main} !important`,
    },
  },
  paginationInfo: {
    fontSize: "0.9rem",
    color: "#8696a0",
    fontWeight: 500,
  },
  previewUnavailable: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing(2),
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },
  previewIcon: {
    width: 60,
    height: 60,
    color: theme.palette.primary.main,
    opacity: 0.7,
  },
  progress: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 3,
    backgroundColor: theme.palette.primary.main,
  },
  captionInput: {
    "& .MuiInputBase-root": {
      width: "100%",
      borderRadius: 8,
    },
    "& .MuiInputBase-input": {
      paddingLeft: theme.spacing(1),
      fontSize: "0.95rem",
      color: theme.palette.text.primary,
      "&::placeholder": {
        color: theme.palette.text.secondary,
        opacity: 1,
      },
    },
  },
}));

const formatFileSize = (bytes) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const truncateFileName = (fileName, maxLength = 25) => {
  if (fileName.length <= maxLength) return fileName;

  const extension = fileName.slice(fileName.lastIndexOf("."));
  const nameWithoutExtension = fileName.slice(0, fileName.lastIndexOf("."));

  const truncatedLength = Math.floor((maxLength - 3 - extension.length) / 2);
  const start = nameWithoutExtension.slice(0, truncatedLength);
  const end = nameWithoutExtension.slice(-truncatedLength);

  return `${start}...${end}${extension}`;
};

const getFileTypeIcon = (fileType, classes) => {
  if (fileType.startsWith("image")) {
    return <PhotoIcon className={classes.fileTypeIcon} />;
  } else if (fileType.startsWith("video")) {
    return <VideoCameraIcon className={classes.fileTypeIcon} />;
  } else if (fileType.startsWith("audio")) {
    return <MusicalNoteIcon className={classes.fileTypeIcon} />;
  } else if (fileType === "application/pdf") {
    return <DocumentIcon className={classes.fileTypeIcon} />;
  } else {
    return <QuestionMarkCircleIcon className={classes.fileTypeIcon} />;
  }
};

const MessageUploadMedias = ({
  isOpen,
  files,
  onClose,
  onSend,
  onCancelSelection,
}) => {
  const classes = useStyles();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [captions, setCaptions] = useState(files.map(() => ""));
  const [numPages, setNumPages] = useState(null);
  const [componentMounted, setComponentMounted] = useState(false);
  const [progressWidth, setProgressWidth] = useState(0);

  useEffect(() => {
    setComponentMounted(true);
    setProgressWidth(((currentIndex + 1) / files.length) * 100);
  }, [currentIndex, files.length]);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  const handleClose = () => {
    onClose();
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < files.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleCaptionChange = (e) => {
    const value = e.target.value;
    setCaptions((prevCaptions) => {
      const updatedCaptions = [...prevCaptions];
      updatedCaptions[currentIndex] = value;
      return updatedCaptions;
    });
  };

  const handleSend = () => {
    const selectedMedias = files.map((file, index) => ({
      file,
      caption: captions[index],
    }));
    onSend(selectedMedias);
    handleClose();
  };

  const currentFile = files[currentIndex];
  const fileSize = currentFile ? formatFileSize(currentFile.size) : "";

  const renderFileContent = useMemo(() => {
    if (!componentMounted || !currentFile) {
      return null;
    }

    if (currentFile.type.startsWith("image")) {
      return (
        <img
          alt={`Imagem ${currentIndex + 1}`}
          src={URL.createObjectURL(currentFile)}
          className={classes.mediaContent}
        />
      );
    } else if (currentFile.type === "application/pdf") {
      return (
        <Document
          file={URL.createObjectURL(currentFile)}
          onLoadSuccess={onDocumentLoadSuccess}
        >
          <Page pageNumber={1} width={300} />
        </Document>
      );
    } else if (currentFile.type.startsWith("video")) {
      return (
        <video
          src={URL.createObjectURL(currentFile)}
          controls={true}
          className={classes.mediaContent}
        />
      );
    } else if (currentFile.type.startsWith("audio")) {
      return <AudioModal url={URL.createObjectURL(currentFile)} />;
    } else {
      return (
        <div className={classes.previewUnavailable}>
          <DocumentIcon className={classes.previewIcon} />
          <Typography className={classes.previewText}>
            Visualização não disponível
          </Typography>
        </div>
      );
    }
  }, [currentIndex, componentMounted, currentFile, classes]);

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && event.shiftKey) {
      return;
    }
    switch (event.key) {
      case "Escape":
        onCancelSelection();
        break;
      case "Enter":
        handleSend();
        break;
      case "ArrowRight":
        handleNext();
        break;
      case "ArrowLeft":
        handlePrev();
        break;
      default:
        break;
    }
  };

  if (!isOpen) return null;

  return (
    <div className={classes.modalOverlay}>
      <Fade in={isOpen}>
        <Paper className={classes.modalContainer}>
          <div className={classes.header}>
            <Typography variant="h6" className={classes.headerTitle}>
              {files.length > 1
                ? "Pré-visualização de Arquivos"
                : "Pré-visualização"}
            </Typography>
            <IconButton
              onClick={onCancelSelection}
              size="small"
              className={classes.closeButton}
            >
              <XMarkIcon width={20} height={20} />
            </IconButton>
          </div>

          <DialogContent className={classes.content}>
            <div className={classes.mediaWrapper}>{renderFileContent}</div>

            <div className={classes.fileInfoBar}>
              <div className={classes.fileInfo}>
                {getFileTypeIcon(currentFile?.type, classes)}
                <div>
                  <Typography className={classes.fileName}>
                    {truncateFileName(currentFile?.name)}
                  </Typography>
                  <Typography className={classes.fileSize}>
                    {fileSize}
                  </Typography>
                </div>
              </div>

              {files.length > 1 && (
                <Typography className={classes.paginationInfo}>
                  {currentIndex + 1} de {files.length}
                </Typography>
              )}
            </div>

            <div className={classes.captionContainer}>
              <InputBase
                placeholder="Adicione uma legenda..."
                fullWidth
                multiline
                minRows={1}
                maxRows={3}
                value={captions[currentIndex] || ""}
                onChange={handleCaptionChange}
                onKeyDown={handleKeyDown}
                autoFocus
                classes={{
                  root: classes.captionInput,
                }}
              />
            </div>
          </DialogContent>

          <DialogActions className={classes.actions}>
            <IconButton
              className={classes.actionButton}
              onClick={onCancelSelection}
              size="small"
            >
              <XMarkIcon width={16} height={16} />
            </IconButton>

            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <IconButton
                className={classes.actionButton}
                onClick={handlePrev}
                disabled={currentIndex === 0}
                size="small"
              >
                <ArrowLeftIcon width={16} height={16} />
              </IconButton>

              <IconButton
                className={classes.sendButton}
                onClick={handleSend}
                size="small"
              >
                <PaperAirplaneIcon width={16} height={16} />
              </IconButton>

              <IconButton
                className={classes.actionButton}
                onClick={handleNext}
                disabled={currentIndex === files.length - 1}
                size="small"
              >
                <ArrowRightIcon width={16} height={16} />
              </IconButton>
            </div>
          </DialogActions>

          {files.length > 1 && (
            <div
              className={classes.progress}
              style={{ width: `${progressWidth}%` }}
            />
          )}
        </Paper>
      </Fade>
    </div>
  );
};

export default MessageUploadMedias;
