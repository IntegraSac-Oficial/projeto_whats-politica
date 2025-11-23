import React from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { 
  TextSnippet, 
  ImageOutlined, 
  Mic, 
  VideocamOutlined, 
  InsertDriveFileOutlined, 
  AccessTime,
  PlaylistPlay 
} from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('singleBlock');

// Função para escapar caracteres especiais de regex
const escapeRegex = (str) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Função para corrigir encoding corrompido
const fixEncoding = (text) => {
  if (!text || typeof text !== 'string') return text;
  
  // Mapeamento de caracteres corrompidos comuns para caracteres corretos
  const encodingMap = {
    'CÃ³pia': 'Cópia',
    'InformaÃ§Ãµes': 'Informações',
    'ConexÃµes': 'Conexões',
    'NÃ³s': 'Nós',
    'OpÃ§Ã£o': 'Opção',
    'OpÃ§Ãµes': 'Opções',
    'NavegaÃ§Ã£o': 'Navegação',
    'SeleÃ§Ã£o': 'Seleção',
    'EdiÃ§Ã£o': 'Edição',
    'VisualizaÃ§Ã£o': 'Visualização',
    'InÃ­cio': 'Início',
    'NÃ£o': 'Não',
    'possÃ­vel': 'possível',
    'nÃ³': 'nó',
    'nÃ³s': 'nós',
    'conexÃµes': 'conexões',
    'saÃ­da': 'saída',
    'disponÃ­vel': 'disponível',
    'disponÃ­veis': 'disponíveis',
    'invÃ¡lido': 'inválido',
    'invÃ¡lida': 'inválida',
    'opÃ§Ã£o': 'opção',
    'opÃ§Ãµes': 'opções',
    'nÃ£o': 'não',
    'JÃ¡': 'Já',
    'â€¢': '•',
  };
  
  let fixed = text;
  
  // Substituir caracteres corrompidos (escapando caracteres especiais de regex)
  Object.keys(encodingMap).forEach(corrupted => {
    const correct = encodingMap[corrupted];
    const escaped = escapeRegex(corrupted);
    fixed = fixed.replace(new RegExp(escaped, 'g'), correct);
  });
  
  return fixed;
};

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: `0 6px 20px ${nodeColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 3px ${nodeColor}50`
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing(1, 1.5),
    backgroundColor: nodeColor,
    borderRadius: '10px 10px 0 0',
    color: 'white'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    flex: 1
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
    minHeight: 40,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#f9f9f9'
    }
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  nodeContent: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    fontStyle: 'italic',
    lineHeight: 1.3,
    maxHeight: 30,
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: nodeColor,
    border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : 'white'}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  },
  emptyContent: {
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.4)' : '#bbb',
    fontStyle: 'italic',
    fontSize: 11
  }
}));

const SingleBlockNode = ({ data, selected, id }) => {
  const classes = useStyles();
  const theme = useTheme();

  // Function to analyze block content and return display information
  const getBlockInfo = () => {
    console.log('SingleBlockNode - data received:', data);
    
    const result = {
      hasContent: false,
      displayText: '',
      elementTypes: [],
      totalElements: 0,
      icon: TextSnippet,
      title: 'Mensagem'
    };

    // New format: elements + seq
    if (data?.elements && data?.seq && data.seq.length > 0) {
      result.totalElements = data.seq.length;
      
      // Analyze all elements to determine types
      const elementTypeCounts = {};
      let firstTextContent = '';
      
      data.seq.forEach(elementId => {
        let element;
        
        // Support both object map and array formats
        if (Array.isArray(data.elements)) {
          element = data.elements.find(el => el?.number === elementId);
        } else {
          element = data.elements[elementId];
        }
        
        if (element) {
          // Determine element type
          let elementType = element.type;
          if (!elementType) {
            if (elementId.startsWith('message')) elementType = 'message';
            else if (elementId.startsWith('img')) elementType = 'image';
            else if (elementId.startsWith('audio')) elementType = 'audio';
            else if (elementId.startsWith('video')) elementType = 'video';
            else if (elementId.startsWith('file')) elementType = 'file';
            else if (elementId.startsWith('interval')) elementType = 'interval';
          }
          
          elementTypeCounts[elementType] = (elementTypeCounts[elementType] || 0) + 1;
          
          // Get first text content for display
          if (elementType === 'message' && !firstTextContent) {
            const contentField = element?.content ?? element?.value;
            if (typeof contentField === 'string' && contentField.trim()) {
              firstTextContent = contentField.trim();
            }
          }
        }
      });
      
      result.elementTypes = Object.keys(elementTypeCounts);
      result.hasContent = result.elementTypes.length > 0;
      
      // Determine primary icon and title based on content
      if (result.elementTypes.length === 1) {
        const singleType = result.elementTypes[0];
        switch (singleType) {
          case 'image':
            result.icon = ImageOutlined;
            result.title = 'Imagem';
            result.displayText = `${elementTypeCounts.image} imagem(ns)`;
            break;
          case 'audio':
            result.icon = Mic;
            result.title = 'Áudio';
            result.displayText = `${elementTypeCounts.audio} áudio(s)`;
            break;
          case 'video':
            result.icon = VideocamOutlined;
            result.title = 'Vídeo';
            result.displayText = `${elementTypeCounts.video} vídeo(s)`;
            break;
          case 'file':
            result.icon = InsertDriveFileOutlined;
            result.title = 'Arquivo';
            result.displayText = `${elementTypeCounts.file} arquivo(s)`;
            break;
          case 'interval':
            result.icon = AccessTime;
            result.title = 'Intervalo';
            result.displayText = `${elementTypeCounts.interval} intervalo(s)`;
            break;
          case 'message':
          default:
            result.icon = TextSnippet;
            result.title = 'Mensagem';
            result.displayText = firstTextContent || 'Mensagem de texto';
            break;
        }
      } else if (result.elementTypes.length > 1) {
        // Mixed content
        result.icon = PlaylistPlay;
        result.title = 'Conteúdo Misto';
        
        const descriptions = [];
        if (elementTypeCounts.message) descriptions.push(`${elementTypeCounts.message} texto`);
        if (elementTypeCounts.image) descriptions.push(`${elementTypeCounts.image} imagem`);
        if (elementTypeCounts.audio) descriptions.push(`${elementTypeCounts.audio} áudio`);
        if (elementTypeCounts.video) descriptions.push(`${elementTypeCounts.video} vídeo`);
        if (elementTypeCounts.file) descriptions.push(`${elementTypeCounts.file} arquivo`);
        if (elementTypeCounts.interval) descriptions.push(`${elementTypeCounts.interval} intervalo`);
        
        result.displayText = descriptions.join(', ');
      }
      
      // If we have text content, show it (truncated)
      if (firstTextContent) {
        result.displayText = firstTextContent.length > 60 ? 
          `${firstTextContent.substring(0, 60)}...` : firstTextContent;
      }
    }
    
    // Legacy format fallbacks
    if (!result.hasContent) {
      if (typeof data?.content === 'string' && data.content.trim()) {
        result.hasContent = true;
        result.displayText = data.content.trim();
        result.displayText = result.displayText.length > 60 ? 
          `${result.displayText.substring(0, 60)}...` : result.displayText;
      } else if (typeof data?.message === 'string' && data.message.trim()) {
        result.hasContent = true;
        result.displayText = data.message.trim();
        result.displayText = result.displayText.length > 60 ? 
          `${result.displayText.substring(0, 60)}...` : result.displayText;
      }
    }

    return result;
  };

  const blockInfo = getBlockInfo();
  
  console.log('SingleBlockNode - blockInfo:', blockInfo);

  // Dynamic icon component
  const IconComponent = blockInfo.icon;

  // Use data.label if available (from header editing), otherwise use blockInfo.title
  const displayTitle = data?.label ? fixEncoding(data.label) : blockInfo.title;

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <Box className={classes.headerLeft}>
          <IconComponent className={classes.nodeIcon} />
          <Typography className={classes.nodeTitle}>
            {displayTitle}
          </Typography>
        </Box>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {fixEncoding(data?.label) || 'Bloco de conteúdo'}
        </Typography>
        
        {blockInfo.hasContent ? (
          <Typography className={classes.nodeContent}>
            {blockInfo.displayText}
          </Typography>
        ) : (
          <Typography className={classes.emptyContent}>
            Clique para configurar o conteúdo desta mensagem...
          </Typography>
        )}
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handleTarget}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12
        }}
      />

      {/* Handle de saída (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handleSource}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12
        }}
      />
    </Paper>
  );
};

export default SingleBlockNode;