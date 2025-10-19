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
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #FF9800',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(255, 152, 0, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(255, 152, 0, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#E65100',
      boxShadow: '0 0 0 3px rgba(255, 152, 0, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#FF9800',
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
      backgroundColor: '#f9f9f9'
    }
  },
  nodeLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  nodeContent: {
    fontSize: 11,
    color: '#888',
    fontStyle: 'italic',
    lineHeight: 1.3,
    maxHeight: 30,
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#FF9800',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#E65100'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  },
  emptyContent: {
    color: '#bbb',
    fontStyle: 'italic',
    fontSize: 11
  }
}));

const SingleBlockNode = ({ data, selected, id }) => {
  const classes = useStyles();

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
            {blockInfo.title}
          </Typography>
        </Box>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.label || 'Bloco de conteúdo'}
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
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      {/* Handle de saída (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleSource}`}
      />
    </Paper>
  );
};

export default SingleBlockNode;