import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Http } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #5C6BC0',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(92, 107, 192, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(92, 107, 192, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#3F51B5',
      boxShadow: '0 0 0 3px rgba(92, 107, 192, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#5C6BC0',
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
    color: '#333',
    backgroundColor: '#E8EAF6',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    wordBreak: 'break-all',
    fontFamily: 'monospace'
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
    backgroundColor: '#5C6BC0',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#3F51B5'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const HttpNode = ({ data, selected }) => {
  const classes = useStyles();
  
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

export default HttpNode;
