import PropTypes from 'prop-types';
import { createContext, useEffect, useReducer, useCallback, useState } from 'react';
import { has, isArray } from 'lodash-es';
import moment from 'moment';
import 'moment/locale/pt-br';

// project imports
import Loader from 'ui-component/Loader';
import api from 'services/api';
import { socketConnection } from 'services/socket';

// reducer actions
const LOGIN = 'LOGIN';
const LOGOUT = 'LOGOUT';
const SET_USER = 'SET_USER';

// ==============================|| INITIAL STATE ||============================== //

const initialState = {
  isLoggedIn: false,
  isInitialized: false,
  user: null,
  loading: false
};

// ==============================|| REDUCER ||============================== //

const authReducer = (state, action) => {
  switch (action.type) {
    case LOGIN:
      return {
        ...state,
        isLoggedIn: true,
        isInitialized: true,
        user: action.payload.user,
        loading: false
      };
    case LOGOUT:
      return {
        ...state,
        isLoggedIn: false,
        isInitialized: true,
        user: null,
        loading: false
      };
    case SET_USER:
      return {
        ...state,
        user: action.payload.user
      };
    default:
      return state;
  }
};

// ==============================|| INTERCEPTORS CONFIG ||============================== //

let interceptorsConfigured = false;
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// ==============================|| HELPCHAT AUTH CONTEXT ||============================== //

const HelpChatAuthContext = createContext(null);

export function HelpChatAuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const [socket, setSocket] = useState({});

  // Force logout function
  const forceLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('cshow');
    api.defaults.headers.Authorization = undefined;
    dispatch({ type: LOGOUT });
    // O AuthGuard vai redirecionar para /login automaticamente
  }, []);

  // Configure interceptors
  useEffect(() => {
    if (interceptorsConfigured) return;

    const reqId = api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          // Token é armazenado como JSON.stringify, então precisa fazer parse
          try {
            const parsedToken = JSON.parse(token);
            config.headers['Authorization'] = `Bearer ${parsedToken}`;
          } catch {
            // Se falhar o parse, usa o token diretamente (fallback)
            config.headers['Authorization'] = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    const resId = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config || {};

        // Ignore refresh token requests
        if (originalRequest.url === '/auth/refresh_token') {
          return Promise.reject(error);
        }

        // Ignore login and signup routes
        if (originalRequest.url === '/auth/login' || originalRequest.url === '/auth/signup') {
          return Promise.reject(error);
        }

        const status = error?.response?.status;
        const isTokenError =
          error?.response?.data?.error === 'ERR_TOKEN_EXPIRED' || error?.response?.data?.error === 'ERR_SESSION_EXPIRED';

        if ((status === 401 || status === 403) && !originalRequest._retry && isTokenError) {
          if (isRefreshing) {
            return new Promise((resolve, reject) => {
              failedQueue.push({ resolve, reject });
            })
              .then((token) => {
                originalRequest.headers['Authorization'] = `Bearer ${token}`;
                return api(originalRequest);
              })
              .catch((err) => {
                return Promise.reject(err);
              });
          }

          originalRequest._retry = true;
          isRefreshing = true;

          try {
            const { data } = await api.post('/auth/refresh_token');
            if (data && data.token) {
              localStorage.setItem('token', JSON.stringify(data.token));
              api.defaults.headers.Authorization = `Bearer ${data.token}`;
              processQueue(null, data.token);
              originalRequest.headers['Authorization'] = `Bearer ${data.token}`;
              return api(originalRequest);
            }
          } catch (refreshError) {
            processQueue(refreshError, null);
            forceLogout();
            return Promise.reject(refreshError);
          } finally {
            isRefreshing = false;
          }
        }

        return Promise.reject(error);
      }
    );

    interceptorsConfigured = true;

    return () => {
      api.interceptors.request.eject(reqId);
      api.interceptors.response.eject(resId);
      interceptorsConfigured = false;
    };
  }, [forceLogout]);

  // Initialize auth state
  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const { data } = await api.post('/auth/refresh_token');
          api.defaults.headers.Authorization = `Bearer ${data.token}`;
          dispatch({
            type: LOGIN,
            payload: { user: data.user }
          });
        } catch (err) {
          console.error('Auth init error:', err);
          dispatch({ type: LOGOUT });
        }
      } else {
        dispatch({ type: LOGOUT });
      }
    };

    init();
  }, []);

  // Socket connection
  useEffect(() => {
    if (state.user && state.user.id > 0) {
      let io;
      if (!Object.keys(socket).length) {
        io = socketConnection({ user: state.user });
        setSocket(io);
      } else {
        io = socket;
      }

      const handleUserUpdate = (data) => {
        if (data.action === 'update' && data.user.id === state.user.id) {
          dispatch({
            type: SET_USER,
            payload: { user: { ...state.user, ...data.user } }
          });
        }
      };

      io.on(`company-${state.user.companyId}-user`, handleUserUpdate);

      return () => {
        io.off(`company-${state.user.companyId}-user`, handleUserUpdate);
      };
    }
  }, [state.user?.id, state.user?.companyId, socket]);

  // Login handler - retorna dados para o componente fazer o redirecionamento
  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const { user: userData } = data;

      // Handle company settings
      if (has(userData.company, 'companieSettings') && isArray(userData.company.companieSettings[0])) {
        const campaignSetting = userData.company.companieSettings[0].find((s) => s.key === 'campaignsEnabled');
        if (campaignSetting && campaignSetting.value === 'true') {
          localStorage.setItem('cshow', null);
        }
      }

      localStorage.setItem('profileImage', userData.profileImage);

      // Check subscription
      moment.locale('pt-br');
      let dueDate;
      if (userData.company.id === 1) {
        dueDate = '2999-12-31T00:00:00.000Z';
      } else {
        dueDate = userData.company.dueDate;
      }

      const before = moment(moment().format()).isBefore(dueDate);

      localStorage.setItem('token', JSON.stringify(data.token));
      localStorage.setItem('companyDueDate', moment(dueDate).format('DD/MM/yyyy'));
      api.defaults.headers.Authorization = `Bearer ${data.token}`;

      dispatch({
        type: LOGIN,
        payload: { user: userData }
      });

      // Retorna informação sobre assinatura para o componente decidir o redirecionamento
      return { 
        success: true, 
        subscriptionValid: before,
        redirectTo: before ? '/helpchat/tickets' : '/helpchat/subscription'
      };
    } catch (err) {
      console.error('Login error:', err);
      throw err;
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await api.delete('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('cshow');
      api.defaults.headers.Authorization = undefined;
      dispatch({ type: LOGOUT });
      // O AuthGuard vai redirecionar para /login automaticamente
    }
  };

  // Get current user info
  const getCurrentUserInfo = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      return data;
    } catch (_) {
      return null;
    }
  }, []);

  if (!state.isInitialized) {
    return <Loader />;
  }

  return (
    <HelpChatAuthContext.Provider
      value={{
        ...state,
        login,
        logout,
        getCurrentUserInfo,
        socket
      }}
    >
      {children}
    </HelpChatAuthContext.Provider>
  );
}

HelpChatAuthProvider.propTypes = {
  children: PropTypes.node
};

export default HelpChatAuthContext;
