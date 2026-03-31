import { useState, useEffect, useCallback, useRef } from 'react';

// material-ui
import { useColorScheme, useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

// third party
import { MapContainer, TileLayer, GeoJSON, Popup } from 'react-leaflet';

// project imports
import SubCard from 'ui-component/cards/SubCard';

// ==============================|| LEAFLET - HIGHLIGHT BY FILTER WITH TOOLTIP ||============================== //

export default function HighlightByFilter() {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();

  const scheme = colorScheme ?? 'light';
  const schemeTheme = theme.colorSchemes?.[scheme];

  const currentPalette = schemeTheme ? schemeTheme.palette : theme.palette;

  const [popup, setPopup] = useState(null);
  const [highlightState, setHighlightState] = useState('Gujarat');
  const [geoData, setGeoData] = useState(null);
  const geoJsonRef = useRef(null);

  useEffect(() => {
    setPopup({ lng: 71.57, lat: 23.02, name: 'Gujarat' });
  }, []);

  useEffect(() => {
    fetch('https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson')
      .then((res) => res.json())
      .then((data) => setGeoData(data))
      .catch(() => {});
  }, []);

  const getStyle = useCallback(
    (feature) => {
      const name = feature.properties?.NAME_1;
      if (highlightState && name === highlightState) {
        return {
          fillColor: currentPalette.secondary.main,
          fillOpacity: 0.6,
          color: currentPalette.primary[200],
          weight: 1.2
        };
      }
      return {
        fillColor: currentPalette.primary.light,
        fillOpacity: 0.2,
        color: currentPalette.primary[200],
        weight: 1.2
      };
    },
    [highlightState, currentPalette]
  );

  const onEachFeature = useCallback((feature, layer) => {
    layer.on({
      click: (e) => {
        const stateName = feature.properties?.NAME_1 || 'Unknown';
        setPopup({ lng: e.latlng.lng, lat: e.latlng.lat, name: stateName });
        setHighlightState(stateName);
      }
    });
  }, []);

  // Force re-render of GeoJSON when highlight or palette changes
  const geoJsonKey = `${highlightState}-${currentPalette.primary.light}-${currentPalette.secondary.main}`;

  return (
    <MapContainer center={[20.5937, 80.9629]} zoom={4} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />

      {geoData && <GeoJSON key={geoJsonKey} ref={geoJsonRef} data={geoData} style={getStyle} onEachFeature={onEachFeature} />}

      {popup && (
        <Popup position={[popup.lat, popup.lng]} onClose={() => setPopup(null)}>
          <SubCard sx={{ borderWidth: 0 }} contentSX={{ p: 1, '&:last-child': { pb: 1 } }}>
            <Typography variant="h5">{popup.name}</Typography>
          </SubCard>
        </Popup>
      )}
    </MapContainer>
  );
}
