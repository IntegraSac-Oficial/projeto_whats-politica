import React from 'react';
import { Handle, Position } from 'reactflow';
import { Typography, Box, Chip } from '@material-ui/core';
import { Menu } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    border: '2px solid #2196F3',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(33, 150, 243, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(33, 150, 243, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#1565C0',
      boxShadow: '0 0 0 3px rgba(33, 150, 243, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#2196F3',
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
  optionsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
    paddingRight: 20 // espaço para os handles
  },
  optionChip: {
    backgroundColor: '#E3F2FD',
    color: '#1565C0',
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
    backgroundColor: '#2196F3',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#1565C0'
    }
  },
  handleSource: {
    right: -6
  },
  handleTarget: {
    top: -6
  }
}));

const MenuNode = ({ data, selected }) => {
  const classes = useStyles();

  // Opções do menu usando arrayOption (formato correto)
  const arrayOption = data?.arrayOption || [
    { number: 1, value: 'Opção 1' },
    { number: 2, value: 'Opção 2' },
    { number: 3, value: 'Opção 3' }
  ];

  // Calcular altura dinâmica baseada no número de opções
  const headerHeight = 60; // altura do header + label
  const optionHeight = 36; // altura de cada opção (28px + gap)
  const padding = 20; // padding inferior
  const dynamicHeight = headerHeight + (arrayOption.length * optionHeight) + padding;

  // Calcular posicionamento dos handles alinhados com as opções
  const calculateHandlePosition = (index) => {
    const optionStartY = headerHeight + 12; // início das opções
    const optionCenterY = optionStartY + (index * optionHeight) + 14; // centro da opção
    return optionCenterY;
  };

  return (
    <div 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      style={{ minHeight: dynamicHeight }}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <Menu className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          Menu
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.label || 'Menu de opções'}
        </Typography>
        
        <Box className={classes.optionsContainer}>
          {arrayOption.map((option, index) => {
            const identifier = option.identifier || option.number?.toString() || (index + 1).toString();
            return (
              <Chip
                key={option.number || index}
                label={`${identifier}: ${option.value || `Opção ${index + 1}`}`}
                size="small"
                className={classes.optionChip}
              />
            );
          })}
        </Box>
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      {/* Handles de saída (right) - um para cada opção */}
      {arrayOption.map((option, index) => {
        const handleTop = calculateHandlePosition(index);
        return (
          <Handle
            key={`source-${option.number}`}
            type="source"
            position={Position.Right}
            id={`a${option.number}`}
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

export default MenuNode;