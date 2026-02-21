import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// project imports
import useAuth from 'hooks/useAuth';
import { useEffect } from 'react';

// ==============================|| GUEST GUARD ||============================== //

/**
 * Guest guard for routes having no auth required
 * @param {PropTypes.node} children children element/node
 */

export default function GuestGuard({ children }) {
  const { isLoggedIn, isInitialized } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Aguarda inicialização antes de verificar autenticação
    if (!isInitialized) return;
    
    if (isLoggedIn) {
      navigate('/helpchat/tickets', { replace: true });
    }
  }, [isLoggedIn, isInitialized, navigate]);

  return children;
}

GuestGuard.propTypes = { children: PropTypes.any };
