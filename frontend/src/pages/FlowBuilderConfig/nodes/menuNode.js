import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Menu } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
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
    flexWrap: 'wrap',
    gap: theme.spacing(0.5)
  },
  optionChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#E3F2FD',
    color: '#1565C0',
    '& .MuiChip-label': {
      padding: '0 6px'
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

  // Opções padrão do menu
  const defaultOptions = data?.options || [
    { id: 1, text: 'Opção 1' },
    { id: 2, text: 'Opção 2' },
    { id: 3, text: 'Opção 3' }
  ];

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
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
          {defaultOptions.slice(0, 3).map((option, index) => (
            <Chip
              key={option.id || index}
              label={option.text || `Opção ${index + 1}`}
              size="small"
              className={classes.optionChip}
            />
          ))}
          {defaultOptions.length > 3 && (
            <Chip
              label={`+${defaultOptions.length - 3}`}
              size="small"
              className={classes.optionChip}
            />
          )}
        </Box>
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      {/* Handles de saída (right) - um para cada opção */}
      {defaultOptions.slice(0, 4).map((option, index) => (
        <Handle
          key={`source-${option.id || index}`}
          type="source"
          position={Position.Right}
          id={`option-${option.id || index}`}
          className={`${classes.handle} ${classes.handleSource}`}
          style={{ 
            top: `${30 + (index * 15)}%`,
            right: -6
          }}
        />
      ))}
    </Paper>
  );
};

export default MenuNode;