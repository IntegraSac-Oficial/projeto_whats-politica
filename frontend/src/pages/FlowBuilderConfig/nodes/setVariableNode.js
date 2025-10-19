import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Code } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #00BCD4',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(0, 188, 212, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(0, 188, 212, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#0097A7',
      boxShadow: '0 0 0 3px rgba(0, 188, 212, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#00BCD4',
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
  variableChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#E0F7FA',
    color: '#00695C',
    marginBottom: theme.spacing(0.5),
    fontFamily: 'monospace',
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  valueBox: {
    fontSize: 11,
    color: '#333',
    backgroundColor: '#E0F7FA',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    fontFamily: 'monospace',
    wordBreak: 'break-word'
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
    backgroundColor: '#00BCD4',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#0097A7'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const SetVariableNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Definir Variável',
    variableName = '',
    variableValue = '',
    operation = 'set'
  } = data;

  const getOperationLabel = (op) => {
    const labels = {
      set: 'Definir',
      add: 'Somar',
      subtract: 'Subtrair',
      append: 'Concatenar'
    };
    return labels[op] || op;
  };

  const getDisplayValue = () => {
    if (!variableValue) return '';
    return variableValue.length > 30 ? `${variableValue.substring(0, 30)}...` : variableValue;
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <Code className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          Operação: {getOperationLabel(operation)}
        </Typography>
        
        {variableName ? (
          <>
            <Chip
              label={variableName}
              className={classes.variableChip}
              size="small"
            />
            
            {variableValue && (
              <Box className={classes.valueBox}>
                {getDisplayValue()}
              </Box>
            )}
          </>
        ) : (
          <Typography className={classes.infoText} style={{ fontStyle: 'italic' }}>
            Clique para configurar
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

export default SetVariableNode;
