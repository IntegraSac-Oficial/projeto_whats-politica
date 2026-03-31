import { useState, useEffect } from 'react';

// material-ui
import { useColorScheme, useTheme } from '@mui/material/styles';

// third-party
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';

// Fix default marker icon for Leaflet + bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// ==============================|| LEAFLET - CLUSTERS MAP ||============================== //

export default function ClustersMap() {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();

  const scheme = colorScheme ?? 'light';
  const schemeTheme = theme.colorSchemes?.[scheme];
  const currentPalette = schemeTheme ? schemeTheme.palette : theme.palette;

  const [features, setFeatures] = useState([]);

  useEffect(() => {
    fetch('https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson')
      .then((resp) => resp.json())
      .then((json) => {
        const validFeatures = (json.features || []).filter(
          (f) => f.geometry && f.geometry.coordinates && f.geometry.coordinates.length >= 2
        );
        setFeatures(validFeatures);
      })
      .catch(() => {});
  }, []);

  const getClusterColor = (count) => {
    if (count >= 750) return currentPalette.warning.main;
    if (count >= 100) return currentPalette.secondary[200];
    return currentPalette.primary[200];
  };

  const getClusterRadius = (count) => {
    if (count >= 750) return 40;
    if (count >= 100) return 30;
    return 20;
  };

  const createClusterIcon = (cluster) => {
    const count = cluster.getChildCount();
    const size = getClusterRadius(count) * 2;
    const color = getClusterColor(count);

    return L.divIcon({
      html: `<div style="
        background-color: ${color};
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: bold;
        color: #333;
      ">${count}</div>`,
      className: '',
      iconSize: L.point(size, size)
    });
  };

  return (
    <MapContainer center={[47.5, -0.5]} zoom={1} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MarkerClusterGroup chunkedLoading iconCreateFunction={createClusterIcon} maxClusterRadius={50}>
        {features.map((feature, idx) => {
          const [lng, lat] = feature.geometry.coordinates;
          return (
            <CircleMarker
              key={idx}
              center={[lat, lng]}
              radius={4}
              pathOptions={{
                fillColor: currentPalette.primary[200],
                color: '#FFFFFF',
                weight: 1,
                fillOpacity: 1
              }}
            />
          );
        })}
      </MarkerClusterGroup>
    </MapContainer>
  );
}
