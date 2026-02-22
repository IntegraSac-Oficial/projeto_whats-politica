// ==============================|| CONFIG - HELPCHAT ||============================== //

export const DASHBOARD_PATH = '/dashboard/default';
export const HORIZONTAL_MAX_ITEM = 7;
export const CSS_VAR_PREFIX = '';

// Menu Orientation
export const MenuOrientation = {
  VERTICAL: 'vertical',
  HORIZONTAL: 'horizontal'
};

// Theme Mode
export const ThemeMode = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system'
};

// Theme Direction
export const ThemeDirection = {
  LTR: 'ltr',
  RTL: 'rtl'
};

// Auth Provider
export const AuthProvider = {
  JWT: 'jwt',
  FIREBASE: 'firebase',
  AUTH0: 'auth0',
  AWS: 'aws',
  SUPABASE: 'supabase'
};

// Dropzone Type
export const DropzopType = {
  default: 'DEFAULT',
  standard: 'STANDARD'
};

export const APP_AUTH = AuthProvider.JWT;
export const DEFAULT_THEME_MODE = ThemeMode.SYSTEM;

// Berry Theme Config
const config = {
  menuOrientation: MenuOrientation.VERTICAL,
  miniDrawer: false,
  fontFamily: `'Roboto', sans-serif`,
  borderRadius: 8,
  outlinedFilled: true,
  presetColor: 'default',
  i18n: 'pt',
  themeDirection: ThemeDirection.LTR,
  container: true
};

export default config;

// ==============================|| HELPCHAT CONFIG FUNCTIONS ||============================== //

function getConfig(name, defaultValue = null) {
  // 1. Runtime config (env-config.js gerado pelo env.sh no Docker)
  if (typeof window !== 'undefined' && window.ENV) {
    const val = window.ENV[name] || window.ENV[`VITE_${name}`];
    if (val) return val;
  }
  // 2. Vite build-time env variables
  if (import.meta.env) {
    return import.meta.env[name] || import.meta.env[`VITE_${name}`] || defaultValue;
  }
  return defaultValue;
}

export function getBackendUrl() {
  return getConfig('VITE_APP_BACKEND_URL') || getConfig('VITE_BACKEND_URL') || 'http://localhost:8080';
}

export function getNumberSupport() {
  return getConfig('VITE_APP_NUMBER_SUPPORT') || getConfig('VITE_NUMBER_SUPPORT');
}

export function getEnvToken() {
  return getConfig('VITE_APP_ENV_TOKEN') || getConfig('VITE_ENV_TOKEN');
}

export function getFacebookAppId() {
  return getConfig('VITE_APP_FACEBOOK_APP_ID') || getConfig('VITE_FACEBOOK_APP_ID');
}

export function getRequireBusinessManagement() {
  return getConfig('VITE_APP_REQUIRE_BUSINESS_MANAGEMENT') || getConfig('VITE_REQUIRE_BUSINESS_MANAGEMENT');
}
