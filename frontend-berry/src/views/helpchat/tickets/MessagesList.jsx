import { useRef, useEffect, memo, useMemo } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import SimpleBar from 'ui-component/third-party/SimpleBar';

// components
import MessageBubble from './MessageBubble';

// ==============================|| MESSAGE WRAPPER (memoized) ||============================== //
// Extracted sub-component so the wrapper <Box> sx objects are stable per-message,
// avoiding new object references that would invalidate MessageBubble's React.memo.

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
// Wrapped with React.memo so it only re-renders when its props change
// (messages array, search props, loading states). Parent keystroke state
// changes (e.g. setMessage in ChatInputBar) will NOT trigger a re-render here.

const MessagesList = memo(function MessagesList({
  messages,
  ticket,
  chatSearchTerm,
  matchingMsgIds,
  currentMatchIdx,
  loading,
  loadingMore,
  isGroup,
  onReply,
  onEdit,
  onForward,
  onScroll
}) {
  const theme = useTheme();
  const messagesEndRef = useRef(null);

  // Deduplicate messages by ID — safety net against duplicate socket events
  const uniqueMessages = useMemo(() => {
    const seen = new Set();
    return messages.filter(m => {
      const key = m.id;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [messages]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (!loading && uniqueMessages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [uniqueMessages.length, loading]);

  // Memoize the SimpleBar sx to avoid creating new objects on every render
  const simpleBarSx = useMemo(() => ({
    overflowX: 'hidden',
    height: '100%',
    bgcolor: '#eae6df',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cstyle%3Etext%7Bfont-size:14px;opacity:.18%7D%3C/style%3E%3Ctext x='10' y='20'%3E💬%3C/text%3E%3Ctext x='70' y='35'%3E😊%3C/text%3E%3Ctext x='130' y='18'%3E📱%3C/text%3E%3Ctext x='190' y='40'%3E❤️%3C/text%3E%3Ctext x='250' y='25'%3E🎉%3C/text%3E%3Ctext x='310' y='15'%3E✨%3C/text%3E%3Ctext x='370' y='38'%3E👋%3C/text%3E%3Ctext x='40' y='70'%3E🔔%3C/text%3E%3Ctext x='100' y='60'%3E📞%3C/text%3E%3Ctext x='160' y='75'%3E🎵%3C/text%3E%3Ctext x='220' y='55'%3E📷%3C/text%3E%3Ctext x='280' y='68'%3E🌟%3C/text%3E%3Ctext x='340' y='72'%3E💭%3C/text%3E%3Ctext x='20' y='110'%3E😄%3C/text%3E%3Ctext x='80' y='95'%3E🤝%3C/text%3E%3Ctext x='140' y='115'%3E📝%3C/text%3E%3Ctext x='200' y='100'%3E🎯%3C/text%3E%3Ctext x='260' y='108'%3E💡%3C/text%3E%3Ctext x='320' y='118'%3E🚀%3C/text%3E%3Ctext x='380' y='98'%3E⭐%3C/text%3E%3Ctext x='50' y='145'%3E📩%3C/text%3E%3Ctext x='110' y='155'%3E😍%3C/text%3E%3Ctext x='170' y='140'%3E🔗%3C/text%3E%3Ctext x='230' y='150'%3E🎈%3C/text%3E%3Ctext x='290' y='138'%3E💪%3C/text%3E%3Ctext x='350' y='148'%3E🌈%3C/text%3E%3Ctext x='15' y='185'%3E📎%3C/text%3E%3Ctext x='75' y='175'%3E🤗%3C/text%3E%3Ctext x='135' y='190'%3E💬%3C/text%3E%3Ctext x='195' y='180'%3E🎶%3C/text%3E%3Ctext x='255' y='192'%3E😉%3C/text%3E%3Ctext x='315' y='178'%3E📌%3C/text%3E%3Ctext x='375' y='188'%3E🔥%3C/text%3E%3Ctext x='35' y='225'%3E✅%3C/text%3E%3Ctext x='95' y='215'%3E💯%3C/text%3E%3Ctext x='155' y='230'%3E🎁%3C/text%3E%3Ctext x='215' y='220'%3E📲%3C/text%3E%3Ctext x='275' y='228'%3E😎%3C/text%3E%3Ctext x='335' y='218'%3E💫%3C/text%3E%3Ctext x='10' y='265'%3E🤩%3C/text%3E%3Ctext x='70' y='255'%3E📣%3C/text%3E%3Ctext x='130' y='268'%3E❤️%3C/text%3E%3Ctext x='190' y='258'%3E🏆%3C/text%3E%3Ctext x='250' y='270'%3E💬%3C/text%3E%3Ctext x='310' y='260'%3E🎊%3C/text%3E%3Ctext x='370' y='265'%3E👍%3C/text%3E%3Ctext x='45' y='305'%3E📱%3C/text%3E%3Ctext x='105' y='295'%3E😃%3C/text%3E%3Ctext x='165' y='308'%3E🔔%3C/text%3E%3Ctext x='225' y='298'%3E✨%3C/text%3E%3Ctext x='285' y='310'%3E🎵%3C/text%3E%3Ctext x='345' y='300'%3E💭%3C/text%3E%3Ctext x='25' y='345'%3E🌟%3C/text%3E%3Ctext x='85' y='335'%3E📞%3C/text%3E%3Ctext x='145' y='348'%3E😊%3C/text%3E%3Ctext x='205' y='340'%3E🎉%3C/text%3E%3Ctext x='265' y='350'%3E📷%3C/text%3E%3Ctext x='325' y='338'%3E💡%3C/text%3E%3Ctext x='385' y='345'%3E🤝%3C/text%3E%3Ctext x='55' y='385'%3E🚀%3C/text%3E%3Ctext x='115' y='375'%3E📝%3C/text%3E%3Ctext x='175' y='390'%3E👋%3C/text%3E%3Ctext x='235' y='380'%3E🎯%3C/text%3E%3Ctext x='295' y='388'%3E💬%3C/text%3E%3Ctext x='355' y='378'%3E⭐%3C/text%3E%3C/svg%3E")`,
    backgroundSize: '400px 400px',
    ...theme.applyStyles?.('dark', {
      bgcolor: 'dark.900',
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cstyle%3Etext%7Bfont-size:14px;opacity:.06%7D%3C/style%3E%3Ctext x='10' y='20'%3E💬%3C/text%3E%3Ctext x='70' y='35'%3E😊%3C/text%3E%3Ctext x='130' y='18'%3E📱%3C/text%3E%3Ctext x='190' y='40'%3E❤️%3C/text%3E%3Ctext x='250' y='25'%3E🎉%3C/text%3E%3Ctext x='310' y='15'%3E✨%3C/text%3E%3Ctext x='370' y='38'%3E👋%3C/text%3E%3Ctext x='40' y='70'%3E🔔%3C/text%3E%3Ctext x='100' y='60'%3E📞%3C/text%3E%3Ctext x='160' y='75'%3E🎵%3C/text%3E%3Ctext x='220' y='55'%3E📷%3C/text%3E%3Ctext x='280' y='68'%3E🌟%3C/text%3E%3Ctext x='340' y='72'%3E💭%3C/text%3E%3Ctext x='20' y='110'%3E😄%3C/text%3E%3Ctext x='80' y='95'%3E🤝%3C/text%3E%3Ctext x='140' y='115'%3E📝%3C/text%3E%3Ctext x='200' y='100'%3E🎯%3C/text%3E%3Ctext x='260' y='108'%3E💡%3C/text%3E%3Ctext x='320' y='118'%3E🚀%3C/text%3E%3Ctext x='380' y='98'%3E⭐%3C/text%3E%3Ctext x='50' y='145'%3E📩%3C/text%3E%3Ctext x='110' y='155'%3E😍%3C/text%3E%3Ctext x='170' y='140'%3E🔗%3C/text%3E%3Ctext x='230' y='150'%3E🎈%3C/text%3E%3Ctext x='290' y='138'%3E💪%3C/text%3E%3Ctext x='350' y='148'%3E🌈%3C/text%3E%3Ctext x='15' y='185'%3E📎%3C/text%3E%3Ctext x='75' y='175'%3E🤗%3C/text%3E%3Ctext x='135' y='190'%3E💬%3C/text%3E%3Ctext x='195' y='180'%3E🎶%3C/text%3E%3Ctext x='255' y='192'%3E😉%3C/text%3E%3Ctext x='315' y='178'%3E📌%3C/text%3E%3Ctext x='375' y='188'%3E🔥%3C/text%3E%3Ctext x='35' y='225'%3E✅%3C/text%3E%3Ctext x='95' y='215'%3E💯%3C/text%3E%3Ctext x='155' y='230'%3E🎁%3C/text%3E%3Ctext x='215' y='220'%3E📲%3C/text%3E%3Ctext x='275' y='228'%3E😎%3C/text%3E%3Ctext x='335' y='218'%3E💫%3C/text%3E%3Ctext x='10' y='265'%3E🤩%3C/text%3E%3Ctext x='70' y='255'%3E📣%3C/text%3E%3Ctext x='130' y='268'%3E❤️%3C/text%3E%3Ctext x='190' y='258'%3E🏆%3C/text%3E%3Ctext x='250' y='270'%3E💬%3C/text%3E%3Ctext x='310' y='260'%3E🎊%3C/text%3E%3Ctext x='370' y='265'%3E👍%3C/text%3E%3Ctext x='45' y='305'%3E📱%3C/text%3E%3Ctext x='105' y='295'%3E😃%3C/text%3E%3Ctext x='165' y='308'%3E🔔%3C/text%3E%3Ctext x='225' y='298'%3E✨%3C/text%3E%3Ctext x='285' y='310'%3E🎵%3C/text%3E%3Ctext x='345' y='300'%3E💭%3C/text%3E%3Ctext x='25' y='345'%3E🌟%3C/text%3E%3Ctext x='85' y='335'%3E📞%3C/text%3E%3Ctext x='145' y='348'%3E😊%3C/text%3E%3Ctext x='205' y='340'%3E🎉%3C/text%3E%3Ctext x='265' y='350'%3E📷%3C/text%3E%3Ctext x='325' y='338'%3E💡%3C/text%3E%3Ctext x='385' y='345'%3E🤝%3C/text%3E%3Ctext x='55' y='385'%3E🚀%3C/text%3E%3Ctext x='115' y='375'%3E📝%3C/text%3E%3Ctext x='175' y='390'%3E👋%3C/text%3E%3Ctext x='235' y='380'%3E🎯%3C/text%3E%3Ctext x='295' y='388'%3E💬%3C/text%3E%3Ctext x='355' y='378'%3E⭐%3C/text%3E%3C/svg%3E")`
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
        {uniqueMessages.map((msg, index) => {
          const isMatch = chatSearchTerm && matchingMsgIds.includes(msg.id);
          const isActive = isMatch && matchingMsgIds[currentMatchIdx] === msg.id;
          return (
            <MessageWrapper
              key={msg.id || index}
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
  isGroup: false
};

export default MessagesList;
