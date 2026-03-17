import { useRef, useEffect, memo, useMemo } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import SimpleBar from 'ui-component/third-party/SimpleBar';

// components
import MessageBubble from './MessageBubble';

// ==============================|| HELPERS ||============================== //

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return 'Hoje';
  if (d.toDateString() === yesterday.toDateString()) return 'Ontem';

  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getDateKey(dateStr) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// ==============================|| DATE DIVIDER ||============================== //

const DateDivider = memo(function DateDivider({ date }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', my: 1.5 }}>
      <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider' }} />
      <Chip
        label={formatDate(date)}
        size="small"
        sx={{
          fontSize: '0.7rem',
          fontWeight: 600,
          height: 24,
          bgcolor: 'rgba(225, 245, 254, 0.85)',
          color: 'text.secondary',
          border: '1px solid',
          borderColor: 'divider',
          backdropFilter: 'blur(8px)'
        }}
      />
      <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider' }} />
    </Stack>
  );
});

// ==============================|| TICKET SEPARATOR ||============================== //

const TicketSeparator = memo(function TicketSeparator({ ticketId, queueName }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', my: 1.5 }}>
      <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider' }} />
      <Chip
        label={`#Chamado ${ticketId}${queueName ? ` • ${queueName}` : ' • Sem fila'}`}
        size="small"
        color="info"
        variant="outlined"
        sx={{
          fontSize: '0.7rem',
          fontWeight: 600,
          height: 24,
          backdropFilter: 'blur(8px)'
        }}
      />
      <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider' }} />
    </Stack>
  );
});

// ==============================|| MESSAGE WRAPPER (memoized) ||============================== //

const MessageWrapper = memo(function MessageWrapper({ msg, ticket, isMatch, isActive, isGroup, highlightTerm, onReply, onEdit, onForward }) {
  const sx = useMemo(() => ({
    transition: 'all 0.3s',
    borderRadius: 2,
    ...(isMatch && {
      borderLeft: 3,
      borderColor: isActive ? 'warning.main' : 'warning.dark',
      bgcolor: isActive ? 'rgba(255,167,38,0.18)' : 'rgba(255,167,38,0.07)',
      pl: 1,
      ...(isActive && { boxShadow: '0 0 0 1px rgba(255,167,38,0.4)' })
    })
  }), [isMatch, isActive]);

  return (
    <Box id={`msg-${msg.id}`} sx={sx}>
      <MessageBubble
        message={msg}
        ticket={ticket}
        isGroup={isGroup}
        highlightTerm={highlightTerm}
        onReply={onReply}
        onEdit={onEdit}
        onForward={onForward}
      />
    </Box>
  );
});

MessageWrapper.propTypes = {
  msg: PropTypes.object.isRequired,
  ticket: PropTypes.object,
  isMatch: PropTypes.bool,
  isActive: PropTypes.bool,
  isGroup: PropTypes.bool,
  highlightTerm: PropTypes.string,
  onReply: PropTypes.func,
  onEdit: PropTypes.func,
  onForward: PropTypes.func
};

// ==============================|| MESSAGES LIST (memoized) ||============================== //

const MessagesList = memo(function MessagesList({
  messages,
  ticket,
  chatSearchTerm,
  matchingMsgIds,
  currentMatchIdx,
  loading,
  loadingMore,
  hasMore,
  isGroup,
  onReply,
  onEdit,
  onForward,
  onScroll
}) {
  const theme = useTheme();
  const messagesEndRef = useRef(null);
  const prevLengthRef = useRef(0);
  const lastMessageIdRef = useRef(null);
  const initialScrollDoneRef = useRef(false);
  const ticketIdRef = useRef(ticket?.id);

  // Reset scroll tracking when ticket changes
  if (ticket?.id !== ticketIdRef.current) {
    ticketIdRef.current = ticket?.id;
    initialScrollDoneRef.current = false;
    lastMessageIdRef.current = null;
    prevLengthRef.current = 0;
  }

  // Deduplicate messages by ID and filter reaction messages
  const uniqueMessages = useMemo(() => {
    const seen = new Set();
    return messages.filter(m => {
      if (m.mediaType === 'reactionMessage') return false;
      const key = m.id;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [messages]);

  // Auto-scroll: only on initial load or when a NEW message arrives at the bottom
  useEffect(() => {
    if (loading || uniqueMessages.length === 0) return;

    const lastMsg = uniqueMessages[uniqueMessages.length - 1];
    const lastId = lastMsg?.id;

    // Initial load — scroll to bottom instantly
    if (!initialScrollDoneRef.current) {
      initialScrollDoneRef.current = true;
      lastMessageIdRef.current = lastId;
      prevLengthRef.current = uniqueMessages.length;
      messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
      return;
    }

    // New message at the bottom (different last ID, not just more messages prepended)
    if (lastId && lastId !== lastMessageIdRef.current) {
      lastMessageIdRef.current = lastId;
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }

    prevLengthRef.current = uniqueMessages.length;
  }, [uniqueMessages, loading]);

  // Build render items with date dividers and ticket separators
  const renderItems = useMemo(() => {
    const items = [];
    let lastDateKey = null;
    let lastTicketId = null;

    for (let i = 0; i < uniqueMessages.length; i++) {
      const msg = uniqueMessages[i];
      const dateKey = msg.createdAt ? getDateKey(msg.createdAt) : null;

      // Date divider
      if (dateKey && dateKey !== lastDateKey) {
        items.push({ type: 'date', key: `date-${dateKey}-${i}`, date: msg.createdAt });
        lastDateKey = dateKey;
      }

      // Ticket separator
      const msgTicketId = msg.ticketId || msg.ticket?.id;
      if (msgTicketId && lastTicketId !== null && msgTicketId !== lastTicketId) {
        const queueName = msg.ticket?.queue?.name || msg.queue?.name || '';
        items.push({ type: 'ticket-sep', key: `tsep-${msgTicketId}-${i}`, ticketId: msgTicketId, queueName });
      }
      if (msgTicketId) lastTicketId = msgTicketId;

      items.push({ type: 'message', key: msg.id || `msg-${i}`, msg });
    }
    return items;
  }, [uniqueMessages]);

  // Memoize the SimpleBar sx
  const simpleBarSx = useMemo(() => ({
    overflowX: 'hidden',
    height: '100%',
    bgcolor: '#eae6df',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cstyle%3Etext%7Bfont-size:14px;opacity:.18%7D%3C/style%3E%3Ctext x='10' y='20'%3E💬%3C/text%3E%3Ctext x='70' y='35'%3E😊%3C/text%3E%3Ctext x='130' y='18'%3E📱%3C/text%3E%3Ctext x='190' y='40'%3E❤️%3C/text%3E%3Ctext x='250' y='25'%3E🎉%3C/text%3E%3Ctext x='310' y='15'%3E✨%3C/text%3E%3Ctext x='370' y='38'%3E👋%3C/text%3E%3Ctext x='40' y='70'%3E🔔%3C/text%3E%3Ctext x='100' y='60'%3E📞%3C/text%3E%3Ctext x='160' y='75'%3E🎵%3C/text%3E%3Ctext x='220' y='55'%3E📷%3C/text%3E%3Ctext x='280' y='68'%3E🌟%3C/text%3E%3Ctext x='340' y='72'%3E💭%3C/text%3E%3C/svg%3E")`,
    backgroundSize: '400px 400px',
    ...theme.applyStyles?.('dark', {
      bgcolor: 'dark.900',
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cstyle%3Etext%7Bfont-size:14px;opacity:.06%7D%3C/style%3E%3Ctext x='10' y='20'%3E💬%3C/text%3E%3Ctext x='70' y='35'%3E😊%3C/text%3E%3Ctext x='130' y='18'%3E📱%3C/text%3E%3Ctext x='190' y='40'%3E❤️%3C/text%3E%3Ctext x='250' y='25'%3E🎉%3C/text%3E%3Ctext x='310' y='15'%3E✨%3C/text%3E%3Ctext x='370' y='38'%3E👋%3C/text%3E%3Ctext x='40' y='70'%3E🔔%3C/text%3E%3Ctext x='100' y='60'%3E📞%3C/text%3E%3Ctext x='160' y='75'%3E🎵%3C/text%3E%3Ctext x='220' y='55'%3E📷%3C/text%3E%3Ctext x='280' y='68'%3E🌟%3C/text%3E%3Ctext x='340' y='72'%3E💭%3C/text%3E%3C/svg%3E")`
    }),
  }), [theme]);

  if (loading) {
    return (
      <SimpleBar sx={simpleBarSx}>
        <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
          <CircularProgress />
        </Stack>
      </SimpleBar>
    );
  }

  if (messages.length === 0) {
    return (
      <SimpleBar sx={simpleBarSx}>
        <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Typography variant="body2" color="textSecondary">
            Nenhuma mensagem ainda
          </Typography>
        </Stack>
      </SimpleBar>
    );
  }

  return (
    <SimpleBar
      scrollableNodeProps={{ onScroll }}
      sx={simpleBarSx}
    >
      <Stack spacing={1} sx={{ p: 2 }}>
        {loadingMore && (
          <Stack sx={{ alignItems: 'center', py: 1 }}>
            <CircularProgress size={24} />
          </Stack>
        )}
        {hasMore && !loadingMore && (
          <Typography variant="caption" color="textSecondary" align="center" sx={{ py: 0.5, opacity: 0.7 }}>
            ↑ Role para cima para carregar mais mensagens
          </Typography>
        )}
        {renderItems.map((item) => {
          if (item.type === 'date') {
            return <DateDivider key={item.key} date={item.date} />;
          }
          if (item.type === 'ticket-sep') {
            return <TicketSeparator key={item.key} ticketId={item.ticketId} queueName={item.queueName} />;
          }
          const msg = item.msg;
          const isMatch = chatSearchTerm && matchingMsgIds.includes(msg.id);
          const isActive = isMatch && matchingMsgIds[currentMatchIdx] === msg.id;
          return (
            <MessageWrapper
              key={item.key}
              msg={msg}
              ticket={ticket}
              isMatch={isMatch}
              isActive={isActive}
              isGroup={isGroup}
              highlightTerm={chatSearchTerm}
              onReply={onReply}
              onEdit={onEdit}
              onForward={onForward}
            />
          );
        })}
        <div ref={messagesEndRef} />
      </Stack>
    </SimpleBar>
  );
});

MessagesList.propTypes = {
  messages: PropTypes.array.isRequired,
  ticket: PropTypes.object,
  chatSearchTerm: PropTypes.string,
  matchingMsgIds: PropTypes.array,
  currentMatchIdx: PropTypes.number,
  loading: PropTypes.bool,
  loadingMore: PropTypes.bool,
  hasMore: PropTypes.bool,
  isGroup: PropTypes.bool,
  onReply: PropTypes.func,
  onEdit: PropTypes.func,
  onForward: PropTypes.func,
  onScroll: PropTypes.func
};

MessagesList.defaultProps = {
  chatSearchTerm: '',
  matchingMsgIds: [],
  currentMatchIdx: 0,
  loading: false,
  loadingMore: false,
  hasMore: false,
  isGroup: false
};

export default MessagesList;
