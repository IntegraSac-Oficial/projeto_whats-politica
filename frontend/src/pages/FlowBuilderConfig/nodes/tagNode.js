import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineTag, AiOutlineCheckCircle, AiOutlineCloseCircle, AiOutlinePlus, AiOutlineMinus } from 'react-icons/ai';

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
  tagInfo: {
    fontSize: '11px',
    color: 'white',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: '4px 8px',
    borderRadius: '4px',
    marginBottom: '8px',
    wordBreak: 'break-all',
  },
  actionChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    color: '#667eea',
    marginBottom: '4px',
    marginRight: '4px',
  },
  tagChip: {
    height: '18px',
    fontSize: '9px',
    fontWeight: 500,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    color: 'white',
    margin: '2px',
    border: '1px solid rgba(255, 255, 255, 0.5)',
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
  handleRight: {
    right: '-6px',
  },
  tagsContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '2px',
    marginBottom: '8px',
    maxHeight: '60px',
    overflowY: 'auto',
  },
  actionIcon: {
    fontSize: '12px',
    marginRight: '4px',
  },
}));

const TagNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Gerenciar Tags',
    action = 'add',
    tags = [],
    tagNames = '',
    targetContact = 'current',
    contactVariable = '',
    enabled = true,
    removeAll = false,
    conditions = []
  } = data;

  const getActionDisplay = (action) => {
    const actions = {
      add: 'Adicionar',
      remove: 'Remover',
      replace: 'Substituir',
      clear: 'Limpar Todas',
      toggle: 'Alternar'
    };
    return actions[action] || action;
  };

  const getActionIcon = (action) => {
    const icons = {
      add: <AiOutlinePlus className={classes.actionIcon} />,
      remove: <AiOutlineMinus className={classes.actionIcon} />,
      replace: <AiOutlineTag className={classes.actionIcon} />,
      clear: <AiOutlineCloseCircle className={classes.actionIcon} />,
      toggle: <AiOutlineTag className={classes.actionIcon} />
    };
    return icons[action] || <AiOutlineTag className={classes.actionIcon} />;
  };

  const getActionColor = (action) => {
    const colors = {
      add: '#4CAF50',
      remove: '#F44336',
      replace: '#FF9800',
      clear: '#9E9E9E',
      toggle: '#2196F3'
    };
    return colors[action] || '#757575';
  };

  const getTargetDisplay = (target) => {
    const targets = {
      current: 'Contato Atual',
      variable: 'Por Variável',
      all: 'Todos os Contatos'
    };
    return targets[target] || target;
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  const getTagsToDisplay = () => {
    if (tags && tags.length > 0) {
      return tags;
    }
    if (tagNames) {
      return tagNames.split(',').map(tag => tag.trim()).filter(tag => tag);
    }
    return [];
  };

  const getTagsDisplay = () => {
    const tagsToShow = getTagsToDisplay();
    if (tagsToShow.length === 0) {
      return 'Nenhuma tag configurada';
    }
    
    if (action === 'clear') {
      return 'Todas as tags serão removidas';
    }

    return tagsToShow;
  };

  const getTargetInfo = () => {
    if (targetContact === 'variable' && contactVariable) {
      return `Contato: ${contactVariable}`;
    }
    return `Alvo: ${getTargetDisplay(targetContact)}`;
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
        <AiOutlineTag className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Action Chip */}
      <Box display="flex" marginBottom="8px">
        <Chip
          icon={getActionIcon(action)}
          label={getActionDisplay(action)}
          className={classes.actionChip}
          style={{ backgroundColor: getActionColor(action), color: 'white' }}
          size="small"
        />
      </Box>

      {/* Tags Display */}
      {action !== 'clear' && (
        <div className={classes.tagsContainer}>
          {Array.isArray(getTagsDisplay()) ? (
            getTagsDisplay().map((tag, index) => (
              <Chip
                key={index}
                label={tag}
                className={classes.tagChip}
                size="small"
              />
            ))
          ) : (
            <div className={classes.tagInfo}>
              {getTagsDisplay()}
            </div>
          )}
        </div>
      )}

      {/* Target Info */}
      <Typography className={classes.nodeContent}>
        {getTargetInfo()}
        {conditions && conditions.length > 0 && (
          <div>🔍 Com condições</div>
        )}
      </Typography>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleBottom}`}
        id="output"
      />
    </div>
  );
};

export default TagNode;