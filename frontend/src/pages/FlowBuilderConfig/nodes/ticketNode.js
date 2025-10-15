import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineFileText, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #FF9800 0%, #F57C00 100%)',
    border: '2px solid #FF9800',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(255, 152, 0, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(255, 152, 0, 0.4)',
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
  actionChip: {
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
  ticketInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    padding: '4px 6px',
    fontSize: '10px',
    marginTop: '4px',
  },
  departmentInfo: {
    fontSize: '10px',
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: '4px',
  },
}));

const TicketNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    name = 'Sistema de Tickets',
    action = 'create',
    title = '',
    description = '',
    department = '',
    priority = 'medium',
    assignTo = '',
    tags = [],
    customFields = {},
  } = data;

  const getActionType = (action) => {
    switch (action) {
      case 'create': return 'CRIAR';
      case 'update': return 'ATUALIZAR';
      case 'close': return 'FECHAR';
      case 'assign': return 'ATRIBUIR';
      case 'comment': return 'COMENTAR';
      case 'status': return 'STATUS';
      default: return 'AÇÃO';
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'create': return '#4CAF50';
      case 'update': return '#2196F3';
      case 'close': return '#F44336';
      case 'assign': return '#9C27B0';
      case 'comment': return '#FF5722';
      case 'status': return '#607D8B';
      default: return '#757575';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'high': return '#F44336';
      case 'urgent': return '#E91E63';
      default: return '#757575';
    }
  };

  const actionType = getActionType(action);
  const hasValidConfig = action && (action !== 'create' || title);

  return (
    <div className={classes.nodeContainer}>
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: '#FF9800',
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
        <AiOutlineFileText className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {name}
        </Typography>
      </div>

      <div className={classes.nodeContent}>
        <Chip
          label={actionType}
          className={classes.actionChip}
          style={{
            backgroundColor: getActionColor(action),
          }}
        />
        
        {title && (
          <div className={classes.ticketInfo}>
            <strong>Título:</strong> {title.length > 30 ? `${title.substring(0, 30)}...` : title}
          </div>
        )}
        
        {department && (
          <div className={classes.departmentInfo}>
            <strong>Departamento:</strong> {department}
          </div>
        )}

        {priority && action === 'create' && (
          <div className={classes.departmentInfo}>
            <strong>Prioridade:</strong> 
            <span style={{ color: getPriorityColor(priority), marginLeft: '4px' }}>
              {priority.toUpperCase()}
            </span>
          </div>
        )}

        {assignTo && (
          <div className={classes.departmentInfo}>
            <strong>Atribuir para:</strong> {assignTo}
          </div>
        )}

        {tags && tags.length > 0 && (
          <div className={classes.departmentInfo}>
            <strong>Tags:</strong> {tags.slice(0, 2).join(', ')}
            {tags.length > 2 && '...'}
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

export default TicketNode;