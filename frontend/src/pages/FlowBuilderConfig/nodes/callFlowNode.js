import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineNodeIndex, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #9C27B0 0%, #7B1FA2 100%)',
    border: '2px solid #9C27B0',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(156, 39, 176, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(156, 39, 176, 0.4)',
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
  flowChip: {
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
  flowInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    padding: '4px 6px',
    fontSize: '10px',
    marginTop: '4px',
  },
  parameterInfo: {
    fontSize: '10px',
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: '4px',
  },
  executionMode: {
    fontSize: '10px',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: '4px',
    fontWeight: 500,
  },
}));

const CallFlowNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    name = 'Chamar Fluxo',
    flowId = '',
    flowName = '',
    parameters = {},
    returnVariables = {},
    executionMode = 'sync', // sync, async
    timeout = 30,
    onComplete = null,
    onError = null,
  } = data;

  const getExecutionModeLabel = (mode) => {
    switch (mode) {
      case 'sync': return 'SÍNCRONO';
      case 'async': return 'ASSÍNCRONO';
      default: return 'MODO';
    }
  };

  const getExecutionModeColor = (mode) => {
    switch (mode) {
      case 'sync': return '#4CAF50';
      case 'async': return '#2196F3';
      default: return '#757575';
    }
  };

  const hasValidConfig = flowId || flowName;
  const parameterCount = Object.keys(parameters || {}).length;
  const returnVariableCount = Object.keys(returnVariables || {}).length;

  return (
    <div className={classes.nodeContainer}>
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: '#9C27B0',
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
        <AiOutlineNodeIndex className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {name}
        </Typography>
      </div>

      <div className={classes.nodeContent}>
        <Chip
          label={getExecutionModeLabel(executionMode)}
          className={classes.flowChip}
          style={{
            backgroundColor: getExecutionModeColor(executionMode),
          }}
        />
        
        {(flowName || flowId) && (
          <div className={classes.flowInfo}>
            <strong>Fluxo:</strong> {flowName || `ID: ${flowId}`}
          </div>
        )}
        
        {parameterCount > 0 && (
          <div className={classes.parameterInfo}>
            <strong>Parâmetros:</strong> {parameterCount} configurado{parameterCount > 1 ? 's' : ''}
          </div>
        )}

        {returnVariableCount > 0 && (
          <div className={classes.parameterInfo}>
            <strong>Retorno:</strong> {returnVariableCount} variável{returnVariableCount > 1 ? 'eis' : ''}
          </div>
        )}

        {timeout && timeout !== 30 && (
          <div className={classes.parameterInfo}>
            <strong>Timeout:</strong> {timeout}s
          </div>
        )}

        <div className={classes.executionMode}>
          {executionMode === 'sync' ? 'Aguarda conclusão' : 'Execução em paralelo'}
        </div>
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

export default CallFlowNode;