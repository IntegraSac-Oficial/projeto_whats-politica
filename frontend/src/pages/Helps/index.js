import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  makeStyles,
  Paper,
  Typography,
  Modal,
  TextField,
  InputAdornment,
  IconButton,
  LinearProgress,
  Tooltip,
  Chip,
  Box,
  Button,
} from "@material-ui/core";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import { i18n } from "../../translate/i18n";
import useHelps from "../../hooks/useHelps";
import { Search, X, Play, LayoutGrid, List as ListIcon } from "lucide-react";
import { useHistory } from "react-router-dom";
import { Settings as SettingsIcon, HelpOutline as HelpIcon } from "@material-ui/icons";

const useStyles = makeStyles((theme) => ({
  mainPaperVideo: {
    width: "100%",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    justifyContent: "stretch",
    gap: theme.spacing(1.75),
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1.5),
  },
  mainPaperVideoSingle: {
    gridTemplateColumns: "minmax(280px, 380px)",
    justifyContent: "start",
  },
  mainPaperVideoCompact: {
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 360px))",
    justifyContent: "start",
  },
  mainPaperList: {
    width: "100%",
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: theme.spacing(1),
    padding: theme.spacing(2),
    marginBottom: theme.spacing(3),
  },
  mainPaper: {
    flex: 1,
    overflowY: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
    padding: theme.spacing(1),
  },
  searchBar: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  helpPaper: {
    position: "relative",
    width: "100%",
    minHeight: "260px",
    padding: 0,
    boxShadow: "none",
    border: `1px solid ${
      theme.palette?.border?.light || theme.palette.divider
    }`,
    borderRadius: 12,
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    overflow: "hidden",
  },
  paperHover: {
    transition: "none",
  },
  videoThumbnail: {
    width: "100%",
    height: 180,
    objectFit: "cover",
  },
  listItem: {
    display: "grid",
    gridTemplateColumns: "140px 1fr",
    gap: theme.spacing(1),
    alignItems: "center",
    minHeight: 80,
    overflow: "hidden",
  },
  listThumb: {
    width: "100%",
    height: 80,
    objectFit: "cover",
    borderRadius: 8,
  },
  listPaper: {
    padding: 8,
    borderRadius: 12,
    border: `1px solid ${
      theme.palette?.border?.light || theme.palette.divider
    }`,
    boxShadow: "none",
    cursor: "pointer",
    backgroundColor: theme.palette.background.paper,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },
  cardContent: {
    padding: theme.spacing(1),
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(0.5),
  },
  videoTitle: {
    fontWeight: 600,
    lineHeight: 1.2,
  },
  videoDescription: {
    maxHeight: "2em",
    overflow: "hidden",
    color: theme.palette.text.secondary,
  },
  videoModal: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  videoModalContent: {
    outline: "none",
    width: "90%",
    maxWidth: 1024,
    aspectRatio: "16/9",
    position: "relative",
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    overflow: "hidden",
  },
  playOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(to top, rgba(0,0,0,0.45), rgba(0,0,0,0.05))",
    color: "#fff",
  },
  playIconWrap: {
    background: "rgba(0,0,0,0.6)",
    borderRadius: 999,
    padding: theme.spacing(1),
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  titleContainer: {
    margin: theme.spacing(1, 0),
  },
  resultsInfo: {
    marginLeft: theme.spacing(1),
    color: theme.palette.text.secondary,
  },
  mark: {
    backgroundColor: "transparent",
    color: theme.palette.primary.main,
    fontWeight: 700,
  },

  suggestionsWrap: {
    padding: theme.spacing(1, 2),
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    alignItems: "center",
  },
  inputRoundedRoot: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
      "& fieldset": { borderRadius: 10 },
    },
  },
  inputRoundedWrap: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
      "& fieldset": { borderRadius: 10 },
    },
  },
}));

const Helps = () => {
  const classes = useStyles();
  const history = useHistory();
  const [records, setRecords] = useState([]);
  const { list } = useHelps();
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [query, setQuery] = useState("");
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef(null);
  const [viewMode, setViewMode] = useState("grid");

  const [suggestions, setSuggestions] = useState([]);
  const [selectedTag, setSelectedTag] = useState("");

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const helps = await list();
        // Filtra apenas ajuda geral (não contextual) para exibir vídeos
        const generalHelps = helps.filter((h) => !h.helpType || h.helpType === 'general');
        setRecords(generalHelps);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
    const handler = async () => {
      try {
        const helps = await list();
        // Filtra apenas ajuda geral (não contextual)
        const generalHelps = helps.filter((h) => !h.helpType || h.helpType === 'general');
        setRecords(generalHelps);
      } catch (_) {}
    };
    document.addEventListener("helps:changed", handler);
    return () => document.removeEventListener("helps:changed", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      let base = [...records];
      if (selectedTag) {
        const t = selectedTag.toLowerCase();
        base = base.filter((r) => (r.tags || "").toLowerCase().includes(t));
      }
      const sorted = base.sort((a, b) =>
        (a.title || "").localeCompare(b.title || "")
      );
      setFiltered(sorted);
      return;
    }
    let base = [...records];
    if (selectedTag) {
      const t = selectedTag.toLowerCase();
      base = base.filter((r) => (r.tags || "").toLowerCase().includes(t));
    }
    const scored = base
      .map((r) => {
        const t = (r.title || "").toLowerCase();
        const d = (r.description || "").toLowerCase();
        const inTitle = t.includes(q);
        const inDesc = d.includes(q);
        let score = 0;
        if (inTitle) score += 20;
        if (inDesc) score += 8;
        if (t.startsWith(q)) score += 5;
        score += (t.split(q).length - 1) * 2;
        score += d.split(q).length - 1;
        return { r, score };
      })
      .filter((x) => x.score > 0);

    const ordered = scored.sort((a, b) =>
      (a.r.title || "").localeCompare(b.r.title || "")
    );
    setFiltered(ordered.map((x) => x.r));
  }, [records, query, selectedTag]);

  useEffect(() => {
    const tags = records
      .map((r) => r.tags || "")
      .flatMap((t) => t.split(","))
      .map((s) => s.trim())
      .filter(Boolean);
    const uniq = Array.from(new Set(tags));
    setSuggestions(uniq.slice(0, 10));
  }, [records]);

  const openVideoModal = (video) => {
    setSelectedVideo(video);
  };

  const closeVideoModal = () => {
    setSelectedVideo(null);
  };

  const handleGlobalKeys = useCallback(
    (event) => {
      if (event.key === "Escape") {
        if (selectedVideo) {
          closeVideoModal();
          return;
        }
        if (query) {
          setQuery("");
          return;
        }
      }
      const isInput = ["INPUT", "TEXTAREA"].includes(
        (event.target || {}).tagName
      );
      if (
        !isInput &&
        (event.key === "/" ||
          (event.ctrlKey && event.key.toLowerCase() === "k"))
      ) {
        event.preventDefault();
        if (searchRef.current) {
          searchRef.current.focus();
        }
      }
    },
    [selectedVideo, query]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleGlobalKeys);
    return () => {
      document.removeEventListener("keydown", handleGlobalKeys);
    };
  }, [handleGlobalKeys]);

  const renderVideoModal = () => {
    return (
      <Modal
        open={Boolean(selectedVideo)}
        onClose={closeVideoModal}
        className={classes.videoModal}
      >
        <div className={classes.videoModalContent}>
          {selectedVideo && (
            <iframe
              style={{
                width: "100%",
                height: "100%",
                position: "absolute",
                top: 0,
                left: 0,
              }}
              src={`https://www.youtube.com/embed/${selectedVideo}`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </Modal>
    );
  };

  const highlight = (text, q) => {
    if (!q) return text;
    const lower = text || "";
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = lower.split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, idx) =>
      part.toLowerCase() === q.toLowerCase() ? (
        <span key={idx} className={classes.mark}>
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  const renderHelps = () => {
    return (
      <>
        {loading && <LinearProgress />}
        {!!suggestions.length && (
          <div className={classes.suggestionsWrap}>
            <Typography variant="caption" color="textSecondary">
              Tags:
            </Typography>
            {suggestions.map((s, idx) => (
              <Chip
                key={idx}
                label={s}
                size="small"
                color={selectedTag === s ? "primary" : "default"}
                onClick={() => setSelectedTag(selectedTag === s ? "" : s)}
              />
            ))}
            {selectedTag && (
              <Chip
                label="Limpar"
                size="small"
                onClick={() => setSelectedTag("")}
              />
            )}
          </div>
        )}
        {viewMode === "grid" ? (
          <div
            className={[
              classes.mainPaperVideo,
              query.trim() || selectedTag ? classes.mainPaperVideoCompact : "",
              filtered.length === 1 ? classes.mainPaperVideoSingle : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {filtered.length
              ? filtered.map((record, key) => (
                  <Paper
                    key={key}
                    className={`${classes.helpPaper} ${classes.paperHover}`}
                    onClick={() => openVideoModal(record.video)}
                    elevation={0}
                  >
                    <div style={{ position: "relative" }}>
                      <img
                        src={`https://img.youtube.com/vi/${record.video}/mqdefault.jpg`}
                        alt="Thumbnail"
                        className={classes.videoThumbnail}
                      />
                      <div className={classes.playOverlay}>
                        <div className={classes.playIconWrap}>
                          <Play size={20} />
                        </div>
                      </div>
                    </div>
                    <div className={classes.cardContent}>
                      <Typography
                        variant="subtitle2"
                        className={classes.videoTitle}
                      >
                        {highlight(record.title || "", query)}
                      </Typography>
                      {(() => {
                        const desc = record.description || "";
                        const content = (
                          <Typography
                            variant="caption"
                            className={classes.videoDescription}
                          >
                            {highlight(desc, query)}
                          </Typography>
                        );
                        return (
                          <Tooltip title={desc} placement="top" arrow>
                            {content}
                          </Tooltip>
                        );
                      })()}
                    </div>
                  </Paper>
                ))
              : !loading && (
                  <div
                    style={{
                      padding: 16,
                      gridColumn: "1/-1",
                      textAlign: "center",
                    }}
                  >
                    <Typography variant="body2" color="textSecondary">
                      Nenhum resultado encontrado.
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Tente palavras-chave diferentes ou limpe a busca.
                    </Typography>
                  </div>
                )}
          </div>
        ) : (
          <div className={classes.mainPaperList}>
            {filtered.length
              ? filtered.map((record, key) => (
                  <Paper
                    key={key}
                    className={classes.listPaper}
                    onClick={() => openVideoModal(record.video)}
                    elevation={0}
                  >
                    <div className={classes.listItem}>
                      <img
                        src={`https://img.youtube.com/vi/${record.video}/mqdefault.jpg`}
                        alt="Thumbnail"
                        className={classes.listThumb}
                      />
                      <div>
                        <Typography
                          variant="subtitle2"
                          className={classes.videoTitle}
                        >
                          {highlight(record.title || "", query)}
                        </Typography>
                        {(() => {
                          const desc = record.description || "";
                          const content = (
                            <Typography
                              variant="caption"
                              className={classes.videoDescription}
                            >
                              {highlight(desc, query)}
                            </Typography>
                          );
                          return (
                            <Tooltip title={desc} placement="top" arrow>
                              {content}
                            </Tooltip>
                          );
                        })()}
                      </div>
                    </div>
                  </Paper>
                ))
              : !loading && (
                  <div
                    style={{
                      padding: 16,
                      gridColumn: "1/-1",
                      textAlign: "center",
                    }}
                  >
                    <Typography variant="body2" color="textSecondary">
                      Nenhum resultado encontrado.
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Tente palavras-chave diferentes ou limpe a busca.
                    </Typography>
                  </div>
                )}
          </div>
        )}
      </>
    );
  };

  return (
    <MainContainer>
      <MainHeader>
        <div className={classes.titleContainer}>
          <Title>
            {i18n.t("helps.title")} (
            {query.trim() ? filtered.length : records.length})
          </Title>
        </div>
        <MainHeaderButtonsWrapper>
          <Button
            variant="contained"
            color="primary"
            startIcon={<HelpIcon />}
            onClick={() => history.push("/helps/contextual")}
            style={{ marginRight: 8 }}
          >
            Ajuda Contextual
          </Button>
          <TextField
            inputRef={searchRef}
            variant="outlined"
            size="small"
            placeholder="Pesquise por título ou descrição..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: 380, maxWidth: "40vw" }}
            className={classes.inputRoundedRoot}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <Tooltip title="Limpar busca (Esc)">
                    <IconButton size="small" onClick={() => setQuery("")}>
                      <X size={14} />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ) : null,
            }}
          />

          <Tooltip title="Visualização em grade">
            <IconButton
              color={viewMode === "grid" ? "primary" : "default"}
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Visualização em lista">
            <IconButton
              color={viewMode === "list" ? "primary" : "default"}
              onClick={() => setViewMode("list")}
            >
              <ListIcon size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Gerenciar Ajuda Contextual">
            <IconButton
              color="primary"
              onClick={() => history.push("/helps/contextual")}
            >
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </MainHeaderButtonsWrapper>
      </MainHeader>
      <Paper className={classes.mainPaper} variant="outlined">
        {/* Seção de Ajuda Contextual */}
        <Box style={{ marginBottom: 24, padding: 16, backgroundColor: '#f5f5f5', borderRadius: 8, border: '1px solid #e0e0e0' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" style={{ marginBottom: 8 }}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              💡 Ajuda Contextual
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<HelpIcon />}
              onClick={() => history.push("/helps/contextual")}
            >
              Gerenciar Ajuda Contextual
            </Button>
          </Box>
          <Typography variant="body2" color="textSecondary">
            Crie documentação específica para cada página do sistema. A ajuda aparecerá automaticamente como um botão flutuante quando houver conteúdo cadastrado.
          </Typography>
        </Box>

        {/* Seção de Ajuda Geral (Vídeos) */}
        <Box>
          <Typography variant="h6" style={{ marginBottom: 16, fontWeight: 600 }}>
            📹 Ajuda Geral (Vídeos)
          </Typography>
          {renderHelps()}
        </Box>
      </Paper>
      {renderVideoModal()}
    </MainContainer>
  );
};

export default Helps;
