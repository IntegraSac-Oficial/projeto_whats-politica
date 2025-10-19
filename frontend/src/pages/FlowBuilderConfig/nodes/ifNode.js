import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { DeviceHub } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #E91E63',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(233, 30, 99, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(233, 30, 99, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#C2185B',
      boxShadow: '0 0 0 3px rgba(233, 30, 99, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#E91E63',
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
  conditionBox: {
    fontSize: 11,
    color: '#333',
    backgroundColor: '#FCE4EC',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    fontFamily: 'monospace',
    wordBreak: 'break-word'
  },
  operatorChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#FCE4EC',
    color: '#C2185B',
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5),
    fontStyle: 'italic'
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#E91E63',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#C2185B'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const IfNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Condição',
    condition = '',
    operator = '=='
  } = data;

  const getOperatorLabel = (op) => {
    const labels = {
      '==': 'Igual a',
      '!=': 'Diferente de',
      '>': 'Maior que',
      '<': 'Menor que',
      '>=': 'Maior ou igual',
      '<=': 'Menor ou igual',
      'contains': 'Contém',
      'startsWith': 'Começa com'
    };
    return labels[op] || op;
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <DeviceHub className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getOperatorLabel(operator)}
          className={classes.operatorChip}
          size="small"
        />
        
        {condition ? (
          <Box className={classes.conditionBox}>
            {condition.length > 40 ? `${condition.substring(0, 40)}...` : condition}
          </Box>
        ) : (
          <Typography className={classes.infoText}>
            Clique para configurar a condição
          </Typography>
        )}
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

export default IfNode;
