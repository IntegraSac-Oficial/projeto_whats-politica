import { useContext } from 'react';
import HelpChatAuthContext from 'contexts/HelpChatAuthContext';

// ==============================|| USE HELPCHAT AUTH HOOK ||============================== //

const useHelpChatAuth = () => {
  const context = useContext(HelpChatAuthContext);

  if (!context) {
    throw new Error('useHelpChatAuth must be used within HelpChatAuthProvider');
  }

  return context;
};

export default useHelpChatAuth;
