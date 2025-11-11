import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip, IconButton } from '@material-ui/core';
import { Storage, FileCopy, Delete } from '@material-ui/icons';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('sql');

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
  actionButtons: {
    display: 'flex',
    gap: theme.spacing(0.5)
  },
  actionButton: {
    padding: 4,
    color: 'white',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.1)'
    }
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
  queryChip: {
    fontSize: 10,
    height: 20,
    marginBottom: theme.spacing(0.5),
    backgroundColor: nodeColor,
    color: 'white',
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  queryText: {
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
  }
}));

const SqlNode = ({ data, selected, id }) => {
  const classes = useStyles();
  const theme = useTheme();

  const truncateQuery = (query, maxLength = 50) => {
    if (!query) return 'Nenhuma query definida';
    return query.length > maxLength ? `${query.substring(0, maxLength)}...` : query;
  };

  const handleDuplicate = (e) => {
    e.stopPropagation();
    if (data?.onDuplicate) {
      data.onDuplicate(id);
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (data?.onDelete) {
      data.onDelete(id);
    }
  };

  return (
    <div className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}>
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
      
      <div className={classes.nodeHeader}>
        <Storage className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {data?.label || 'Consulta SQL'}
        </Typography>
        
        {!(data?.onDuplicate || data?.onDelete) && (
          <div className={classes.actionButtons}>
            <IconButton 
              className={classes.actionButton}
              onClick={handleDuplicate}
              size="small"
              title="Duplicar"
            >
              <FileCopy />
            </IconButton>
            <IconButton 
              className={classes.actionButton}
              onClick={handleDelete}
              size="small"
              title="Deletar"
            >
              <Delete />
            </IconButton>
          </div>
        )}
      </div>
      
      <div className={classes.nodeBody}>
        <Chip 
          label={data?.database || data?.type || 'SQL'}
          className={classes.queryChip}
          size="small"
        />
        
        {data?.query ? (
          <div className={classes.queryText}>
            {truncateQuery(data.query, 100)}
          </div>
        ) : (
          <div className={classes.infoText}>
            Nenhuma query definida
          </div>
        )}
      </div>
      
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
    </div>
  );
};

export default memo(SqlNode);
