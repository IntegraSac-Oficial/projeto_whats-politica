import PropTypes from 'prop-types';
import { useNavigate, useLocation } from 'react-router-dom';

// project imports
import useAuth from 'hooks/useAuth';
import { useEffect } from 'react';
import { getSubscriptionState } from 'utils/subscriptionUtils';

// Routes that are allowed even when subscription is expired
const ALLOWED_WHEN_EXPIRED = ['/helpchat/subscription', '/login', '/logout'];

/**
 * Check if the current path is allowed when subscription is expired
 */
function isPathAllowedWhenExpired(pathname) {
  return ALLOWED_WHEN_EXPIRED.some((allowed) => pathname.startsWith(allowed));
}

// ==============================|| AUTH GUARD ||============================== //

/**
 * Authentication guard for routes
 * Also checks subscription validity and redirects expired tenants
 * Uses getSubscriptionState() to determine if user is active, in grace period, or blocked
 * @param {PropTypes.node} children children element/node
 */
export default function AuthGuard({ children }) {
  const { isLoggedIn, isInitialized, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Aguarda inicialização antes de verificar autenticação
    if (!isInitialized) return;

    if (!isLoggedIn) {
      navigate('/login', { replace: true });
      return;
    }

    // Check subscription state for logged-in users
    const { status } = getSubscriptionState(user);

    // active or grace: allow normal navigation
    // blocked: redirect to subscription page if route is not allowed
    if (status === 'blocked' && !isPathAllowedWhenExpired(location.pathname)) {
      navigate('/helpchat/subscription', { replace: true });
    }
  }, [isLoggedIn, isInitialized, user, navigate, location.pathname]);

  // Enquanto não inicializado, não renderiza nada (Loader é mostrado pelo Provider)
  if (!isInitialized) {
    return null;
  }

  return children;
}

AuthGuard.propTypes = { children: PropTypes.any };
