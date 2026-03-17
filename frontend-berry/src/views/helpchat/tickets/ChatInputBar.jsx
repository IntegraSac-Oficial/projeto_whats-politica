import { useState, useRef, useCallback, useMemo, memo } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import OutlinedInput from '@mui/material/OutlinedInput';
import Tooltip from '@mui/material/Tooltip';
import Popover from '@mui/material/Popover';
import CircularProgress from '@mui/material/CircularProgress';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';

// project imports
import useTextCorrector from 'hooks/useTextCorrector';

// components
import QuickRepliesPopover from './QuickRepliesPopover';

// assets
import {
  IconSend,
  IconPaperclip,
  IconMoodSmile,
  IconX,
  IconMicrophone,
  IconSignature,
  IconLock,
  IconLockOpen,
  IconCalendarTime,
  IconGitBranch,
  IconWriting,
  IconCheck
} from '@tabler/icons-react';
import Button from '@mui/material/Button';

// Emoji data - common emojis
const EMOJI_LIST = [
  '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘',
  '😗', '😙', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐',
  '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢',
  '🤩', '😢', '😭', '🙏🏼', '🙌🏻', '🦒',
  '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👋', '🤚', '🖐️',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
  '✅', '❌', '⭐', '🌟', '💫', '🔥', '💯', '🎉', '🎊', '🎁', '🏆', '🥇', '🥈', '🥉', '⚡', '💪'
];


// ==============================|| CHAT INPUT BAR ||============================== //

function ChatInputBar({
  ticket,
  replyingMessage,
  editingMessage,
  textCorrectorEnabled,
  signMessageEnabled,
  onSendMessage,
  onSendRecording,
  onClearReply,
  onClearEdit,
  onAttachOpen,
  onScheduleOpen,
  onDispatchFlowOpen,
  onAcceptTicket
}) {
  const theme = useTheme();
  const inputRef = useRef(null);
  const downMD = useMediaQuery(theme.breakpoints.down('md'));

  // === Isolated message state (core perf fix) ===
  const [message, setMessage] = useState('');

  // Quick replies state
  const [showQuickReplies, setShowQuickReplies] = useState(false);

  // Audio recording states
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const recorderRef = useRef(null);
  const recordedAudioRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);

  // Signature & private message states
  const [signMessage, setSignMessage] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('persistentSignMessage'));
      return stored !== null ? stored : true;
    } catch { return true; }
  });
  const [privateMessage, setPrivateMessage] = useState(false);

  // Text corrector
  const { correct: correctText, isLoading: isCorrectingText } = useTextCorrector();

  // Ref to hold mutable state for stable callbacks
  const stateRef = useRef({});
  stateRef.current = { message, privateMessage, signMessage, replyingMessage, editingMessage, isCorrectingText };

  // Memoize quick reply search term
  const quickReplySearchTerm = useMemo(() => message.startsWith('/') ? message.slice(1) : '', [message]);

  // === Handlers (all useCallback for stable references) ===

  const handleMessageChange = useCallback((e) => {
    const value = e.target.value;
    setMessage(value);
    if (value.startsWith('/')) {
      setShowQuickReplies(true);
    } else {
      setShowQuickReplies(false);
    }
  }, []);

  const handleSendMessageInternal = useCallback(() => {
    const { message: msg, privateMessage: isPrivate, signMessage: doSign, replyingMessage: replyMsg, editingMessage: editMsg } = stateRef.current;
    if (!msg.trim()) return;
    onSendMessage({
      body: msg.trim(),
      isPrivate,
      signMessage: doSign,
      replyingMessage: replyMsg,
      editingMessage: editMsg
    });
    setMessage('');
    setPrivateMessage(false);
    inputRef.current?.focus();
  }, [onSendMessage]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessageInternal();
    }
    if (e.key === 'Escape') {
      if (stateRef.current.replyingMessage) {
        onClearReply?.();
        return;
      }
      if (stateRef.current.editingMessage) {
        onClearEdit?.();
        setMessage('');
        return;
      }
      setShowQuickReplies(false);
    }
  }, [handleSendMessageInternal, onClearReply, onClearEdit]);

  const handleCorrectText = useCallback(async () => {
    const { message: msg, isCorrectingText: correcting } = stateRef.current;
    if (!msg.trim() || correcting) return;
    try {
      const result = await correctText(msg);
      if (result && result.text) {
        setMessage(result.text);
      }
    } catch (err) {
      console.error('Error correcting text:', err);
    }
  }, [correctText]);

  const handleQuickReplySelect = useCallback((quickMessage) => {
    setMessage(quickMessage.message || '');
    setShowQuickReplies(false);
    inputRef.current?.focus();
  }, []);


  const handleEmojiSelect = useCallback((emoji) => {
    setMessage(prev => prev + emoji);
    inputRef.current?.focus();
  }, []);

  // === Audio recording ===

  const cleanupAudioResources = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    recorderRef.current = null;
    recordedAudioRef.current = null;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const handleStartRecording = useCallback(async () => {
    try {
      cleanupAudioResources();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      mediaStreamRef.current = stream;

      const options = { mimeType: 'audio/webm' };
      if (typeof MediaRecorder.isTypeSupported === 'function' && !MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'audio/ogg; codecs=opus';
        if (!MediaRecorder.isTypeSupported(options.mimeType)) options.mimeType = '';
      }

      const chunks = [];
      const recorder = new MediaRecorder(stream, options);
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        if (chunks.length > 0) recordedAudioRef.current = new Blob(chunks, { type: options.mimeType || 'audio/webm' });
      };

      recorderRef.current = recorder;
      recorder.start(1000);
      setRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
    }
  }, [cleanupAudioResources]);

  const handleCancelRecording = useCallback(() => {
    setRecording(false);
    setRecordingTime(0);
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop();
    cleanupAudioResources();
  }, [cleanupAudioResources]);

  const handleSendRecording = useCallback(async () => {
    if (!recorderRef.current) return;
    setRecording(false);
    setRecordingTime(0);
    if (recorderRef.current.state !== 'inactive') recorderRef.current.stop();

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }

    // Wait for onstop to fire
    await new Promise(r => setTimeout(r, 500));

    const blob = recordedAudioRef.current;
    if (!blob || blob.size < 10000) return;

    onSendRecording?.(blob);
    recorderRef.current = null;
    recordedAudioRef.current = null;
  }, [onSendRecording]);

  const formatRecordingTime = useCallback((seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }, []);

  // Emoji popover state (local to ChatInputBar)
  const [emojiAnchorEl, setEmojiAnchorEl] = useState(null);
  const handleEmojiOpen = useCallback((event) => setEmojiAnchorEl(event.currentTarget), []);
  const handleEmojiClose = useCallback(() => setEmojiAnchorEl(null), []);

  // Mobile actions menu state
  const [mobileActionsAnchor, setMobileActionsAnchor] = useState(null);
  const handleMobileActionsOpen = useCallback((event) => setMobileActionsAnchor(event.currentTarget), []);
  const handleMobileActionsClose = useCallback(() => setMobileActionsAnchor(null), []);


  // Sync message when editing starts (from parent)
  const prevEditIdRef = useRef(null);
  const prevReplyIdRef = useRef(null);

  // When editingMessage changes, populate the input
  if (editingMessage?.id !== prevEditIdRef.current) {
    prevEditIdRef.current = editingMessage?.id || null;
    if (editingMessage) {
      // Schedule state update for after render
      Promise.resolve().then(() => {
        setMessage(editingMessage.body || '');
        inputRef.current?.focus();
      });
    }
  }

  // Focus input when replying
  if (replyingMessage?.id !== prevReplyIdRef.current) {
    prevReplyIdRef.current = replyingMessage?.id || null;
    if (replyingMessage) {
      Promise.resolve().then(() => inputRef.current?.focus());
    }
  }

  if (ticket?.status === 'pending') {
    return (
      <Box sx={{ px: 2, py: 1.5, textAlign: 'center' }}>
        <Button
          variant="contained"
          color="success"
          startIcon={<IconCheck size={18} />}
          onClick={() => onAcceptTicket?.(ticket)}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          Aceitar Ticket
        </Button>
      </Box>
    );
  }

  return (
    <>
      {/* Reply / Edit preview bar */}
      {(replyingMessage || editingMessage) && (
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            px: 1.5,
            py: 0.75,
            bgcolor: 'grey.100',
            borderLeft: 3,
            borderColor: editingMessage ? 'warning.main' : 'primary.main',
            ...theme.applyStyles?.('dark', { bgcolor: 'dark.800' })
          }}
        >
          <Stack sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: editingMessage ? 'warning.main' : 'primary.main', fontSize: '0.7rem' }}>
              {editingMessage ? 'Editando mensagem' : (replyingMessage.fromMe ? 'Respondendo a você' : `Respondendo a ${replyingMessage.contact?.name || 'Contato'}`)}
            </Typography>
            <Typography variant="body2" noWrap sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
              {(() => {
                const msg = editingMessage || replyingMessage;
                const type = msg.mediaType;
                if (type === 'image') return `📷 ${msg.body || 'Foto'}`;
                if (type === 'video') return '🎥 Vídeo';
                if (type === 'contactMessage' || type === 'contactsArrayMessage') return '👤 Contato';
                if (type !== 'audio' && type !== 'ptt') return msg.body?.substring(0, 100) || '';
                return null;
              })()}
            </Typography>
            {((editingMessage || replyingMessage).mediaType === 'audio' || (editingMessage || replyingMessage).mediaType === 'ptt') && (editingMessage || replyingMessage).mediaUrl && (
              <Box
                component="audio"
                controls
                src={(editingMessage || replyingMessage).mediaUrl}
                sx={{ display: 'block', width: '100%', maxWidth: 260, height: 28 }}
              />
            )}
          </Stack>
          {(editingMessage || replyingMessage).mediaType === 'image' && (editingMessage || replyingMessage).mediaUrl && (
            <Box
              component="img"
              src={(editingMessage || replyingMessage).mediaUrl}
              sx={{ width: 40, height: 40, borderRadius: 1, objectFit: 'cover', ml: 1, flexShrink: 0 }}
            />
          )}
          <IconButton size="small" onClick={() => { onClearReply?.(); onClearEdit?.(); setMessage(''); }} sx={{ ml: 0.5, flexShrink: 0 }}>
            <IconX size={16} stroke={1.5} />
          </IconButton>
        </Stack>
      )}

      <Box sx={{ position: 'relative', px: 2, pt: 1, pb: 0.5 }}>
        <QuickRepliesPopover
          open={showQuickReplies}
          onSelect={handleQuickReplySelect}
          searchTerm={quickReplySearchTerm}
        />
        {recording ? (
          /* Audio recording UI */
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              bgcolor: 'background.paper',
              borderRadius: 3,
              p: 0.75,
              boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
              border: '1px solid',
              borderColor: 'error.light'
            }}
          >
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'error.main', animation: 'pulse 1.5s infinite', '@keyframes pulse': { '0%': { opacity: 1 }, '50%': { opacity: 0.3 }, '100%': { opacity: 1 } } }} />
            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem', color: 'error.main', fontWeight: 600, minWidth: 40 }}>
              {formatRecordingTime(recordingTime)}
            </Typography>
            <Box sx={{ flex: 1 }} />
            <Tooltip title="Cancelar">
              <IconButton size="small" onClick={handleCancelRecording} sx={{ color: 'error.main' }}>
                <IconX size={20} stroke={1.5} />
              </IconButton>
            </Tooltip>
            <IconButton
              onClick={handleSendRecording}
              sx={{
                width: 36, height: 36, flexShrink: 0,
                bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2,
                '&:hover': { bgcolor: 'primary.dark' },
                '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' }
              }}
            >
              <IconSend size={18} stroke={2} />
            </IconButton>
          </Stack>
        ) : downMD ? (
          /* ===== MOBILE: single line [📎] [input] [🎤/send] ===== */
          <Stack
            direction="row"
            spacing={0.5}
            sx={{
              alignItems: 'flex-end',
              bgcolor: privateMessage ? 'rgba(255, 193, 7, 0.32)' : 'background.paper',
              borderRadius: 3,
              p: 0.5,
              boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
              border: '1px solid',
              borderColor: privateMessage ? 'warning.main' : 'divider',
              transition: 'border-color 0.2s, background-color 0.2s',
              '&:focus-within': { borderColor: privateMessage ? 'warning.dark' : 'primary.light' }
            }}
          >
            <IconButton size="small" onClick={handleMobileActionsOpen} sx={{ color: 'text.secondary', flexShrink: 0, mb: 0.25 }}>
              <IconPaperclip size={22} stroke={1.5} />
            </IconButton>
            <OutlinedInput
              fullWidth
              inputRef={inputRef}
              value={message}
              onChange={handleMessageChange}
              onKeyDown={handleKeyDown}
              placeholder={privateMessage ? 'Privada...' : 'Mensagem...'}
              disabled={ticket?.status === 'closed'}
              multiline
              maxRows={4}
              sx={{
                '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                '& .MuiOutlinedInput-input': { py: 0.5, px: 0.5, fontSize: '0.875rem' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' }
              }}
            />
            {message.trim() && textCorrectorEnabled && (
              <IconButton size="small" onClick={handleCorrectText} disabled={isCorrectingText} sx={{ flexShrink: 0, mb: 0.25, color: 'text.secondary' }}>
                {isCorrectingText ? <CircularProgress size={16} /> : <IconWriting size={18} stroke={1.5} />}
              </IconButton>
            )}
            <IconButton onClick={handleSendMessageInternal} sx={{ display: message.trim() ? 'flex' : 'none', width: 34, height: 34, mb: 0.25, flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2, '&:hover': { bgcolor: 'primary.dark' } }}>
              <IconSend size={18} stroke={2} />
            </IconButton>
            <IconButton onClick={handleStartRecording} disabled={ticket?.status === 'closed'} sx={{ display: message.trim() ? 'none' : 'flex', width: 34, height: 34, mb: 0.25, flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2, '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' } }}>
              <IconMicrophone size={18} stroke={2} />
            </IconButton>
          </Stack>
        ) : (
          /* ===== DESKTOP: single row [icons] [input] [send/mic] ===== */
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-end', bgcolor: privateMessage ? 'rgba(255, 193, 7, 0.32)' : 'background.paper', borderRadius: 3, p: 0.75, boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid', borderColor: privateMessage ? 'warning.main' : 'divider', transition: 'border-color 0.2s, background-color 0.2s', '&:focus-within': { borderColor: privateMessage ? 'warning.dark' : 'primary.light' } }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 0.25, mb: 0.25 }}>
              <IconButton size="small" onClick={onAttachOpen} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}><IconPaperclip size={20} stroke={1.5} /></IconButton>
              <IconButton size="small" onClick={handleEmojiOpen} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}><IconMoodSmile size={20} stroke={1.5} /></IconButton>
              <Tooltip title={privateMessage ? 'Mensagem pública' : 'Mensagem privada (interna)'}>
                <IconButton size="small" onClick={() => setPrivateMessage(prev => !prev)} sx={{ color: privateMessage ? 'warning.main' : 'text.secondary', '&:hover': { color: privateMessage ? 'warning.dark' : 'text.primary', bgcolor: 'action.hover' } }}>
                  {privateMessage ? <IconLock size={20} stroke={1.5} /> : <IconLockOpen size={20} stroke={1.5} />}
                </IconButton>
              </Tooltip>
              {signMessageEnabled && (
                <Tooltip title={signMessage ? 'Assinatura ativada' : 'Assinatura desativada'}>
                  <IconButton size="small" onClick={() => setSignMessage(prev => { const next = !prev; localStorage.setItem('persistentSignMessage', JSON.stringify(next)); return next; })} sx={{ color: signMessage ? 'secondary.main' : 'text.disabled', '&:hover': { bgcolor: 'action.hover' } }}>
                    <IconSignature size={20} stroke={1.5} />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title="Agendar mensagem">
                <IconButton size="small" onClick={onScheduleOpen} disabled={!ticket?.contact?.id} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}><IconCalendarTime size={20} stroke={1.5} /></IconButton>
              </Tooltip>
              <Tooltip title="Disparar fluxo">
                <IconButton size="small" onClick={onDispatchFlowOpen} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}><IconGitBranch size={20} stroke={1.5} /></IconButton>
              </Tooltip>
              <Tooltip title="Corrigir texto">
                <IconButton size="small" onClick={handleCorrectText} disabled={isCorrectingText} sx={{ display: (message.trim() && textCorrectorEnabled) ? 'flex' : 'none', color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}>
                  {isCorrectingText ? <CircularProgress size={16} /> : <IconWriting size={20} stroke={1.5} />}
                </IconButton>
              </Tooltip>
            </Stack>
            <OutlinedInput fullWidth inputRef={inputRef} value={message} onChange={handleMessageChange} onKeyDown={handleKeyDown} placeholder={privateMessage ? 'Mensagem privada (não será enviada ao cliente)...' : 'Digite uma mensagem... (/ para respostas rápidas)'} disabled={ticket?.status === 'closed'} multiline maxRows={4} sx={{ '& .MuiOutlinedInput-notchedOutline': { border: 'none' }, '& .MuiOutlinedInput-input': { py: 0.75, px: 0.5, fontSize: '0.875rem' }, '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' } }} />
            <IconButton onClick={handleSendMessageInternal} sx={{ display: message.trim() ? 'flex' : 'none', width: 36, height: 36, mb: 0.25, flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2, '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' } }}><IconSend size={18} stroke={2} /></IconButton>
            <Tooltip title="Gravar áudio"><IconButton onClick={handleStartRecording} disabled={ticket?.status === 'closed'} sx={{ display: message.trim() ? 'none' : 'flex', width: 36, height: 36, mb: 0.25, flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2, '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' } }}><IconMicrophone size={18} stroke={2} /></IconButton></Tooltip>
          </Stack>
        )}
      </Box>

      {/* Mobile actions menu */}
      <Menu
        anchorEl={mobileActionsAnchor}
        open={Boolean(mobileActionsAnchor)}
        onClose={handleMobileActionsClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { borderRadius: 3, p: 0.5, minWidth: 200 } } }}
      >
        <MenuItem sx={{ py: 1, gap: 1 }} onClick={(e) => { handleMobileActionsClose(); onAttachOpen(e); }}>
          <ListItemIcon sx={{ minWidth: 'auto' }}><IconPaperclip size={20} stroke={1.5} /></ListItemIcon>
          <ListItemText>Anexos</ListItemText>
        </MenuItem>
        <MenuItem sx={{ py: 1, gap: 1 }} onClick={(e) => { handleMobileActionsClose(); handleEmojiOpen(e); }}>
          <ListItemIcon sx={{ minWidth: 'auto' }}><IconMoodSmile size={20} stroke={1.5} /></ListItemIcon>
          <ListItemText>Emojis</ListItemText>
        </MenuItem>
        <MenuItem sx={{ py: 1, gap: 1 }} onClick={() => { setPrivateMessage(prev => !prev); handleMobileActionsClose(); }}>
          <ListItemIcon sx={{ minWidth: 'auto' }}>{privateMessage ? <IconLock size={20} stroke={1.5} /> : <IconLockOpen size={20} stroke={1.5} />}</ListItemIcon>
          <ListItemText>{privateMessage ? 'Mensagem pública' : 'Mensagem privada'}</ListItemText>
        </MenuItem>
        {signMessageEnabled && (
          <MenuItem sx={{ py: 1, gap: 1 }} onClick={() => { setSignMessage(prev => { const next = !prev; localStorage.setItem('persistentSignMessage', JSON.stringify(next)); return next; }); handleMobileActionsClose(); }}>
            <ListItemIcon sx={{ minWidth: 'auto' }}><IconSignature size={20} stroke={1.5} /></ListItemIcon>
            <ListItemText>{signMessage ? 'Desativar assinatura' : 'Ativar assinatura'}</ListItemText>
          </MenuItem>
        )}
        <MenuItem sx={{ py: 1, gap: 1 }} onClick={() => { handleMobileActionsClose(); onScheduleOpen(); }} disabled={!ticket?.contact?.id}>
          <ListItemIcon sx={{ minWidth: 'auto' }}><IconCalendarTime size={20} stroke={1.5} /></ListItemIcon>
          <ListItemText>Agendar mensagem</ListItemText>
        </MenuItem>
        <MenuItem sx={{ py: 1, gap: 1 }} onClick={() => { handleMobileActionsClose(); onDispatchFlowOpen(); }}>
          <ListItemIcon sx={{ minWidth: 'auto' }}><IconGitBranch size={20} stroke={1.5} /></ListItemIcon>
          <ListItemText>Disparar fluxo</ListItemText>
        </MenuItem>
      </Menu>

      {/* Emoji Picker (local popover) */}
      <Popover
        open={Boolean(emojiAnchorEl)}
        anchorEl={emojiAnchorEl}
        onClose={handleEmojiClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Box sx={{ p: 1, width: 320, maxHeight: 250, overflow: 'auto' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {EMOJI_LIST.map((emoji, index) => (
              <Box
                component="span"
                key={index}
                onClick={() => handleEmojiSelect(emoji)}
                sx={{
                  fontSize: 22,
                  width: 36,
                  height: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  borderRadius: '50%',
                  transition: 'transform 0.15s, background-color 0.15s',
                  userSelect: 'none',
                  '&:hover': { transform: 'scale(1.2)', bgcolor: 'action.hover' }
                }}
              >
                {emoji}
              </Box>
            ))}
          </Box>
        </Box>
      </Popover>

    </>
  );
}


ChatInputBar.propTypes = {
  ticket: PropTypes.object,
  replyingMessage: PropTypes.object,
  editingMessage: PropTypes.object,
  textCorrectorEnabled: PropTypes.bool,
  signMessageEnabled: PropTypes.bool,
  onSendMessage: PropTypes.func.isRequired,
  onSendRecording: PropTypes.func,
  onClearReply: PropTypes.func,
  onClearEdit: PropTypes.func,
  onAttachOpen: PropTypes.func,
  onScheduleOpen: PropTypes.func,
  onDispatchFlowOpen: PropTypes.func,
  onAcceptTicket: PropTypes.func
};

export default memo(ChatInputBar);
