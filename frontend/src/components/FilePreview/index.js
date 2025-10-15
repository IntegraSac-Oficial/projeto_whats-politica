import React, { useState, useEffect } from "react";
import { makeStyles, Typography, IconButton, Tooltip, CircularProgress } from "@material-ui/core";
import {
  GetApp,
  PictureAsPdf,
  InsertDriveFile,
  Description,
  Code,
  Image,
  Archive,
  TableChart,
  VideoLibrary,
  MusicNote,
  ShortTextOutlined
} from "@material-ui/icons";

const useStyles = makeStyles((theme) => ({
  fileCard: {
    display: "flex",
    flexDirection: "column",
    padding: 0,
    width: "330px",
    margin: "0 auto",
    backgroundColor: "transparent",
    overflow: "hidden",
    transition: "all 0.2s ease",
    position: "relative",
  },
  quotedFileCard: {
    display: "flex",
    flexDirection: "row",
    borderRadius: 8,
    padding: "3px 4px",
    width: "100%",
    margin: "0",
    backgroundColor: "transparent",
    boxShadow: "none",
    overflow: "hidden",
    alignItems: "center",
  },
  fileContent: {
    display: "flex",
    padding: "4px 16px 10px 10px",
    alignItems: "center",
    position: "relative",
  },
  quotedFileContent: {
    display: "flex",
    padding: 0,
    alignItems: "center",
    flex: 1,
  },
  fileIconContainer: {
    width: 42,
    height: 42,
    marginRight: 12,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
    backgroundColor:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.04)"
        : "rgba(255, 255, 255, 0.06)",
  },
  quotedFileIconContainer: {
    width: 28,
    height: 28,
    marginRight: 8,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 6,
    backgroundColor:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.04)"
        : "rgba(255, 255, 255, 0.06)",
  },
  fileInfo: {
    flex: 1,
    overflow: "hidden",
    paddingRight: 40,
  },
  quotedFileInfo: {
    flex: 1,
    overflow: "hidden",
    paddingRight: 0,
  },
  fileName: {
    fontSize: "0.9rem",
    fontWeight: 500,
    marginBottom: 4,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: theme.mode === "light" ? "#202124" : "#e9edef",
  },
  quotedFileName: {
    fontSize: "0.8rem",
    fontWeight: 500,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: theme.mode === "light" ? "#202124" : "#e9edef",
    marginBottom: 0,
  },
  fileMetadata: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  quotedFileMetadata: {
    display: "flex",
    alignItems: "center",
    gap: 4,
  },
  fileType: {
    fontSize: "0.75rem",
    color: theme.mode === "light" ? "rgba(0, 0, 0, 0.54)" : "rgba(255, 255, 255, 0.6)",
    textTransform: "uppercase",
  },
  quotedFileType: {
    fontSize: "0.7rem",
    color: theme.mode === "light" ? "rgba(0, 0, 0, 0.54)" : "rgba(255, 255, 255, 0.6)",
    textTransform: "uppercase",
  },
  fileSizeDot: {
    display: "inline-block",
    width: 3,
    height: 3,
    borderRadius: "50%",
    backgroundColor: theme.mode === "light" ? "rgba(0, 0, 0, 0.3)" : "rgba(255, 255, 255, 0.3)",
  },
  quotedFileSizeDot: {
    display: "inline-block",
    width: 2,
    height: 2,
    borderRadius: "50%",
    backgroundColor: theme.mode === "light" ? "rgba(0, 0, 0, 0.3)" : "rgba(255, 255, 255, 0.3)",
  },
  fileSize: {
    fontSize: "0.75rem",
    color: theme.mode === "light" ? "rgba(0, 0, 0, 0.54)" : "rgba(255, 255, 255, 0.6)",
  },
  quotedFileSize: {
    fontSize: "0.7rem",
    color: theme.mode === "light" ? "rgba(0, 0, 0, 0.54)" : "rgba(255, 255, 255, 0.6)",
  },
  downloadButton: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    backgroundColor: theme.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.06)",
    color: theme.palette.primary.main,
    padding: 6,
    borderRadius: 6,
    "&:hover": {
      backgroundColor: theme.mode === "light" ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.1)",
    },
  },
  downloadIcon: {
    fontSize: "1.1rem",
  },
  loadingIndicator: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
  },
  pdfIcon: {
    color: "#f44336",
  },
  wordIcon: {
    color: "#2196f3",
  },
  excelIcon: {
    color: "#4caf50",
  },
  powerPointIcon: {
    color: "#ff9800",
  },
  imageIcon: {
    color: "#9c27b0",
  },
  audioIcon: {
    color: "#3f51b5",
  },
  videoIcon: {
    color: "#e91e63",
  },
  zipIcon: {
    color: "#ffc107",
  },
  codeIcon: {
    color: "#607d8b",
  },
  unknownIcon: {
    color: "#9e9e9e",
  },
  deletedOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(0, 0, 0, 0.16)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  bodyText: {
    padding: "0px 16px 8px 16px",
    fontSize: "0.93rem",
    lineHeight: "1.4",
    color: theme.mode === "light" ? "#303030" : "#ffffff",
    wordBreak: "break-word",
    whiteSpace: "pre-wrap",
  },
}));

const FilePreview = ({ filename, url, onDownload, onMenuClick, isQuoted = false, isDeleted = false, bodyText = null, fromMe = false }) => {
  const classes = useStyles();
  const [fileSize, setFileSize] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchFileSize = async () => {
      try {
        const response = await fetch(url, { method: 'HEAD' });
        const contentLength = response.headers.get('Content-Length');
        if (contentLength) {
          const bytes = parseInt(contentLength, 10);
          setFileSize(getFormattedFileSize(bytes));
        }
      } catch (error) {
        console.error("Erro ao buscar tamanho do arquivo:", error);
      }
    };

    if (!isQuoted && !isDeleted) {
      fetchFileSize();
    }
  }, [url, isQuoted, isDeleted]);

  const getFormattedFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileExtension = () => {
    return filename.split(".").pop().toLowerCase();
  };

  const getShortFileName = () => {
    const maxLength = isQuoted ? 20 : 28;
    const extension = getFileExtension();
    const nameWithoutExtension = filename.slice(0, filename.lastIndexOf("."));

    if (nameWithoutExtension.length <= maxLength) {
      return filename;
    }

    return `${nameWithoutExtension.slice(0, maxLength)}...${extension ? "." + extension : ""
      }`;
  };

  const getFileIcon = () => {
    const extension = getFileExtension();

    switch (extension) {
      // Documentos
      case "pdf":
        return <PictureAsPdf className={classes.pdfIcon} fontSize={isQuoted ? "small" : "medium"} />;
      case "doc":
      case "docx":
      case "rtf":
      case "odt":
        return <Description className={classes.wordIcon} fontSize={isQuoted ? "small" : "medium"} />;
      case "xls":
      case "xlsx":
      case "csv":
        return <TableChart className={classes.excelIcon} fontSize={isQuoted ? "small" : "medium"} />;
      case "ppt":
      case "pptx":
        return (
          <InsertDriveFile
            className={classes.powerPointIcon}
            fontSize={isQuoted ? "small" : "medium"}
          />
        );

      // Imagens
      case "jpg":
      case "jpeg":
      case "png":
      case "gif":
      case "bmp":
      case "svg":
      case "webp":
        return <Image className={classes.imageIcon} fontSize={isQuoted ? "small" : "medium"} />;

      // Áudio
      case "mp3":
      case "wav":
      case "ogg":
      case "m4a":
        return <MusicNote className={classes.audioIcon} fontSize={isQuoted ? "small" : "medium"} />;

      // Vídeo
      case "mp4":
      case "avi":
      case "mov":
      case "wmv":
      case "mkv":
      case "webm":
        return <VideoLibrary className={classes.videoIcon} fontSize={isQuoted ? "small" : "medium"} />;

      // Compressão
      case "zip":
      case "rar":
      case "7z":
      case "x-7z-compressed":
      case "tar":
      case "gz":
        return <Archive className={classes.zipIcon} fontSize={isQuoted ? "small" : "medium"} />;

      // Código
      case "html":
      case "css":
      case "js":
      case "json":
      case "xml":
      case "php":
      case "py":
      case "java":
      case "c":
      case "cpp":
        return <Code className={classes.codeIcon} fontSize={isQuoted ? "small" : "medium"} />;

      // Padrão
      default:
        return (
          <ShortTextOutlined className={classes.unknownIcon} fontSize={isQuoted ? "small" : "medium"} />
        );
    }
  };

  const getFileType = () => {
    const extension = getFileExtension();

    const extensionToType = {
      // Documentos
      pdf: "PDF",
      doc: "DOC",
      docx: "DOCX",
      rtf: "RTF",
      odt: "ODT",
      xls: "XLS",
      xlsx: "XLSX",
      csv: "CSV",
      ppt: "PPT",
      pptx: "PPTX",
      txt: "TXT",

      // Imagens
      jpg: "JPG",
      jpeg: "JPEG",
      png: "PNG",
      gif: "GIF",
      bmp: "BMP",
      svg: "SVG",
      webp: "WEBP",

      // Áudio
      mp3: "MP3",
      wav: "WAV",
      ogg: "OGG",
      m4a: "M4A",

      // Vídeo
      mp4: "MP4",
      avi: "AVI",
      mov: "MOV",
      wmv: "WMV",
      mkv: "MKV",
      webm: "WEBM",

      // Compressão
      zip: "ZIP",
      rar: "RAR",
      "7z": "7Z",
      "x-7z-compressed": "7Z",
      tar: "TAR",
      gz: "GZ",

      // Executáveis
      exe: "EXE",
      apk: "APK",
      dmg: "DMG",

      // Código
      html: "HTML",
      css: "CSS",
      js: "JS",
      json: "JSON",
      xml: "XML",
      php: "PHP",
      py: "PY",
      java: "JAVA",
      c: "C",
      cpp: "CPP",

      // Banco de dados
      sql: "SQL",
    };

    return extensionToType[extension] || extension.toUpperCase();
  };

  const handleDownload = () => {
    setLoading(true);
    onDownload();
    setTimeout(() => {
      setLoading(false);
    }, 2000);
  };

  if (isQuoted) {
    return (
      <div className={classes.quotedFileCard}>
        <div className={classes.quotedFileIconContainer}>{getFileIcon()}</div>

        <div className={classes.quotedFileInfo}>
          <Typography
            className={classes.quotedFileName}
            variant="subtitle2"
            component="h3"
            style={{
              color: isDeleted ? "rgba(0, 0, 0, 0.5)" : undefined,
              textDecoration: isDeleted ? "line-through" : undefined,
            }}
          >
            {getShortFileName()}
          </Typography>

          <div className={classes.quotedFileMetadata}>
            <Typography
              className={classes.quotedFileType}
              variant="body2"
              component="span"
              style={{ color: isDeleted ? "rgba(0, 0, 0, 0.5)" : undefined }}
            >
              {isDeleted ? "Mídia excluída" : getFileType()}
            </Typography>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={classes.fileCard}
      onMouseOver={() => {
        if (!isDeleted) {
          const menuButton = document.getElementById(`file-options-${filename.replace(/[^a-zA-Z0-9]/g, '')}`);
          if (menuButton) menuButton.style.display = "flex";
        }
      }}
      onMouseLeave={() => {
        const menuButton = document.getElementById(`file-options-${filename.replace(/[^a-zA-Z0-9]/g, '')}`);
        if (menuButton) menuButton.style.display = "none";
      }}
      style={{
        opacity: isDeleted ? 0.7 : 1,
        position: "relative"
      }}
    >

      <div className={classes.fileContent}>
        <div className={classes.fileIconContainer}>{getFileIcon()}</div>

        <div className={classes.fileInfo}>
          <Tooltip title={filename} placement="top">
            <Typography
              className={classes.fileName}
              variant="subtitle1"
              component="h3"
              style={{
                color: isDeleted ? "rgba(0, 0, 0, 0.5)" : undefined,
                textDecoration: isDeleted ? "line-through" : undefined,
              }}
            >
              {getShortFileName()}
            </Typography>
          </Tooltip>

          <div className={classes.fileMetadata}>
            <Typography
              className={classes.fileType}
              variant="body2"
              component="span"
              style={{ color: isDeleted ? "rgba(0, 0, 0, 0.5)" : undefined }}
            >
              {isDeleted ? "Mídia excluída" : getFileType()}
            </Typography>

            {fileSize && !isDeleted && (
              <>
                <span className={classes.fileSizeDot}></span>
                <Typography
                  className={classes.fileSize}
                  variant="body2"
                  component="span"
                >
                  {fileSize}
                </Typography>
              </>
            )}
          </div>
        </div>

        {isDeleted ? (
          <div></div>
        ) : loading ? (
          <CircularProgress size={20} className={classes.loadingIndicator} />
        ) : (
          <Tooltip title="Download">
            <IconButton
              className={classes.downloadButton}
              onClick={handleDownload}
              size="small"
              disabled={isDeleted}
            >
              <GetApp className={classes.downloadIcon} />
            </IconButton>
          </Tooltip>
        )}
      </div>

      {isDeleted && <div className={classes.deletedOverlay}></div>}

      {bodyText && !isQuoted && (
        <Typography className={classes.bodyText} variant="body2">
          {bodyText}
        </Typography>
      )}
    </div>
  );
};

export default FilePreview;
