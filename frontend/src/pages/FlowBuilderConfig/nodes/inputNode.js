import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { Input } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('input');

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    position: 'relative',
    overflow: 'visible',
    '&:hover': {
      boxShadow: `0 6px 20px ${nodeColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 3px ${nodeColor}50`
    },
    // Garantir que os estilos do ReactFlow não interfiram
    '&.react-flow__node': {
      backgroundColor: 'transparent',
      border: 'none',
      padding: 0,
      margin: 0
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing(1, 1.5),
    backgroundColor: nodeColor,
    borderRadius: '10px 10px 0 0',
    color: 'white'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    flex: 1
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
    minHeight: 40,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#f9f9f9'
    }
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  nodeContent: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    fontStyle: 'italic',
    lineHeight: 1.3,
    maxHeight: 30,
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: nodeColor,
    border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : 'white'}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  },
  emptyContent: {
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.4)' : '#bbb',
    fontStyle: 'italic',
    fontSize: 11
  },
  variableInfo: {
    fontSize: 10,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#999',
    marginTop: theme.spacing(0.5),
    fontWeight: 500
  }
}));

const InputNode = ({ data, selected, id }) => {
  const classes = useStyles();
  const theme = useTheme();

  // Function to get display information
  const getInputInfo = () => {
    console.log('InputNode - data received:', data);
    
    const result = {
      hasContent: false,
      displayText: '',
      variableText: ''
    };

    const userMessage = data?.userMessage || '';
    const variableName = data?.variableName || '';

    // Check if we have content
    if (userMessage.trim()) {
      result.hasContent = true;
      result.displayText = userMessage.length > 60 ? 
        `${userMessage.substring(0, 60)}...` : userMessage;
    }

    // Variable information
    if (variableName.trim()) {
      result.variableText = `Variável: ${variableName}`;
    } else {
      result.variableText = 'Variável não definida';
    }

    return result;
  };

  const inputInfo = getInputInfo();
  
  console.log('InputNode - inputInfo:', inputInfo);

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <Box className={classes.headerLeft}>
          <Input className={classes.nodeIcon} />
          <Typography className={classes.nodeTitle}>
            Entrada de Dados
          </Typography>
        </Box>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.label || 'Mensagem para o usuário'}
        </Typography>
        
        {inputInfo.hasContent ? (
          <Typography className={classes.nodeContent}>
            {inputInfo.displayText}
          </Typography>
        ) : (
          <Typography className={classes.emptyContent}>
            Clique para configurar a mensagem de entrada...
          </Typography>
        )}

        <Typography className={classes.variableInfo}>
          {inputInfo.variableText}
        </Typography>
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        id="input-target"
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12,
          left: '50%',
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          cursor: 'crosshair'
        }}
        isConnectable={true}
      />

      {/* Handle de saída (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="input-source"
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12,
          left: '50%',
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          cursor: 'crosshair'
        }}
        isConnectable={true}
      />
    </Paper>
  );
};

export default InputNode;