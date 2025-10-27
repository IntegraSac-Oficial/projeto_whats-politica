import React, { useState, useEffect, useRef } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import { Box, Chip, IconButton, InputBase, Tooltip } from '@material-ui/core';
import { Edit as EditIcon, Check as CheckIcon, Close as CloseIcon, Delete as DeleteIcon, FileCopy as ContentCopyIcon } from '@material-ui/icons';

const useStyles = makeStyles((theme) => ({
  overlay: {
    position: 'absolute',
    top: '-34px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: 'max-content',
    minWidth: '200px',
    maxWidth: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#fff',
    border: '1px solid #D8DFEA',
    borderRadius: 16,
    padding: '6px 10px',
    boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
    opacity: 0,
    pointerEvents: 'none',
    transition: 'opacity 0.2s ease',
    zIndex: 1000,
  },
  overlayActive: {
    opacity: 1,
    pointerEvents: 'auto'
  },
  nameBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    border: '1px solid #E6EBF3',
    borderRadius: 16,
    padding: '4px 8px',
    minWidth: 80,
    maxWidth: 120,
    backgroundColor: '#fff'
  },
  nameText: {
    fontSize: 12,
    fontWeight: 600,
    color: '#333',
    maxWidth: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  nameInput: {
    fontSize: 12,
    padding: 0,
    width: '100%'
  },
  idChip: {
    height: 24,
    fontSize: 11,
    color: '#4A5568',
    background: '#F1F5F9',
    border: '1px solid #E6EBF3',
    flexShrink: 0
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0
  },
  iconBtn: {
    width: 26,
    height: 26,
    padding: 4,
    borderRadius: 14,
    color: '#5A6B8C',
    '& .MuiSvgIcon-root': {
      fontSize: 18
    }
  }
}));

const FlowBuilderNodeHeader = ({ id, name, onUpdateLabel, onDelete, onDuplicate }) => {
  const classes = useStyles();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name || '');
  const inputRef = useRef(null);

  useEffect(() => {
    const styleId = 'node-header-global-style';
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = `
        .node-header-parent:hover .node-header-overlay {
          opacity: 1 !important;
          pointer-events: auto !important;
        }
      `;
      document.head.appendChild(styleEl);
    }
  }, []);

  useEffect(() => {
    setValue(name || '');
  }, [name]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleSave = () => {
    if (!value || value === name) {
      setEditing(false);
      return;
    }
    onUpdateLabel && onUpdateLabel(id, value);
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

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(String(id));
    } catch (err) {
      console.warn('Clipboard failed:', err);
    }
  };

  return (
    <Box className={`${classes.overlay} node-header-overlay`}>
      <Box className={classes.nameBox}>
        {editing ? (
          <InputBase
            inputRef={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className={classes.nameInput}
            placeholder="Nome do nó"
          />
        ) : (
          <span className={classes.nameText} onDoubleClick={() => setEditing(true)}>
            {name || 'Sem nome'}
          </span>
        )}
        {editing ? (
          <Tooltip title="Salvar">
            <IconButton className={classes.iconBtn} size="small" onClick={handleSave}>
              <CheckIcon />
            </IconButton>
          </Tooltip>
        ) : (
          <Tooltip title="Editar nome">
            <IconButton className={classes.iconBtn} size="small" onClick={() => setEditing(true)}>
              <EditIcon />
            </IconButton>
          </Tooltip>
        )}
        {editing ? (
          <Tooltip title="Cancelar">
            <IconButton className={classes.iconBtn} size="small" onClick={() => { setValue(name || ''); setEditing(false); }}>
              <CloseIcon />
            </IconButton>
          </Tooltip>
        ) : null}
      </Box>

      <Chip label={`ID: ${id}`} className={classes.idChip} size="small" variant="outlined" />

      <div className={classes.actions}>
        <Tooltip title="Copiar ID">
          <IconButton className={classes.iconBtn} size="small" onClick={copyId}>
            <ContentCopyIcon />
          </IconButton>
        </Tooltip>
        {onDuplicate && (
          <Tooltip title="Duplicar">
            <IconButton className={classes.iconBtn} size="small" onClick={() => onDuplicate(id)}>
              <ContentCopyIcon />
            </IconButton>
          </Tooltip>
        )}
        {onDelete && (
          <Tooltip title="Excluir nó">
            <IconButton className={classes.iconBtn} size="small" onClick={() => onDelete(id)}>
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        )}
      </div>
    </Box>
  );
};

export default FlowBuilderNodeHeader;