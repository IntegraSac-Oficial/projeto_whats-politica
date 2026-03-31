import { useEffect, useCallback, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import useContactsTimeline from '../hooks/useContactsTimeline';

// ==============================|| TIMELINE SLIDER ||============================== //

const MONTH_NAMES = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
];

function formatMonthLabel(snapshot) {
  if (!snapshot) return '';
  return `${MONTH_NAMES[snapshot.month - 1] || ''}/${snapshot.year}`;
}

export default function TimelineSlider({ onMonthChange }) {
  const theme = useTheme();
  const {
    snapshots,
    loading,
    error,
    currentIndex,
    setCurrentIndex,
    currentSnapshot,
    totalContacts,
    fetchTimeline
  } = useContactsTimeline();

  // Fetch timeline data on mount
  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  // Notify parent when month changes
  useEffect(() => {
    if (onMonthChange && currentSnapshot) {
      onMonthChange(currentSnapshot);
    }
  }, [currentSnapshot, onMonthChange]);

  const handleSliderChange = useCallback((_event, newValue) => {
    setCurrentIndex(newValue);
  }, [setCurrentIndex]);

  // Build slider marks with month/year labels
  const marks = useMemo(() => {
    if (!snapshots || snapshots.length === 0) return [];
    // Show marks at reasonable intervals to avoid overcrowding
    const step = Math.max(1, Math.floor(snapshots.length / 10));
    return snapshots
      .map((snap, idx) => ({
        value: idx,
        label: idx % step === 0 || idx === snapshots.length - 1
          ? formatMonthLabel(snap)
          : undefined
      }))
      .filter((m) => m.label);
  }, [snapshots]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 1 }}>
        <CircularProgress size={20} sx={{ mr: 1 }} />
        <Typography variant="caption">Carregando timeline...</Typography>
      </Box>
    );
  }

  if (!snapshots || snapshots.length === 0) {
    return null;
  }

  return (
    <Box
      sx={{
        position: 'absolute',
        bottom: 16,
        left: 16,
        right: 16,
        bgcolor: 'background.paper',
        borderRadius: 2,
        boxShadow: theme.shadows[3],
        px: 3,
        py: 1.5,
        zIndex: 10
      }}
    >
      <Stack direction="row" alignItems="center" spacing={2}>
        <Box sx={{ flex: 1 }}>
          <Slider
            value={currentIndex}
            min={0}
            max={snapshots.length - 1}
            step={1}
            marks={marks}
            onChange={handleSliderChange}
            valueLabelDisplay="auto"
            valueLabelFormat={(val) => {
              const snap = snapshots[val];
              return snap ? formatMonthLabel(snap) : '';
            }}
            size="small"
            sx={{
              '& .MuiSlider-markLabel': {
                fontSize: '0.65rem',
                top: 28
              }
            }}
          />
        </Box>
        <Chip
          label={`${totalContacts.toLocaleString('pt-BR')} contatos`}
          color="primary"
          size="small"
          variant="outlined"
        />
      </Stack>
    </Box>
  );
}
