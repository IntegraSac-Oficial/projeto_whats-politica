import React, { useState, useEffect, useRef } from "react";
import { makeStyles } from "@material-ui/core/styles";
import Dialog from "@material-ui/core/Dialog";
import IconButton from "@material-ui/core/IconButton";
import CircularProgress from "@material-ui/core/CircularProgress";
import {
  Close,
  GetApp,
  PlayArrow,
  Pause,
  VolumeUp,
  VolumeOff,
  Videocam,
  FullscreenOutlined,
} from "@material-ui/icons";
import { getBackendUrl } from "../../config";

const useStyles = makeStyles((theme) => ({
  dialogRoot: {
    zIndex: 10000,
  },
  dialogPaper: {
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    boxShadow: "none",
    maxWidth: "100vw",
    maxHeight: "100vh",
    margin: 0,
    borderRadius: 0,
  },
  videoContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    width: "100vw",
    height: "100vh",
    position: "relative",
    overflow: "hidden",
  },
  video: {
    maxWidth: "95%",
    maxHeight: "95%",
    objectFit: "contain",
  },
  controls: {
    position: "absolute",
    top: 0,
    right: 0,
    display: "flex",
    gap: 10,
    margin: 10,
    zIndex: 10001,
  },
  controlButton: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    color: "white",
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.7)",
    },
  },
  playButton: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    color: "white",
    padding: 12,
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.7)",
    },
    zIndex: 2,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    borderRadius: 8,
  },
  thumbnailOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },
  playButtonThumbnail: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    color: "white",
    padding: 8,
    borderRadius: "50%",
    "&:hover": {
      backgroundColor: "rgba(0, 0, 0, 0.7)",
      transform: "scale(1.1)",
    },
    transition: "transform 0.2s ease, background-color 0.2s ease",
  },
  videoPreviewContainer: {
    position: "relative",
    width: "100%",
    height: "100%",
    borderRadius: 8,
    overflow: "hidden",
    cursor: "pointer",
    "&:hover $bottomControls": {
      opacity: 1,
    },
  },
  bottomControls: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    display: "flex",
    flexDirection: "column",
    padding: "8px",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    transition: "opacity 0.3s ease",
    opacity: 0,
    zIndex: 10,
  },
  controlsVisible: {
    opacity: 1,
  },
  progressContainer: {
    width: "100%",
    height: "4px",
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: "2px",
    cursor: "pointer",
    marginBottom: "8px",
    position: "relative",
  },
  progressBar: {
    height: "100%",
    backgroundColor: theme.palette.primary.main || "#3f51b5",
    borderRadius: "2px",
    position: "absolute",
    top: 0,
    left: 0,
  },
  controlsRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeText: {
    color: "white",
    fontSize: "12px",
    marginLeft: "8px",
  },
  controlButtons: {
    display: "flex",
    gap: "4px",
  },
  previewControlButton: {
    color: "white",
    padding: "4px",
    "&:hover": {
      backgroundColor: "rgba(255, 255, 255, 0.1)",
    },
  },
  errorContainer: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    color: "#f44336",
    textAlign: "center",
    padding: "20px",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: "8px",
    maxWidth: "80%",
  },
  videoWithText: {
    maxWidth: "330px",
    maxHeight: "330px",
    width: "100%",
    height: "auto",
    objectFit: "cover",
  },
  videoContainerLandscape: {
    maxWidth: "330px",
    width: "100%",
    height: "185px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto",
    position: "relative",
    overflow: "hidden",
    borderRadius: "8px",
  },
  videoContainerPortrait: {
    maxHeight: "330px",
    height: "330px",
    width: "240px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto",
    position: "relative",
    overflow: "hidden",
    borderRadius: "8px",
  },
  previewVideo: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: 8,
  },
  videoClickArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    cursor: "pointer",
    zIndex: 1,
  },
  staticThumbnail: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    backgroundColor: "#000",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "white",
    fontSize: "14px",
    borderRadius: "8px",
    position: "relative",
    overflow: "hidden",
  },
  staticThumbnailOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.3)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  videoIcon: {
    fontSize: "40px",
    color: "white",
    opacity: 0.8,
  },
  fallbackContainer: {
    backgroundColor: "#1a1a1a",
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#ffffff",
    borderRadius: "8px",
    padding: "15px",
    textAlign: "center",
  }
}));

const ModalVideoCors = ({
  videoUrl,
  hasText = false,
  style,
  containerClassName,
  showControls = true
}) => {
  const classes = useStyles();
  const [open, setOpen] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [blobUrl, setBlobUrl] = useState("");
  const [thumbnail, setThumbnail] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState(false);
  const [videoOrientation, setVideoOrientation] = useState("landscape");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [thumbnailLoading, setThumbnailLoading] = useState(true);
  const [useFallbackThumb, setUseFallbackThumb] = useState(false);

  const videoRef = useRef(null);
  const previewVideoRef = useRef(null);
  const progressRef = useRef(null);
  const retryCount = useRef(0);

  const getVideoType = (url) => {
    if (!url) return 'video/mp4';

    const extension = url.split('.').pop().toLowerCase();
    switch (extension) {
      case 'mp4': return 'video/mp4';
      case 'webm': return 'video/webm';
      case 'ogg': return 'video/ogg';
      case 'mov': return 'video/quicktime';
      default: return 'video/mp4';
    }
  };

  useEffect(() => {
    if (!videoUrl) {
      setError(true);
      return;
    }

    const fetchVideo = async () => {
      if (videoUrl.match(/\.(mp4|webm|mov|ogg)(\?.*)?$/i) ||
        videoUrl.startsWith("blob:") ||
        videoUrl.startsWith("data:")) {
        setBlobUrl(videoUrl);
        setFetching(false);
        return;
      }

      try {
        if (retryCount.current > 1) {
          setBlobUrl(videoUrl);
          setFetching(false);
          return;
        }

        const fullUrl = videoUrl.startsWith("http")
          ? videoUrl
          : `${getBackendUrl()}${videoUrl}`;

        const response = await fetch(fullUrl, {
          credentials: "omit",
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.startsWith("video/")) {
          console.warn("O conteúdo pode não ser um vídeo:", contentType);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(
          new Blob([blob], { type: contentType || "video/mp4" })
        );
        setBlobUrl(url);
        setFetching(false);
      } catch (err) {
        console.error("Erro ao buscar vídeo:", err);
        retryCount.current += 1;

        if (retryCount.current > 1) {
          setBlobUrl(videoUrl);
          setFetching(false);
        } else {
          setTimeout(() => fetchVideo(), 1000);
        }
      }
    };

    fetchVideo();

    return () => {
      if (blobUrl && blobUrl !== videoUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [videoUrl, blobUrl]);

  useEffect(() => {
    if (thumbnail || error || fetching) return;

    const attemptToCaptureFrames = async () => {
      setThumbnailLoading(true);

      try {
        const videoSource = blobUrl || videoUrl;
        const tempVideo = document.createElement('video');
        tempVideo.crossOrigin = 'anonymous';
        tempVideo.muted = true;
        tempVideo.src = videoSource;

        const videoType = getVideoType(videoSource);
        if (tempVideo.canPlayType(videoType)) {
          tempVideo.type = videoType;
        }

        const frameCapture = (time) => {
          return new Promise((resolve, reject) => {
            tempVideo.currentTime = time;

            const handleTimeUpdate = () => {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = tempVideo.videoWidth || 320;
                canvas.height = tempVideo.videoHeight || 240;

                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
                  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

                  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                  let hasNonBlackPixel = false;

                  for (let i = 0; i < imageData.data.length; i += 40) {
                    const r = imageData.data[i];
                    const g = imageData.data[i + 1];
                    const b = imageData.data[i + 2];

                    if (r > 20 || g > 20 || b > 20) {
                      hasNonBlackPixel = true;
                      break;
                    }
                  }

                  if (hasNonBlackPixel) {
                    resolve(dataUrl);
                  } else {
                    reject(new Error('Imagem muito escura ou preta'));
                  }
                } else {
                  reject(new Error('Não foi possível obter contexto canvas'));
                }
              } catch (err) {
                reject(err);
              }

              tempVideo.removeEventListener('timeupdate', handleTimeUpdate);
            };

            tempVideo.addEventListener('timeupdate', handleTimeUpdate, { once: true });
            tempVideo.addEventListener('error', () => reject(new Error('Erro ao carregar vídeo')), { once: true });
          });
        };

        tempVideo.addEventListener('loadedmetadata', async () => {
          const isPortrait = (tempVideo.videoHeight || 0) > (tempVideo.videoWidth || 0);
          setVideoOrientation(isPortrait ? "portrait" : "landscape");
          setDuration(tempVideo.duration || 0);

          const timepoints = [
            1,
            tempVideo.duration * 0.25,
            tempVideo.duration * 0.1,
            0.5,
            0.1,
          ];

          for (const time of timepoints) {
            if (!isFinite(time) || isNaN(time)) continue;

            try {
              const thumbnail = await frameCapture(time);
              setThumbnail(thumbnail);
              setThumbnailLoading(false);
              return;
            } catch (err) {
              console.log(`Falha ao capturar frame em ${time}s:`, err);
            }
          }

          setUseFallbackThumb(true);
          setThumbnailLoading(false);
        });

        tempVideo.addEventListener('error', () => {
          console.error('Erro ao carregar vídeo para thumbnail');
          setUseFallbackThumb(true);
          setThumbnailLoading(false);
        });

        tempVideo.load();
      } catch (err) {
        console.error('Erro ao gerar thumbnail:', err);
        setUseFallbackThumb(true);
        setThumbnailLoading(false);
      }
    };

    attemptToCaptureFrames();
  }, [fetching, blobUrl, videoUrl, thumbnail, error]);

  const handleOpen = () => {
    setOpen(true);
    setTimeout(() => {
      if (videoRef.current) {
        try {
          const playPromise = videoRef.current.play();
          if (playPromise !== undefined) {
            playPromise.catch(e => {
              console.error("Falha no autoplay:", e);
            });
          }
          setIsPlaying(true);
        } catch (e) {
          console.error("Erro ao iniciar reprodução:", e);
        }
      }
    }, 300);
  };

  const handleClose = () => {
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch (e) {
        console.error("Erro ao pausar vídeo:", e);
      }
    }
    setOpen(false);
    setIsPlaying(false);
  };

  const handleOutsideClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleDownload = async (e) => {
    e.stopPropagation();
    try {
      const sourceUrl = blobUrl || videoUrl;
      let blob;

      if (blobUrl && blobUrl.startsWith('blob:')) {
        const response = await fetch(blobUrl);
        blob = await response.blob();
      } else {
        const response = await fetch(sourceUrl);
        blob = await response.blob();
      }

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `video_${new Date().getTime()}.mp4`;
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (e) {
      console.error("Erro ao fazer download:", e);
      alert("Não foi possível baixar o vídeo. Por favor, tente novamente.");
    }
  };

  const startPlayback = (e) => {
    e.stopPropagation();
    setShowVideoPlayer(true);

    setTimeout(() => {
      if (previewVideoRef.current) {
        try {
          const playPromise = previewVideoRef.current.play();
          if (playPromise !== undefined) {
            playPromise.catch(err => {
              console.error("Erro ao reproduzir vídeo:", err);
              setError(true);
            });
          }
          setIsPlaying(true);
        } catch (e) {
          console.error("Erro ao iniciar reprodução:", e);
          setError(true);
        }
      }
    }, 100);
  };

  const togglePlay = (e, isPreview = true) => {
    e.stopPropagation();

    const targetVideo = isPreview ? previewVideoRef.current : videoRef.current;
    if (!targetVideo) return;

    try {
      if (isPlaying) {
        targetVideo.pause();
      } else {
        const playPromise = targetVideo.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.error("Erro ao reproduzir vídeo:", err);
            setError(true);
          });
        }
      }
      setIsPlaying(!isPlaying);
    } catch (e) {
      console.error("Erro ao alterar estado de reprodução:", e);
      setError(true);
    }
  };

  const toggleMute = (e, isPreview = true) => {
    e.stopPropagation();

    const targetVideo = isPreview ? previewVideoRef.current : videoRef.current;
    if (!targetVideo) return;

    try {
      targetVideo.muted = !targetVideo.muted;
      setIsMuted(!isMuted);
    } catch (e) {
      console.error("Erro ao alterar mudo:", e);
    }
  };

  const handleTimeUpdate = (isPreview = true) => {
    const targetVideo = isPreview ? previewVideoRef.current : videoRef.current;
    if (targetVideo) {
      setCurrentTime(targetVideo.currentTime);
    }
  };

  const handleDurationChange = (isPreview = true) => {
    const targetVideo = isPreview ? previewVideoRef.current : videoRef.current;
    if (targetVideo) {
      setDuration(targetVideo.duration);
    }
  };

  const handleProgressClick = (e, isPreview = true) => {
    e.stopPropagation();

    const targetVideo = isPreview ? previewVideoRef.current : videoRef.current;
    if (!targetVideo || !progressRef.current) return;

    const rect = progressRef.current.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * duration;

    if (targetVideo && !isNaN(newTime) && isFinite(newTime)) {
      targetVideo.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const formatTime = (time) => {
    if (isNaN(time)) return "0:00";

    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleVideoError = () => {
    console.error("Erro ao carregar vídeo");
    setError(true);
  };

  const handleShowFullScreen = (e) => {
    e.stopPropagation();

    if (previewVideoRef.current) {
      previewVideoRef.current.pause();
    }

    const currentTimeValue = previewVideoRef.current?.currentTime || 0;
    setOpen(true);

    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = currentTimeValue;

        try {
          const playPromise = videoRef.current.play();
          if (playPromise !== undefined) {
            playPromise.catch(e => {
              console.error("Falha no autoplay:", e);
            });
          }
          setIsPlaying(true);
        } catch (e) {
          console.error("Erro ao iniciar reprodução:", e);
        }
      }
    }, 300);
  };

  const handleVideoAreaClick = (e) => {
    e.stopPropagation();
    togglePlay(e);
  };

  const renderFallbackThumbnail = () => (
    <div className={classes.fallbackContainer}>
      <Videocam style={{ fontSize: 48, marginBottom: 12, opacity: 0.8 }} />
      <div>Vídeo disponível</div>
      <div style={{ fontSize: 12, marginTop: 8, opacity: 0.7 }}>Clique para reproduzir</div>
    </div>
  );

  return (
    <>
      <div
        className={containerClassName ? containerClassName(videoOrientation) :
          videoOrientation === "portrait" ? classes.videoContainerPortrait : classes.videoContainerLandscape}
        style={
          typeof style === 'function'
            ? style(videoOrientation)
            : style || {}
        }
      >
        {showControls ? (
          showVideoPlayer ? (
            <div className={classes.videoPreviewContainer}>
              <video
                ref={previewVideoRef}
                className={classes.previewVideo}
                src={blobUrl || videoUrl}
                poster={thumbnail}
                muted={isMuted}
                onTimeUpdate={() => handleTimeUpdate(true)}
                onDurationChange={() => handleDurationChange(true)}
                onEnded={() => setIsPlaying(false)}
                onError={handleVideoError}
                playsInline
              />

              <div
                className={classes.videoClickArea}
                onClick={handleVideoAreaClick}
              />

              <div className={classes.bottomControls} onClick={(e) => e.stopPropagation()}>
                <div
                  ref={progressRef}
                  className={classes.progressContainer}
                  onClick={(e) => handleProgressClick(e, true)}
                >
                  <div
                    className={classes.progressBar}
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  />
                </div>

                <div className={classes.controlsRow}>
                  <div className={classes.controlButtons}>
                    <IconButton
                      className={classes.previewControlButton}
                      onClick={(e) => togglePlay(e, true)}
                      size="small"
                    >
                      {isPlaying ? <Pause fontSize="small" /> : <PlayArrow fontSize="small" />}
                    </IconButton>

                    <IconButton
                      className={classes.previewControlButton}
                      onClick={(e) => toggleMute(e, true)}
                      size="small"
                    >
                      {isMuted ? <VolumeOff fontSize="small" /> : <VolumeUp fontSize="small" />}
                    </IconButton>
                  </div>

                  <span className={classes.timeText}>
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>

                  <IconButton
                    className={classes.previewControlButton}
                    onClick={handleShowFullScreen}
                    size="small"
                  >
                    <FullscreenOutlined fontSize="small" />
                  </IconButton>
                </div>
              </div>

              {!isPlaying && (
                <IconButton
                  className={classes.playButton}
                  onClick={(e) => togglePlay(e, true)}
                  aria-label="Reproduzir vídeo"
                >
                  <PlayArrow style={{ fontSize: 36 }} />
                </IconButton>
              )}
            </div>
          ) : (
            <>
              <div style={{ position: "relative", width: "100%", height: "100%" }}>
                {thumbnailLoading ? (
                  <div className={classes.staticThumbnail}>
                    <CircularProgress size={36} color="inherit" />
                    <div style={{ marginTop: 10 }}>Carregando vídeo...</div>
                  </div>
                ) : thumbnail && !useFallbackThumb ? (
                  <img
                    src={thumbnail}
                    alt="Prévia do vídeo"
                    className={classes.thumbnail}
                    style={{
                      objectFit: "cover",
                      width: "100%",
                      height: "100%",
                      borderRadius: "8px"
                    }}
                  />
                ) : (
                  <div className={classes.staticThumbnail}>
                    <PlayArrow className={classes.videoIcon} />
                  </div>
                )}

                <div className={classes.thumbnailOverlay}>
                  <IconButton
                    className={classes.playButtonThumbnail}
                    onClick={startPlayback}
                  >
                    <PlayArrow style={{ fontSize: 36 }} />
                  </IconButton>
                </div>
              </div>
            </>
          )
        ) : (
          <div className={classes.staticThumbnail}>
            <PlayArrow className={classes.videoIcon} />
            <div className={classes.staticThumbnailOverlay} onClick={handleOpen}>
              <IconButton className={classes.playButtonThumbnail}>
                <PlayArrow />
              </IconButton>
            </div>
          </div>
        )}
      </div>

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
        <div className={classes.videoContainer} onClick={handleOutsideClick}>
          {error ? (
            <div className={classes.errorContainer}>
              <Videocam style={{ fontSize: 48, marginBottom: 16 }} />
              <div>Não foi possível carregar o vídeo</div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                src={blobUrl || videoUrl}
                className={hasText ? classes.videoWithText : classes.video}
                controls={false}
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay(e, false);
                }}
                onTimeUpdate={() => handleTimeUpdate(false)}
                onDurationChange={() => handleDurationChange(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={handleVideoError}
                style={{ objectFit: "contain" }}
                poster={thumbnail}
              />

              {!isPlaying && (
                <IconButton
                  className={classes.playButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay(e, false);
                  }}
                  aria-label="Reproduzir vídeo"
                >
                  <PlayArrow style={{ fontSize: 48 }} />
                </IconButton>
              )}

              <div className={classes.controls}>
                <IconButton
                  className={classes.controlButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMute(e, false);
                  }}
                  aria-label={isMuted ? "Ativar som" : "Desativar som"}
                >
                  {isMuted ? <VolumeOff /> : <VolumeUp />}
                </IconButton>
                <IconButton
                  className={classes.controlButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(e);
                  }}
                  aria-label="Baixar vídeo"
                >
                  <GetApp />
                </IconButton>
                <IconButton
                  className={classes.controlButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClose();
                  }}
                  aria-label="Fechar"
                >
                  <Close />
                </IconButton>
              </div>

              <div className={`${classes.bottomControls} ${classes.controlsVisible}`}
                onClick={(e) => e.stopPropagation()}>
                <div
                  ref={progressRef}
                  className={classes.progressContainer}
                  onClick={(e) => handleProgressClick(e, false)}
                >
                  <div
                    className={classes.progressBar}
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  />
                </div>

                <div className={classes.controlsRow}>
                  <div className={classes.controlButtons}>
                    <IconButton
                      className={classes.previewControlButton}
                      onClick={(e) => togglePlay(e, false)}
                      size="small"
                    >
                      {isPlaying ? <Pause fontSize="small" /> : <PlayArrow fontSize="small" />}
                    </IconButton>
                  </div>

                  <span className={classes.timeText}>
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
};

export default ModalVideoCors; 