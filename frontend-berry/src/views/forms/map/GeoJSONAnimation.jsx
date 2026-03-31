import { useState, useEffect } from 'react';

// material-ui
import { useColorScheme, useTheme } from '@mui/material/styles';

// third party
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';

// ==============================|| LEAFLET - GEO JSON ANIMATION ||============================== //

export default function GeoJSONAnimation() {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();

  const scheme = colorScheme ?? 'light';
  const schemeTheme = theme.colorSchemes?.[scheme];

  const currentPalette = schemeTheme ? schemeTheme.palette : theme.palette;

  const [position, setPosition] = useState(null);

  useEffect(() => {
    let animationFrameId;

    const animate = () => {
      const angle = Date.now() / 1000;
      const center = [21.2335611, 72.8636084];
      const radius = 2;

      const newPosition = [center[0] + Math.sin(angle) * radius, center[1] + Math.cos(angle) * radius];

      setPosition(newPosition);

      animationFrameId = window.requestAnimationFrame(animate);
    };

    animate();

    return () => window.cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <MapContainer center={[21.2330191, 72.8691665]} zoom={5} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {position && (
        <CircleMarker
          center={position}
          radius={10}
          pathOptions={{ color: currentPalette.error.main, fillColor: currentPalette.error.main, fillOpacity: 1 }}
        />
      )}
    </MapContainer>
  );
}
