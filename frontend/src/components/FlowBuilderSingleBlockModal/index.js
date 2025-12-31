import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  CircularProgress,
  Menu,
  MenuItem,
  Typography,
  IconButton,
  Tooltip
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiMessageSquare,
  FiMic,
  FiVideo,
  FiImage,
  FiFile,
  FiClock,
  FiTrash2,
  FiMoreVertical,
  FiCheck,
  FiPlus
} from 'react-icons/fi';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import { SYSTEM_VARIABLES_LIST, DEFAULT_SYSTEM_VARIABLES } from '../../constants/systemVariables';

import api from '../../services/api';

const useStyles = makeStyles((theme) => ({
  elementCard: {
    marginBottom: '16px',
    padding: '20px',
    borderRadius: '16px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : '#ffffff',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.15)' 
        : 'rgba(0, 0, 0, 0.12)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.3)' 
        : '0 4px 12px rgba(0, 0, 0, 0.08)',
    },
  },
  elementHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  elementTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    letterSpacing: '-0.01em',
  },
  deleteButton: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    transition: 'all 0.2s ease',
    padding: '6px',
    minWidth: 'auto',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      transform: 'scale(1.05)',
    },
    '& svg': {
      width: '16px',
      height: '16px',
    },
  },
  modernTextarea: {
    width: '100%',
    minHeight: '100px',
    padding: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.12)'}`,
    borderRadius: '12px',
    resize: 'vertical',
    fontFamily: 'inherit',
    fontSize: '14px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.05)' 
      : '#f8fafc',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    transition: 'all 0.2s ease',
    '&:focus': {
      outline: 'none',
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.08)' 
        : '#ffffff',
    },
    '&::placeholder': {
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.4)' : '#94a3b8',
    },
  },
  modernInput: {
    width: '100%',
    padding: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.12)'}`,
    borderRadius: '12px',
    fontFamily: 'inherit',
    fontSize: '14px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.05)' 
      : '#f8fafc',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    transition: 'all 0.2s ease',
    '&:focus': {
      outline: 'none',
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.08)' 
        : '#ffffff',
    },
    '&::placeholder': {
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.4)' : '#94a3b8',
    },
  },
  modernFileInput: {
    width: '100%',
    padding: '12px',
    border: `2px dashed ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'}`,
    borderRadius: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(241, 245, 249, 0.6)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : 'rgba(241, 245, 249, 0.8)',
    },
  },
  fileInfo: {
    marginTop: '12px',
    padding: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.05)' 
      : 'rgba(241, 245, 249, 0.6)',
    borderRadius: '10px',
    fontSize: '13px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
  },
  addButton: {
    borderRadius: '10px',
    textTransform: 'none',
    fontWeight: 500,
    padding: '8px 16px',
    fontSize: '13px',
    letterSpacing: '-0.01em',
    marginRight: '8px',
    marginBottom: '8px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.06)' 
      : 'rgba(241, 245, 249, 0.8)',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    backdropFilter: 'blur(10px)',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.1)' 
        : 'rgba(241, 245, 249, 1)',
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.15)' 
        : 'rgba(0, 0, 0, 0.12)',
      transform: 'translateY(-1px)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 2px 8px rgba(0, 0, 0, 0.2)' 
        : '0 2px 8px rgba(0, 0, 0, 0.08)',
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
    },
    '& svg': {
      marginRight: '6px',
      fontSize: '16px',
    },
  },
  variableButton: {
    marginTop: '12px',
    borderRadius: '10px',
    textTransform: 'none',
    fontWeight: 500,
    fontSize: '13px',
    padding: '8px 16px',
    color: theme.palette.primary.main,
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(25, 118, 210, 0.1)' 
      : 'rgba(25, 118, 210, 0.05)',
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(25, 118, 210, 0.15)' 
        : 'rgba(25, 118, 210, 0.1)',
      transform: 'translateY(-1px)',
    },
  },
  dragHandle: {
    position: 'absolute',
    left: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '24px',
    height: '24px',
    borderRadius: '6px',
    cursor: 'grab',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.1)' 
      : 'rgba(0, 0, 0, 0.05)',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
    fontSize: '14px',
    zIndex: 1000,
    transition: 'all 0.2s ease',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.15)' 
        : 'rgba(0, 0, 0, 0.08)',
      transform: 'translateY(-50%) scale(1.1)',
      borderColor: theme.palette.primary.main,
      color: theme.palette.primary.main,
    },
    '&:active': {
      cursor: 'grabbing',
    },
  },
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
    flexGrow: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    position: 'relative',
  },
}));

const FlowBuilderSingleBlockModal = ({
  open,
  onClose,
  onSave,
  onUpdate,
  data,
  variables = {}
}) => {
  const theme = useTheme();
  const classes = useStyles();
  const user = { id: 1 }; // Mock temporário
  
  // Obter cor da categoria do node (singleBlock está na categoria Balões)
  const nodeCategoryColor = getNodeColorByCategory('singleBlock');
  const darkMode = theme.palette.type === 'dark';
  
  // States
  const [activeModal, setActiveModal] = useState(false);
  const [medias, setMedias] = useState([]);
  const [elements, setElements] = useState([]);
  const [elementsSeq, setElementsSeq] = useState([]);
  const [elementsEdit, setElementsEdit] = useState([]);
  const [numberMessages, setNumberMessages] = useState(1);
  const [numberInterval, setNumberInterval] = useState(1);
  // Track serializable element data by id
  const [elementsData, setElementsData] = useState({});
  const [numberAudio, setNumberAudio] = useState(1);
  const [numberVideo, setNumberVideo] = useState(1);
  const [numberImg, setNumberImg] = useState(1);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [numberFile, setNumberFile] = useState(1);
  const [loading, setLoading] = useState(false);
  const [previewImg, setPreviewImg] = useState([]);
  const [previewAudios, setPreviewAudios] = useState([]);
  const [previewVideos, setPreviewVideos] = useState([]);
  const [previewFiles, setPreviewFiles] = useState([]);
  const [anchorEl, setAnchorEl] = useState(null);

  // Refs for tracking last numbers
  const numberMessagesLast = useRef(1);
  const numberIntervalLast = useRef(1);
  const numberAudioLast = useRef(1);
  const numberVideoLast = useRef(1);
  const numberImgLast = useRef(1);
  const numberFileLast = useRef(1);

  // Labels
  const labels = {
    title: open === 'edit' ? 'Editar Bloco' : 'Criar Bloco',
    btn: open === 'edit' ? 'Atualizar' : 'Criar'
  };

  // Effects
  useEffect(() => {
    setActiveModal(open === 'edit' || open === 'create');
  }, [open]);

  useEffect(() => {
    if (open === 'edit' && data) {
      // Novo formato salvo
      if (data.data?.elements && data.data?.seq) {
        setElementsEdit(data.data.elements);
        setElementsSeq(data.data.seq);
        reconstructElementsFromData(data.data.elements, data.data.seq);
      } else {
        // Formato legado: buscar mensagem inicial em config/message/content
        const legacyContent = data.data?.config?.message || data.content || data.message || '';

        // Resetar baseline para edição sem dados
        setElements([]);
        setElementsSeq([]);
        setElementsEdit([]);
        setElementsData({});

        // Criar Mensagem 1 com conteúdo legado (ou vazio)
        const messageElement = messageLayout(1);
        setElements([messageElement]);
        setElementsSeq(['message1']);
        setElementsData({ message1: { type: 'message', content: legacyContent } });
        setNumberMessages(2);
        numberMessagesLast.current = 2;
      }
    } else if (open === 'create') {
      // Reset for new creation
      setElements([]);
      setElementsSeq([]);
      setElementsEdit([]);
      setElementsData({});
      setMedias([]);
      setPreviewImg([]);
      setPreviewAudios([]);
      setPreviewVideos([]);
      setPreviewFiles([]);
      // Reset counters
      setNumberMessages(1);
      setNumberInterval(1);
      setNumberAudio(1);
      setNumberVideo(1);
      setNumberImg(1);
      setNumberFile(1);
      numberMessagesLast.current = 1;
      numberIntervalLast.current = 1;
      numberAudioLast.current = 1;
      numberVideoLast.current = 1;
      numberImgLast.current = 1;
      numberFileLast.current = 1;

      // Automatically add initial "Mensagem 1" element
      setTimeout(() => {
        setElementsSeq(['message1']);
        setElementsData({ message1: { type: 'message', content: '' } });
        setNumberMessages(2);
        numberMessagesLast.current = 2;
      }, 100);
    }
  }, [open, data]);

  // Handlers
  const handleClose = () => {
    setActiveModal(false);
    onClose();
  };

  const handleVariableClick = (event, number) => {
    setAnchorEl({ element: event.currentTarget, number });
  };

  const handleVariableClose = () => {
    setAnchorEl(null);
  };

  const handleVariableSelect = (variable, number) => {
    const elementId = `message${number}`;
    const currentContent = elementsData[elementId]?.content || '';
    const newContent = currentContent + `{{${variable}}}`;
    
    setElementsData(prev => ({
      ...prev,
      [elementId]: {
        ...(prev[elementId] || { type: 'message' }),
        content: newContent
      }
    }));
    
    handleVariableClose();
  };

  // File handlers
  const handleFileChange = (elementId, file, type) => {
    if (!file) return;

    // Armazena somente dados serializáveis no elementsData
    setElementsData(prev => ({
      ...prev,
      [elementId]: {
        ...(prev[elementId] || { type }),
        fileName: file.name,
        fileSize: file.size
      }
    }));

    // Atualiza previews e adiciona fileUrl serializável
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = {
        id: elementId,
        name: file.name,
        size: file.size,
        url: e.target.result,
        file: file
      };
  
      // Atualiza elementsData com fileUrl
      setElementsData(prev => ({
        ...prev,
        [elementId]: {
          ...(prev[elementId] || { type }),
          fileName: file.name,
          fileSize: file.size,
          fileUrl: e.target.result
        }
      }));
  
      switch (type) {
        case 'audio':
          setPreviewAudios(prev => [...prev.filter(p => p.id !== elementId), preview]);
          break;
        case 'video':
          setPreviewVideos(prev => [...prev.filter(p => p.id !== elementId), preview]);
          break;
        case 'image':
          setPreviewImg(prev => [...prev.filter(p => p.id !== elementId), preview]);
          break;
        case 'file':
          setPreviewFiles(prev => [...prev.filter(p => p.id !== elementId), preview]);
          break;
      }
    };
    reader.readAsDataURL(file);
  };

  // Layout functions for different element types
  const messageLayout = (number) => (
    <Box key={`message${number}`} className={classes.elementCard}>
      <Box className={classes.elementHeader}>
        <Typography className={classes.elementTitle}>
          Mensagem {number}
        </Typography>
        <IconButton
          className={classes.deleteButton}
          onClick={() => deleteElementsTypeOne(`message${number}`)}
          size="small"
        >
          <FiTrash2 />
        </IconButton>
      </Box>
      <textarea
        placeholder="Digite sua mensagem..."
        className={classes.modernTextarea}
        value={elementsData[`message${number}`]?.content || ''}
        onChange={(e) => {
          const id = `message${number}`;
          setElementsData(prev => ({
            ...prev,
            [id]: { ...(prev[id] || { type: 'message' }), content: e.target.value }
          }));
        }}
      />
      <Button
        className={classes.variableButton}
        variant="outlined"
        size="small"
        onClick={(e) => handleVariableClick(e, number)}
      >
        <FiPlus style={{ marginRight: '6px', fontSize: '14px' }} />
        Inserir Variável
      </Button>
    </Box>
  );

  const intervalLayout = (number) => (
    <Box key={`interval${number}`} className={classes.elementCard}>
      <Box className={classes.elementHeader}>
        <Typography className={classes.elementTitle}>
          Intervalo {number}
        </Typography>
        <IconButton
          className={classes.deleteButton}
          onClick={() => deleteElementsTypeOne(`interval${number}`)}
          size="small"
        >
          <FiTrash2 />
        </IconButton>
      </Box>
      <input
        type="number"
        placeholder="Tempo em segundos"
        min="1"
        className={classes.modernInput}
        value={elementsData[`interval${number}`]?.seconds ?? ''}
        onChange={(e) => {
          e.stopPropagation();
          const id = `interval${number}`;
          const val = e.target.value;
          setElementsData(prev => ({
            ...prev,
            [id]: { ...(prev[id] || { type: 'interval' }), seconds: val ? Number(val) : '' }
          }));
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onFocus={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      />
    </Box>
  );

  const audioLayout = (number) => (
    <Box key={`audio${number}`} className={classes.elementCard}>
      <Box className={classes.elementHeader}>
        <Typography className={classes.elementTitle}>
          Áudio {number}
        </Typography>
        <IconButton
          className={classes.deleteButton}
          onClick={() => deleteElementsTypeOne(`audio${number}`)}
          size="small"
        >
          <FiTrash2 />
        </IconButton>
      </Box>
      <input
        type="file"
        accept="audio/*"
        className={classes.modernFileInput}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`audio${number}`, file, 'audio');
          }
        }}
      />
      {elementsData[`audio${number}`]?.fileName && (
        <Box className={classes.fileInfo}>
          <strong>Arquivo:</strong> {elementsData[`audio${number}`].fileName}
        </Box>
      )}
    </Box>
  );

  const videoLayout = (number) => (
    <Box key={`video${number}`} className={classes.elementCard}>
      <Box className={classes.elementHeader}>
        <Typography className={classes.elementTitle}>
          Vídeo {number}
        </Typography>
        <IconButton
          className={classes.deleteButton}
          onClick={() => deleteElementsTypeOne(`video${number}`)}
          size="small"
        >
          <FiTrash2 />
        </IconButton>
      </Box>
      <input
        type="file"
        accept="video/*"
        className={classes.modernFileInput}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`video${number}`, file, 'video');
          }
        }}
      />
      {elementsData[`video${number}`]?.fileName && (
        <Box className={classes.fileInfo}>
          <strong>Arquivo:</strong> {elementsData[`video${number}`].fileName}
        </Box>
      )}
    </Box>
  );

  const imgLayout = (number) => (
    <Box key={`img${number}`} className={classes.elementCard}>
      <Box className={classes.elementHeader}>
        <Typography className={classes.elementTitle}>
          Imagem {number}
        </Typography>
        <IconButton
          className={classes.deleteButton}
          onClick={() => deleteElementsTypeOne(`img${number}`)}
          size="small"
        >
          <FiTrash2 />
        </IconButton>
      </Box>
      <input
        type="file"
        accept="image/*"
        className={classes.modernFileInput}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`img${number}`, file, 'image');
          }
        }}
      />
      {elementsData[`img${number}`]?.fileName && (
        <Box className={classes.fileInfo}>
          <strong>Arquivo:</strong> {elementsData[`img${number}`].fileName}
        </Box>
      )}
    </Box>
  );

  const fileLayout = (number) => (
    <Box key={`file${number}`} className={classes.elementCard}>
      <Box className={classes.elementHeader}>
        <Typography className={classes.elementTitle}>
          Arquivo {number}
        </Typography>
        <IconButton
          className={classes.deleteButton}
          onClick={() => deleteElementsTypeOne(`file${number}`)}
          size="small"
        >
          <FiTrash2 />
        </IconButton>
      </Box>
      <input
        type="file"
        className={classes.modernFileInput}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`file${number}`, file, 'file');
          }
        }}
      />
      {elementsData[`file${number}`]?.fileName && (
        <Box className={classes.fileInfo}>
          <strong>Arquivo:</strong> {elementsData[`file${number}`].fileName}
        </Box>
      )}
    </Box>
  );

  const deleteElementsTypeOne = (elementId) => {
    const index = elementsSeq.indexOf(elementId);
    if (index > -1) {
      setElements(prev => prev.filter((_, i) => i !== index));
      setElementsSeq(prev => prev.filter((_, i) => i !== index));
      setElementsData(prev => {
        const { [elementId]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  // Helper function to reconstruct elements from saved data
  const reconstructElementsFromData = (savedElements, savedSeq = []) => {
    try {
      console.log('DEBUG - reconstructElementsFromData called with:', { savedElements, savedSeq });
      
      const reconstructedElements = [];

      // Converter arrays antigos para mapa serializável baseado em seq
      const elementsMap = Array.isArray(savedElements)
        ? savedSeq.reduce((acc, id, idx) => {
            const el = savedElements[idx];
            if (el) acc[id] = el;
            return acc;
          }, {})
        : (savedElements || {});
        
      console.log('DEBUG - elementsMap after conversion:', elementsMap);

      // Normalizar campos para o modal (value -> content, tipos numéricos)
      const normalizedMap = Object.entries(elementsMap).reduce((acc, [id, el]) => {
        const norm = { ...el };
        if ((norm.type === 'message' || id.startsWith('message')) && norm.value && !norm.content) {
          norm.content = norm.value;
        }
        if ((norm.type === 'interval' || id.startsWith('interval')) && typeof norm.seconds === 'string') {
          const n = parseInt(norm.seconds, 10);
          norm.seconds = Number.isFinite(n) ? n : norm.seconds;
        }
        acc[id] = norm;
        return acc;
      }, {});

      // set data map first
      setElementsData(normalizedMap);
      
      console.log('DEBUG - normalizedMap set to elementsData:', normalizedMap);

      savedSeq.forEach(elementId => {
        const num = parseInt(elementId.replace(/[^0-9]/g, ''), 10) || 1;
        
        if (elementId.startsWith('video')) {
          console.log(`DEBUG - Reconstructing video element ${elementId} with data:`, normalizedMap[elementId]);
        }
        
        if (elementId.startsWith('message')) {
          reconstructedElements.push(messageLayout(num));
        } else if (elementId.startsWith('interval')) {
          reconstructedElements.push(intervalLayout(num));
        } else if (elementId.startsWith('audio')) {
          reconstructedElements.push(audioLayout(num));
        } else if (elementId.startsWith('video')) {
          reconstructedElements.push(videoLayout(num));
        } else if (elementId.startsWith('img')) {
          reconstructedElements.push(imgLayout(num));
        } else if (elementId.startsWith('file')) {
          reconstructedElements.push(fileLayout(num));
        }
      });
      setElements(reconstructedElements);

      // Update counters based on existing elements
      let msgCount = 1, intervalCount = 1, audioCount = 1, videoCount = 1, imgCount = 1, fileCount = 1;

      savedSeq.forEach(elementId => {
        if (elementId.startsWith('message')) msgCount++;
        else if (elementId.startsWith('interval')) intervalCount++;
        else if (elementId.startsWith('audio')) audioCount++;
        else if (elementId.startsWith('video')) videoCount++;
        else if (elementId.startsWith('img')) imgCount++;
        else if (elementId.startsWith('file')) fileCount++;
      });

      setNumberMessages(msgCount);
      setNumberInterval(intervalCount);
      setNumberAudio(audioCount);
      setNumberVideo(videoCount);
      setNumberImg(imgCount);
      setNumberFile(fileCount);
      
      numberMessagesLast.current = msgCount;
      numberIntervalLast.current = intervalCount;
      numberAudioLast.current = audioCount;
      numberVideoLast.current = videoCount;
      numberImgLast.current = imgCount;
      numberFileLast.current = fileCount;
      
    } catch (error) {
      console.error('Error reconstructing elements:', error);
    }
  };

  const onDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(elementsSeq);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const reorderedElements = Array.from(elements);
    const [reorderedElement] = reorderedElements.splice(result.source.index, 1);
    reorderedElements.splice(result.destination.index, 0, reorderedElement);

    setElementsSeq(items);
    setElements(reorderedElements);
  };

  const handleSaveNode = async () => {
    setLoading(true);
    try {
      // Debug: Log elementsData before sanitization
      console.log('DEBUG - elementsData before save:', elementsData);
      console.log('DEBUG - elementsSeq before save:', elementsSeq);
      
      // Remover objetos não serializáveis e manter metadados
      const sanitizeElementsForSave = (dataMap) => {
        const out = {};
        Object.entries(dataMap || {}).forEach(([id, el]) => {
          const { file, url, fileUrl, ...rest } = el || {};
          const sanitized = { ...rest };
          if (fileUrl || url) sanitized.fileUrl = fileUrl || url;
          
          // Debug: Log video elements specifically
          if (id.startsWith('video')) {
            console.log(`DEBUG - Video element ${id}:`, el);
            console.log(`DEBUG - Sanitized video element ${id}:`, sanitized);
          }
          
          out[id] = sanitized;
        });
        return out;
      };

      const currentElements = sanitizeElementsForSave(elementsData);
      const currentSeq = [...elementsSeq];
      
      // Debug: Log final data structure
      console.log('DEBUG - currentElements after sanitization:', currentElements);
      console.log('DEBUG - currentSeq:', currentSeq);

      const firstMessageId = currentSeq.find(id => id.startsWith('message'));
      const firstMessageContent = firstMessageId ? (currentElements[firstMessageId]?.content || '') : '';

      const nodeData = {
        elements: currentElements,
        seq: currentSeq,
        content: firstMessageContent,
        message: firstMessageContent
      };

      if (open === 'edit' && data) {
        onUpdate(nodeData);
      } else if (open === 'create') {
        onSave(nodeData);
      }

      toast.success('Conteúdo salvo com sucesso!');
      handleClose();
    } catch (error) {
      console.error('Error saving node:', error);
      toast.error(error.message || 'Erro ao salvar conteúdo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog 
      open={activeModal} 
      onClose={handleClose} 
      aria-labelledby="form-dialog-title" 
      maxWidth="sm" 
      fullWidth 
      PaperProps={{ 
        style: { 
          borderRadius: '24px', 
          maxHeight: '90vh', 
          display: 'flex', 
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: darkMode 
            ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
            : '0 20px 60px rgba(0, 0, 0, 0.15)',
          background: darkMode 
            ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
        } 
      }}
    >
      <DialogTitle 
        style={{ 
          background: darkMode 
            ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
            : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
          borderBottom: `2px solid ${nodeCategoryColor}40`,
          padding: '20px 28px', 
          flexShrink: 0,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Efeito de brilho sutil */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
          opacity: 0.6,
        }} />
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
          <Typography 
            variant="h6" 
            style={{ 
              fontWeight: 700,
              fontSize: '20px',
              letterSpacing: '-0.02em',
              color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <FiMessageSquare style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {labels.title}
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              padding: '8px',
              borderRadius: '10px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <FiX style={{ fontSize: '20px' }} />
          </IconButton>
        </div>
      </DialogTitle>
      
      <DialogContent className={classes.dialogContent}>
        <Box style={{ padding: 0 }}>
          {/* Add Element Buttons */}
          <Box style={{ display: 'flex', flexWrap: 'wrap', marginBottom: '24px', gap: '8px' }}>
            <Button 
              className={classes.addButton}
              variant="outlined"
              startIcon={<FiMessageSquare />} 
              onClick={() => {
                const n = numberMessagesLast.current;
                setElements(o => [...o, messageLayout(n)]);
                setElementsSeq(o => [...o, `message${n}`]);
                setElementsData(prev => ({ ...prev, [`message${n}`]: { type: 'message', content: '' } }));
                setNumberMessages(o => o + 1);
                numberMessagesLast.current = numberMessagesLast.current + 1;
              }}
            >
              Texto
            </Button>
            
            <Button 
              className={classes.addButton}
              variant="outlined"
              startIcon={<FiMic />} 
              onClick={() => {
                const n = numberAudioLast.current;
                setElements(o => [...o, audioLayout(n)]);
                setElementsSeq(o => [...o, `audio${n}`]);
                setNumberAudio(o => o + 1);
                numberAudioLast.current = numberAudioLast.current + 1;
              }}
            >
              Áudio
            </Button>
            
            <Button 
              className={classes.addButton}
              variant="outlined"
              startIcon={<FiVideo />} 
              onClick={() => {
                const n = numberVideoLast.current;
                setElements(o => [...o, videoLayout(n)]);
                setElementsSeq(o => [...o, `video${n}`]);
                setNumberVideo(o => o + 1);
                numberVideoLast.current = numberVideoLast.current + 1;
              }}
            >
              Vídeo
            </Button>
            
            <Button 
              className={classes.addButton}
              variant="outlined"
              startIcon={<FiImage />} 
              onClick={() => {
                const n = numberImgLast.current;
                setElements(o => [...o, imgLayout(n)]);
                setElementsSeq(o => [...o, `img${n}`]);
                setNumberImg(o => o + 1);
                numberImgLast.current = numberImgLast.current + 1;
              }}
            >
              Imagem
            </Button>
            
            <Button 
              className={classes.addButton}
              variant="outlined"
              startIcon={<FiFile />} 
              onClick={() => {
                const n = numberFileLast.current;
                setElements(o => [...o, fileLayout(n)]);
                setElementsSeq(o => [...o, `file${n}`]);
                setNumberFile(o => o + 1);
                numberFileLast.current = numberFileLast.current + 1;
              }}
            >
              Arquivo
            </Button>
            
            <Button 
              className={classes.addButton}
              variant="outlined"
              startIcon={<FiClock />} 
              onClick={() => {
                const n = numberIntervalLast.current;
                setElements(o => [...o, intervalLayout(n)]);
                setElementsSeq(o => [...o, `interval${n}`]);
                setElementsData(prev => ({ ...prev, [`interval${n}`]: { type: 'interval', seconds: '' } }));
                setNumberInterval(o => o + 1);
                numberIntervalLast.current = numberIntervalLast.current + 1;
              }}
            >
              Intervalo
            </Button>
          </Box>
          
          {/* Drag and Drop Area */}
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="droppable-elements">
              {(provided) => (
                <div 
                  {...provided.droppableProps} 
                  ref={provided.innerRef}
                  style={{
                    position: 'relative',
                    minHeight: '100px',
                  }}
                >
                  {elementsSeq.map((elementId, index) => {
                    // Criar elemento dinamicamente baseado no ID
                    let element;
                    if (elementId.startsWith('message')) {
                      const messageNumber = parseInt(elementId.replace('message', ''));
                      element = messageLayout(messageNumber);
                    } else if (elementId.startsWith('audio')) {
                      const audioNumber = parseInt(elementId.replace('audio', ''));
                      element = audioLayout(audioNumber);
                    } else if (elementId.startsWith('video')) {
                      const videoNumber = parseInt(elementId.replace('video', ''));
                      element = videoLayout(videoNumber);
                    } else if (elementId.startsWith('img')) {
                      const imgNumber = parseInt(elementId.replace('img', ''));
                      element = imgLayout(imgNumber);
                    } else if (elementId.startsWith('file')) {
                      const fileNumber = parseInt(elementId.replace('file', ''));
                      element = fileLayout(fileNumber);
                    } else if (elementId.startsWith('interval')) {
                      const intervalNumber = parseInt(elementId.replace('interval', ''));
                      element = intervalLayout(intervalNumber);
                    }
                    
                    return element ? (
                      <Draggable key={elementId} draggableId={elementId} index={index}>
                        {(provided, snapshot) => {
                          const draggingStyle = snapshot.isDragging ? {
                            opacity: 1,
                            zIndex: 9999,
                            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.25)',
                          } : {};
                          
                          return (
                            <div 
                              ref={provided.innerRef} 
                              {...provided.draggableProps}
                              style={{ 
                                ...provided.draggableProps.style,
                                position: 'relative',
                                ...draggingStyle,
                              }}
                            >
                              {/* Drag Handle - área específica para arrastar */}
                              <div
                                {...provided.dragHandleProps}
                                className={classes.dragHandle}
                                style={{
                                  zIndex: snapshot.isDragging ? 10000 : 1000,
                                }}
                                title="Arrastar para reordenar"
                              >
                                <FiMoreVertical style={{ fontSize: '16px' }} />
                              </div>
                              {React.cloneElement(element, { 
                                key: elementId,
                                style: {
                                  ...element.props?.style,
                                  pointerEvents: snapshot.isDragging ? 'none' : 'auto',
                                }
                              })}
                            </div>
                          );
                        }}
                      </Draggable>
                    ) : null;
                  })}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
          
          {/* Variables Menu */}
          <Menu 
            anchorEl={anchorEl?.element} 
            open={Boolean(anchorEl)} 
            onClose={handleVariableClose} 
            PaperProps={{ 
              style: { 
                maxHeight: 400, 
                width: '280px', 
                backgroundColor: theme.palette.background.paper 
              } 
            }} 
            MenuListProps={{ 'aria-labelledby': 'variable-menu-button' }}
          >
            {/* System Variables */}
            {SYSTEM_VARIABLES_LIST && SYSTEM_VARIABLES_LIST.length > 0 && (
              <>
                <MenuItem disabled style={{ 
                  fontSize: '12px', 
                  fontWeight: 600,
                  color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  paddingTop: '12px',
                  paddingBottom: '6px'
                }}>
                  Variáveis do Sistema
                </MenuItem>
                {SYSTEM_VARIABLES_LIST.map(variable => {
                  const displayName = DEFAULT_SYSTEM_VARIABLES[variable] || variable;
                  return (
                    <MenuItem 
                      key={variable} 
                      onClick={() => handleVariableSelect(variable, anchorEl?.number)} 
                      style={{ 
                        fontSize: '14px', 
                        color: theme.palette.text.primary,
                        paddingLeft: '24px',
                        paddingTop: '8px',
                        paddingBottom: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                        <span style={{ fontWeight: 500 }}>{displayName}</span>
                        <span style={{ 
                          fontSize: '12px', 
                          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#64748b',
                          fontFamily: 'monospace'
                        }}>
                          {`{{${variable}}}`}
                        </span>
                      </div>
                    </MenuItem>
                  );
                })}
              </>
            )}
            
            {/* Custom Variables */}
            {variables && Object.keys(variables).length > 0 && (
              <>
                {SYSTEM_VARIABLES_LIST && SYSTEM_VARIABLES_LIST.length > 0 && (
                  <MenuItem disabled style={{ 
                    fontSize: '12px', 
                    fontWeight: 600,
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#64748b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    paddingTop: '12px',
                    paddingBottom: '6px',
                    marginTop: '4px',
                    borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
                  }}>
                    Variáveis Personalizadas
                  </MenuItem>
                )}
                {Object.keys(variables)
                  .filter(v => !SYSTEM_VARIABLES_LIST.includes(v))
                  .map(variable => (
                    <MenuItem 
                      key={variable} 
                      onClick={() => handleVariableSelect(variable, anchorEl?.number)} 
                      style={{ 
                        fontSize: '14px', 
                        color: theme.palette.text.primary,
                        paddingLeft: SYSTEM_VARIABLES_LIST && SYSTEM_VARIABLES_LIST.length > 0 ? '24px' : '16px',
                        paddingTop: '8px',
                        paddingBottom: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                        <span style={{ fontWeight: 500 }}>{variable}</span>
                        <span style={{ 
                          fontSize: '12px', 
                          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#64748b',
                          fontFamily: 'monospace'
                        }}>
                          {`{{${variable}}}`}
                        </span>
                      </div>
                    </MenuItem>
                  ))
                }
              </>
            )}
            
            {/* No variables message */}
            {(!SYSTEM_VARIABLES_LIST || SYSTEM_VARIABLES_LIST.length === 0) && 
             (!variables || Object.keys(variables).length === 0) && (
              <MenuItem disabled style={{ fontSize: '14px' }}>
                Nenhuma variável disponível
              </MenuItem>
            )}
          </Menu>
        </Box>
      </DialogContent>
      
      <DialogActions 
        style={{ 
          padding: '20px 28px', 
          borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`, 
          flexShrink: 0,
          background: darkMode 
            ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
            : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
          justifyContent: 'flex-end',
          gap: '12px',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Button 
          onClick={handleClose} 
          variant="outlined"
          style={{
            borderRadius: '12px',
            textTransform: 'none',
            fontWeight: 600,
            padding: '10px 20px',
            fontSize: '14px',
            letterSpacing: '-0.01em',
            color: '#ef4444',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          Cancelar
        </Button>
        <Button 
          onClick={handleSaveNode} 
          variant="contained" 
          disabled={loading || elementsSeq.length === 0} 
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <FiCheck />}
          style={{
            borderRadius: '12px',
            textTransform: 'none',
            fontWeight: 600,
            padding: '10px 24px',
            fontSize: '14px',
            letterSpacing: '-0.01em',
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={(e) => {
            if (!loading && elementsSeq.length > 0) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderSingleBlockModal;