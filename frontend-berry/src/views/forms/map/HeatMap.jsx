import { useState, useEffect } from 'react';

// third party
import L from 'leaflet';
import 'leaflet.heat';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';

// ==============================|| HEAT LAYER CHILD COMPONENT ||============================== //

function HeatLayer({ points }) {
  const map = useMap();

  useEffect(() => {
    if (!points || points.length === 0) return;

    const heat = L.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      gradient: {
        0.2: 'blue',
        0.4: 'cyan',
        0.6: 'lime',
        0.8: 'yellow',
        1.0: 'red'
      }
    });

    heat.addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [map, points]);

  return null;
}

// ==============================|| HEAT MAP ||============================== //

export default function Heatmap() {
  const [heatPoints, setHeatPoints] = useState([]);

  useEffect(() => {
    fetch('https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson')
      .then((resp) => resp.json())
      .then((json) => {
        const points = json.features
          .filter((f) => f.geometry && f.geometry.coordinates && f.properties && typeof f.properties.mag === 'number')
          .map((f) => {
            const [lng, lat] = f.geometry.coordinates;
            const intensity = Math.max(f.properties.mag / 6, 0);
            return [lat, lng, intensity];
          });

        setHeatPoints(points);
      })
      .catch((e) => console.error('Failed to load data', e));
  }, []);

  return (
    <MapContainer center={[30, -110]} zoom={3} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {heatPoints.length > 0 && <HeatLayer points={heatPoints} />}
    </MapContainer>
  );
}
