import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// project imports
import useAuth from 'hooks/useAuth';
import { useEffect } from 'react';

// ==============================|| AUTH GUARD ||============================== //

/**
 * Authentication guard for routes
 * @param {PropTypes.node} children children element/node
 */
export default function AuthGuard({ children }) {
  const { isLoggedIn, isInitialized } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Aguarda inicialização antes de verificar autenticação
    if (!isInitialized) return;
    
    if (!isLoggedIn) {
      navigate('/login', { replace: true });
    }
  }, [isLoggedIn, isInitialized, navigate]);

  // Enquanto não inicializado, não renderiza nada (Loader é mostrado pelo Provider)
  if (!isInitialized) {
    return null;
  }

  return children;
}

AuthGuard.propTypes = { children: PropTypes.any };
