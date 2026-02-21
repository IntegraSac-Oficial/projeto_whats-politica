import { use } from 'react';

// auth provider - HelpChats
import AuthContext from 'contexts/HelpChatAuthContext';

// ==============================|| AUTH HOOKS ||============================== //

export default function useAuth() {
  const context = use(AuthContext);

  if (!context) throw new Error('context must be use inside provider');

  return context;
}
