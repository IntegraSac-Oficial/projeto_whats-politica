import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';
import OutlinedInput from '@mui/material/OutlinedInput';
import Popover from '@mui/material/Popover';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Avatar from 'ui-component/extended/Avatar';
import useAuth from 'hooks/useAuth';
import useLgpdSettings from 'hooks/useLgpdSettings';
import ChatInputBar from './ChatInputBar';
import MessagesList from './MessagesList';
import { getDocumentIcon } from './MessageBubble';
import TransferTicketModal from './TransferTicketModal';
import ResolveTicketModal from './ResolveTicketModal';
import TicketHistoryModal from './TicketHistoryModal';
import ExportPdfModal from './ExportPdfModal';
import SendVideoLinkModal from './SendVideoLinkModal';
import SendContactModal from './SendContactModal';
import CameraModal from './CameraModal';
import ProductSelectorModal from './ProductSelectorModal';
import CreateOrderModal from './CreateOrderModal';
import ForwardMessageModal from './ForwardMessageModal';
import DispatchFlowModal from './DispatchFlowModal';
import ScheduleMessageModal from './ScheduleMessageModal';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SendIcon from '@mui/icons-material/Send';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import InfoIcon from '@mui/icons-material/Info';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReplayIcon from '@mui/icons-material/Replay';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import GroupIcon from '@mui/icons-material/Group';
import ImageIcon from '@mui/icons-material/Image';
import VideocamIcon from '@mui/icons-material/Videocam';
import AudiotrackIcon from '@mui/icons-material/Audiotrack';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { IconPhoto, IconCamera, IconFileText, IconUser, IconVideo, IconShoppingCart, IconReceipt, IconFileExport, IconHistory, IconSearch, IconTag, IconChevronUp, IconChevronDown, IconX, IconArrowLeft, IconPaperclip, IconPinned, IconPinnedOff, IconEdit, IconUserPlus } from '@tabler/icons-react';
import api from 'services/api';
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';

// ==============================|| TICKET CHAT (Orchestrator) ||============================== //
export default function TicketChat({ ticket, onDrawerToggle, onToggleContactInfo, showContactInfo, onAcceptTicket, isMobile = false, onMobileBack }) {
  const { user, socket } = useAuth();
  const navigate = useNavigate();
  const { hideNumber, maskPhone } = useLgpdSettings();
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [attachAnchorEl, setAttachAnchorEl] = useState(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [exportPdfModalOpen, setExportPdfModalOpen] = useState(false);
  const [videoLinkModalOpen, setVideoLinkModalOpen] = useState(false);
  const [sendContactModalOpen, setSendContactModalOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [productSelectorModalOpen, setProductSelectorModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [forwardMessageModalOpen, setForwardMessageModalOpen] = useState(false);
  const [dispatchFlowModalOpen, setDispatchFlowModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [replyingMessage, setReplyingMessage] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [forwardingMessage, setForwardingMessage] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [chatSearchTerm, setChatSearchTerm] = useState('');
  const [matchingMsgIds, setMatchingMsgIds] = useState([]);
  const [currentMatchIdx, setCurrentMatchIdx] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const pageNumberRef = useRef(1);
  const [dragActive, setDragActive] = useState(false);
  const dragCounter = useRef(0);
  const [textCorrectorEnabled, setTextCorrectorEnabled] = useState(false);
  const [signMessageEnabled, setSignMessageEnabled] = useState(false);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [tagsAnchorEl, setTagsAnchorEl] = useState(null);
  const [availableTags, setAvailableTags] = useState([]);
  const contact = ticket?.contact || {};
  const [contactTags, setContactTags] = useState(contact?.tags || []);
  const [isPinned, setIsPinned] = useState(false);
  const [contactComplete, setContactComplete] = useState(true);
  const scrollToBottom = useCallback(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, []);
  useEffect(() => {
    if (!user?.companyId) return;
    (async () => {
      try {
        const [settingsRes, planRes] = await Promise.all([
          api.get(`/companySettings/${user.companyId}`),
          api.get(`/companies/listPlan/${user.companyId}`)
        ]);
        const settings = settingsRes.data || {};
        const settingsArr = Array.isArray(settings) ? settings : [];
        const useTextCorrectorSetting = settingsArr.find?.(s => s.key === 'useTextCorrector');
        const companyEnabled = useTextCorrectorSetting ? useTextCorrectorSetting.value === 'enabled' : settings.useTextCorrector === 'enabled';
        const planData = planRes.data?.plan || {};
        const planEnabled = planData.useTextCorrector || false;
        setTextCorrectorEnabled(companyEnabled && planEnabled);
        const sendSignMessageSetting = settingsArr.find?.(s => s.key === 'sendSignMessage');
        const signEnabled = sendSignMessageSetting ? sendSignMessageSetting.value === 'enabled' : settings.sendSignMessage === 'enabled';
        setSignMessageEnabled(signEnabled);
      } catch (err) { console.error('Error checking text corrector:', err); }
    })();
  }, [user?.companyId]);
  useEffect(() => {
    const fetchTags = async () => {
      try { const { data } = await api.get('/tags'); setAvailableTags(Array.isArray(data) ? data : (data?.tags || [])); }
      catch (err) { console.error('Error fetching tags:', err); setAvailableTags([]); }
    };
    fetchTags();
  }, []);
  useEffect(() => {
    if (!contact?.id) return;
    const fetchContactTags = async () => {
      try {
        const { data } = await api.get(`/contactTags/${contact.id}`);
        const tags = data?.tags || data || [];
        setContactTags(Array.isArray(tags) ? tags : []);
      } catch (err) { setContactTags(contact?.tags || []); }
    };
    fetchContactTags();
  }, [contact?.id]);

  // Check if contact profile is complete
  useEffect(() => {
    if (!contact?.id) return;
    const checkContactComplete = async () => {
      try {
        const { data } = await api.get(`/contacts/${contact.id}`);
        const requiredFields = ['name', 'number', 'email', 'cpf', 'birthDate', 'gender', 'cep', 'street', 'neighborhood', 'city', 'state'];
        const isComplete = requiredFields.every(f => data[f] && String(data[f]).trim() !== '');
        setContactComplete(isComplete);
      } catch { setContactComplete(true); }
    };
    checkContactComplete();
  }, [contact?.id]);

  // Check if ticket is pinned
  useEffect(() => {
    if (!ticket?.id) return;
    (async () => {
      try {
        const { data } = await api.get('/pinned-tickets');
        setIsPinned(data.some(t => t.id === ticket.id));
      } catch { setIsPinned(false); }
    })();
  }, [ticket?.id]);
  const handleTogglePin = useCallback(async () => {
    if (!ticket?.id) return;
    try {
      if (isPinned) {
        await api.delete(`/pinned-tickets/${ticket.id}`);
        setIsPinned(false);
      } else {
        await api.post(`/pinned-tickets/${ticket.id}`);
        setIsPinned(true);
      }
    } catch (err) { console.error('Error toggling pin:', err); }
  }, [ticket?.id, isPinned]);
  // Chat search logic
  useEffect(() => {
    if (!chatSearchTerm) { setMatchingMsgIds([]); setCurrentMatchIdx(0); return; }
    const term = chatSearchTerm.toLowerCase();
    const ids = messages.filter(m => m.body?.toLowerCase().includes(term)).map(m => m.id);
    setMatchingMsgIds(ids);
    setCurrentMatchIdx(0);
    if (ids.length > 0) { setTimeout(() => { document.getElementById(`msg-${ids[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100); }
  }, [chatSearchTerm, messages]);
  const navigateMatch = useCallback((dir) => {
    if (matchingMsgIds.length === 0) return;
    const next = dir === 'next' ? (currentMatchIdx + 1) % matchingMsgIds.length : (currentMatchIdx === 0 ? matchingMsgIds.length - 1 : currentMatchIdx - 1);
    setCurrentMatchIdx(next);
    setTimeout(() => { document.getElementById(`msg-${matchingMsgIds[next]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
  }, [matchingMsgIds, currentMatchIdx]);
  const closeChatSearch = () => { setChatSearchOpen(false); setChatSearchTerm(''); setMatchingMsgIds([]); setCurrentMatchIdx(0); };
  const handleTagsOpen = useCallback((event) => setTagsAnchorEl(event.currentTarget), []);
  const handleTagsClose = useCallback(() => setTagsAnchorEl(null), []);
  const handleAddTag = useCallback(async (tag) => {
    if (!tag) return;
    try {
      const newTags = [...contactTags, tag];
      await api.post('/tags/sync', { tags: newTags, contactId: contact.id });
      setContactTags(newTags);
    } catch (err) { console.error('Error adding tag:', err); }
  }, [contact.id, contactTags]);
  const handleRemoveTag = useCallback(async (tagId) => {
    try {
      const newTags = contactTags.filter(t => t.id !== tagId);
      await api.post('/tags/sync', { tags: newTags, contactId: contact.id });
      setContactTags(newTags);
    } catch (err) { console.error('Error removing tag:', err); }
  }, [contact.id, contactTags]);
  const fetchMessages = useCallback(async () => {
    if (!ticket?.id) return;
    try {
      setLoading(true);
      pageNumberRef.current = 1;
      const { data } = await api.get(`/messages/${ticket.id}`, { params: { pageNumber: 1 } });
      setMessages(data.messages || []);
      setHasMore(data.hasMore || false);
      setTimeout(scrollToBottom, 100);
    }
    catch (err) { console.error('Error fetching messages:', err); }
    finally { setLoading(false); }
  }, [ticket?.id, scrollToBottom]);
  useEffect(() => { fetchMessages(); }, [fetchMessages]);
  useEffect(() => {
    if (!socket || !ticket?.id || !user?.companyId) return;
    const h = (data) => {
      if (data.action === 'create' && data.message?.ticketId === ticket.id) {
        setMessages(p => {
          // Prevent duplicates — check by id
          if (p.some(m => m.id === data.message.id)) return p;
          // Replace any optimistic message with matching body (server version has real id)
          const hasOptimistic = p.some(m => m._optimistic && m.body === data.message.body);
          if (hasOptimistic) {
            return p.map(m => m._optimistic && m.body === data.message.body ? { ...data.message, _optimistic: false } : m);
          }
          return [...p, data.message];
        });
        setTimeout(scrollToBottom, 100);
      }
      if (data.action === 'update' && data.message?.ticketId === ticket.id) { setMessages(p => p.map(m => m.id === data.message.id ? { ...m, ...data.message, quotedMsg: data.message.quotedMsg || m.quotedMsg, mediaUrl: data.message.mediaUrl || m.mediaUrl } : m)); }
      if (data.action === 'delete' && data.message?.ticketId === ticket.id) { setMessages(p => p.map(m => m.id === data.message.id ? { ...m, isDeleted: true } : m)); }
    };
    socket.emit('joinChatBox', `${ticket.id}`);
    socket.on(`company-${user.companyId}-appMessage`, h);
    return () => { socket.emit('joinChatBoxLeave', `${ticket.id}`); socket.off(`company-${user.companyId}-appMessage`, h); };
  }, [socket, ticket?.id, user?.companyId, scrollToBottom]);
  const handleSendMessage = useCallback(async ({ body, isPrivate, signMessage, replyingMessage: replyMsg, editingMessage: editMsg }) => {
    if (!body.trim() || sending) return;
    try {
      setSending(true);
      const userName = isPrivate ? `${user?.name} - Mensagem Privada` : user?.name;
      const finalBody = (signMessage || isPrivate) && !editMsg
        ? `*${userName}:*\n${body.trim()}`
        : body.trim();

      // Edit existing message — use dedicated edit endpoint
      if (editMsg?.id) {
        await api.post(`/messages/edit/${editMsg.id}`, { body: finalBody });
        // Update message locally immediately
        setMessages(prev => prev.map(m => m.id === editMsg.id ? { ...m, body: finalBody, isEdited: true } : m));
        setReplyingMessage(null); setEditingMessage(null);
        return;
      }

      // New message flow
      const payload = { body: finalBody, fromMe: true, isPrivate: isPrivate ? 'true' : 'false', ...(replyMsg?.id && { quotedMsg: replyMsg }) };

      // Optimistic local message — shows immediately even if socket is slow/disconnected
      const optimisticId = `optimistic_${Date.now()}`;
      const optimisticMsg = {
        id: optimisticId,
        body: finalBody,
        fromMe: true,
        isPrivate: isPrivate === true || isPrivate === 'true',
        read: true,
        ack: 0,
        mediaType: 'extendedTextMessage',
        ticketId: ticket.id,
        createdAt: new Date().toISOString(),
        quotedMsg: replyMsg || null,
        _optimistic: true
      };
      setMessages(prev => {
        if (prev.some(m => m.id === optimisticId)) return prev;
        return [...prev, optimisticMsg];
      });
      setTimeout(scrollToBottom, 50);

      const { data } = await api.post(`/messages/${ticket.id}`, payload);

      // Replace optimistic message with real one from server response if available
      if (data?.id) {
        setMessages(prev => prev.map(m => m.id === optimisticId ? { ...data, _optimistic: false } : m));
      }
      setReplyingMessage(null); setEditingMessage(null);
    } catch (err) {
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => !m._optimistic));
      console.error('Error sending message:', err);
    }
    finally { setSending(false); }
  }, [ticket?.id, sending, scrollToBottom]);
  const handleSendRecording = useCallback(async (blob) => {
    if (!blob) return;
    try {
      setSending(true);
      const formData = new FormData();
      formData.append('medias', blob, 'audio.webm'); formData.append('body', 'audio.webm'); formData.append('fromMe', 'true');
      await api.post(`/messages/${ticket.id}`, formData);
    } catch (err) { console.error('Error sending recording:', err); }
    finally { setSending(false); }
  }, [ticket?.id]);
  const handleClearReply = useCallback(() => setReplyingMessage(null), []);
  const handleClearEdit = useCallback(() => setEditingMessage(null), []);
  const handleAttachOpen = useCallback((event) => setAttachAnchorEl(event?.currentTarget || event), []);
  const handleScheduleOpen = useCallback(() => {
    setScheduleModalOpen(true);
  }, []);
  const handleDispatchFlowOpen = useCallback(() => setDispatchFlowModalOpen(true), []);
  const handleReply = useCallback((msg) => { setEditingMessage(null); setReplyingMessage(msg); }, []);
  const handleEdit = useCallback((msg) => { setReplyingMessage(null); setEditingMessage(msg); }, []);
  const handleForward = useCallback((msg) => { setForwardingMessage(msg); setForwardMessageModalOpen(true); }, []);
  const handleMessagesScroll = useCallback((e) => {
    const { scrollTop } = e.target;
    if (scrollTop < 50 && !loadingMore && hasMore) {
      setLoadingMore(true);
      const nextPage = pageNumberRef.current + 1;
      const scrollEl = e.target;
      const prevScrollHeight = scrollEl.scrollHeight;
      api.get(`/messages/${ticket?.id}`, { params: { pageNumber: nextPage } })
        .then(({ data }) => {
          if (data.messages?.length > 0) {
            pageNumberRef.current = nextPage;
            setHasMore(data.hasMore || false);
            setMessages(prev => {
              const existingIds = new Set(prev.map(m => m.id));
              const newMsgs = data.messages.filter(m => !existingIds.has(m.id));
              return [...newMsgs, ...prev];
            });
            // Preserve scroll position after prepending
            requestAnimationFrame(() => {
              const newScrollHeight = scrollEl.scrollHeight;
              scrollEl.scrollTop = newScrollHeight - prevScrollHeight;
            });
          }
        })
        .catch(err => console.error('Error loading more messages:', err))
        .finally(() => setLoadingMore(false));
    }
  }, [loadingMore, hasMore, ticket?.id]);
  const handleMenuOpen = useCallback((event) => setAnchorEl(event.currentTarget), []);
  const handleMenuClose = useCallback(() => setAnchorEl(null), []);
  // === Drag & Drop file upload ===
  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer?.types?.includes('Files')) setDragActive(true);
  }, []);
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);
  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) { dragCounter.current = 0; setDragActive(false); }
  }, []);
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFiles(Array.from(e.dataTransfer.files));
    }
  }, []);
  const handleAttachClose = useCallback(() => setAttachAnchorEl(null), []);
  const handleFileSelect = useCallback((acceptType) => { if (fileInputRef.current) { fileInputRef.current.accept = acceptType; fileInputRef.current.click(); } setAttachAnchorEl(null); }, []);
  const handleFileChange = useCallback((e) => { const files = Array.from(e.target.files || []); if (files.length > 0) setSelectedFiles(files); e.target.value = ''; }, []);
  const handleUploadFiles = useCallback(async () => {
    if (selectedFiles.length === 0 || uploading) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('fromMe', 'true');
      selectedFiles.forEach(file => { formData.append('medias', file); formData.append('body', file.name); });
      await api.post(`/messages/${ticket.id}`, formData);
      setSelectedFiles([]);
    } catch (err) { console.error('Error uploading files:', err); }
    finally { setUploading(false); }
  }, [selectedFiles, uploading, ticket?.id]);
  const handleRemoveFile = useCallback((index) => setSelectedFiles(prev => prev.filter((_, i) => i !== index)), []);
  const handleReturnTicket = useCallback(async () => {
    try { await api.put(`/tickets/${ticket.id}`, { status: 'pending', userId: null }); handleMenuClose(); }
    catch (err) { console.error('Error returning ticket:', err); }
  }, [ticket?.id, handleMenuClose]);
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative' }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag & Drop overlay */}
      {dragActive && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 9999,
            bgcolor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 2,
            border: '2px dashed',
            borderColor: 'primary.main',
            pointerEvents: 'none'
          }}
        >
          <IconPaperclip size={48} stroke={1.5} color="#fff" />
          <Typography variant="h4" sx={{ color: '#fff', mt: 1, fontWeight: 600 }}>
            Solte os arquivos aqui
          </Typography>
        </Box>
      )}
      <Box sx={{ flexShrink: 0 }}>
        <Stack direction="row" spacing={isMobile ? 0.5 : 1} sx={{ alignItems: 'center' }}>
          <IconButton onClick={isMobile ? onMobileBack : onDrawerToggle} size={isMobile ? 'medium' : 'large'}>
            {isMobile ? <IconArrowLeft size={22} stroke={1.5} /> : <MenuRoundedIcon />}
          </IconButton>
          <Avatar alt={contact.name} src={resolveContactAvatar(contact, ticket?.channel, ticket)} sx={{ width: isMobile ? 32 : 40, height: isMobile ? 32 : 40, bgcolor: ticket?.queue?.color || 'primary.main', flexShrink: 0 }}>
            {ticket?.isGroup ? <GroupIcon /> : contact.name?.charAt(0)?.toUpperCase() || '?'}
          </Avatar>
          <Stack sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
              <Typography variant={isMobile ? 'subtitle1' : 'h4'} noWrap sx={{ fontWeight: 600 }}>{contact.name || contact.number || 'Sem nome'}</Typography>
              {contactTags?.length > 0 && contactTags.map(tag => (
                <Chip key={tag.id} label={tag.name} size="small" sx={{ height: 18, fontSize: 9, flexShrink: 0, bgcolor: tag.color || 'primary.main', color: getContrastText(tag.color), border: '1px solid', borderColor: 'divider' }} />
              ))}
            </Stack>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <Typography variant="caption" color="textSecondary" noWrap>
                {hideNumber ? maskPhone(contact.number) : contact.number} • #{ticket?.id}
              </Typography>
              <Tooltip title={isPinned ? 'Desafixar ticket' : 'Fixar ticket'}>
                <IconButton size="small" onClick={handleTogglePin} sx={{ p: 0.25 }} color={isPinned ? 'primary' : 'default'}>
                  {isPinned ? <IconPinned size={14} stroke={1.5} /> : <IconPinnedOff size={14} stroke={1.5} />}
                </IconButton>
              </Tooltip>
              {!ticket?.isGroup && contact?.id && (
                <Chip
                  icon={contactComplete ? <IconEdit size={12} /> : <IconUserPlus size={12} />}
                  label={contactComplete ? 'Editar' : 'Completar Cadastro'}
                  size="small"
                  variant={contactComplete ? 'outlined' : 'filled'}
                  color={contactComplete ? 'default' : 'warning'}
                  onClick={() => navigate(`/helpchat/contacts/${contact.id}/edit`)}
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    fontWeight: contactComplete ? 400 : 600,
                    cursor: 'pointer',
                    ml: 0.5,
                    '& .MuiChip-icon': { fontSize: 12 }
                  }}
                />
              )}
            </Stack>
          </Stack>
          <Stack direction="row" spacing={0} sx={{ flexShrink: 0 }}>
            <Tooltip title="Buscar mensagens"><IconButton size="small" onClick={() => setChatSearchOpen(prev => !prev)}><IconSearch size={18} /></IconButton></Tooltip>
            {!isMobile && <Tooltip title="Gerenciar tags"><IconButton size="small" onClick={handleTagsOpen}><IconTag size={18} /></IconButton></Tooltip>}
            <Tooltip title="Informações do contato"><IconButton size="small" onClick={onToggleContactInfo} color={showContactInfo ? 'primary' : 'default'}><InfoIcon fontSize="small" /></IconButton></Tooltip>
            <IconButton size="small" onClick={handleMenuOpen}><MoreVertIcon fontSize="small" /></IconButton>
          </Stack>
        </Stack>
        <Divider sx={{ mt: 1 }} />
      </Box>
      {chatSearchOpen && (
        <Box sx={{ flexShrink: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 1.5, py: 0.75, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
            <IconSearch size={16} stroke={1.5} style={{ flexShrink: 0, opacity: 0.6 }} />
            <OutlinedInput size="small" fullWidth placeholder="Buscar na conversa..." value={chatSearchTerm} onChange={(e) => setChatSearchTerm(e.target.value)} autoFocus sx={{ '& .MuiOutlinedInput-notchedOutline': { border: 'none' }, '& .MuiOutlinedInput-input': { py: 0.5, px: 0.5, fontSize: '0.8rem' } }} />
            <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>{chatSearchTerm ? matchingMsgIds.length > 0 ? `${currentMatchIdx + 1} de ${matchingMsgIds.length}` : '0 resultados' : ''}</Typography>
            <IconButton size="small" onClick={() => navigateMatch('prev')} disabled={matchingMsgIds.length <= 1}><IconChevronUp size={16} stroke={1.5} /></IconButton>
            <IconButton size="small" onClick={() => navigateMatch('next')} disabled={matchingMsgIds.length <= 1}><IconChevronDown size={16} stroke={1.5} /></IconButton>
            <IconButton size="small" onClick={closeChatSearch}><IconX size={16} stroke={1.5} /></IconButton>
          </Stack>
        </Box>
      )}
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <MessagesList messages={messages} ticket={ticket} chatSearchTerm={chatSearchTerm} matchingMsgIds={matchingMsgIds} currentMatchIdx={currentMatchIdx} loading={loading} loadingMore={loadingMore} hasMore={hasMore} isGroup={ticket?.isGroup || false} onReply={handleReply} onEdit={handleEdit} onForward={handleForward} onScroll={handleMessagesScroll} />
      </Box>
      {selectedFiles.length > 0 && (
        <Box sx={{ flexShrink: 0 }}>
          <Box sx={{ p: 1, bgcolor: 'background.paper', borderTop: 1, borderColor: 'divider', borderRadius: 1 }}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {selectedFiles.map((file, index) => (<Chip key={index} label={file.name} size="small" onDelete={() => handleRemoveFile(index)} icon={file.type.startsWith('image/') ? <ImageIcon /> : file.type.startsWith('video/') ? <VideocamIcon /> : file.type.startsWith('audio/') ? <AudiotrackIcon /> : getDocumentIcon(file.name, 18)} />))}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button size="small" variant="contained" onClick={handleUploadFiles} disabled={uploading} startIcon={uploading ? <CircularProgress size={16} /> : <SendIcon />}>Enviar</Button>
              <Button size="small" onClick={() => setSelectedFiles([])}>Cancelar</Button>
            </Stack>
          </Box>
        </Box>
      )}
      <Box sx={{ flexShrink: 0 }}>
        <ChatInputBar ticket={ticket} replyingMessage={replyingMessage} editingMessage={editingMessage} textCorrectorEnabled={textCorrectorEnabled} signMessageEnabled={signMessageEnabled} onSendMessage={handleSendMessage} onSendRecording={handleSendRecording} onClearReply={handleClearReply} onClearEdit={handleClearEdit} onAttachOpen={handleAttachOpen} onScheduleOpen={handleScheduleOpen} onDispatchFlowOpen={handleDispatchFlowOpen} onAcceptTicket={onAcceptTicket} />
      </Box>
      <input type="file" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileChange} multiple />
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <MenuItem onClick={async () => {
          handleMenuClose();
          const userHasFarewell = user?.farewellMessage && user.farewellMessage.trim() !== '';
          const connHasFarewell = ticket?.whatsapp?.complationMessage && ticket.whatsapp.complationMessage.trim() !== '';
          if (ticket.status === 'pending' || ticket.isGroup || (!userHasFarewell && !connHasFarewell)) {
            try {
              await api.put(`/tickets/${ticket.id}`, { status: 'closed', userId: user?.id || null, sendFarewellMessage: false, amountUsedBotQueues: 0 });
            } catch (err) { console.error('Error resolving ticket:', err); }
          } else {
            setResolveModalOpen(true);
          }
        }}><ListItemIcon><CheckCircleIcon fontSize="small" /></ListItemIcon><ListItemText>Resolver</ListItemText></MenuItem>
        <MenuItem onClick={handleReturnTicket}><ListItemIcon><ReplayIcon fontSize="small" /></ListItemIcon><ListItemText>Retornar à fila</ListItemText></MenuItem>
        <MenuItem onClick={() => { setTransferModalOpen(true); handleMenuClose(); }}><ListItemIcon><SwapHorizIcon fontSize="small" /></ListItemIcon><ListItemText>Transferir</ListItemText></MenuItem>

        <MenuItem onClick={() => { setExportPdfModalOpen(true); handleMenuClose(); }}><ListItemIcon><IconFileExport size={20} stroke={1.5} /></ListItemIcon><ListItemText>Exportar PDF</ListItemText></MenuItem>
        <MenuItem onClick={() => { setHistoryModalOpen(true); handleMenuClose(); }}><ListItemIcon><IconHistory size={20} stroke={1.5} /></ListItemIcon><ListItemText>Logs do Ticket</ListItemText></MenuItem>

      </Menu>
      <Menu anchorEl={attachAnchorEl} open={Boolean(attachAnchorEl)} onClose={handleAttachClose} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} transformOrigin={{ vertical: 'bottom', horizontal: 'center' }} slotProps={{ paper: { sx: { borderRadius: 3, p: 1, minWidth: 200 } } }}>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => { setProductSelectorModalOpen(true); handleAttachClose(); }}><ListItemIcon sx={{ minWidth: 'auto' }}><IconShoppingCart size={20} stroke={1.5} color="#43a047" /></ListItemIcon><ListItemText>Produtos</ListItemText></MenuItem>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => { setOrderModalOpen(true); handleAttachClose(); }}><ListItemIcon sx={{ minWidth: 'auto' }}><IconReceipt size={20} stroke={1.5} color="#ff9800" /></ListItemIcon><ListItemText>Criar Pedido</ListItemText></MenuItem>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => handleFileSelect('application/*, text/*')}><ListItemIcon sx={{ minWidth: 'auto' }}><IconFileText size={20} stroke={1.5} color="#7c4dff" /></ListItemIcon><ListItemText>Documentos</ListItemText></MenuItem>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => { setCameraModalOpen(true); handleAttachClose(); }}><ListItemIcon sx={{ minWidth: 'auto' }}><IconCamera size={20} stroke={1.5} color="#e53935" /></ListItemIcon><ListItemText>Câmera</ListItemText></MenuItem>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => { setSendContactModalOpen(true); handleAttachClose(); }}><ListItemIcon sx={{ minWidth: 'auto' }}><IconUser size={20} stroke={1.5} color="#43a047" /></ListItemIcon><ListItemText>Contato</ListItemText></MenuItem>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => handleFileSelect('image/*, video/*, audio/*')}><ListItemIcon sx={{ minWidth: 'auto' }}><IconPhoto size={20} stroke={1.5} color="#1e88e5" /></ListItemIcon><ListItemText>Fotos e vídeos</ListItemText></MenuItem>
        <MenuItem sx={{ py: 1.2, gap: 1.5 }} onClick={() => { setVideoLinkModalOpen(true); handleAttachClose(); }}><ListItemIcon sx={{ minWidth: 'auto' }}><IconVideo size={20} stroke={1.5} color="#fb8c00" /></ListItemIcon><ListItemText>Reunião</ListItemText></MenuItem>
      </Menu>
      <TransferTicketModal open={transferModalOpen} onClose={() => setTransferModalOpen(false)} ticket={ticket} />
      <ResolveTicketModal open={resolveModalOpen} onClose={() => setResolveModalOpen(false)} ticket={ticket} />
      <TicketHistoryModal open={historyModalOpen} onClose={() => setHistoryModalOpen(false)} ticket={ticket} />
      <ExportPdfModal open={exportPdfModalOpen} onClose={() => setExportPdfModalOpen(false)} ticket={ticket} messages={messages} />
      <SendVideoLinkModal open={videoLinkModalOpen} onClose={() => setVideoLinkModalOpen(false)} ticket={ticket} />
      <SendContactModal open={sendContactModalOpen} onClose={() => setSendContactModalOpen(false)} ticket={ticket} />
      <CameraModal open={cameraModalOpen} onClose={() => setCameraModalOpen(false)} ticket={ticket} />
      <ProductSelectorModal open={productSelectorModalOpen} onClose={() => setProductSelectorModalOpen(false)} ticket={ticket} />
      <CreateOrderModal open={orderModalOpen} onClose={() => setOrderModalOpen(false)} ticket={ticket} />
      <ForwardMessageModal open={forwardMessageModalOpen} onClose={() => { setForwardMessageModalOpen(false); setForwardingMessage(null); }} messages={forwardingMessage} />
      <DispatchFlowModal open={dispatchFlowModalOpen} onClose={() => setDispatchFlowModalOpen(false)} ticket={ticket} />
      <ScheduleMessageModal open={scheduleModalOpen} onClose={() => setScheduleModalOpen(false)} ticket={ticket} />
      <Popover open={Boolean(tagsAnchorEl)} anchorEl={tagsAnchorEl} onClose={handleTagsClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { width: 320, p: 2 } } }}>
        <Stack spacing={1.5}>
          <Typography variant="subtitle2" fontWeight={600}>Adicionar Tags</Typography>
          <Autocomplete multiple size="small" options={Array.isArray(availableTags) ? availableTags.filter(tag => !contactTags.find(ct => ct.id === tag.id)) : []} getOptionLabel={(option) => option.name} value={[]} onChange={(_, newValue) => { if (newValue.length > 0) handleAddTag(newValue[newValue.length - 1]); }} disableCloseOnSelect renderInput={(params) => <TextField {...params} placeholder="Buscar tags..." autoFocus />} renderOption={(props, option) => { const { key, ...otherProps } = props; return (<li key={option.id} {...otherProps}><Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: option.color, mr: 1.5 }} /><Typography variant="body2">{option.name}</Typography></li>); }} noOptionsText={!Array.isArray(availableTags) ? 'Carregando tags...' : availableTags.filter(tag => !contactTags.find(ct => ct.id === tag.id)).length === 0 ? 'Todas as tags já foram adicionadas' : 'Nenhuma tag encontrada'} />
          {contactTags.length > 0 && (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ mb: 0.5, display: 'block' }}>Tags do contato:</Typography>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {contactTags.map(tag => (<Chip key={tag.id} label={tag.name} size="small" onDelete={() => handleRemoveTag(tag.id)} sx={{ bgcolor: tag.color, color: '#fff', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.7)' } }} />))}
              </Stack>
            </Box>
          )}
        </Stack>
      </Popover>
    </Box>
  );
}
TicketChat.propTypes = { ticket: PropTypes.object, onDrawerToggle: PropTypes.func, onToggleContactInfo: PropTypes.func, showContactInfo: PropTypes.bool, onAcceptTicket: PropTypes.func, isMobile: PropTypes.bool, onMobileBack: PropTypes.func };
