import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Queue } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';

// Cor da categoria IA (rosa) - sempre usada para o node
const iaCategoryColor = '#EC4899';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: `2px solid ${iaCategoryColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${iaCategoryColor}26`,
    transition: 'all 0.2s ease',
    position: 'relative',
    zIndex: 1,
    '&:hover': {
      boxShadow: `0 6px 20px ${iaCategoryColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: iaCategoryColor,
      boxShadow: `0 0 0 3px ${iaCategoryColor}50`
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: iaCategoryColor,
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
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  configBox: {
    fontSize: 14,
    fontWeight: 'bold',
    color: iaCategoryColor,
    backgroundColor: `${iaCategoryColor}15`,
    padding: theme.spacing(1),
    borderRadius: 6,
    textAlign: 'center',
    marginTop: theme.spacing(0.5)
  },
  infoChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: `${iaCategoryColor}15`,
    color: iaCategoryColor,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5)
  }
}));

const MessageBufferNode = ({ data, selected, isConnectable }) => {
  const classes = useStyles();
  const theme = useTheme();
  
  // Cor da categoria IA (rosa) - sempre usada para o node
  const currentNodeColor = iaCategoryColor;
  
  // Extrair dados do nó
  const nodeData = data.data || data;
  
  const {
    label = nodeData.name || 'Mensagem Buffer',
    timeout = 3,
    separator = ' ',
    outputVariable = 'mensagem_acumulada',
    maxMessages
  } = nodeData;

  const formatTimeout = () => {
    if (timeout < 60) {
      return `${timeout}s`;
    } else if (timeout < 3600) {
      return `${Math.floor(timeout / 60)}min`;
    } else {
      return `${Math.floor(timeout / 3600)}h`;
    }
  };

  const formatSeparator = () => {
    switch (separator) {
      case ' ':
        return 'Espaço';
      case '\n':
        return 'Quebra de linha';
      case ',':
        return 'Vírgula';
      case ';':
        return 'Ponto e vírgula';
      default:
        return separator.length > 10 ? `${separator.substring(0, 10)}...` : separator;
    }
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
      style={{
        border: `2px solid ${currentNodeColor}`,
        boxShadow: selected 
          ? `0 0 0 3px ${currentNodeColor}50` 
          : `0 4px 12px ${currentNodeColor}26`,
      }}
      onMouseEnter={(e) => {
        if (!selected) {
          e.currentTarget.style.boxShadow = `0 6px 20px ${currentNodeColor}40`;
        }
      }}
      onMouseLeave={(e) => {
        if (!selected) {
          e.currentTarget.style.boxShadow = `0 4px 12px ${currentNodeColor}26`;
        }
      }}
    >
      {/* Header */}
      <Box 
        className={classes.nodeHeader}
        style={{ backgroundColor: currentNodeColor }}
      >
        <Queue className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={`Timeout: ${formatTimeout()}`}
          className={classes.infoChip}
          size="small"
        />
        
        <Box className={classes.configBox}>
          📦 {formatSeparator()}
        </Box>

        {maxMessages && (
          <Typography className={classes.infoText}>
            🔢 Máx: {maxMessages} mensagens
          </Typography>
        )}

        <Typography className={classes.infoText}>
          📤 Var: {outputVariable}
        </Typography>
      </Box>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${currentNodeColor}`,
          top: -12,
          left: '50%',
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          cursor: 'crosshair'
        }}
        isConnectable={isConnectable}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        id="default"
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${currentNodeColor}`,
          bottom: -12,
          left: '50%',
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          cursor: 'crosshair'
        }}
        isConnectable={isConnectable !== false}
      />
    </Paper>
  );
};

export default MessageBufferNode;

