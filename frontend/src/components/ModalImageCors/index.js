import React, { useState, useEffect, useRef } from "react";
import { makeStyles } from "@material-ui/core/styles";
import Dialog from "@material-ui/core/Dialog";
import IconButton from "@material-ui/core/IconButton";
import Tooltip from "@material-ui/core/Tooltip";
import Avatar from "@material-ui/core/Avatar";
import {
  Close,
  GetApp,
  ZoomIn,
  ZoomOut,
  RotateLeft,
  RotateRight,
  Person,
  Reply,
  Forward,
  Delete,
} from "@material-ui/icons";
import { getBackendUrl } from "../../config";
import { downloadResource } from "../../utils";

const useStyles = makeStyles((theme) => ({
  dialogRoot: {
    zIndex: 10000,
  },
  dialogPaper: {
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    boxShadow: "none",
    maxWidth: "100vw",
    maxHeight: "100vh",
    margin: 0,
    borderRadius: 0,
    display: "flex",
    flexDirection: "column",
  },
  imageContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    width: "100vw",
    height: "calc(100vh - 100px)",
    position: "relative",
    overflow: "hidden",
    flex: 1,
  },
  image: {
    maxWidth: "90%",
    maxHeight: "85%",
    objectFit: "contain",
    transition: "transform 0.3s ease",
    cursor: "pointer",
    userSelect: "none",
    touchAction: "none",
  },
  imageZoomed: {
    cursor: "grab",
    transition: "none",
  },
  imageDragging: {
    cursor: "grabbing",
  },
  controls: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    color: "white",
    zIndex: 10001,
    padding: 8,
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.7)",
    },
  },
  thumbnail: {
    objectFit: "cover",
    width: 350,
    maxHeight: 600,
    cursor: "pointer",
    borderRadius: 8,
  },
  avatar: {
    cursor: "pointer",
  },
  actionBar: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "10px 0",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    marginTop: "auto",
    zIndex: 1000,
  },
  actionButton: {
    color: "white",
    margin: "0 8px",
    padding: 8,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    borderRadius: "50%",
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.5)",
    },
  },
  actionButtonIcon: {
    fontSize: 20,
  },
  replyIcon: {
    color: theme.palette.success.main,
  },
  deleteIcon: {
    color: theme.palette.error.main,
  },
  forwardIcon: {
    transform: "scaleY(-1) rotate(180deg)",
  },
}));

const ModalImageCors = ({
  imageUrl,
  avatarClassName,
  onDelete,
  onReply,
  onForward,
  isWhatsAppMessage,
}) => {
  const classes = useStyles();
  const [open, setOpen] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [blobUrl, setBlobUrl] = useState("");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [error, setError] = useState(false);
  const containerRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    if (!imageUrl) {
      setError(true);
      setFetching(false);
      return;
    }

    const isMountedRef = { current: true };
    let currentBlobUrl = null;

    const fetchImage = async () => {
      try {
        // Usar fetch nativo SEM credentials — arquivos estáticos não precisam de cookies
        // Isso evita o conflito CORS: wildcard '*' não é permitido com credentials: include
        const fullUrl = imageUrl.startsWith("http")
          ? imageUrl
          : `${getBackendUrl()}${imageUrl}`;

        const response = await fetch(fullUrl, {
          credentials: "omit",
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        if (!isMountedRef.current) return;

        const blob = await response.blob();
        if (blob.size === 0) {
          throw new Error("Blob vazio recebido");
        }

        const url = window.URL.createObjectURL(blob);
        currentBlobUrl = url;
        setBlobUrl(url);
        setError(false);
      } catch (err) {
        console.error("Erro ao carregar imagem:", err);
        if (isMountedRef.current) {
          // Fallback: usar a URL direta da imagem
          setBlobUrl(imageUrl);
          setError(false);
        }
      } finally {
        if (isMountedRef.current) {
          setFetching(false);
        }
      }
    };

    fetchImage();

    return () => {
      isMountedRef.current = false;
      if (currentBlobUrl) {
        window.URL.revokeObjectURL(currentBlobUrl);
      }
    };
  }, [imageUrl]);

  useEffect(() => {
    if (zoom === 1) {
      setPosition({ x: 0, y: 0 });
    }
  }, [zoom]);

  const handleOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setZoom(1);
    setRotation(0);
    setIsZoomed(false);
    setPosition({ x: 0, y: 0 });
  };

  const handleZoomIn = (e) => {
    e.stopPropagation();
    setZoom((prev) => Math.min(prev + 0.25, 3));
    if (zoom >= 1.5) setIsZoomed(true);
  };

  const handleZoomOut = (e) => {
    e.stopPropagation();
    setZoom((prev) => Math.max(prev - 0.25, 0.5));
    if (zoom <= 1.25) {
      setIsZoomed(false);
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleRotateLeft = (e) => {
    e.stopPropagation();
    setRotation((prev) => (prev - 90) % 360);
  };

  const handleRotateRight = (e) => {
    e.stopPropagation();
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    downloadResource(imageUrl);
  };

  const handleReply = (e) => {
    e.stopPropagation();
    if (onReply) {
      onReply();
    } else {
      handleClose();
    }
  };

  const handleForward = (e) => {
    e.stopPropagation();
    if (onForward) {
      onForward();
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete();
    }
  };

  const handleDoubleClick = (e) => {
    e.stopPropagation();

    if (isZoomed) {
      setZoom(1);
      setIsZoomed(false);
      setPosition({ x: 0, y: 0 });
    } else {
      setZoom(2);
      setIsZoomed(true);
    }
  };

  const handleContainerClick = (e) => {
    if (e.target === containerRef.current) {
      handleClose();
    }
  };

  const handleMouseDown = (e) => {
    if (zoom > 1) {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging && zoom > 1) {
      e.preventDefault();
      e.stopPropagation();

      const imgElement = imageRef.current;
      if (!imgElement) return;

      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;

      const boundaryX =
        (imgElement.offsetWidth * zoom - imgElement.offsetWidth) / 2;
      const boundaryY =
        (imgElement.offsetHeight * zoom - imgElement.offsetHeight) / 2;

      const limitedX = Math.min(Math.max(newX, -boundaryX), boundaryX);
      const limitedY = Math.min(Math.max(newY, -boundaryY), boundaryY);

      setPosition({ x: limitedX, y: limitedY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const imageClasses = `${classes.image} ${
    isZoomed ? classes.imageZoomed : ""
  } ${isDragging ? classes.imageDragging : ""}`;

  if (error || !imageUrl) {
    return (
      <Avatar className={avatarClassName || classes.avatar}>
        <Person fontSize={avatarClassName ? "large" : "medium"} />
      </Avatar>
    );
  }

  return (
    <>
      {avatarClassName ? (
        <Avatar
          src={fetching ? null : blobUrl}
          className={avatarClassName}
          onClick={handleOpen}
        >
          <Person fontSize="large" />
        </Avatar>
      ) : (
        <img
          src={fetching ? imageUrl : blobUrl}
          alt="Preview"
          className={classes.thumbnail}
          onClick={handleOpen}
        />
      )}

      <Dialog
        open={open}
        onClose={handleClose}
        classes={{
          root: classes.dialogRoot,
          paper: classes.dialogPaper,
        }}
        maxWidth={false}
        fullScreen
      >
        <div
          className={classes.imageContainer}
          ref={containerRef}
          onClick={handleContainerClick}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        >
          <img
            ref={imageRef}
            src={fetching ? imageUrl : blobUrl}
            alt="Imagem ampliada"
            className={imageClasses}
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
            }}
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={handleDoubleClick}
            onMouseDown={handleMouseDown}
            draggable={false}
          />

          <IconButton
            className={classes.controls}
            onClick={handleClose}
            aria-label="Fechar"
          >
            <Close />
          </IconButton>
        </div>

        <div className={classes.actionBar}>
          <Tooltip title="Girar para esquerda">
            <IconButton
              className={classes.actionButton}
              onClick={handleRotateLeft}
            >
              <RotateLeft className={classes.actionButtonIcon} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Girar para direita">
            <IconButton
              className={classes.actionButton}
              onClick={handleRotateRight}
            >
              <RotateRight className={classes.actionButtonIcon} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Aumentar zoom">
            <IconButton className={classes.actionButton} onClick={handleZoomIn}>
              <ZoomIn className={classes.actionButtonIcon} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Diminuir zoom">
            <IconButton
              className={classes.actionButton}
              onClick={handleZoomOut}
            >
              <ZoomOut className={classes.actionButtonIcon} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Baixar">
            <IconButton
              className={classes.actionButton}
              onClick={handleDownload}
            >
              <GetApp className={classes.actionButtonIcon} />
            </IconButton>
          </Tooltip>
          {onReply && (
            <Tooltip title="Responder">
              <IconButton
                className={classes.actionButton}
                onClick={handleReply}
              >
                <Reply
                  className={`${classes.actionButtonIcon} ${classes.replyIcon}`}
                />
              </IconButton>
            </Tooltip>
          )}
          {onForward && (
            <Tooltip title="Encaminhar">
              <IconButton
                className={classes.actionButton}
                onClick={handleForward}
              >
                <Forward
                  className={`${classes.actionButtonIcon} ${classes.forwardIcon}`}
                />
              </IconButton>
            </Tooltip>
          )}
          {onDelete && (
            <Tooltip title="Apagar">
              <IconButton
                className={classes.actionButton}
                onClick={handleDelete}
              >
                <Delete
                  className={`${classes.actionButtonIcon} ${classes.deleteIcon}`}
                />
              </IconButton>
            </Tooltip>
          )}
        </div>
      </Dialog>
    </>
  );
};

export default ModalImageCors;
