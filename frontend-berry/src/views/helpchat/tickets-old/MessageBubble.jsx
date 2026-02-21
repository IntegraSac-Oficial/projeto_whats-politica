import React from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';

// assets
import DoneIcon from '@mui/icons-material/Done';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ImageIcon from '@mui/icons-material/Image';
import AudiotrackIcon from '@mui/icons-material/Audiotrack';
import VideocamIcon from '@mui/icons-material/Videocam';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ContactsIcon from '@mui/icons-material/Contacts';

// utils
import { format } from 'date-fns';

// ==============================|| MESSAGE BUBBLE ||============================== //

const getMessageIcon = (mediaType) => {
  switch (mediaType) {
    case 'image':
      return <ImageIcon fontSize="small" />;
    case 'audio':
    case 'ptt':
      return <AudiotrackIcon fontSize="small" />;
    case 'video':
      return <VideocamIcon fontSize="small" />;
    case 'document':
      return <InsertDriveFileIcon fontSize="small" />;
    case 'location':
      return <LocationOnIcon fontSize="small" />;
    case 'vcard':
    case 'multi_vcard':
      return <ContactsIcon fontSize="small" />;
    default:
      return null;
  }
};

const getAckIcon = (ack) => {
  switch (ack) {
    case 0:
      return <AccessTimeIcon sx={{ fontSize: 14, color: 'grey.500' }} />;
    case 1:
      return <DoneIcon sx={{ fontSize: 14, color: 'grey.500' }} />;
    case 2:
      return <DoneAllIcon sx={{ fontSize: 14, color: 'grey.500' }} />;
    case 3:
    case 4:
      return <DoneAllIcon sx={{ fontSize: 14, color: '#53bdeb' }} />;
    case -1:
      return <ErrorOutlineIcon sx={{ fontSize: 14, color: 'error.main' }} />;
    default:
      return null;
  }
};

export default function MessageBubble({ message }) {
  const theme = useTheme();
  const isFromMe = message.fromMe;

  // Format time
  const formatTime = (date) => {
    if (!date) return '';
    try {
      return format(new Date(date), 'HH:mm');
    } catch {
      return '';
    }
  };

  // Render media content
  const renderMedia = () => {
    if (!message.mediaUrl) return null;

    const mediaType = message.mediaType;

    if (mediaType === 'image') {
      return (
        <Box
          component="img"
          src={message.mediaUrl}
          alt="Imagem"
          sx={{
            maxWidth: 300,
            maxHeight: 300,
            borderRadius: 1,
            mb: 0.5
          }}
        />
      );
    }

    if (mediaType === 'audio' || mediaType === 'ptt') {
      return (
        <Box
          component="audio"
          controls
          src={message.mediaUrl}
          sx={{ maxWidth: 250, mb: 0.5 }}
        />
      );
    }

    if (mediaType === 'video') {
      return (
        <Box
          component="video"
          controls
          src={message.mediaUrl}
          sx={{
            maxWidth: 300,
            maxHeight: 200,
            borderRadius: 1,
            mb: 0.5
          }}
        />
      );
    }

    // Document or other files
    return (
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: 'center',
          p: 1,
          bgcolor: 'action.hover',
          borderRadius: 1,
          mb: 0.5
        }}
      >
        {getMessageIcon(mediaType) || <InsertDriveFileIcon fontSize="small" />}
        <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
          {message.body || 'Arquivo'}
        </Typography>
      </Stack>
    );
  };

  // Render quoted message
  const renderQuotedMessage = () => {
    if (!message.quotedMsg) return null;

    return (
      <Box
        sx={{
          borderLeft: 3,
          borderColor: 'primary.main',
          pl: 1,
          py: 0.5,
          mb: 0.5,
          bgcolor: 'action.hover',
          borderRadius: '0 4px 4px 0'
        }}
      >
        <Typography variant="caption" color="primary" fontWeight={600}>
          {message.quotedMsg.fromMe ? 'Você' : message.quotedMsg.contact?.name || 'Contato'}
        </Typography>
        <Typography variant="body2" color="textSecondary" noWrap sx={{ maxWidth: 250 }}>
          {message.quotedMsg.body}
        </Typography>
      </Box>
    );
  };

  return (
    <Stack
      direction="row"
      sx={{
        justifyContent: isFromMe ? 'flex-end' : 'flex-start'
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: '70%',
          minWidth: 80,
          p: 1.5,
          borderRadius: 2,
          bgcolor: isFromMe ? 'primary.light' : 'background.paper',
          color: isFromMe ? 'primary.contrastText' : 'text.primary',
          border: isFromMe ? 'none' : `1px solid ${theme.palette.divider}`,
          borderTopRightRadius: isFromMe ? 0 : 16,
          borderTopLeftRadius: isFromMe ? 16 : 0,
          ...theme.applyStyles('dark', {
            bgcolor: isFromMe ? 'primary.dark' : 'dark.800'
          })
        }}
      >
        {/* Quoted message */}
        {renderQuotedMessage()}

        {/* Media */}
        {renderMedia()}

        {/* Message body */}
        {message.body && (
          <Typography
            variant="body2"
            sx={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {message.body}
          </Typography>
        )}

        {/* Time and status */}
        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            justifyContent: 'flex-end',
            alignItems: 'center',
            mt: 0.5
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontSize: 10,
              color: isFromMe ? 'rgba(255,255,255,0.7)' : 'text.secondary'
            }}
          >
            {formatTime(message.createdAt)}
          </Typography>
          {isFromMe && getAckIcon(message.ack)}
        </Stack>
      </Paper>
    </Stack>
  );
}

MessageBubble.propTypes = {
  message: PropTypes.object.isRequired
};
