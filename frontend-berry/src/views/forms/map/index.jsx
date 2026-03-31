// material-ui
import Grid from '@mui/material/Grid';

// project imports
import ThemeVariants from './ThemeVariants';
import RegionalMap from './RegionalMap';
import MarkersPopups from './MarkersPopups';
import DraggableMarker from './DraggableMarkerMap';
import GeoJSONAnimation from './GeoJSONAnimation';
import ClustersMap from './ClustersMap';
import InteractionMap from './InteractionMap';
import ViewportAnimation from './ViewportAnimation';
import HighlightByFilter from './HighlightByFilter';
import Heatmap from './HeatMap';

import MainCard from 'ui-component/cards/MainCard';
import MapContainerStyled from 'ui-component/third-party/map/MapContainerStyled';

import { countries } from 'data/location';

export const LEAFLET_THEMES = {
  streets: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
  }
};

// ==============================|| LEAFLET - MAP ||============================== //

export default function Map() {
  return (
    <Grid container spacing={3}>
      <Grid size={12}>
        <MainCard title="Theme Variants">
          <MapContainerStyled>
            <ThemeVariants themes={LEAFLET_THEMES} />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={12}>
        <MainCard title="Regional Map">
          <MapContainerStyled>
            <RegionalMap />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={12}>
        <MainCard title="Markers & Popups">
          <MapContainerStyled>
            <MarkersPopups data={countries} />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <MainCard title="Draggable Marker">
          <MapContainerStyled>
            <DraggableMarker />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <MainCard title="Geo JSON Animation">
          <MapContainerStyled>
            <GeoJSONAnimation />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={12}>
        <MainCard title="Clusters">
          <MapContainerStyled>
            <ClustersMap />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={12}>
        <MainCard title="Interaction">
          <MapContainerStyled>
            <InteractionMap />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={12}>
        <MainCard title="Viewport Animation">
          <MapContainerStyled>
            <ViewportAnimation />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <MainCard title="Highlight By Filter">
          <MapContainerStyled>
            <HighlightByFilter />
          </MapContainerStyled>
        </MainCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <MainCard title="Heatmap">
          <MapContainerStyled>
            <Heatmap />
          </MapContainerStyled>
        </MainCard>
      </Grid>
    </Grid>
  );
}
