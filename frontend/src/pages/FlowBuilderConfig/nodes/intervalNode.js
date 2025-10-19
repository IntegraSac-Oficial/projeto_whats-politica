import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Schedule } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #FF6347',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(255, 99, 71, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(255, 99, 71, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#D32F2F',
      boxShadow: '0 0 0 3px rgba(255, 99, 71, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#FF6347',
    borderRadius: '10px 10px 0 0',
    color: 'white'
  },
  nodeIcon: {
    marginRight: theme.spacing(1),
    fontSize: 18
  },
  nodeTitle: {
    fontSize: 14,
    fontWeight: 600,
    flex: 1
  },
  nodeBody: {
    padding: theme.spacing(1, 1.5),
    minHeight: 40
  },
  nodeLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  durationBox: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D32F2F',
    backgroundColor: '#FFEBEE',
    padding: theme.spacing(1),
    borderRadius: 6,
    textAlign: 'center',
    marginTop: theme.spacing(0.5)
  },
  unitChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#FFEBEE',
    color: '#D32F2F',
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5)
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#FF6347',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#D32F2F'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const IntervalNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Intervalo',
    duration = 5,
    unit = 'seconds'
  } = data;

  const getUnitLabel = (unit) => {
    const labels = {
      seconds: 'segundos',
      minutes: 'minutos',
      hours: 'horas',
      days: 'dias'
    };
    return labels[unit] || unit;
  };

  const formatDuration = () => {
    return `${duration} ${getUnitLabel(unit)}`;
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <Schedule className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getUnitLabel(unit)}
          className={classes.unitChip}
          size="small"
        />
        
        <Box className={classes.durationBox}>
          ⏱️ {formatDuration()}
        </Box>
      </Box>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleSource}`}
      />
    </Paper>
  );
};

export default IntervalNode;
