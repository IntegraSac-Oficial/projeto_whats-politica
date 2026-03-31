import React, { useState, useEffect, useCallback, useRef } from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import {
  Grid,
  Typography,
  Box,
  Button,
  CircularProgress,
  Paper,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  LinearProgress,
} from "@material-ui/core";
import {
  CloudUpload as UploadIcon,
  CloudDownload as CloudDownloadIcon,
  MyLocation as GeoIcon,
  Room as RoomIcon,
  Assessment as StatsIcon,
} from "@material-ui/icons";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import MainContainer from "../../components/MainContainer";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const TILE_URLS = {
  light: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
};

const DEFAULT_CENTER = [-15.7801, -47.9292];
const DEFAULT_ZOOM = 5;

const UFS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT",
  "PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO",
];

const useStyles = makeStyles((theme) => ({
  container: {
    padding: theme.spacing(2, 3),
    maxWidth: 1200,
    margin: "0 auto",
  },
  pageTitle: {
    fontSize: "1.3rem",
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  statsCard: {
    borderRadius: 12,
    padding: theme.spacing(2),
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    minHeight: 100,
  },
  statsValue: {
    fontSize: "1.8rem",
    fontWeight: 700,
    lineHeight: 1.2,
  },
  statsLabel: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
  },
  mapWrapper: {
    width: "100%",
    height: 500,
    borderRadius: 12,
    overflow: "hidden",
    border: `1px solid ${theme.palette.divider}`,
  },
  uploadArea: {
    borderRadius: 12,
    padding: theme.spacing(3),
    textAlign: "center",
    border: `2px dashed ${theme.palette.divider}`,
    cursor: "pointer",
    transition: "border-color 0.2s",
    "&:hover": {
      borderColor: theme.palette.primary.main,
    },
  },
  filtersRow: {
    marginBottom: theme.spacing(2),
  },
  formControl: {
    minWidth: 140,
    width: "100%",
  },
  actionButtons: {
    display: "flex",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2),
    flexWrap: "wrap",
  },
}));

const votingIcon = L.divIcon({
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="36" viewBox="0 0 24 36">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z"
          fill="#e53935" stroke="#fff" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="5" fill="#fff"/>
  </svg>`,
  className: "",
  iconSize: [24, 36],
  iconAnchor: [12, 36],
  popupAnchor: [0, -36],
});

const MapBoundsUpdater = ({ geojsonData }) => {
  const map = useMap();
  useEffect(() => {
    if (geojsonData && geojsonData.features && geojsonData.features.length > 0) {
      const layer = L.geoJSON(geojsonData);
      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [30, 30] });
      }
    }
  }, [geojsonData, map]);
  return null;
};

const VotingLocations = () => {
  const classes = useStyles();
  const theme = useTheme();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const isDark = theme.palette.type === "dark";

  const [stats, setStats] = useState({ total: 0, pending: 0, success: 0, failed: 0 });
  const [geojsonData, setGeojsonData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [fetchingTSE, setFetchingTSE] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [tseYear, setTseYear] = useState(2024);
  const [tseUf, setTseUf] = useState("");

  // Filters
  const [uf, setUf] = useState("");
  const [municipio, setMunicipio] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await api.get("/geo-kpis/voting-locations/stats");
      setStats(data);
    } catch (err) {
      console.error("Erro ao buscar stats:", err);
    }
  }, []);

  const fetchGeoJSON = useCallback(async (bounds) => {
    if (!bounds) return;
    try {
      setLoading(true);
      const params = {
        west: bounds.getWest(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        north: bounds.getNorth(),
      };
      if (uf) params.uf = uf;
      if (municipio) params.municipio = municipio;

      const { data } = await api.get("/geo-kpis/voting-locations/geojson", { params });
      setGeojsonData(data);
    } catch (err) {
      console.error("Erro ao buscar GeoJSON:", err);
    } finally {
      setLoading(false);
    }
  }, [uf, municipio]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Apenas arquivos .csv são aceitos");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setImportResult(null);
      const { data } = await api.post("/geo-kpis/voting-locations/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImportResult(data);
      toast.success(`Importação concluída: ${data.totalImported} registros importados`);
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.error || "Erro ao importar arquivo");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleGeocode = async () => {
    try {
      setGeocoding(true);
      const { data } = await api.post("/geo-kpis/voting-locations/geocode");
      toast.success(`Geocodificação iniciada: ${data.pendingCount} registros pendentes`);
      // Poll stats every 5s for 60s
      let polls = 0;
      const interval = setInterval(async () => {
        polls++;
        await fetchStats();
        if (polls >= 12) clearInterval(interval);
      }, 5000);
      setTimeout(() => setGeocoding(false), 3000);
    } catch (err) {
      toast.error("Erro ao iniciar geocodificação");
      setGeocoding(false);
    }
  };

  const handleFetchTSE = async () => {
    try {
      setFetchingTSE(true);
      const body = { year: tseYear };
      if (tseUf) body.uf = tseUf;
      const { data } = await api.post("/geo-kpis/voting-locations/fetch-tse", body);
      toast.success(data.message);
      // Poll stats every 10s for 2 min (TSE download + import takes time)
      let polls = 0;
      const interval = setInterval(async () => {
        polls++;
        await fetchStats();
        if (polls >= 12) {
          clearInterval(interval);
          setFetchingTSE(false);
        }
      }, 10000);
    } catch (err) {
      toast.error(err.response?.data?.error || "Erro ao buscar dados do TSE");
      setFetchingTSE(false);
    }
  };

  const onEachFeature = (feature, layer) => {
    if (feature.properties) {
      const p = feature.properties;
      layer.bindPopup(`
        <div style="min-width:180px">
          <strong>${p.localNome}</strong><br/>
          <span style="color:#666">Zona ${p.zonaNumero} — Seção ${p.secao}</span><br/>
          ${p.endereco ? `📍 ${p.endereco}<br/>` : ""}
          ${p.bairro ? `🏘️ ${p.bairro}<br/>` : ""}
          <strong>${p.municipio} — ${p.uf}</strong>
        </div>
      `);
    }
  };

  const pointToLayer = (feature, latlng) => {
    return L.marker(latlng, { icon: votingIcon });
  };

  const MapEvents = () => {
    const map = useMap();
    useEffect(() => {
      const onMoveEnd = () => fetchGeoJSON(map.getBounds());
      map.on("moveend", onMoveEnd);
      // Initial load
      fetchGeoJSON(map.getBounds());
      return () => map.off("moveend", onMoveEnd);
    }, [map]);
    return null;
  };

  return (
    <MainContainer>
      <Box className={classes.container}>
        <Typography className={classes.pageTitle}>
          <RoomIcon color="error" />
          Locais de Votação
        </Typography>

        {/* Stats Cards */}
        <Grid container spacing={2} style={{ marginBottom: 16 }}>
          {[
            { label: "Total", value: stats.total, color: theme.palette.primary.main },
            { label: "Geocodificados", value: stats.success, color: theme.palette.success.main },
            { label: "Pendentes", value: stats.pending, color: theme.palette.warning.main },
            { label: "Falhas", value: stats.failed, color: theme.palette.error.main },
          ].map((s) => (
            <Grid item xs={6} sm={3} key={s.label}>
              <Paper className={classes.statsCard} elevation={1}>
                <Typography className={classes.statsValue} style={{ color: s.color }}>
                  {s.value}
                </Typography>
                <Typography className={classes.statsLabel}>{s.label}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {/* Action Buttons */}
        <Box className={classes.actionButtons}>
          <Button
            variant="contained"
            color="primary"
            startIcon={fetchingTSE ? <CircularProgress size={18} color="inherit" /> : <CloudDownloadIcon />}
            onClick={handleFetchTSE}
            disabled={fetchingTSE}
          >
            {fetchingTSE ? "Buscando do TSE..." : "Buscar do TSE"}
          </Button>
          <FormControl variant="outlined" size="small" style={{ minWidth: 100 }}>
            <InputLabel>Ano</InputLabel>
            <Select value={tseYear} onChange={(e) => setTseYear(e.target.value)} label="Ano">
              {[2024, 2022, 2020, 2018, 2016, 2014].map((y) => (
                <MenuItem key={y} value={y}>{y}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl variant="outlined" size="small" style={{ minWidth: 100 }}>
            <InputLabel>UF (opcional)</InputLabel>
            <Select value={tseUf} onChange={(e) => setTseUf(e.target.value)} label="UF (opcional)">
              <MenuItem value=""><em>Todas</em></MenuItem>
              {UFS.map((u) => (
                <MenuItem key={u} value={u}>{u}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <input
            type="file"
            accept=".csv"
            ref={fileInputRef}
            style={{ display: "none" }}
            onChange={handleUpload}
          />
          <Button
            variant="outlined"
            size="small"
            startIcon={uploading ? <CircularProgress size={18} /> : <UploadIcon />}
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Importando..." : "CSV Manual"}
          </Button>
          <Button
            variant="outlined"
            color="primary"
            startIcon={geocoding ? <CircularProgress size={18} /> : <GeoIcon />}
            onClick={handleGeocode}
            disabled={geocoding || stats.pending === 0}
          >
            {geocoding ? "Geocodificando..." : `Geocodificar (${stats.pending})`}
          </Button>
        </Box>

        {fetchingTSE && (
          <Paper style={{ padding: 12, marginBottom: 16 }} elevation={1}>
            <Box display="flex" alignItems="center" style={{ gap: 8 }}>
              <CircularProgress size={20} />
              <Typography variant="body2">
                Baixando e importando dados do TSE ({tseYear})... Isso pode levar alguns minutos.
              </Typography>
            </Box>
          </Paper>
        )}

        {/* Import Result */}
        {importResult && (
          <Paper style={{ padding: 12, marginBottom: 16 }} elevation={1}>
            <Typography variant="body2" style={{ fontWeight: 600, marginBottom: 4 }}>
              <StatsIcon fontSize="small" style={{ verticalAlign: "middle", marginRight: 4 }} />
              Resultado da Importação
            </Typography>
            <Box display="flex" gap={1} flexWrap="wrap" style={{ gap: 8 }}>
              <Chip label={`Processados: ${importResult.totalProcessed}`} size="small" />
              <Chip label={`Importados: ${importResult.totalImported}`} size="small" color="primary" />
              <Chip label={`Ignorados: ${importResult.totalSkipped}`} size="small" color="secondary" />
              <Chip label={`Pendentes geocod.: ${importResult.totalPendingGeocoding}`} size="small" />
            </Box>
            {importResult.errors?.length > 0 && (
              <Typography variant="caption" color="error" style={{ marginTop: 4, display: "block" }}>
                {importResult.errors.length} erro(s) encontrado(s)
              </Typography>
            )}
          </Paper>
        )}

        {/* Filters */}
        <Grid container spacing={2} className={classes.filtersRow}>
          <Grid item xs={12} sm={4}>
            <FormControl variant="outlined" size="small" className={classes.formControl}>
              <InputLabel>UF</InputLabel>
              <Select value={uf} onChange={(e) => setUf(e.target.value)} label="UF">
                <MenuItem value=""><em>Todas</em></MenuItem>
                {UFS.map((u) => (
                  <MenuItem key={u} value={u}>{u}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              variant="outlined"
              size="small"
              fullWidth
              label="Município"
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => { setUf(""); setMunicipio(""); }}
              style={{ marginTop: 4 }}
            >
              Limpar Filtros
            </Button>
          </Grid>
        </Grid>

        {/* Loading indicator */}
        {loading && <LinearProgress style={{ marginBottom: 8 }} />}

        {/* Map */}
        <Box className={classes.mapWrapper}>
          <MapContainer
            center={DEFAULT_CENTER}
            zoom={DEFAULT_ZOOM}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom
          >
            <TileLayer
              url={isDark ? TILE_URLS.dark : TILE_URLS.light}
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            <MapEvents />
            {geojsonData && geojsonData.features?.length > 0 && (
              <>
                <GeoJSON
                  key={JSON.stringify(geojsonData).slice(0, 100)}
                  data={geojsonData}
                  pointToLayer={pointToLayer}
                  onEachFeature={onEachFeature}
                />
                <MapBoundsUpdater geojsonData={geojsonData} />
              </>
            )}
          </MapContainer>
        </Box>

        {stats.total === 0 && !loading && (
          <Box textAlign="center" mt={3} mb={2}>
            <Typography variant="body1" color="textSecondary">
              Nenhum local de votação importado ainda. Use o botão "Buscar do TSE" para importar automaticamente.
            </Typography>
          </Box>
        )}
      </Box>
    </MainContainer>
  );
};

export default React.memo(VotingLocations);
