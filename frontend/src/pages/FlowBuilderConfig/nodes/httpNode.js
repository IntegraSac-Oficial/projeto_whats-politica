import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Http } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('http');

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: `0 6px 20px ${nodeColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 3px ${nodeColor}50`
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: nodeColor,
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
  methodChip: {
    fontSize: 10,
    height: 20,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  urlText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#333',
    backgroundColor: `${nodeColor}15`,
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    wordBreak: 'break-all',
    fontFamily: 'monospace'
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5),
    fontStyle: 'italic'
  },
  handle: {
    width: 24,
    height: 24,
    backgroundColor: nodeColor,
    border: `2px solid ${nodeColor}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    bottom: -12
  },
  handleTarget: {
    top: -12
  }
}));

const HttpNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();
  
  const {
    label = 'HTTP',
    method = 'GET',
    url = ''
  } = data;

  const getMethodColor = (method) => {
    const colors = {
      GET: '#4CAF50',
      POST: '#2196F3',
      PUT: '#FF9800',
      DELETE: '#F44336',
      PATCH: '#9C27B0'
    };
    return colors[method] || '#757575';
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <Http className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={method}
          className={classes.methodChip}
          style={{ backgroundColor: getMethodColor(method), color: 'white' }}
          size="small"
        />
        
        {url ? (
          <Box className={classes.urlText}>
            {url.length > 35 ? `${url.substring(0, 35)}...` : url}
          </Box>
        ) : (
          <Typography className={classes.infoText}>
            Clique para configurar a URL
          </Typography>
        )}

        <Typography className={classes.nodeLabel} style={{ marginTop: 8 }}>
          Timeout: 30000ms
        </Typography>
      </Box>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handleTarget}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12
        }}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handleSource}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12
        }}
      />
    </Paper>
  );
};

export default HttpNode;
