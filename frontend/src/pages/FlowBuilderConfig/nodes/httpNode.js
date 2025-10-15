import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineApi, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    border: '2px solid #667eea',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(102, 126, 234, 0.4)',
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
  methodChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    color: 'white',
    marginBottom: '4px',
  },
  urlText: {
    fontSize: '11px',
    color: 'rgba(255, 255, 255, 0.8)',
    wordBreak: 'break-all',
    marginBottom: '4px',
  },
  statusIndicator: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    fontSize: '16px',
  },
  handle: {
    width: '12px',
    height: '12px',
    border: '2px solid white',
    background: '#667eea',
  },
  handleTop: {
    top: '-6px',
  },
  handleBottom: {
    bottom: '-6px',
  },
  handleLeft: {
    left: '-6px',
  },
  handleRight: {
    right: '-6px',
  },
}));

const HttpNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Requisição HTTP',
    method = 'GET',
    url = '',
    headers = {},
    body = '',
    timeout = 30000,
    enabled = true,
    successCondition = '',
    errorHandling = 'continue'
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

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  return (
    <div className={classes.nodeContainer}>
      {/* Status Indicator */}
      <div className={classes.statusIndicator}>
        {getStatusIcon()}
      </div>

      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTop}`}
        id="input"
      />

      {/* Node Header */}
      <div className={classes.nodeHeader}>
        <AiOutlineApi className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Method Chip */}
      <Chip
        label={method}
        className={classes.methodChip}
        style={{ backgroundColor: getMethodColor(method) }}
        size="small"
      />

      {/* URL */}
      {url && (
        <Typography className={classes.urlText}>
          {url.length > 30 ? `${url.substring(0, 30)}...` : url}
        </Typography>
      )}

      {/* Content */}
      <Typography className={classes.nodeContent}>
        {timeout ? `Timeout: ${timeout}ms` : 'Configuração pendente'}
      </Typography>

      {/* Success Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.handleRight}`}
        id="success"
        style={{ top: '60%' }}
      />

      {/* Error Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleBottom}`}
        id="error"
      />
    </div>
  );
};

export default HttpNode;