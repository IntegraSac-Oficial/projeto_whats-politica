import { useRef, useEffect, useState } from "react";
import { Play, Pause } from "lucide-react";
import { useTheme } from "@material-ui/core/styles";

const LS_NAME = "audioMessageRate";

function AudioModal({ url, isQuoted = false, passive = false, onPlay }) {
  const theme = useTheme();

  const audioRef = useRef(null);
  const [audioRate, setAudioRate] = useState(
    parseFloat(localStorage.getItem(LS_NAME) || "1")
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.playbackRate = audioRate;
      localStorage.setItem(LS_NAME, audioRate);
    }
  }, [audioRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleLoadedData = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleCanPlay = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleDurationFallback = () => {
      if (!audio.duration || !isFinite(audio.duration)) {
        const onSeeked = () => {
          if (audio.currentTime && isFinite(audio.currentTime)) {
            setDuration(audio.currentTime);
          }
          audio.currentTime = 0;
          audio.removeEventListener("seeked", onSeeked);
        };
        audio.addEventListener("seeked", onSeeked);
        try {
          audio.currentTime = 24 * 60 * 60;
        } catch (_) {}
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setShowControls(true);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      setShowControls(false);
    };

    const isRecentlySent = /\d{13}\.(mp3|ogg|m4a)/.test(url);

    const setupAudio = () => {
      audio.addEventListener("timeupdate", updateTime);
      audio.addEventListener("loadedmetadata", updateDuration);
      audio.addEventListener("loadeddata", handleLoadedData);
      audio.addEventListener("canplay", handleCanPlay);
      audio.addEventListener("play", handlePlay);
      audio.addEventListener("pause", handlePause);
      audio.addEventListener("ended", handleEnded);

      if (audio.readyState >= 1) {
        updateDuration();
        handleDurationFallback();
      }
    };

    if (isRecentlySent) {
      setTimeout(() => {
        setupAudio();
        audio.load();
        setTimeout(() => handleDurationFallback(), 300);
      }, 500);
    } else {
      setupAudio();
      setTimeout(() => handleDurationFallback(), 300);
    }

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("loadeddata", handleLoadedData);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [url]);

  const togglePlayPause = () => {
    if (passive && onPlay) {
      onPlay();
      return;
    }
    const audio = audioRef.current;
    if (isPlaying) audio.pause();
    else audio.play();
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = Math.min(
      Math.max((e.clientX - rect.left) / rect.width, 0),
      1
    );
    if (passive && onPlay) {
      onPlay();
      return;
    }
    const audio = audioRef.current;
    if (audio && duration > 0) {
      audio.currentTime = percent * duration;
    }
  };

  const toogleRate = () => {
    let newRate = null;

    switch (audioRate) {
      case 0.5:
        newRate = 1;
        break;
      case 1:
        newRate = 1.5;
        break;
      case 1.5:
        newRate = 2;
        break;
      case 2:
        newRate = 0.5;
        break;
      default:
        newRate = 1;
        break;
    }

    setAudioRate(newRate);
  };

  const formatTime = (time) => {
    if (!time || !isFinite(time) || isNaN(time)) {
      return "0:00";
    }
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const containerStyle = {
    width: isQuoted ? "100%" : window.innerWidth <= 480 ? "250px" : "290px",
    maxWidth: "100%",
    boxSizing: "border-box",
    backgroundColor: "transparent",
    borderRadius: isQuoted ? "8px" : "12px",
    padding: isQuoted ? "4px" : "0px",
    overflow: isQuoted ? "hidden" : "visible",
  };

  const buttonStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: isQuoted ? "24px" : "32px",
    height: isQuoted ? "24px" : "32px",
    backgroundColor: theme.palette.primary.main,
    color: "white",
    borderRadius: "50%",
    border: "none",
    cursor: "pointer",
    flexShrink: 0,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  };

  const progressBarStyle = {
    flex: 1,
    height: isQuoted ? "3px" : "4px",
    backgroundColor: theme.palette.action.disabled,
    borderRadius: "2px",
    cursor: "pointer",
    position: "relative",
    overflow: "hidden",
    minWidth: isQuoted ? "82px" : undefined,
  };

  const progressFillStyle = {
    height: "100%",
    backgroundColor: theme.palette.primary.main,
    borderRadius: "2px",
    transition: "all 0.1s ease",
    width: duration > 0 ? `${(currentTime / duration) * 100}%` : "0%",
  };

  const timeStyle = {
    fontSize: isQuoted ? "10px" : "12px",
    color: theme.palette.text.secondary,
    fontFamily: "monospace",
    minWidth: isQuoted ? "20px" : "32px",
    textAlign: "center",
  };

  const rateButtonStyle = {
    padding: isQuoted ? "2px 0" : "4px 0",
    fontSize: isQuoted ? "10px" : "12px",
    fontWeight: "medium",
    color: theme.palette.primary.main,
    backgroundColor: theme.palette.action.hover,
    border: `1px solid ${theme.palette.primary.main}`,
    borderRadius: "4px",
    cursor: "pointer",
    width: isQuoted ? "36px" : "44px",
    minWidth: isQuoted ? "36px" : "44px",
    textAlign: "center",
    lineHeight: 1.2,
    flexShrink: 0,
    "&:hover": {
      backgroundColor: theme.palette.action.selected,
    },
  };

  return (
    <div style={containerStyle}>
      <audio ref={audioRef} preload="metadata">
        <source src={url} type="audio/ogg" />
        <source src={url} type="audio/webm" />
        <source src={url} type="audio/mpeg" />
        <source src={url} type="audio/wav" />
      </audio>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: isQuoted ? "6px" : "8px",
        }}
      >
        <button onClick={togglePlayPause} style={buttonStyle}>
          {isPlaying ? (
            <Pause size={isQuoted ? 12 : 14} fill="currentColor" />
          ) : (
            <Play
              size={isQuoted ? 12 : 14}
              fill="currentColor"
              style={{ marginLeft: "1px" }}
            />
          )}
        </button>

        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: isQuoted ? "4px" : "6px",
          }}
        >
          <span style={timeStyle}>{formatTime(currentTime)}</span>

          <div style={progressBarStyle} onClick={handleSeek}>
            <div style={progressFillStyle} />
          </div>

          {(showControls || duration > 0) && !passive && (
            <button
              onClick={toogleRate}
              style={rateButtonStyle}
              title="Velocidade"
            >
              {audioRate}x
            </button>
          )}

          <span style={timeStyle}>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
}
export default AudioModal;
