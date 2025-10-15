import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineDatabase, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #2196F3 0%, #1976D2 100%)',
    border: '2px solid #2196F3',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(33, 150, 243, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(33, 150, 243, 0.4)',
      transform: 'translateY(-2px)',
    },
    transition: 'all 0.3s ease',
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '8px',
    gap: '8px',
  },
  nodeIcon: {
    fontSize: '20px',
    color: 'white',
  },
  nodeTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: 'white',
    margin: 0,
  },
  nodeContent: {
    fontSize: '12px',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: '8px',
    lineHeight: 1.4,
  },
  queryChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    color: 'white',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: '4px',
    '& .MuiChip-label': {
      color: 'white',
    },
  },
  statusIndicator: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    fontSize: '16px',
  },
  queryPreview: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    padding: '4px 6px',
    fontSize: '10px',
    fontFamily: 'monospace',
    marginTop: '4px',
    maxHeight: '40px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  connectionInfo: {
    fontSize: '10px',
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: '4px',
  },
}));

const SqlNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    name = 'Consulta SQL',
    query = '',
    database = '',
    connection = '',
    timeout = 30,
    variables = {},
    onSuccess = null,
    onError = null,
  } = data;

  const getQueryType = (query) => {
    if (!query) return 'QUERY';
    const trimmed = query.trim().toUpperCase();
    if (trimmed.startsWith('SELECT')) return 'SELECT';
    if (trimmed.startsWith('INSERT')) return 'INSERT';
    if (trimmed.startsWith('UPDATE')) return 'UPDATE';
    if (trimmed.startsWith('DELETE')) return 'DELETE';
    if (trimmed.startsWith('CREATE')) return 'CREATE';
    if (trimmed.startsWith('DROP')) return 'DROP';
    if (trimmed.startsWith('ALTER')) return 'ALTER';
    return 'QUERY';
  };

  const getQueryTypeColor = (type) => {
    switch (type) {
      case 'SELECT': return '#4CAF50';
      case 'INSERT': return '#2196F3';
      case 'UPDATE': return '#FF9800';
      case 'DELETE': return '#F44336';
      case 'CREATE': return '#9C27B0';
      case 'DROP': return '#F44336';
      case 'ALTER': return '#FF5722';
      default: return '#757575';
    }
  };

  const queryType = getQueryType(query);
  const hasValidConfig = query && database;

  return (
    <div className={classes.nodeContainer}>
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: '#2196F3',
          border: '2px solid white',
          width: '12px',
          height: '12px',
        }}
      />
      
      <div className={classes.statusIndicator}>
        {hasValidConfig ? (
          <AiOutlineCheckCircle style={{ color: '#4CAF50' }} />
        ) : (
          <AiOutlineCloseCircle style={{ color: '#F44336' }} />
        )}
      </div>

      <div className={classes.nodeHeader}>
        <AiOutlineDatabase className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {name}
        </Typography>
      </div>

      <div className={classes.nodeContent}>
        <Chip
          label={queryType}
          className={classes.queryChip}
          style={{
            backgroundColor: getQueryTypeColor(queryType),
          }}
        />
        
        {database && (
          <div className={classes.connectionInfo}>
            <strong>DB:</strong> {database}
          </div>
        )}
        
        {connection && (
          <div className={classes.connectionInfo}>
            <strong>Conexão:</strong> {connection}
          </div>
        )}

        {query && (
          <div className={classes.queryPreview}>
            {query.length > 50 ? `${query.substring(0, 50)}...` : query}
          </div>
        )}

        {timeout && timeout !== 30 && (
          <div className={classes.connectionInfo}>
            <strong>Timeout:</strong> {timeout}s
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        id="success"
        style={{
          background: '#4CAF50',
          border: '2px solid white',
          width: '12px',
          height: '12px',
          left: '25%',
        }}
      />
      
      <Handle
        type="source"
        position={Position.Bottom}
        id="error"
        style={{
          background: '#F44336',
          border: '2px solid white',
          width: '12px',
          height: '12px',
          left: '75%',
        }}
      />
    </div>
  );
};

export default SqlNode;