import { useState } from 'react';

// project imports
import api from 'services/api';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import LinearProgress from '@mui/material/LinearProgress';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';
import Slider from '@mui/material/Slider';
import Alert from '@mui/material/Alert';

// icons
import { 
  IconMessage, 
  IconTrash, 
  IconPlus, 
  IconArrowUp,
  IconArrowDown,
  IconPhoto,
  IconMicrophone,
  IconVideo,
  IconFile,
  IconClock,
  IconVariable,
  IconEye,
  IconUpload
} from '@tabler/icons-react';

// project imports
import SubCard from 'ui-component/cards/SubCard';

// constants
import { SYSTEM_VARIABLES } from './constants';

// ==============================|| ELEMENT TYPES ||============================== //

const ELEMENT_TYPES = [
  { value: 'text', label: 'Texto', icon: IconMessage, color: '#2196F3' },
  { value: 'image', label: 'Imagem', icon: IconPhoto, color: '#4CAF50' },
  { value: 'audio', label: 'Áudio', icon: IconMicrophone, color: '#9C27B0' },
  { value: 'video', label: 'Vídeo', icon: IconVideo, color: '#F44336' },
  { value: 'file', label: 'Arquivo', icon: IconFile, color: '#FF9800' },
  { value: 'interval', label: 'Intervalo', icon: IconClock, color: '#607D8B' }
];

// ==============================|| MESSAGE NODE FORM ||============================== //

const MessageNodeForm = ({ formData, setFormData, variables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [addMenuAnchor, setAddMenuAnchor] = useState(null);
  const [variableMenuAnchor, setVariableMenuAnchor] = useState(null);
  const [currentTextElementId, setCurrentTextElementId] = useState(null);
  const [uploadingElements, setUploadingElements] = useState({});
  const [uploadProgress, setUploadProgress] = useState({});

  // Initialize elements
  const elements = formData.elements || [];

  // Add new element
  const handleAddElement = (type) => {
    const newElement = {
      id: `${type}_${Date.now()}`,
      type,
      order: elements.length,
      ...(type === 'text' && { content: '' }),
      ...(type === 'interval' && { duration: 1 }),
      ...((['image', 'audio', 'video', 'file'].includes(type)) && { mediaUrl: '', mediaName: '' })
    };

    setFormData({
      ...formData,
      elements: [...elements, newElement]
    });
    setAddMenuAnchor(null);
  };

  // Remove element
  const handleRemoveElement = (elementId) => {
    const newElements = elements
      .filter(el => el.id !== elementId)
      .map((el, idx) => ({ ...el, order: idx }));
    
    setFormData({ ...formData, elements: newElements });
  };

  // Update element
  const handleUpdateElement = (elementId, field, value) => {
    const newElements = elements.map(el =>
      el.id === elementId ? { ...el, [field]: value } : el
    );
    setFormData({ ...formData, elements: newElements });
  };

  // Move element up
  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newElements = [...elements];
    [newElements[index - 1], newElements[index]] = [newElements[index], newElements[index - 1]];
    const reordered = newElements.map((el, idx) => ({ ...el, order: idx }));
    setFormData({ ...formData, elements: reordered });
  };

  // Move element down
  const handleMoveDown = (index) => {
    if (index === elements.length - 1) return;
    const newElements = [...elements];
    [newElements[index], newElements[index + 1]] = [newElements[index + 1], newElements[index]];
    const reordered = newElements.map((el, idx) => ({ ...el, order: idx }));
    setFormData({ ...formData, elements: reordered });
  };

  // Handle file upload
  const handleFileUpload = async (elementId, file) => {
    if (!file) return;

    const element = elements.find(el => el.id === elementId);
    if (!element) return;

    // Validate file type
    const validTypes = {
      image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      audio: ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/mp3', 'audio/mp4'],
      video: ['video/mp4', 'video/webm', 'video/ogg'],
      file: [] // Accept all for files
    };

    if (validTypes[element.type]?.length > 0 && !validTypes[element.type].includes(file.type)) {
      alert(`Tipo de arquivo inválido para ${element.type}`);
      return;
    }

    // Validate file size (max 16MB)
    const maxSize = 16 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('Arquivo muito grande. Tamanho máximo: 16MB');
      return;
    }

    // Criar preview local imediatamente (instantâneo)
    const previewUrl = URL.createObjectURL(file);

    // Para arquivos pequenos (< 3MB): usar base64 (instantâneo, como frontend antigo)
    // Para arquivos grandes (>= 3MB): upload multipart em background
    const THRESHOLD = 3 * 1024 * 1024; // 3MB

    if (file.size < THRESHOLD) {
      // Base64 local — instantâneo, sem HTTP request
      const reader = new FileReader();
      reader.onload = (e) => {
        const newElements = elements.map(el =>
          el.id === elementId ? {
            ...el,
            mediaUrl: previewUrl,
            mediaName: file.name,
            mediaType: file.type,
            mediaSize: file.size,
            value: e.target.result, // base64 data URI
            original: e.target.result,
            fileName: file.name
          } : el
        );
        setFormData({ ...formData, elements: newElements });
      };
      reader.readAsDataURL(file);
    } else {
      // Upload multipart para arquivos grandes (evita PayloadTooLargeError no save do flow)
      setUploadingElements(prev => ({ ...prev, [elementId]: true }));
      setUploadProgress(prev => ({ ...prev, [elementId]: 0 }));

      // Mostrar preview imediatamente enquanto faz upload em background
      const newElements = elements.map(el =>
        el.id === elementId ? {
          ...el,
          mediaUrl: previewUrl,
          mediaName: file.name,
          mediaType: file.type,
          mediaSize: file.size
        } : el
      );
      setFormData({ ...formData, elements: newElements });

      try {
        const uploadData = new FormData();
        uploadData.append('medias', file, file.name);

        const res = await api.post('/flowbuilder/content', uploadData, {
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          timeout: 120000,
          onUploadProgress: (progressEvent) => {
            const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || file.size));
            setUploadProgress(prev => ({ ...prev, [elementId]: percent }));
          }
        });

        const uploadedFileNames = res.data;
        const savedFileName = Array.isArray(uploadedFileNames) ? uploadedFileNames[0] : uploadedFileNames;

        // Atualizar com o filename do servidor
        const updatedElements = elements.map(el =>
          el.id === elementId ? {
            ...el,
            mediaUrl: previewUrl,
            mediaName: file.name,
            mediaType: file.type,
            mediaSize: file.size,
            value: savedFileName,
            original: savedFileName,
            fileName: file.name
          } : el
        );
        setFormData(prev => ({ ...prev, elements: updatedElements }));
      } catch (error) {
        console.error('File upload error:', error);
        if (error?.response?.status === 413) {
          alert('Arquivo muito grande para upload. Tente um arquivo menor.');
        } else {
          alert('Erro ao enviar arquivo. Tente novamente.');
        }
        // Remover preview em caso de erro
        const revertElements = elements.map(el =>
          el.id === elementId ? { ...el, mediaUrl: '', mediaName: '', mediaSize: '' } : el
        );
        setFormData({ ...formData, elements: revertElements });
      } finally {
        setUploadingElements(prev => ({ ...prev, [elementId]: false }));
        setUploadProgress(prev => ({ ...prev, [elementId]: 0 }));
      }
    }
  };

  // Insert variable into text element
  const handleInsertVariable = (varName) => {
    if (!currentTextElementId) return;

    const element = elements.find(el => el.id === currentTextElementId);
    if (!element || element.type !== 'text') return;

    const currentContent = element.content || '';
    const newContent = currentContent + `{{${varName}}}`;
    
    handleUpdateElement(currentTextElementId, 'content', newContent);
    setVariableMenuAnchor(null);
  };

  // Get all available variables
  const getAllVariables = () => {
    const systemVars = SYSTEM_VARIABLES.map(v => v.name);
    const customVars = variables && typeof variables === 'object' 
      ? Object.keys(variables).filter(v => !systemVars.includes(v))
      : [];
    return { systemVars, customVars };
  };

  const { systemVars, customVars } = getAllVariables();

  const sortedElements = [...elements].sort((a, b) => a.order - b.order);

  // Render element
  const renderElement = (element, index) => {
    const ElementIcon = ELEMENT_TYPES.find(t => t.value === element.type)?.icon || IconMessage;
    const elementColor = ELEMENT_TYPES.find(t => t.value === element.type)?.color || '#666';
    const isUploading = uploadingElements[element.id] || false;
    const progress = uploadProgress[element.id] || 0;

    return (
      <SubCard key={element.id} sx={{ mb: 2 }}>
        <Stack spacing={2}>
          {/* Header */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <Stack direction="row" spacing={0.5}>
              <IconButton
                size="small"
                onClick={() => handleMoveUp(index)}
                disabled={index === 0}
              >
                <IconArrowUp size={16} />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => handleMoveDown(index)}
                disabled={index === sortedElements.length - 1}
              >
                <IconArrowDown size={16} />
              </IconButton>
            </Stack>
            
            <Chip
              icon={<ElementIcon size={14} />}
              label={ELEMENT_TYPES.find(t => t.value === element.type)?.label}
              size="small"
              sx={{
                bgcolor: `${elementColor}20`,
                color: elementColor,
                fontWeight: 600
              }}
            />

            <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
              #{index + 1}
            </Typography>

            <IconButton
              size="small"
              color="error"
              onClick={() => handleRemoveElement(element.id)}
            >
              <IconTrash size={16} />
            </IconButton>
          </Stack>

          {/* Content based on type */}
          {element.type === 'text' && (
            <TextField
              fullWidth
              multiline
              rows={4}
              value={element.content || ''}
              onChange={(e) => handleUpdateElement(element.id, 'content', e.target.value)}
              placeholder="Digite o texto da mensagem..."
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Tooltip title="Inserir variável">
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            setCurrentTextElementId(element.id);
                            setVariableMenuAnchor(e.currentTarget);
                          }}
                          sx={{ color: '#2196F3' }}
                        >
                          <IconVariable size={18} />
                        </IconButton>
                      </Tooltip>
                    </InputAdornment>
                  )
                }
              }}
            />
          )}

          {(['image', 'audio', 'video', 'file'].includes(element.type)) && (
            <Box>
              <input
                id={`file-input-${element.id}`}
                type="file"
                accept={
                  element.type === 'image' ? 'image/*' :
                  element.type === 'audio' ? 'audio/*' :
                  element.type === 'video' ? 'video/*' :
                  '*/*'
                }
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(element.id, file);
                }}
              />

              {!element.mediaUrl ? (
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<IconUpload size={18} />}
                  onClick={() => document.getElementById(`file-input-${element.id}`)?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? `Enviando... ${progress}%` : `Selecionar ${ELEMENT_TYPES.find(t => t.value === element.type)?.label}`}
                </Button>
              ) : (
                <Stack spacing={1}>
                  {/* Preview da mídia */}
                  {element.type === 'image' && element.mediaUrl && (
                    <Box
                      sx={{
                        width: '100%',
                        maxHeight: 200,
                        borderRadius: 1,
                        overflow: 'hidden',
                        border: `1px solid ${theme.palette.divider}`,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img
                        src={element.mediaUrl}
                        alt={element.mediaName}
                        style={{
                          maxWidth: '100%',
                          maxHeight: 200,
                          objectFit: 'contain'
                        }}
                      />
                    </Box>
                  )}

                  {/* Caption para imagem */}
                  {element.type === 'image' && element.mediaUrl && (
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      value={element.caption || ''}
                      onChange={(e) => handleUpdateElement(element.id, 'caption', e.target.value)}
                      placeholder="Texto da imagem (opcional)"
                      size="small"
                      sx={{ mt: 0.5 }}
                    />
                  )}
                  
                  
                  {element.type === 'video' && element.mediaUrl && (
                    <Box
                      sx={{
                        width: '100%',
                        maxHeight: 200,
                        borderRadius: 1,
                        overflow: 'hidden',
                        border: `1px solid ${theme.palette.divider}`,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)'
                      }}
                    >
                      <video
                        src={element.mediaUrl}
                        controls
                        style={{
                          width: '100%',
                          maxHeight: 200,
                          objectFit: 'contain'
                        }}
                      />
                    </Box>
                  )}
                  
                  {element.type === 'audio' && element.mediaUrl && (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 1,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(156, 39, 176, 0.1)' : 'rgba(156, 39, 176, 0.05)',
                        border: `1px solid ${theme.palette.divider}`
                      }}
                    >
                      <audio
                        src={element.mediaUrl}
                        controls
                        style={{ width: '100%' }}
                      />
                    </Box>
                  )}

                  {/* Info do arquivo */}
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                      border: `1px solid ${theme.palette.divider}`
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <ElementIcon size={20} style={{ color: elementColor }} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" noWrap>
                          {element.mediaName || 'Arquivo selecionado'}
                        </Typography>
                        {element.mediaSize && (
                          <Typography variant="caption" color="text.secondary">
                            {(element.mediaSize / 1024 / 1024).toFixed(2)} MB
                          </Typography>
                        )}
                      </Box>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          handleUpdateElement(element.id, 'mediaUrl', '');
                          handleUpdateElement(element.id, 'mediaName', '');
                          handleUpdateElement(element.id, 'mediaSize', '');
                        }}
                      >
                        <IconTrash size={16} />
                      </IconButton>
                    </Stack>
                  </Box>
                  
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<IconUpload size={16} />}
                    onClick={() => document.getElementById(`file-input-${element.id}`)?.click()}
                  >
                    Trocar Arquivo
                  </Button>
                </Stack>
              )}

              {isUploading && <LinearProgress variant="determinate" value={progress} sx={{ mt: 1 }} />}
            </Box>
          )}

          {element.type === 'interval' && (
            <Stack spacing={2}>
              <TextField
                fullWidth
                type="number"
                label="Duração (segundos)"
                value={element.duration || 1}
                onChange={(e) => handleUpdateElement(element.id, 'duration', parseInt(e.target.value) || 1)}
                slotProps={{
                  input: {
                    inputProps: { min: 1, max: 60 }
                  }
                }}
              />
              <Box>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Ajuste rápido: {element.duration || 1}s
                </Typography>
                <Slider
                  value={element.duration || 1}
                  onChange={(_, v) => handleUpdateElement(element.id, 'duration', v)}
                  min={1}
                  max={60}
                  marks={[
                    { value: 1, label: '1s' },
                    { value: 30, label: '30s' },
                    { value: 60, label: '60s' }
                  ]}
                  sx={{ color: elementColor }}
                />
              </Box>
            </Stack>
          )}
        </Stack>
      </SubCard>
    );
  };

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      {/* Info Box */}
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.1)' : 'rgba(33, 150, 243, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.3)' : 'rgba(33, 150, 243, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconMessage size={18} style={{ color: '#2196F3', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#2196F3', mb: 0.5 }}>
              Mensagem
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Crie mensagens compostas por texto, imagens, áudios, vídeos e intervalos.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><IconMessage size={16} />Elementos ({elements.length})</Box>} />
        <Tab label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><IconEye size={16} />Preview</Box>} />
      </Tabs>

      {/* Tab: Elementos */}
      {activeTab === 0 && (
        <Stack spacing={2}>
          {elements.length === 0 && (
            <Alert severity="info">
              Adicione pelo menos um elemento à mensagem (texto, imagem, áudio, etc.)
            </Alert>
          )}

          {sortedElements.map((element, index) => renderElement(element, index))}

          <Button
            variant="outlined"
            startIcon={<IconPlus size={18} />}
            onClick={(e) => setAddMenuAnchor(e.currentTarget)}
            fullWidth
          >
            Adicionar Elemento
          </Button>

          {/* Add Element Menu */}
          <Menu
            anchorEl={addMenuAnchor}
            open={Boolean(addMenuAnchor)}
            onClose={() => setAddMenuAnchor(null)}
          >
            {ELEMENT_TYPES.map((type) => {
              const TypeIcon = type.icon;
              return (
                <MenuItem key={type.value} onClick={() => handleAddElement(type.value)}>
                  <TypeIcon size={18} style={{ marginRight: 8, color: type.color }} />
                  {type.label}
                </MenuItem>
              );
            })}
          </Menu>

          {/* Variable Menu */}
          <Menu
            anchorEl={variableMenuAnchor}
            open={Boolean(variableMenuAnchor)}
            onClose={() => setVariableMenuAnchor(null)}
            slotProps={{
              paper: { sx: { maxHeight: 300, minWidth: 200 } }
            }}
          >
            <MenuItem disabled sx={{ fontWeight: 600, color: '#2196F3' }}>Variáveis do Sistema</MenuItem>
            {systemVars.map((varName) => (
              <MenuItem key={varName} onClick={() => handleInsertVariable(varName)}>
                {varName}
              </MenuItem>
            ))}
            {customVars.length > 0 && [
              <MenuItem key="divider" disabled>───</MenuItem>,
              <MenuItem key="custom-header" disabled sx={{ fontWeight: 600, color: '#2196F3' }}>Variáveis Personalizadas</MenuItem>,
              ...customVars.map((varName) => (
                <MenuItem key={varName} onClick={() => handleInsertVariable(varName)}>
                  {varName}
                </MenuItem>
              ))
            ]}
          </Menu>
        </Stack>
      )}

      {/* Tab: Preview */}
      {activeTab === 1 && (
        <Box>
          {elements.length === 0 ? (
            <Alert severity="info">
              Nenhum elemento para visualizar. Adicione elementos na aba "Elementos".
            </Alert>
          ) : (
            <Paper
              sx={{
                p: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f8f9fa',
                border: `1px solid ${theme.palette.divider}`
              }}
            >
              <Typography variant="subtitle2" gutterBottom sx={{ mb: 2 }}>
                Preview da Mensagem:
              </Typography>
              <Stack spacing={2}>
                {sortedElements.map((element, index) => {
                  const ElementIcon = ELEMENT_TYPES.find(t => t.value === element.type)?.icon || IconMessage;
                  const elementColor = ELEMENT_TYPES.find(t => t.value === element.type)?.color || '#666';

                  return (
                    <Box
                      key={element.id}
                      sx={{
                        p: 1.5,
                        borderRadius: 1,
                        bgcolor: theme.palette.background.paper,
                        border: `1px solid ${theme.palette.divider}`
                      }}
                    >
                      <Stack spacing={1.5}>
                        <Stack direction="row" spacing={1} alignItems="flex-start">
                          <ElementIcon size={18} style={{ color: elementColor, marginTop: 2 }} />
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                              {ELEMENT_TYPES.find(t => t.value === element.type)?.label} #{index + 1}
                            </Typography>
                            
                            {element.type === 'text' && (
                              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                                {element.content || <em style={{ color: theme.palette.text.disabled }}>Texto vazio</em>}
                              </Typography>
                            )}
                            
                            {element.type === 'interval' && (
                              <Typography variant="body2">
                                ⏱️ Aguardar {element.duration || 1} segundo{(element.duration || 1) > 1 ? 's' : ''}
                              </Typography>
                            )}
                            
                            {(['image', 'audio', 'video', 'file'].includes(element.type)) && !element.mediaUrl && (
                              <Typography variant="body2">
                                <em style={{ color: theme.palette.text.disabled }}>Nenhum arquivo selecionado</em>
                              </Typography>
                            )}
                          </Box>
                        </Stack>

                        {/* Preview de mídia na aba Preview */}
                        {element.type === 'image' && element.mediaUrl && (
                          <Box
                            sx={{
                              width: '100%',
                              maxHeight: 150,
                              borderRadius: 1,
                              overflow: 'hidden',
                              border: `1px solid ${theme.palette.divider}`,
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <img
                              src={element.mediaUrl}
                              alt={element.mediaName}
                              style={{
                                maxWidth: '100%',
                                maxHeight: 150,
                                objectFit: 'contain'
                              }}
                            />
                          </Box>
                        )}
                        
                        {element.type === 'video' && element.mediaUrl && (
                          <Box
                            sx={{
                              width: '100%',
                              maxHeight: 150,
                              borderRadius: 1,
                              overflow: 'hidden',
                              border: `1px solid ${theme.palette.divider}`,
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)'
                            }}
                          >
                            <video
                              src={element.mediaUrl}
                              controls
                              style={{
                                width: '100%',
                                maxHeight: 150,
                                objectFit: 'contain'
                              }}
                            />
                          </Box>
                        )}
                        
                        {element.type === 'audio' && element.mediaUrl && (
                          <Box
                            sx={{
                              p: 1.5,
                              borderRadius: 1,
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(156, 39, 176, 0.1)' : 'rgba(156, 39, 176, 0.05)',
                              border: `1px solid ${theme.palette.divider}`
                            }}
                          >
                            <audio
                              src={element.mediaUrl}
                              controls
                              style={{ width: '100%' }}
                            />
                          </Box>
                        )}
                        
                        {(['image', 'audio', 'video', 'file'].includes(element.type)) && element.mediaUrl && (
                          <Typography variant="caption" color="text.secondary">
                            📎 {element.mediaName}
                            {element.mediaSize && ` • ${(element.mediaSize / 1024 / 1024).toFixed(2)} MB`}
                          </Typography>
                        )}
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            </Paper>
          )}
        </Box>
      )}
    </Stack>
  );
};

export default MessageNodeForm;
