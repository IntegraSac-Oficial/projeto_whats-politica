import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { PlayArrow } from "@material-ui/icons";
import Typography from "@material-ui/core/Typography";
import CircularProgress from "@material-ui/core/CircularProgress";
import Dialog from "@material-ui/core/Dialog";
import IconButton from "@material-ui/core/IconButton";
import { Close } from "@material-ui/icons";
import useMediaQuery from "@material-ui/core/useMediaQuery";

const useStyles = makeStyles((theme) => ({
  previewContainer: {
    width: "100%",
    maxWidth: "320px",
    display: "flex",
    flexDirection: "column",
    borderRadius: "8px",
    overflow: "hidden",
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.mode === "light"
      ? "0 1px 1px rgba(0, 0, 0, 0.1)"
      : "0 1px 1px rgba(255, 255, 255, 0.05)",
  },
  thumbnailContainer: {
    position: "relative",
    width: "100%",
    height: "0",
    paddingBottom: "56.25%", // Proporção 16:9
    overflow: "hidden",
    backgroundColor: theme.palette.background.default,
  },
  thumbnail: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  playButton: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    color: "white",
    padding: props => props.isMobile ? "4px" : "8px",
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.7)",
    },
    "& svg": {
      fontSize: props => props.isMobile ? "24px" : "30px",
    }
  },
  infoContainer: {
    padding: "6px 8px",
    borderTop: `1px solid ${theme.palette.divider}`,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  title: {
    fontSize: "0.8rem",
    fontWeight: 500,
    lineHeight: 1.2,
    maxHeight: "2.4em",
    overflow: "hidden",
    textOverflow: "ellipsis",
    display: "-webkit-box",
    "-webkit-line-clamp": 2,
    "-webkit-box-orient": "vertical",
    color: theme.palette.text.primary,
    marginBottom: "2px",
  },
  link: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  dialogContent: {
    width: "100vw",
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  iframe: {
    width: "90%",
    height: props => props.isMobile ? "40%" : "50%",
    maxWidth: "800px",
    maxHeight: "450px",
    border: "none",
  },
  closeButton: {
    position: "absolute",
    top: "20px",
    right: "20px",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    color: "white",
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.7)",
    },
  },
  loading: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "183px",
    backgroundColor: theme.palette.background.default,
  },
}));

const YouTubePreview = ({ videoUrl }) => {
  const isMobile = useMediaQuery('(max-width:600px)');
  const isExtraSmall = useMediaQuery('(max-width:360px)');
  const classes = useStyles({ isMobile });
  const [videoInfo, setVideoInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const getYouTubeVideoId = (url) => {
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
      const match = url.match(regExp);
      return match && match[2].length === 11 ? match[2] : null;
    };

    const fetchVideoInfo = async () => {
      try {
        setLoading(true);
        const videoId = getYouTubeVideoId(videoUrl);

        if (!videoId) {
          setError(true);
          setLoading(false);
          return;
        }

        const urlWithoutProtocol = videoUrl.replace(/^https?:\/\//, '');

        try {
          const response = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(videoUrl)}`);
          const data = await response.json();

          const title = data.title || "Vídeo do YouTube";

          setVideoInfo({
            id: videoId,
            title: title,
            thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            link: urlWithoutProtocol,
          });
        } catch (err) {
          console.error("Erro ao buscar título do vídeo:", err);
          setVideoInfo({
            id: videoId,
            title: "Vídeo do YouTube",
            thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            link: urlWithoutProtocol,
          });
        }

        setLoading(false);
      } catch (err) {
        console.error("Erro ao buscar informações do vídeo:", err);
        setError(true);
        setLoading(false);
      }
    };

    fetchVideoInfo();
  }, [videoUrl]);

  const handleOpenVideo = () => {
    setOpen(true);
  };

  const handleCloseVideo = () => {
    setOpen(false);
  };

  if (loading) {
    return (
      <div className={classes.previewContainer} style={{ width: '100%', maxWidth: '320px' }}>
        <div className={classes.loading}>
          <CircularProgress size={isMobile ? 20 : 24} />
        </div>
      </div>
    );
  }

  if (error || !videoInfo) {
    return null;
  }

  return (
    <>
      <div 
        className={classes.previewContainer} 
        style={{ 
          width: '100%', 
          maxWidth: isExtraSmall ? '100%' : '320px',
          minWidth: isExtraSmall ? 'auto' : '280px'
        }}
      >
        <div className={classes.thumbnailContainer} onClick={handleOpenVideo}>
          <img
            src={videoInfo.thumbnail}
            alt="Thumbnail do YouTube"
            className={classes.thumbnail}
          />
          <IconButton
            className={classes.playButton}
            size={isMobile ? "small" : "medium"}
          >
            <PlayArrow />
          </IconButton>
        </div>
        <div className={classes.infoContainer}>
          <Typography className={classes.title} variant="body2">
            {videoInfo.title}
          </Typography>
          <a
            href={`https://${videoInfo.link}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <Typography className={classes.link} variant="caption">
              {videoInfo.link}
            </Typography>
          </a>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={handleCloseVideo}
        fullScreen
        PaperProps={{
          style: { backgroundColor: "transparent", boxShadow: "none" }
        }}
      >
        <div className={classes.dialogContent} onClick={handleCloseVideo}>
          <IconButton
            className={classes.closeButton}
            onClick={handleCloseVideo}
            size={isMobile ? "small" : "medium"}
          >
            <Close />
          </IconButton>
          <iframe
            className={classes.iframe}
            src={`https://www.youtube.com/embed/${videoInfo.id}?autoplay=1&rel=0`}
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      </Dialog>
    </>
  );
};

export default YouTubePreview; 