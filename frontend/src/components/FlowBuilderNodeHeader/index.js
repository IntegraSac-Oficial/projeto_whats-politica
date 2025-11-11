import React, { useState, useEffect, useRef } from 'react';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Box, IconButton, InputBase, Tooltip, Divider } from '@material-ui/core';
import { 
  FiEdit2 as EditIcon,
  FiCheck as CheckIcon,
  FiX as CloseIcon,
  FiTrash2 as DeleteIcon,
  FiCopy as ContentCopyIcon,
  FiLayers as DuplicateIcon
} from 'react-icons/fi';

const useStyles = makeStyles((theme) => ({
  overlay: {
    position: 'absolute',
    top: '-50px',
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.98)' 
      : 'rgba(255, 255, 255, 0.98)',
    backdropFilter: 'blur(12px)',
    border: theme.palette.type === 'dark' 
      ? '1px solid rgba(255, 255, 255, 0.15)' 
      : '1px solid rgba(226, 232, 240, 0.9)',
    borderRadius: 20,
    padding: '2px 4px',
    boxShadow: theme.palette.type === 'dark' 
      ? '0 2px 12px rgba(0, 0, 0, 0.4), 0 1px 3px rgba(0, 0, 0, 0.3)' 
      : '0 2px 12px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.06)',
    opacity: 0,
    pointerEvents: 'auto',
    transition: 'opacity 0.15s ease-in-out',
    zIndex: 1000,
    whiteSpace: 'nowrap',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    '&.is-hovered': {
      opacity: 1
    },
    '&:hover': {
      opacity: 1
    },
    '&::before': {
      content: '""',
      position: 'absolute',
      top: '100%',
      left: '50%',
      transform: 'translateX(-50%)',
      width: '300px',
      height: '30px',
      pointerEvents: 'auto'
    }
  },
  nameSection: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 8px',
    minWidth: 60,
    maxWidth: 120,
    flexShrink: 0
  },
  nameText: {
    fontSize: 11,
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    letterSpacing: '-0.01em',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    lineHeight: 1.4,
    cursor: 'pointer',
    '&:hover': {
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 1)' : '#0f172a'
    }
  },
  nameInput: {
    fontSize: 11,
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    letterSpacing: '-0.01em',
    padding: 0,
    minWidth: 60,
    maxWidth: 120,
    '& input': {
      padding: '2px 4px',
      fontSize: 11,
      fontWeight: 600,
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b'
    }
  },
  idSection: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 8px',
    fontSize: 10,
    fontWeight: 500,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
    letterSpacing: '-0.01em',
    maxWidth: 130,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    lineHeight: 1.4
  },
  actions: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0,
    flexShrink: 0
  },
  divider: {
    height: 20,
    margin: '0 2px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.15)' 
      : 'rgba(226, 232, 240, 0.8)'
  },
  iconBtn: {
    width: 22,
    height: 22,
    padding: 4,
    borderRadius: 4,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
    backgroundColor: 'transparent',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.1)' 
        : '#f1f5f9',
      color: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.9)' 
        : '#334155'
    },
    '&:active': {
      transform: 'scale(0.92)',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.15)' 
        : '#e2e8f0'
    },
    '& svg': {
      width: 13,
      height: 13
    }
  },
  iconBtnPrimary: {
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(37, 99, 235, 0.2)' 
        : '#dbeafe',
      color: theme.palette.type === 'dark' 
        ? '#60a5fa' 
        : '#2563eb'
    }
  },
  iconBtnDanger: {
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(220, 38, 38, 0.2)' 
        : '#fee2e2',
      color: theme.palette.type === 'dark' 
        ? '#f87171' 
        : '#dc2626'
    }
  },
  iconBtnSuccess: {
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(5, 150, 105, 0.2)' 
        : '#d1fae5',
      color: theme.palette.type === 'dark' 
        ? '#34d399' 
        : '#059669'
    }
  }
}));

const FlowBuilderNodeHeader = ({ id, name, onUpdateLabel, onDelete, onDuplicate }) => {
  const classes = useStyles();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name || '');
  const [isHovered, setIsHovered] = useState(false);
  const inputRef = useRef(null);
  const hideTimeoutRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    const styleId = 'node-header-global-style';
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = `
        .node-header-parent:hover .node-header-overlay {
          opacity: 1 !important;
        }
        .node-header-overlay.is-hovered {
          opacity: 1 !important;
        }
      `;
      document.head.appendChild(styleEl);
    }
  }, []);

  useEffect(() => {
    setValue(name || '');
  }, [name]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!headerRef.current) return;
      
      const header = headerRef.current;
      const parent = header.closest('.node-header-parent');
      
      if (header && parent) {
        const headerRect = header.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();
        
        // Expandir a área do header para incluir uma zona de buffer
        const headerBuffer = {
          left: headerRect.left - 20,
          right: headerRect.right + 20,
          top: headerRect.top - 20,
          bottom: headerRect.bottom + 20
        };
        
        const isOverHeader = 
          e.clientX >= headerBuffer.left && 
          e.clientX <= headerBuffer.right && 
          e.clientY >= headerBuffer.top && 
          e.clientY <= headerBuffer.bottom;
        
        const isOverParent = 
          e.clientX >= parentRect.left && 
          e.clientX <= parentRect.right && 
          e.clientY >= parentRect.top && 
          e.clientY <= parentRect.bottom;
        
        if (isOverHeader || isOverParent) {
          if (hideTimeoutRef.current) {
            clearTimeout(hideTimeoutRef.current);
            hideTimeoutRef.current = null;
          }
          setIsHovered(true);
        } else {
          // Se o mouse saiu da área, aguarda um pouco antes de esconder
          if (hideTimeoutRef.current) {
            clearTimeout(hideTimeoutRef.current);
          }
          hideTimeoutRef.current = setTimeout(() => {
            setIsHovered(false);
          }, 200);
        }
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleSave = (e) => {
    if (e) e.stopPropagation();
    if (!value || value === name) {
      setEditing(false);
      return;
    }
    onUpdateLabel && onUpdateLabel(id, value);
    setEditing(false);
  };

  const handleCancel = (e) => {
    e.stopPropagation();
    setValue(name || '');
    setEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setValue(name || '');
      setEditing(false);
    }
  };

  const copyId = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(id));
    } catch (err) {
      console.warn('Clipboard failed:', err);
    }
  };

  const handleMouseEnter = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    hideTimeoutRef.current = setTimeout(() => {
      setIsHovered(false);
    }, 200);
  };

  const handleDuplicate = (e) => {
    e.stopPropagation();
    onDuplicate && onDuplicate(id);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete && onDelete(id);
  };

  const handleEdit = (e) => {
    e.stopPropagation();
    setEditing(true);
  };

  return (
    <Box 
      ref={headerRef}
      className={`${classes.overlay} node-header-overlay ${isHovered ? 'is-hovered' : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Seção do Nome */}
      <Box className={classes.nameSection}>
        {editing ? (
          <>
            <InputBase
              inputRef={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={handleKeyDown}
              className={classes.nameInput}
              placeholder="Nome do nó"
            />
            <Tooltip title="Salvar">
              <IconButton 
                className={`${classes.iconBtn} ${classes.iconBtnSuccess}`} 
                size="small" 
                onClick={handleSave}
              >
                <CheckIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Cancelar">
              <IconButton 
                className={classes.iconBtn} 
                size="small" 
                onClick={handleCancel}
              >
                <CloseIcon />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <>
            <span className={classes.nameText} onDoubleClick={() => setEditing(true)}>
              {name || 'Sem nome'}
            </span>
            <Tooltip title="Editar nome">
              <IconButton 
                className={`${classes.iconBtn} ${classes.iconBtnPrimary}`} 
                size="small" 
                onClick={handleEdit}
              >
                <EditIcon />
              </IconButton>
            </Tooltip>
          </>
        )}
      </Box>

      <Divider orientation="vertical" className={classes.divider} />

      {/* Seção do ID */}
      <Box className={classes.idSection} title={id}>
        ID: {String(id).length > 20 ? `${String(id).substring(0, 20)}...` : id}
      </Box>

      <Divider orientation="vertical" className={classes.divider} />

      {/* Seção de Ações */}
      <Box className={classes.actions}>
        <Tooltip title="Copiar ID">
          <IconButton 
            className={`${classes.iconBtn} ${classes.iconBtnPrimary}`} 
            size="small" 
            onClick={copyId}
          >
            <ContentCopyIcon />
          </IconButton>
        </Tooltip>
        {onDuplicate && (
          <Tooltip title="Duplicar">
            <IconButton 
              className={`${classes.iconBtn} ${classes.iconBtnPrimary}`} 
              size="small" 
              onClick={handleDuplicate}
            >
              <DuplicateIcon />
            </IconButton>
          </Tooltip>
        )}
        {onDelete && (
          <Tooltip title="Excluir nó">
            <IconButton 
              className={`${classes.iconBtn} ${classes.iconBtnDanger}`} 
              size="small" 
              onClick={handleDelete}
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
};

export default FlowBuilderNodeHeader;