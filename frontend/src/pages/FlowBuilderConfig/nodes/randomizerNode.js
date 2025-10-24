import React from 'react';
import { Handle, Position } from 'reactflow';
import { Typography, Box, Chip } from '@material-ui/core';
import { CallSplit } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    border: '2px solid #4CAF50',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(76, 175, 80, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(76, 175, 80, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#388E3C',
      boxShadow: '0 0 0 3px rgba(76, 175, 80, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#4CAF50',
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
    marginBottom: theme.spacing(1),
    fontWeight: 500
  },
  divisionsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
    paddingRight: 20 // espaço para os handles
  },
  percentageChip: {
    backgroundColor: '#E8F5E8',
    color: '#2E7D32',
    width: '100%',
    justifyContent: 'flex-start',
    height: 28,
    '& .MuiChip-label': {
      padding: '0 8px',
      fontSize: '0.75rem'
    }
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#4CAF50',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#388E3C'
    }
  },
  handleSource: {
    right: -6
  },
  handleTarget: {
    top: -6
  }
}));

const RandomizerNode = ({ data, selected }) => {
  const classes = useStyles();

  const percentages = data?.percentages || [50, 50];

  // Calcular altura dinâmica baseada no número de divisões
  const headerHeight = 60; // altura do header + label
  const divisionHeight = 36; // altura de cada divisão (28px + gap)
  const padding = 20; // padding inferior
  const dynamicHeight = headerHeight + (percentages.length * divisionHeight) + padding;

  // Calcular posicionamento dos handles alinhados com as divisões
  const calculateHandlePosition = (index) => {
    const divisionStartY = headerHeight + 12; // início das divisões
    const divisionCenterY = divisionStartY + (index * divisionHeight) + 14; // centro da divisão
    return divisionCenterY;
  };

  return (
    <div 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      style={{ minHeight: dynamicHeight }}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <CallSplit className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          Randomizador
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          Divisões de probabilidade
        </Typography>
        
        <Box className={classes.divisionsContainer}>
          {percentages.map((percentage, index) => (
            <Chip
              key={index}
              label={`Divisão ${index + 1}: ${percentage}%`}
              size="small"
              className={classes.percentageChip}
            />
          ))}
        </Box>
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      {/* Handles de saída (right) - um para cada divisão */}
      {percentages.map((percentage, index) => {
        const handleTop = calculateHandlePosition(index);
        return (
          <Handle
            key={`source-${index}`}
            type="source"
            position={Position.Right}
            id={`a${index + 1}`}
            className={`${classes.handle} ${classes.handleSource}`}
            style={{ 
              top: `${handleTop}px`,
              right: -6
            }}
          />
        );
      })}
    </div>
  );
};

export default RandomizerNode;
