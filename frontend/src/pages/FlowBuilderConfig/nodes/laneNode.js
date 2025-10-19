import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { GroupWork } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #FF6B9D',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(255, 107, 157, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(255, 107, 157, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#C2185B',
      boxShadow: '0 0 0 3px rgba(255, 107, 157, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#FF6B9D',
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
  typeChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#FCE4EC',
    color: '#C2185B',
    marginRight: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  queueInfo: {
    fontSize: 11,
    color: '#333',
    backgroundColor: '#FCE4EC',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    fontWeight: 500
  },
  infoText: {
    fontSize: 11,
    color: '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5)
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#FF6B9D',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#C2185B'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const LaneNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Fila',
    queueId = '',
    queueName = '',
    transferType = 'queue',
    userName = '',
    message = ''
  } = data;

  const getTransferTypeLabel = (type) => {
    const labels = {
      queue: 'Fila',
      user: 'Usuário',
      department: 'Departamento'
    };
    return labels[type] || type;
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

  const hasConfig = queueName || userName;

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <GroupWork className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getTransferTypeLabel(transferType)}
          className={classes.typeChip}
          size="small"
        />
        
        {hasConfig ? (
          <>
            <Box className={classes.queueInfo}>
              {getDisplayTarget()}
            </Box>
            
            {message && (
              <Typography className={classes.infoText}>
                {message.length > 30 ? `${message.substring(0, 30)}...` : message}
              </Typography>
            )}
          </>
        ) : (
          <Typography className={classes.infoText} style={{ fontStyle: 'italic' }}>
            Clique para configurar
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

export default LaneNode;
