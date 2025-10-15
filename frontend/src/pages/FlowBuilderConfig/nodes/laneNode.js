import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineTeam, AiOutlineCheckCircle, AiOutlineCloseCircle, AiOutlineUser } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    border: '2px solid #fa709a',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(250, 112, 154, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(250, 112, 154, 0.4)',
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
  queueInfo: {
    fontSize: '11px',
    color: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: '4px 8px',
    borderRadius: '4px',
    marginBottom: '8px',
    wordBreak: 'break-word',
  },
  priorityChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    color: 'white',
    marginBottom: '4px',
    marginRight: '4px',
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
    background: '#fa709a',
  },
  handleTop: {
    top: '-6px',
  },
  handleBottom: {
    bottom: '-6px',
  },
  handleRight: {
    right: '-6px',
  },
  successHandle: {
    right: '-6px',
    top: '40%',
    backgroundColor: '#4CAF50',
  },
  errorHandle: {
    right: '-6px',
    top: '70%',
    backgroundColor: '#F44336',
  },
  agentCount: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '10px',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: '4px',
  },
}));

const LaneNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Fila/Departamento',
    queueId = '',
    queueName = '',
    priority = 'normal',
    transferType = 'queue',
    userId = '',
    userName = '',
    message = '',
    enabled = true,
    waitingMessage = 'Aguarde, você será atendido em breve...',
    maxWaitTime = 300000, // 5 minutos
    onlineAgents = 0,
    totalAgents = 0
  } = data;

  const getPriorityColor = (priority) => {
    const colors = {
      low: '#4CAF50',
      normal: '#2196F3',
      high: '#FF9800',
      urgent: '#F44336'
    };
    return colors[priority] || '#757575';
  };

  const getPriorityDisplay = (priority) => {
    const displays = {
      low: 'Baixa',
      normal: 'Normal',
      high: 'Alta',
      urgent: 'Urgente'
    };
    return displays[priority] || priority;
  };

  const getTransferTypeDisplay = (type) => {
    const types = {
      queue: 'Fila',
      user: 'Usuário',
      department: 'Departamento'
    };
    return types[type] || type;
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  const getDisplayTarget = () => {
    if (transferType === 'user' && userName) {
      return userName;
    }
    if (queueName) {
      return queueName;
    }
    return 'Destino não configurado';
  };

  const getDisplayMessage = () => {
    if (message) {
      return message.length > 25 ? `${message.substring(0, 25)}...` : message;
    }
    return waitingMessage.length > 25 ? `${waitingMessage.substring(0, 25)}...` : waitingMessage;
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
        <AiOutlineTeam className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Transfer Type and Priority Chips */}
      <Box display="flex" gap="4px" marginBottom="4px">
        <Chip
          label={getTransferTypeDisplay(transferType)}
          className={classes.priorityChip}
          size="small"
        />
        <Chip
          label={getPriorityDisplay(priority)}
          className={classes.priorityChip}
          style={{ backgroundColor: getPriorityColor(priority) }}
          size="small"
        />
      </Box>

      {/* Queue/User Info */}
      <div className={classes.queueInfo}>
        {getDisplayTarget()}
      </div>

      {/* Message Display */}
      <Typography className={classes.nodeContent}>
        {getDisplayMessage()}
      </Typography>

      {/* Agent Count (for queues) */}
      {transferType === 'queue' && (
        <div className={classes.agentCount}>
          <AiOutlineUser size={12} />
          <span>{onlineAgents}/{totalAgents} agentes</span>
        </div>
      )}

      {/* Success Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.successHandle}`}
        id="success"
      />

      {/* Error Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.errorHandle}`}
        id="error"
      />

      {/* Timeout Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleBottom}`}
        id="timeout"
      />

      {/* Labels for handles */}
      <Typography 
        style={{ 
          position: 'absolute', 
          right: '20px', 
          top: '35%', 
          fontSize: '10px',
          color: 'rgba(255, 255, 255, 0.8)'
        }}
      >
        Transferido
      </Typography>
      <Typography 
        style={{ 
          position: 'absolute', 
          right: '20px', 
          top: '65%', 
          fontSize: '10px',
          color: 'rgba(255, 255, 255, 0.8)'
        }}
      >
        Erro
      </Typography>
    </div>
  );
};

export default LaneNode;