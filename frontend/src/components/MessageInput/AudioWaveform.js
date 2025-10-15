import React, { useState, useEffect, useRef, useCallback } from "react";
import { makeStyles } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  waveformContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    height: 32,
    position: "relative",
    overflow: "hidden",
    margin: theme.spacing(0, 1),
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 16,
    padding: theme.spacing(0, 2),
  },
  wave: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    height: "100%",
    width: "100%",
    justifyContent: "center",
  },
  waveLine: {
    flex: "none",
    width: 3,
    borderRadius: 4,
    backgroundColor: theme.palette.primary.main,
    opacity: 0.7,
    transition: "height 0.2s ease",
    animation: "$appear 0.5s ease",
  },
  dot: {
    flex: "none",
    width: 3,
    height: 3,
    borderRadius: "50%",
    backgroundColor: theme.palette.primary.main,
    opacity: 0.7,
  },
  "@keyframes appear": {
    "0%": {
      transform: "scaleY(0)",
    },
    "100%": {
      transform: "scaleY(1)",
    },
  },
  "@keyframes pulse": {
    "0%": {
      opacity: 0.4,
    },
    "50%": {
      opacity: 0.8,
    },
    "100%": {
      opacity: 0.4,
    },
  },
}));

const AudioWaveform = ({ isRecording = true, stream = null }) => {
  const classes = useStyles();
  const [barsCount, setBarsCount] = useState(window.innerWidth < 768 ? 20 : 40);
  const [levels, setLevels] = useState(Array(barsCount).fill(0.3));
  const [soundDetected, setSoundDetected] = useState(false);
  const [showWaveform, setShowWaveform] = useState(false);
  const baselineRef = useRef(Array(barsCount).fill(0.3));
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceRef = useRef(null);
  const animationRef = useRef(null);
  const silenceCounterRef = useRef(0);
  const isInitializedRef = useRef(false);
  const isMountedRef = useRef(true);

  const SOUND_THRESHOLD = 0.03;
  const DAMPING_FACTOR = 0.8;
  const SILENCE_THRESHOLD = 20;

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      cleanupAudioResources();
    };
  }, []);

  useEffect(() => {
    setLevels(Array(barsCount).fill(0.3));
    baselineRef.current = Array(barsCount).fill(0.3);
  }, [barsCount]);

  useEffect(() => {
    let timeoutId = null;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        if (isMountedRef.current) {
          setBarsCount(window.innerWidth < 768 ? 20 : 40);
        }
      }, 300);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timeoutId);
    };
  }, []);

  const cleanupAudioResources = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch (error) {
        console.warn("Erro ao desconectar fonte de áudio:", error);
      }
      sourceRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try {
        audioContextRef.current.close();
      } catch (error) {
        console.warn("Erro ao fechar AudioContext:", error);
      }
      audioContextRef.current = null;
    }

    if (isMountedRef.current) {
      setShowWaveform(false);
      setSoundDetected(false);
    }

    silenceCounterRef.current = 0;
    isInitializedRef.current = false;
  }, []);

  useEffect(() => {
    if (!isRecording) {
      cleanupAudioResources();
    } else if (stream && !isInitializedRef.current) {
      setupAudioAnalyser();
    }

    return () => {
      cleanupAudioResources();
    };
  }, [isRecording, stream, cleanupAudioResources]);

  const getTaperingFactor = useCallback((index, totalBars) => {
    const center = Math.floor(totalBars / 2);
    const distanceFromCenter = Math.abs(index - center) / center;
    return Math.pow(1 - distanceFromCenter, 1.7);
  }, []);

  const animateWaveform = useCallback(() => {
    if (!analyserRef.current || !dataArrayRef.current || !isRecording || !isMountedRef.current) return;

    try {
      analyserRef.current.getByteFrequencyData(dataArrayRef.current);

      let sum = 0;
      const rawData = [];

      for (let i = 0; i < dataArrayRef.current.length; i++) {
        const value = dataArrayRef.current[i] / 255;
        sum += value;
        rawData.push(value);
      }

      const averageVolume = sum / rawData.length;

      const isSound = averageVolume > SOUND_THRESHOLD;

      if (isMountedRef.current) {
        setSoundDetected(isSound);

        setShowWaveform(true);
      }

      if (isSound) {
        silenceCounterRef.current = 0;

        if (isMountedRef.current) {
          setShowWaveform(true);
        } else {
          return;
        }

        const batchSize = Math.max(1, Math.floor(rawData.length / barsCount));
        const processedData = [];

        for (let i = 0; i < barsCount; i++) {
          const startIdx = i * batchSize;
          const endIdx = Math.min((i + 1) * batchSize, rawData.length);

          if (startIdx < rawData.length) {
            let batchSum = 0;
            for (let j = startIdx; j < endIdx; j++) {
              batchSum += rawData[j] || 0;
            }
            const average = batchSum / (endIdx - startIdx);
            processedData.push(average * 1.5);
          } else {
            processedData.push(0.3);
          }
        }

        const taperedLevels = processedData.map((level, index) => {
          const taperingFactor = getTaperingFactor(index, processedData.length);
          const rawLevel = Math.max(0.2, Math.min(0.95, level)) * taperingFactor;

          const currentLevel = levels[index] || baselineRef.current[index];
          return currentLevel * (1 - DAMPING_FACTOR) + rawLevel * DAMPING_FACTOR;
        });

        if (isMountedRef.current) {
          setLevels(taperedLevels);
        } else {
          return;
        }
      } else {
        silenceCounterRef.current += 1;

        if (isMountedRef.current) {
          if (silenceCounterRef.current > SILENCE_THRESHOLD) {
            setLevels((prevLevels) =>
              prevLevels.map((level) => Math.max(0.2, level * 0.9))
            );
          } else {
            setLevels((prevLevels) =>
              prevLevels.map((level) => Math.max(0.25, level * 0.95))
            );
          }
        }
      }
    } catch (error) {
      console.warn("Erro na animação do visualizador:", error);
    }

    if (isRecording && isMountedRef.current) {
      animationRef.current = requestAnimationFrame(animateWaveform);
    }
  }, [
    barsCount,
    levels,
    DAMPING_FACTOR,
    SILENCE_THRESHOLD,
    SOUND_THRESHOLD,
    isRecording,
    getTaperingFactor
  ]);

  const setupAudioAnalyser = useCallback(async () => {
    if (!isRecording || !stream || isInitializedRef.current || !isMountedRef.current) return;

    cleanupAudioResources();

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) {
        console.warn("AudioContext não é suportado neste navegador");
        return;
      }

      audioContextRef.current = new AudioContext();

      if (!isMountedRef.current) {
        cleanupAudioResources();
        return;
      }

      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.5;

      sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      sourceRef.current.connect(analyserRef.current);

      const bufferLength = analyserRef.current.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength);

      isInitializedRef.current = true;

      if (isMountedRef.current) {
        setShowWaveform(true);
        animateWaveform();
      }
    } catch (err) {
      console.error("Erro ao configurar visualizador de áudio:", err);
    }
  }, [animateWaveform, isRecording, stream, cleanupAudioResources]);

  useEffect(() => {
    if (isRecording && stream && !isInitializedRef.current) {
      setupAudioAnalyser();
    }
  }, [isRecording, stream, setupAudioAnalyser]);

  const renderDots = () => (
    <div className={classes.wave}>
      {Array(barsCount)
        .fill(0)
        .map((_, index) => (
          <div
            key={index}
            className={classes.dot}
            style={{
              animation: `${classes.pulse} 1.5s ease-in-out infinite ${index * 0.1
                }s`,
            }}
          />
        ))}
    </div>
  );

  const renderWaveform = () => (
    <div className={classes.wave}>
      {levels.map((level, index) => (
        <div
          key={index}
          className={classes.waveLine}
          style={{
            height: `${Math.max(15, level * 100)}%`,
            opacity: level * 0.8 + 0.2,
            transition: soundDetected ? "height 0.1s ease" : "height 0.2s ease",
          }}
        />
      ))}
    </div>
  );

  return (
    <div className={classes.waveformContainer}>
      {showWaveform ? renderWaveform() : renderDots()}
    </div>
  );
};

export default AudioWaveform;
