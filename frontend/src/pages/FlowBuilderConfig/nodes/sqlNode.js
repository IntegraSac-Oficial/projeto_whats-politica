import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Storage } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #1976D2',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(25, 118, 210, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#1565C0',
      boxShadow: '0 0 0 3px rgba(25, 118, 210, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#1976D2',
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
  queryChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#E3F2FD',
    color: '#0D47A1',
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  queryBox: {
    fontSize: 10,
    color: '#333',
    backgroundColor: '#E3F2FD',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    fontFamily: 'monospace',
    maxHeight: 40,
    overflow: 'hidden',
    textOverflow: 'ellipsis'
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
    backgroundColor: '#1976D2',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#1565C0'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const SqlNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    name = 'Consulta SQL',
    query = '',
    database = ''
  } = data;

  const getQueryType = (query) => {
    if (!query) return 'QUERY';
    const trimmed = query.trim().toUpperCase();
    if (trimmed.startsWith('SELECT')) return 'SELECT';
    if (trimmed.startsWith('INSERT')) return 'INSERT';
    if (trimmed.startsWith('UPDATE')) return 'UPDATE';
    if (trimmed.startsWith('DELETE')) return 'DELETE';
    return 'QUERY';
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <Storage className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {name}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getQueryType(query)}
          className={classes.queryChip}
          size="small"
        />
        
        {database && (
          <Typography className={classes.nodeLabel}>
            BD: {database}
          </Typography>
        )}
        
        {query ? (
          <Box className={classes.queryBox}>
            {query.length > 60 ? `${query.substring(0, 60)}...` : query}
          </Box>
        ) : (
          <Typography className={classes.infoText}>
            Clique para configurar a query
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

export default SqlNode;
