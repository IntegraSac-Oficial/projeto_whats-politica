import React, { useState, createContext, useCallback, useEffect } from "react";

const ForwardMessageContext = createContext();

const ForwardMessageProvider = ({ children }) => {
  const [showSelectMessageCheckbox, setShowSelectMessageCheckbox] =
    useState(false);
  const [selectedMessages, setSelectedMessages] = useState([]);
  const [forwardMessageModalOpen, setForwardMessageModalOpen] = useState(false);

  const clearSelectedMessages = useCallback(() => {
    setSelectedMessages([]);
  }, []);

  const isMessageSelected = useCallback(
    (messageId) => {
      return selectedMessages.some((message) => message.id === messageId);
    },
    [selectedMessages]
  );

  const toggleMessageSelection = useCallback((message) => {
    setSelectedMessages((prevSelected) => {
      const messageIndex = prevSelected.findIndex((m) => m.id === message.id);

      if (messageIndex !== -1) {
        return prevSelected.filter((m) => m.id !== message.id);
      } else {
        return [...prevSelected, message];
      }
    });
  }, []);

  useEffect(() => {
    if (!showSelectMessageCheckbox) {
      clearSelectedMessages();
    }
  }, [showSelectMessageCheckbox, clearSelectedMessages]);

  useEffect(() => {
    const handleEscPress = (e) => {
      if (e.keyCode === 27 && showSelectMessageCheckbox) {
        setShowSelectMessageCheckbox(false);
      }
    };

    document.addEventListener("keydown", handleEscPress);
    return () => {
      document.removeEventListener("keydown", handleEscPress);
    };
  }, [showSelectMessageCheckbox]);

  return (
    <ForwardMessageContext.Provider
      value={{
        showSelectMessageCheckbox,
        setShowSelectMessageCheckbox,
        selectedMessages,
        setSelectedMessages,
        clearSelectedMessages,
        isMessageSelected,
        toggleMessageSelection,
        forwardMessageModalOpen,
        setForwardMessageModalOpen,
      }}
    >
      {children}
    </ForwardMessageContext.Provider>
  );
};

export { ForwardMessageContext, ForwardMessageProvider };
