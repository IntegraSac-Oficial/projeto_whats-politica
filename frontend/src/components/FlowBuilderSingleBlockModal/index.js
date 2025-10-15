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
import Compressor from 'compressorjs';

import api from '../../services/api';
// import { useAuthContext } from '../../context/Auth/AuthContext'; // Hook não existe

// Types
interface IBaseNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: any;
}

interface ISingleBlockElementBase {
  type: string;
  name: string;
}

type TSingleBlockElements = 
  | { type: 'message'; name: string; text: string }
  | { type: 'interval'; name: string; value: number }
  | { type: 'img'; name: string; url: string }
  | { type: 'audio'; name: string; url: string }
  | { type: 'video'; name: string; url: string }
  | { type: 'file'; name: string; url: string };

interface ISingleBlockNodeData {
  seq: string[];
  elements: TSingleBlockElements[];
}

interface ISingleBlockNode extends IBaseNode {
  data: ISingleBlockNodeData;
}

type TModalAdd = 'create' | 'edit' | null;

interface PreviewMedia {
  name: string;
  url: string;
  type: string;
}

interface FlowBuilderSingleBlockModalProps {
  open: TModalAdd;
  onClose: () => void;
  onSave: (data: ISingleBlockNodeData) => void;
  onUpdate: (node: ISingleBlockNode) => void;
  data?: ISingleBlockNode;
  variables?: Record<string, any>;
}

const FlowBuilderSingleBlockModal: React.FC<FlowBuilderSingleBlockModalProps> = ({
  open,
  onClose,
  onSave,
  onUpdate,
  data,
  variables = {}
}) => {
  const theme = useTheme();
  // const { user } = useAuthContext(); // Hook não existe
  const user = { id: 1 }; // Mock temporário
  
  // States
  const [activeModal, setActiveModal] = useState(false);
  const [medias, setMedias] = useState([]);
  const [elements, setElements] = useState([]);
  const [elementsSeq, setElementsSeq] = useState([]);
  const [elementsEdit, setElementsEdit] = useState([]);
  const [numberMessages, setNumberMessages] = useState(1);
  const [numberInterval, setNumberInterval] = useState(1);
  const [numberAudio, setNumberAudio] = useState(1);
  const [numberVideo, setNumberVideo] = useState(1);
  const [numberImg, setNumberImg] = useState(1);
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
    setActiveModal(open !== null);
  }, [open]);

  useEffect(() => {
    if (open === 'edit' && data?.data) {
      // Load existing data for editing
      setElementsEdit(data.data.elements);
      setElementsSeq(data.data.seq);
      // TODO: Reconstruct elements from data
    } else if (open === 'create') {
      // Reset for new creation
      setElements([]);
      setElementsSeq([]);
      setElementsEdit([]);
      setMedias([]);
      setPreviewImg([]);
      setPreviewAudios([]);
      setPreviewVideos([]);
      setPreviewFiles([]);
    }
  }, [open, data]);

  // Handlers
  const handleClose = () => {
    setActiveModal(false);
    onClose();
  };

  const handleVariableClick = (event: React.MouseEvent<HTMLElement>, number: number) => {
    setAnchorEl({ element: event.currentTarget, number });
  };

  const handleVariableClose = () => {
    setAnchorEl(null);
  };

  const handleVariableSelect = (variable: string, number?: number) => {
    // TODO: Insert variable into text field
    handleVariableClose();
  };

  // Layout functions for different element types
  const messageLayout = (number: number) => (
    <Box key={`message${number}`} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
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
          resize: 'vertical'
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

  const intervalLayout = (number: number) => (
    <Box key={`interval${number}`} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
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
          borderRadius: '4px'
        }}
      />
    </Box>
  );

  const audioLayout = (number: number) => (
    <Box key={`audio${number}`} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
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
      />
    </Box>
  );

  const videoLayout = (number: number) => (
    <Box key={`video${number}`} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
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
      />
    </Box>
  );

  const imgLayout = (number: number) => (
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
      />
    </Box>
  );

  const fileLayout = (number: number) => (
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
      />
    </Box>
  );

  const deleteElementsTypeOne = (elementId: string) => {
    const index = elementsSeq.indexOf(elementId);
    if (index > -1) {
      setElements(prev => prev.filter((_, i) => i !== index));
      setElementsSeq(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleElements = (backendFileNames: string[] | null = null): TSingleBlockElements[] => {
    // TODO: Process elements and return structured data
    return [];
  };

  const onDragEnd = (result: any) => {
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
      // TODO: Implement save logic
      const finalElements = handleElements();
      
      const mountData: ISingleBlockNodeData = {
        seq: elementsSeq,
        elements: finalElements,
      };

      if (open === 'edit' && data) {
        onUpdate({ ...data, data: mountData });
      } else if (open === 'create') {
        onSave(mountData);
      }
      
      toast.success('Conteúdo salvo com sucesso!');
      handleClose();
    } catch (error) {
      console.error("Error saving node:", error);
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
                  {elements.map((element, index) => (
                    elementsSeq[index] ? (
                      <Draggable key={elementsSeq[index]} draggableId={elementsSeq[index]} index={index}>
                        {(provided) => (
                          <div 
                            ref={provided.innerRef} 
                            {...provided.draggableProps} 
                            {...provided.dragHandleProps} 
                            style={{ ...provided.draggableProps.style }}
                          >
                            {React.cloneElement(element, { key: elementsSeq[index] })}
                          </div>
                        )}
                      </Draggable>
                    ) : null
                  ))}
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