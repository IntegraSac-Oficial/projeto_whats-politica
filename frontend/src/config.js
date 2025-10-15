function getConfig(name, defaultValue = null) {
  if (window.ENV !== undefined) {
    return window.ENV[name] || window.ENV[`REACT_APP_${name}`] || defaultValue;
  }

  return process.env[name] || defaultValue;
}

export function getBackendUrl() {
  return getConfig("REACT_APP_BACKEND_URL") || getConfig("BACKEND_URL");
}

export function getFrontendPort() {
  return getConfig("PORT") || getConfig("PORT");
}

export function getNumberSupport() {
  return getConfig("REACT_APP_NUMBER_SUPPORT") || getConfig("NUMBER_SUPPORT");
}

export function getEnvToken() {
  return getConfig("REACT_APP_ENV_TOKEN") || getConfig("ENV_TOKEN");
}

export function getFacebookAppId() {
  return getConfig("REACT_APP_FACEBOOK_APP_ID") || getConfig("FACEBOOK_APP_ID");
}

export function getRequireBusinessManagement() {
  return (
    getConfig("REACT_APP_REQUIRE_BUSINESS_MANAGEMENT") ||
    getConfig("REQUIRE_BUSINESS_MANAGEMENT")
  );
}
