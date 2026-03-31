import PropTypes from 'prop-types';
import { useState, useCallback } from 'react';

// material-ui
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';

// third party
import { MapContainer, TileLayer, Marker, ZoomControl, ScaleControl } from 'react-leaflet';
import L from 'leaflet';

// project imports
import ControlPanel from 'ui-component/third-party/map/ControlPanel';

// Fix default marker icon for Leaflet + bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// ==============================|| LEAFLET - THEME VARIANTS ||============================== //

export default function ThemeVariants({ themes }) {
  const [selectTheme, setSelectTheme] = useState('streets');

  const handleChangeTheme = useCallback((value) => setSelectTheme(value), []);

  const currentTheme = themes?.[selectTheme] || themes?.streets;

  return (
    <>
      <MapContainer center={[21.2330191, 72.8691665]} zoom={14} zoomControl={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          key={selectTheme}
          url={currentTheme?.url || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
          attribution={currentTheme?.attribution || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}
        />
        <Marker position={[21.2330191, 72.8691665]} />
        <ZoomControl position="topleft" />
        <ScaleControl position="bottomleft" />
      </MapContainer>

      <ControlPanel title="Select Variants">
        <RadioGroup
          sx={{ '.MuiTypography-root': { pt: 0.75 } }}
          value={selectTheme}
          onChange={(event, newValue) => handleChangeTheme(newValue)}
        >
          {Object.keys(themes).map((item) => (
            <FormControlLabel key={item} value={item} control={<Radio size="small" />} label={item} sx={{ textTransform: 'capitalize' }} />
          ))}
        </RadioGroup>
      </ControlPanel>
    </>
  );
}

ThemeVariants.propTypes = { themes: PropTypes.object };
