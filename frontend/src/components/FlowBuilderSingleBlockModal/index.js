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
  useTheme
} from '@mui/material';
import {
  ChatBubbleOutline,
  Mic,
  VideocamOutlined,
  ImageOutlined,
  InsertDriveFileOutlined,
  AccessTime
} from '@mui/icons-material';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { toast } from 'react-toastify';

import api from '../../services/api';

const FlowBuilderSingleBlockModal = ({
  open,
  onClose,
  onSave,
  onUpdate,
  data,
  variables = {}
}) => {
  const theme = useTheme();
  const user = { id: 1 }; // Mock temporário
  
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
    <Box key={`message${number}`} sx={{ mb: 2, p: 2, pl: 3, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <span>Mensagem {number}</span>
        <Button
          size="small"
          color="error"
          onClick={() => deleteElementsTypeOne(`message${number}`)}
        >
          Remover
        </Button>
      </Box>
      <textarea
        placeholder="Digite sua mensagem..."
        style={{
          width: '100%',
          minHeight: '80px',
          padding: '8px',
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: '4px',
          resize: 'vertical',
          fontFamily: 'inherit',
          fontSize: '14px'
        }}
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
        size="small"
        onClick={(e) => handleVariableClick(e, number)}
        sx={{ mt: 1 }}
      >
        Inserir Variável
      </Button>
    </Box>
  );

  const intervalLayout = (number) => (
    <Box key={`interval${number}`} sx={{ mb: 2, p: 2, pl: 3, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <span>Intervalo {number}</span>
        <Button
          size="small"
          color="error"
          onClick={() => deleteElementsTypeOne(`interval${number}`)}
        >
          Remover
        </Button>
      </Box>
      <input
        type="number"
        placeholder="Tempo em segundos"
        min="1"
        style={{
          width: '100%',
          padding: '8px',
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: '4px',
          fontFamily: 'inherit',
          fontSize: '14px'
        }}
        value={elementsData[`interval${number}`]?.seconds ?? ''}
        onChange={(e) => {
          e.stopPropagation(); // Evita interferência do drag and drop
          const id = `interval${number}`;
          const val = e.target.value;
          setElementsData(prev => ({
            ...prev,
            [id]: { ...(prev[id] || { type: 'interval' }), seconds: val ? Number(val) : '' }
          }));
        }}
        onMouseDown={(e) => e.stopPropagation()} // Evita que o drag seja iniciado
        onFocus={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      />
    </Box>
  );

  const audioLayout = (number) => (
    <Box key={`audio${number}`} sx={{ mb: 2, p: 2, pl: 3, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <span>Áudio {number}</span>
        <Button
          size="small"
          color="error"
          onClick={() => deleteElementsTypeOne(`audio${number}`)}
        >
          Remover
        </Button>
      </Box>
      <input
        type="file"
        accept="audio/*"
        style={{ width: '100%' }}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`audio${number}`, file, 'audio');
          }
        }}
      />
      {elementsData[`audio${number}`]?.fileName && (
        <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
          <small>Arquivo: {elementsData[`audio${number}`].fileName}</small>
        </Box>
      )}
    </Box>
  );

  const videoLayout = (number) => (
    <Box key={`video${number}`} sx={{ mb: 2, p: 2, pl: 3, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <span>Vídeo {number}</span>
        <Button
          size="small"
          color="error"
          onClick={() => deleteElementsTypeOne(`video${number}`)}
        >
          Remover
        </Button>
      </Box>
      <input
        type="file"
        accept="video/*"
        style={{ width: '100%' }}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`video${number}`, file, 'video');
          }
        }}
      />
      {elementsData[`video${number}`]?.fileName && (
        <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
          <small>Arquivo: {elementsData[`video${number}`].fileName}</small>
        </Box>
      )}
    </Box>
  );

  const imgLayout = (number) => (
    <Box key={`img${number}`} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <span>Imagem {number}</span>
        <Button
          size="small"
          color="error"
          onClick={() => deleteElementsTypeOne(`img${number}`)}
        >
          Remover
        </Button>
      </Box>
      <input
        type="file"
        accept="image/*"
        style={{ width: '100%' }}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`img${number}`, file, 'image');
          }
        }}
      />
      {elementsData[`img${number}`]?.fileName && (
        <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
          <small>Arquivo: {elementsData[`img${number}`].fileName}</small>
        </Box>
      )}
    </Box>
  );

  const fileLayout = (number) => (
    <Box key={`file${number}`} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <span>Arquivo {number}</span>
        <Button
          size="small"
          color="error"
          onClick={() => deleteElementsTypeOne(`file${number}`)}
        >
          Remover
        </Button>
      </Box>
      <input
        type="file"
        style={{ width: '100%' }}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            handleFileChange(`file${number}`, file, 'file');
          }
        }}
      />
      {elementsData[`file${number}`]?.fileName && (
        <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
          <small>Arquivo: {elementsData[`file${number}`].fileName}</small>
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
      maxWidth="md" 
      fullWidth 
      PaperProps={{ 
        style: { 
          borderRadius: '16px', 
          maxHeight: '90vh', 
          display: 'flex', 
          flexDirection: 'column' 
        } 
      }}
    >
      <DialogTitle 
        style={{ 
          backgroundColor: theme.palette.background.paper, 
          color: theme.palette.text.primary, 
          borderBottom: `1px solid ${theme.palette.divider}`, 
          padding: '16px 24px', 
          flexShrink: 0 
        }}
      >
        {labels.title}
      </DialogTitle>
      
      <DialogContent 
        dividers 
        style={{ 
          flexGrow: 1, 
          backgroundColor: theme.palette.background.default 
        }}
      >
        <Box sx={{ p: 2 }}>
          {/* Add Element Buttons */}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', mb: 2 }}>
            <Button 
              style={{ marginRight: theme.spacing(1), marginBottom: theme.spacing(1) }} 
              variant="contained" 
              color="primary" 
              startIcon={<ChatBubbleOutline />} 
              size="small" 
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
              style={{ marginRight: theme.spacing(1), marginBottom: theme.spacing(1) }} 
              variant="contained" 
              color="primary" 
              startIcon={<Mic />} 
              size="small" 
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
              style={{ marginRight: theme.spacing(1), marginBottom: theme.spacing(1) }} 
              variant="contained" 
              color="primary" 
              startIcon={<VideocamOutlined />} 
              size="small" 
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
              style={{ marginRight: theme.spacing(1), marginBottom: theme.spacing(1) }} 
              variant="contained" 
              color="primary" 
              startIcon={<ImageOutlined />} 
              size="small" 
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
              style={{ marginRight: theme.spacing(1), marginBottom: theme.spacing(1) }} 
              variant="contained" 
              color="primary" 
              startIcon={<InsertDriveFileOutlined />} 
              size="small" 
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
              style={{ marginBottom: theme.spacing(1) }} 
              variant="contained" 
              color="primary" 
              startIcon={<AccessTime />} 
              size="small" 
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
                <div {...provided.droppableProps} ref={provided.innerRef}>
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
                        {(provided, snapshot) => (
                          <div 
                            ref={provided.innerRef} 
                            style={{ 
                              ...provided.draggableProps.style,
                              position: 'relative',
                              backgroundColor: snapshot.isDragging ? theme.palette.action.hover : 'transparent'
                            }}
                          >
                            {/* Drag Handle - área específica para arrastar */}
                            <div
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              style={{
                                position: 'absolute',
                                left: '-10px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                width: '20px',
                                height: '20px',
                                backgroundColor: theme.palette.primary.main,
                                borderRadius: '4px',
                                cursor: 'grab',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontSize: '12px',
                                zIndex: 1000
                              }}
                              title="Arrastar para reordenar"
                            >
                              ⋮⋮
                            </div>
                            {React.cloneElement(element, { key: elementId })}
                          </div>
                        )}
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
                maxHeight: 300, 
                width: '250px', 
                backgroundColor: theme.palette.background.paper 
              } 
            }} 
            MenuListProps={{ 'aria-labelledby': 'variable-menu-button' }}
          >
            {Object.keys(variables).length > 0 ? (
              Object.keys(variables).map(variable => (
                <MenuItem 
                  key={variable} 
                  onClick={() => handleVariableSelect(variable, anchorEl?.number)} 
                  style={{ fontSize: '14px', color: theme.palette.text.primary }}
                >
                  {variable}
                </MenuItem>
              ))
            ) : (
              <MenuItem disabled style={{ fontSize: '14px' }}>
                Nenhuma variável disponível
              </MenuItem>
            )}
          </Menu>
        </Box>
      </DialogContent>
      
      <DialogActions 
        style={{ 
          padding: '16px', 
          borderTop: `1px solid ${theme.palette.divider}`, 
          flexShrink: 0 
        }}
      >
        <Button onClick={handleClose} color="primary">
          Cancelar
        </Button>
        <Button 
          onClick={handleSaveNode} 
          color="primary" 
          variant="contained" 
          disabled={loading || elementsSeq.length === 0} 
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : null}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderSingleBlockModal;