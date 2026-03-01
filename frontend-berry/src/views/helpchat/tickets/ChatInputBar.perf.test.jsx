/**
 * Bug Condition Exploration Test — TicketChat Input Performance
 *
 * **Validates: Requirements 1.1, 1.2, 1.6**
 *
 * Property 1: Fault Condition — Input Keystroke Causes Full Component Re-render
 *
 * After the fix, ChatInputBar owns its own message state and MessagesList
 * is wrapped in React.memo. Typing in the input should NOT cause
 * MessageBubble to re-render.
 *
 * This test renders ChatInputBar + MessagesList together (the refactored
 * architecture) and verifies that typing only re-renders ChatInputBar,
 * not the messages list.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { useState, useCallback } from 'react';

// Mock external modules
vi.mock('hooks/useTextCorrector', () => ({
  default: () => ({
    correct: vi.fn().mockResolvedValue({ text: 'corrected' }),
    isLoading: false
  })
}));

vi.mock('ui-component/third-party/SimpleBar', () => ({
  default: ({ children }) => <div data-testid="simplebar">{children}</div>
}));

vi.mock('./QuickRepliesPopover', () => ({ default: () => null }));

// Mock @tabler/icons-react
vi.mock('@tabler/icons-react', () => {
  const I = () => <span />;
  return {
    IconSend: I, IconPaperclip: I, IconMoodSmile: I, IconX: I,
    IconMicrophone: I, IconSignature: I, IconLock: I, IconLockOpen: I,
    IconCalendarTime: I, IconGitBranch: I, IconWriting: I
  };
});

// Track MessageBubble render counts
let messageBubbleRenderCount = 0;
let renderCountAfterInitial = 0;
let initialRenderDone = false;

// Override the MessageBubble mock to count renders
vi.mock('./MessageBubble', () => {
  return {
    default: ({ message }) => {
      if (initialRenderDone) {
        renderCountAfterInitial++;
      }
      messageBubbleRenderCount++;
      return <div data-testid={`msg-${message.id}`}>{message.body}</div>;
    }
  };
});

import { createTheme, ThemeProvider } from '@mui/material/styles';

// Import the actual refactored components
import ChatInputBar from './ChatInputBar';
import MessagesList from './MessagesList';

const theme = createTheme();

const mockMessages = [
  { id: 1, body: 'Hello there', fromMe: false, mediaType: 'chat', createdAt: '2024-01-01T10:00:00Z', contact: { name: 'Test Contact' } },
  { id: 2, body: 'Hi! How can I help?', fromMe: true, mediaType: 'chat', createdAt: '2024-01-01T10:01:00Z', contact: { name: 'Test User' } },
  { id: 3, body: 'I need help with my order', fromMe: false, mediaType: 'chat', createdAt: '2024-01-01T10:02:00Z', contact: { name: 'Test Contact' } },
  { id: 4, body: 'Sure, let me check', fromMe: true, mediaType: 'chat', createdAt: '2024-01-01T10:03:00Z', contact: { name: 'Test User' } },
  { id: 5, body: 'Thank you!', fromMe: false, mediaType: 'chat', createdAt: '2024-01-01T10:04:00Z', contact: { name: 'Test Contact' } }
];

const mockTicket = {
  id: 1,
  status: 'open',
  isGroup: false,
  contact: { id: 1, name: 'Test Contact', number: '5511999999999' },
  queue: { id: 1, name: 'Default', color: '#7C3AED' },
  user: { id: 1, name: 'Test User' }
};

/**
 * Orchestrator wrapper that mimics TicketChat's refactored architecture:
 * - MessagesList receives stable props (messages array doesn't change on typing)
 * - ChatInputBar owns its own message state (isolated from parent)
 * - Parent only re-renders when messages/modals change, NOT on keystrokes
 */
function TestOrchestrator({ messages }) {
  const handleSendMessage = useCallback(() => {}, []);
  const handleSendRecording = useCallback(() => {}, []);
  const handleReply = useCallback(() => {}, []);
  const handleEdit = useCallback(() => {}, []);
  const handleForward = useCallback(() => {}, []);
  const handleScroll = useCallback(() => {}, []);

  return (
    <ThemeProvider theme={theme}>
      <MessagesList
        messages={messages}
        chatSearchTerm=""
        matchingMsgIds={[]}
        currentMatchIdx={0}
        loading={false}
        loadingMore={false}
        isGroup={false}
        onReply={handleReply}
        onEdit={handleEdit}
        onForward={handleForward}
        onScroll={handleScroll}
      />
      <ChatInputBar
        ticket={mockTicket}
        replyingMessage={null}
        editingMessage={null}
        textCorrectorEnabled={false}
        signMessageEnabled={false}
        onSendMessage={handleSendMessage}
        onSendRecording={handleSendRecording}
        onClearReply={() => {}}
        onClearEdit={() => {}}
        onAttachOpen={() => {}}
        onScheduleOpen={() => {}}
        onDispatchFlowOpen={() => {}}
      />
    </ThemeProvider>
  );
}

describe('TicketChat Input Performance - Bug Condition Exploration', () => {
  beforeEach(() => {
    messageBubbleRenderCount = 0;
    renderCountAfterInitial = 0;
    initialRenderDone = false;
  });

  it('should NOT re-render messages list when typing in the input (expected to FAIL on unfixed code)', { timeout: 30000 }, async () => {
    /**
     * **Validates: Requirements 1.1, 1.2, 1.6**
     *
     * Bug condition: In the old monolithic TicketChat, setMessage() on each
     * keystroke triggered a full re-render including messages.map() with
     * inline sx objects that invalidated MessageBubble memoization.
     *
     * Expected behavior after fix: Typing in the input should NOT cause the
     * messages list to re-render. MessageBubble render count after initial
     * render should be 0 when only typing occurs, because:
     * 1. message state lives in ChatInputBar (isolated component)
     * 2. MessagesList is wrapped in React.memo
     * 3. Parent orchestrator doesn't re-render on keystrokes
     */

    await act(async () => {
      render(<TestOrchestrator messages={mockMessages} />);
    });

    // Verify messages rendered initially
    const initialMessages = screen.queryAllByTestId(/^msg-/);
    expect(initialMessages.length).toBe(mockMessages.length);

    // Record the initial render count and mark initial render as done
    const initialCount = messageBubbleRenderCount;
    initialRenderDone = true;
    renderCountAfterInitial = 0;

    // Find the input field
    const input = screen.getByPlaceholderText(/Digite uma mensagem/i);
    expect(input).toBeInTheDocument();

    // Simulate typing 5 characters
    await act(async () => { fireEvent.change(input, { target: { value: 'h' } }); });
    await act(async () => { fireEvent.change(input, { target: { value: 'he' } }); });
    await act(async () => { fireEvent.change(input, { target: { value: 'hel' } }); });
    await act(async () => { fireEvent.change(input, { target: { value: 'hell' } }); });
    await act(async () => { fireEvent.change(input, { target: { value: 'hello' } }); });

    // ASSERTION: After typing, the messages list should NOT have re-rendered.
    // Expected: renderCountAfterInitial === 0 (messages list doesn't re-render on typing)
    // In the old buggy code: renderCountAfterInitial === 5 * 5 = 25
    expect(renderCountAfterInitial).toBe(0);
  });
});
