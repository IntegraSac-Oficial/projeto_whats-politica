import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip, IconButton } from '@material-ui/core';
import { Storage, FileCopy, Delete } from '@material-ui/icons';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #4CAF50',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(76, 175, 80, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(76, 175, 80, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#388E3C',
      boxShadow: '0 0 0 3px rgba(76, 175, 80, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#4CAF50',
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
    color: '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  queryChip: {
    fontSize: 10,
    height: 20,
    marginBottom: theme.spacing(0.5),
    backgroundColor: '#4CAF50',
    color: 'white',
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  queryText: {
    fontSize: 11,
    color: '#333',
    backgroundColor: '#E8F5E8',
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
    backgroundColor: '#4CAF50',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#388E3C'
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
        className={`${classes.handle} ${classes.handleTarget}`}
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
        className={`${classes.handle} ${classes.handleSource}`}
      />
    </div>
  );
};

export default memo(SqlNode);
