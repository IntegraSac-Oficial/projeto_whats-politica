import React, { useState, useRef, useEffect } from 'react';
import { 
  getBezierPath, 
  getEdgeCenter, 
  EdgeLabelRenderer,
  BaseEdge,
  EdgeProps,
  Position
} from 'reactflow';
import {
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Box,
  Typography
} from '@material-ui/core';
import {
  Delete,
  Edit,
  Visibility,
  MoreVert,
  PlayArrow,
  Pause,
  Speed,
  Timeline,
  BrokenImage,
  CheckCircle,
  Error,
  Warning,
  Info
} from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  edgePath: {
    strokeWidth: 2,
    transition: 'all 0.3s ease',
    cursor: 'pointer',
    '&:hover': {
      strokeWidth: 4,
      stroke: '#00bcd4 !important',
      filter: 'drop-shadow(0 0 8px rgba(0, 188, 212, 0.8))',
      opacity: 1
    },
    '&.animated': {
      strokeDasharray: '5,5',
      animation: '$flowAnimation 2s linear infinite'
    },
    '&.active': {
      strokeWidth: 4,
      stroke: '#ff5722 !important',
      filter: 'drop-shadow(0 0 8px rgba(255, 87, 34, 0.8))',
      opacity: 1
    },
    '&.error': {
      stroke: '#f44336',
      strokeDasharray: '3,3'
    },
    '&.warning': {
      stroke: '#ff9800',
      strokeDasharray: '4,2'
    },
    '&.success': {
      stroke: '#4caf50'
    }
  },
  '@keyframes flowAnimation': {
    '0%': {
      strokeDashoffset: 0
    },
    '100%': {
      strokeDashoffset: 10
    }
  },
  '@keyframes pulseAnimation': {
    '0%, 100%': {
      opacity: 1,
      transform: 'scale(1)'
    },
    '50%': {
      opacity: 0.7,
      transform: 'scale(1.1)'
    }
  },
  edgeButton: {
    width: 24,
    height: 24,
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'white',
    border: theme.palette.type === 'dark' 
      ? '2px solid rgba(255, 255, 255, 0.3)' 
      : '2px solid #1976d2',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    color: theme.palette.type === 'dark' ? 'rgba(0, 0, 0, 0.87)' : 'rgba(0, 0, 0, 0.54)',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#1976d2',
      color: theme.palette.type === 'dark' ? 'rgba(0, 0, 0, 0.87)' : 'white',
      transform: 'scale(1.1)',
      borderColor: theme.palette.type === 'dark' ? '#fff' : '#1976d2'
    },
    '&.menu-open': {
      backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#1976d2',
      color: theme.palette.type === 'dark' ? 'rgba(0, 0, 0, 0.87)' : 'white',
      borderColor: theme.palette.type === 'dark' ? '#fff' : '#1976d2'
    }
  },
  edgeLabel: {
    backgroundColor: 'white',
    border: '1px solid #e0e0e0',
    borderRadius: 12,
    padding: '4px 8px',
    fontSize: 12,
    fontWeight: 500,
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    maxWidth: 120,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  conditionLabel: {
    backgroundColor: '#e3f2fd',
    borderColor: '#1976d2',
    color: '#1976d2'
  },
  errorLabel: {
    backgroundColor: '#ffebee',
    borderColor: '#f44336',
    color: '#f44336'
  },
  warningLabel: {
    backgroundColor: '#fff3e0',
    borderColor: '#ff9800',
    color: '#ff9800'
  },
  successLabel: {
    backgroundColor: '#e8f5e8',
    borderColor: '#4caf50',
    color: '#4caf50'
  },
  flowIndicator: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    backgroundColor: '#1976d2',
    animation: '$pulseAnimation 1.5s ease-in-out infinite'
  },
  menu: {
    '& .MuiPaper-root': {
      borderRadius: 8,
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
    }
  }
}));

const EDGE_TYPES = {
  default: { color: '#2196f3', label: 'Padrão' },
  condition: { color: '#1976d2', label: 'Condição' },
  success: { color: '#4caf50', label: 'Sucesso' },
  error: { color: '#f44336', label: 'Erro' },
  warning: { color: '#ff9800', label: 'Aviso' },
  timeout: { color: '#9c27b0', label: 'Timeout' },
  fallback: { color: '#607d8b', label: 'Fallback' }
};

export default function CustomAnimatedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  data = {},
  markerEnd,
  selected,
  animated = false
}) {
  const classes = useStyles();
  const theme = useTheme();
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [isHovered, setIsHovered] = useState(false);
  const [flowActive, setFlowActive] = useState(false);
  const animationRef = useRef(null);

  const {
    label,
    condition,
    edgeType = 'default',
    status,
    executionCount = 0,
    lastExecuted,
    onEdit,
    onDelete,
    onView,
    showFlowIndicator = false,
    customColor,
    thickness = 2,
    dashPattern,
    interactive = true
  } = data;

  useEffect(() => {
    if (animated && showFlowIndicator) {
      setFlowActive(true);
      const timer = setTimeout(() => setFlowActive(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [animated, showFlowIndicator]);

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const edgeConfig = EDGE_TYPES[edgeType] || EDGE_TYPES.default;
  const edgeColor = customColor || edgeConfig.color;

  const getEdgeClasses = () => {
    let classes_list = [classes.edgePath];
    
    if (animated || flowActive) classes_list.push('animated');
    if (selected || isHovered) classes_list.push('active');
    if (status === 'error') classes_list.push('error');
    if (status === 'warning') classes_list.push('warning');
    if (status === 'success') classes_list.push('success');
    
    return classes_list.join(' ');
  };

  const getLabelClasses = () => {
    let labelClasses = [classes.edgeLabel];
    
    if (edgeType === 'condition') labelClasses.push(classes.conditionLabel);
    if (status === 'error') labelClasses.push(classes.errorLabel);
    if (status === 'warning') labelClasses.push(classes.warningLabel);
    if (status === 'success') labelClasses.push(classes.successLabel);
    
    return labelClasses.join(' ');
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'success': return <CheckCircle style={{ fontSize: 14 }} />;
      case 'error': return <Error style={{ fontSize: 14 }} />;
      case 'warning': return <Warning style={{ fontSize: 14 }} />;
      case 'running': return <PlayArrow style={{ fontSize: 14 }} />;
      default: return null;
    }
  };

  const handleMenuOpen = (event) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const handleEdit = () => {
    handleMenuClose();
    onEdit && onEdit(id);
  };

  const handleDelete = () => {
    handleMenuClose();
    onDelete && onDelete(id);
  };

  const handleView = () => {
    handleMenuClose();
    onView && onView(id);
  };

  const edgeStyle = {
    strokeWidth: thickness,
    strokeDasharray: dashPattern,
    ...style,
    // Só define a cor se não estiver em hover ou selecionado
    ...(!(selected || isHovered) && { stroke: edgeColor })
  };

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={edgeStyle}
        className={getEdgeClasses()}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      />

      {/* Flow Indicator */}
      {showFlowIndicator && flowActive && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY - 20}px)`,
              pointerEvents: 'none'
            }}
          >
            <div className={classes.flowIndicator} />
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Edge Label */}
      {(label || condition || status) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all'
            }}
          >
            <div className={getLabelClasses()}>
              {getStatusIcon()}
              <span>
                {condition || label || edgeConfig.label}
              </span>
              {executionCount > 0 && (
                <Chip 
                  label={executionCount} 
                  size="small" 
                  style={{ 
                    height: 16, 
                    fontSize: 10,
                    marginLeft: 4
                  }} 
                />
              )}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Interactive Button */}
      {interactive && (selected || isHovered) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY + (label ? 25 : 0)}px)`,
              pointerEvents: 'all'
            }}
          >
            <Tooltip title="Opções da conexão">
              <div
                className={`${classes.edgeButton} ${menuAnchor ? 'menu-open' : ''}`}
                onClick={handleMenuOpen}
                onMouseEnter={(e) => {
                  const icon = e.currentTarget.querySelector('svg');
                  if (icon) {
                    icon.style.color = theme.palette.type === 'dark' 
                      ? (menuAnchor ? 'rgba(0, 0, 0, 0.87)' : 'rgba(0, 0, 0, 0.87)')
                      : 'white';
                  }
                }}
                onMouseLeave={(e) => {
                  const icon = e.currentTarget.querySelector('svg');
                  if (icon) {
                    icon.style.color = theme.palette.type === 'dark' 
                      ? 'rgba(0, 0, 0, 0.87)' 
                      : 'rgba(0, 0, 0, 0.54)';
                  }
                }}
              >
                <MoreVert 
                  style={{ 
                    fontSize: 14,
                    color: theme.palette.type === 'dark' 
                      ? (menuAnchor ? 'rgba(0, 0, 0, 0.87)' : 'rgba(0, 0, 0, 0.87)')
                      : 'rgba(0, 0, 0, 0.54)'
                  }} 
                />
              </div>
            </Tooltip>
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        className={classes.menu}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'center',
        }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
      >
        {onView && (
          <MenuItem onClick={handleView}>
            <ListItemIcon>
              <Visibility fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Visualizar" />
          </MenuItem>
        )}
        
        {onEdit && (
          <MenuItem onClick={handleEdit}>
            <ListItemIcon>
              <Edit fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Editar" />
          </MenuItem>
        )}
        
        <MenuItem disabled>
          <ListItemIcon>
            <Timeline fontSize="small" />
          </ListItemIcon>
          <ListItemText 
            primary="Estatísticas" 
            secondary={`${executionCount} execuções`}
          />
        </MenuItem>
        
        {lastExecuted && (
          <MenuItem disabled>
            <ListItemIcon>
              <Speed fontSize="small" />
            </ListItemIcon>
            <ListItemText 
              primary="Última execução" 
              secondary={new Date(lastExecuted).toLocaleString()}
            />
          </MenuItem>
        )}
        
        {onDelete && (
          <>
            <MenuItem divider />
            <MenuItem onClick={handleDelete} style={{ color: '#f44336' }}>
              <ListItemIcon>
                <Delete fontSize="small" style={{ color: '#f44336' }} />
              </ListItemIcon>
              <ListItemText primary="Excluir" />
            </MenuItem>
          </>
        )}
      </Menu>
    </>
  );
}

// Componente para Edge Customizado com Condições
export function ConditionalEdge(props) {
  return (
    <CustomAnimatedEdge
      {...props}
      data={{
        ...props.data,
        edgeType: 'condition',
        interactive: true
      }}
    />
  );
}

// Componente para Edge de Erro
export function ErrorEdge(props) {
  return (
    <CustomAnimatedEdge
      {...props}
      data={{
        ...props.data,
        edgeType: 'error',
        status: 'error',
        interactive: true
      }}
    />
  );
}

// Componente para Edge de Sucesso
export function SuccessEdge(props) {
  return (
    <CustomAnimatedEdge
      {...props}
      data={{
        ...props.data,
        edgeType: 'success',
        status: 'success',
        interactive: true
      }}
    />
  );
}

// Componente para Edge Animado
export function AnimatedFlowEdge(props) {
  return (
    <CustomAnimatedEdge
      {...props}
      animated={true}
      data={{
        ...props.data,
        showFlowIndicator: true,
        interactive: true
      }}
    />
  );
}

// Hook para gerenciar edges customizados
export function useCustomEdges() {
  const [edges, setEdges] = useState([]);

  const addEdge = (edge) => {
    setEdges(prev => [...prev, {
      ...edge,
      type: 'custom',
      data: {
        executionCount: 0,
        status: 'default',
        ...edge.data
      }
    }]);
  };

  const updateEdge = (edgeId, updates) => {
    setEdges(prev => prev.map(edge => 
      edge.id === edgeId 
        ? { ...edge, data: { ...edge.data, ...updates } }
        : edge
    ));
  };

  const removeEdge = (edgeId) => {
    setEdges(prev => prev.filter(edge => edge.id !== edgeId));
  };

  const animateEdge = (edgeId, duration = 3000) => {
    updateEdge(edgeId, { showFlowIndicator: true });
    setTimeout(() => {
      updateEdge(edgeId, { showFlowIndicator: false });
    }, duration);
  };

  const incrementExecutionCount = (edgeId) => {
    setEdges(prev => prev.map(edge => 
      edge.id === edgeId 
        ? { 
            ...edge, 
            data: { 
              ...edge.data, 
              executionCount: (edge.data.executionCount || 0) + 1,
              lastExecuted: new Date().toISOString()
            } 
          }
        : edge
    ));
  };

  return {
    edges,
    setEdges,
    addEdge,
    updateEdge,
    removeEdge,
    animateEdge,
    incrementExecutionCount
  };
}

// Tipos de edge disponíveis para o React Flow
export const customEdgeTypes = {
  custom: CustomAnimatedEdge,
  conditional: ConditionalEdge,
  error: ErrorEdge,
  success: SuccessEdge,
  animated: AnimatedFlowEdge
};