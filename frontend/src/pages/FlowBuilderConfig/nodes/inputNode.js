import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineForm, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    border: '2px solid #4facfe',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(79, 172, 254, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(79, 172, 254, 0.4)',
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
  messageText: {
    fontSize: '11px',
    color: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: '4px 8px',
    borderRadius: '4px',
    marginBottom: '8px',
    wordBreak: 'break-word',
  },
  typeChip: {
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
    background: '#4facfe',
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
  validHandle: {
    right: '-6px',
    top: '40%',
    backgroundColor: '#4CAF50',
  },
  invalidHandle: {
    right: '-6px',
    top: '70%',
    backgroundColor: '#F44336',
  },
}));

const InputNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Entrada de Dados',
    message = 'Digite sua resposta:',
    inputType = 'text',
    variable = '',
    required = true,
    validation = '',
    placeholder = '',
    enabled = true,
    timeout = 300000, // 5 minutos
    retryMessage = 'Entrada inválida. Tente novamente:',
    maxRetries = 3
  } = data;

  const getInputTypeDisplay = (type) => {
    const types = {
      text: 'Texto',
      number: 'Número',
      email: 'Email',
      phone: 'Telefone',
      date: 'Data',
      time: 'Hora',
      url: 'URL',
      password: 'Senha',
      file: 'Arquivo',
      location: 'Localização'
    };
    return types[type] || type;
  };

  const getInputTypeColor = (type) => {
    const colors = {
      text: '#2196F3',
      number: '#4CAF50',
      email: '#FF9800',
      phone: '#9C27B0',
      date: '#F44336',
      time: '#795548',
      url: '#607D8B',
      password: '#E91E63',
      file: '#009688',
      location: '#3F51B5'
    };
    return colors[type] || '#757575';
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  const getDisplayMessage = () => {
    if (message) {
      return message.length > 30 ? `${message.substring(0, 30)}...` : message;
    }
    return 'Mensagem não configurada';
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
        <AiOutlineForm className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Input Type Chip */}
      <Chip
        label={getInputTypeDisplay(inputType)}
        className={classes.typeChip}
        style={{ backgroundColor: getInputTypeColor(inputType) }}
        size="small"
      />

      {/* Required Chip */}
      {required && (
        <Chip
          label="Obrigatório"
          className={classes.typeChip}
          style={{ backgroundColor: '#F44336' }}
          size="small"
        />
      )}

      {/* Message Display */}
      <div className={classes.messageText}>
        {getDisplayMessage()}
      </div>

      {/* Content */}
      <Typography className={classes.nodeContent}>
        {variable ? `Variável: ${variable}` : 'Variável não definida'}
        {timeout && (
          <div>Timeout: {Math.round(timeout / 1000)}s</div>
        )}
      </Typography>

      {/* Valid Input Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.validHandle}`}
        id="valid"
      />

      {/* Invalid Input Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.invalidHandle}`}
        id="invalid"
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
        Válido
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
        Inválido
      </Typography>
    </div>
  );
};

export default InputNode;