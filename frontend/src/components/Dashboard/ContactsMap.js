import React, { useMemo } from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { Box, Typography, Chip } from "@material-ui/core";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-markercluster";
import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "react-leaflet-markercluster/styles";

// Fix default marker icon issue with webpack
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

const TILE_ATTRIBUTIONS = {
  light: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  dark: '&copy; <a href="https://carto.com/">CARTO</a>',
};

const DEFAULT_CENTER = [-15.7801, -47.9292]; // Brasília
const DEFAULT_ZOOM = 5;
const CLUSTER_THRESHOLD = 100;

const useStyles = makeStyles((theme) => ({
  mapWrapper: {
    width: "100%",
    height: 500,
    borderRadius: theme.borderRadius?.medium || 12,
    overflow: "hidden",
    border:
      theme.palette.type === "dark"
        ? `1px solid ${theme.palette.divider}`
        : `1px solid ${theme.palette.grey[300]}`,
    boxShadow: theme.palette.shadow?.light || theme.shadows[1],
  },
  popupContent: {
    minWidth: 180,
    "& .leaflet-popup-content-wrapper": {
      borderRadius: theme.borderRadius?.small || 8,
    },
  },
  popupName: {
    fontWeight: 600,
    fontSize: "0.9rem",
    marginBottom: 4,
  },
  popupDetail: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    marginBottom: 2,
  },
  popupTags: {
    display: "flex",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 4,
  },
  tagChip: {
    height: 18,
    fontSize: "0.65rem",
  },
  stageChip: {
    height: 20,
    fontSize: "0.7rem",
    marginTop: 4,
  },
  emptyState: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: 500,
    color: theme.palette.text.secondary,
  },
}));

/**
 * Creates a colored SVG circle marker icon for a given pipeline stage color.
 */
const createColoredIcon = (color) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
      <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 26 14 26s14-15.5 14-26C28 6.27 21.73 0 14 0z"
            fill="${color || "#4254cb"}" stroke="#fff" stroke-width="1.5"/>
      <circle cx="14" cy="14" r="6" fill="#fff"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -40],
  });
};

const ContactsMap = ({ contacts = [] }) => {
  const theme = useTheme();
  const classes = useStyles();

  const isDark = theme.palette.type === "dark";
  const tileUrl = isDark ? TILE_URLS.dark : TILE_URLS.light;
  const tileAttribution = isDark ? TILE_ATTRIBUTIONS.dark : TILE_ATTRIBUTIONS.light;

  const useClustering = contacts.length > CLUSTER_THRESHOLD;

  // Memoize icon cache to avoid re-creating icons on every render
  const iconCache = useMemo(() => {
    const cache = {};
    contacts.forEach((c) => {
      const color = c.pipelineStage?.color || "#4254cb";
      if (!cache[color]) {
        cache[color] = createColoredIcon(color);
      }
    });
    return cache;
  }, [contacts]);

  const getIcon = (contact) => {
    const color = contact.pipelineStage?.color || "#4254cb";
    return iconCache[color] || createColoredIcon(color);
  };

  // Compute center from contacts or use default
  const center = useMemo(() => {
    if (contacts.length === 0) return DEFAULT_CENTER;
    const lats = contacts.map((c) => parseFloat(c.latitude));
    const lngs = contacts.map((c) => parseFloat(c.longitude));
    return [
      lats.reduce((a, b) => a + b, 0) / lats.length,
      lngs.reduce((a, b) => a + b, 0) / lngs.length,
    ];
  }, [contacts]);

  if (contacts.length === 0) {
    return (
      <Box className={classes.emptyState}>
        <Typography variant="body1">
          Nenhum contato com coordenadas encontrado
        </Typography>
      </Box>
    );
  }

  const markers = contacts.map((contact) => (
    <Marker
      key={contact.id}
      position={[parseFloat(contact.latitude), parseFloat(contact.longitude)]}
      icon={getIcon(contact)}
    >
      <Popup>
        <div className={classes.popupContent}>
          <Typography className={classes.popupName}>{contact.name}</Typography>
          {contact.number && (
            <Typography className={classes.popupDetail}>
              📞 {contact.number}
            </Typography>
          )}
          {contact.neighborhood && (
            <Typography className={classes.popupDetail}>
              📍 {contact.neighborhood}
            </Typography>
          )}
          {contact.tags && contact.tags.length > 0 && (
            <div className={classes.popupTags}>
              {contact.tags.map((tag) => (
                <Chip
                  key={tag.id}
                  label={tag.name}
                  className={classes.tagChip}
                  size="small"
                  style={{
                    backgroundColor: tag.color || "#ccc",
                    color: "#fff",
                  }}
                />
              ))}
            </div>
          )}
          {contact.pipelineStage && (
            <Chip
              label={contact.pipelineStage.name}
              className={classes.stageChip}
              size="small"
              style={{
                backgroundColor: contact.pipelineStage.color || "#ccc",
                color: "#fff",
              }}
            />
          )}
        </div>
      </Popup>
    </Marker>
  ));

  return (
    <Box className={classes.mapWrapper}>
      <MapContainer
        center={center}
        zoom={contacts.length === 1 ? 14 : DEFAULT_ZOOM}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer url={tileUrl} attribution={tileAttribution} />
        {useClustering ? (
          <MarkerClusterGroup chunkedLoading>{markers}</MarkerClusterGroup>
        ) : (
          markers
        )}
      </MapContainer>
    </Box>
  );
};

export default React.memo(ContactsMap);
