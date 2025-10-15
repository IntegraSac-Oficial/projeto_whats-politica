import React, { useEffect, useState, useCallback } from "react";

class FacebookSDK {
  constructor() {
    this.isInitialized = false;
    this.isLoading = false;
    this.initPromise = null;
  }

  init(config) {
    if (this.isInitialized) {
      return Promise.resolve();
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      if (
        window.location.protocol !== "https:" &&
        window.location.hostname !== "localhost"
      ) {
        reject(new Error("Facebook Login requer HTTPS ou localhost"));
        return;
      }

      this.isLoading = true;

      const existingScript = document.getElementById("facebook-jssdk");
      if (existingScript) {
        existingScript.remove();
      }

      const firstScript = document.getElementsByTagName("script")[0];
      const js = document.createElement("script");
      js.id = "facebook-jssdk";
      js.src = "https://connect.facebook.net/pt_BR/sdk.js";
      js.async = true;
      js.defer = true;

      js.onload = () => {
        console.log("Facebook SDK script carregado");
      };

      js.onerror = (error) => {
        console.error("Erro ao carregar Facebook SDK:", error);
        this.isLoading = false;
        this.initPromise = null;
        reject(new Error("Falha ao carregar Facebook SDK"));
      };

      window.fbAsyncInit = () => {
        try {
          if (!window.FB) {
            throw new Error("Facebook SDK não disponível");
          }

          console.log("Inicializando Facebook SDK...");
          window.FB.init({
            appId: config.appId,
            cookie: true,
            xfbml: false,
            version: config.graphVersion || "v18.0",
          });

          this.isInitialized = true;
          this.isLoading = false;
          console.log("Facebook SDK inicializado com sucesso");
          resolve();
        } catch (error) {
          console.error("Erro na inicialização do Facebook SDK:", error);
          this.isLoading = false;
          this.initPromise = null;
          reject(error);
        }
      };

      if (firstScript && firstScript.parentNode) {
        firstScript.parentNode.insertBefore(js, firstScript);
      } else {
        document.head.appendChild(js);
      }
    });

    return this.initPromise;
  }

  async login(scope = []) {
    if (!this.isInitialized) {
      throw new Error("Facebook SDK não inicializado. Chame init() primeiro.");
    }

    if (!window.FB) {
      throw new Error("Facebook SDK não disponível");
    }

    return new Promise((resolve, reject) => {
      try {
        const scopeString = Array.isArray(scope) ? scope.join(",") : scope;

        console.log("Iniciando login do Facebook...", { scope: scopeString });

        window.FB.login(
          (response) => {
            console.log("Resposta do Facebook Login:", response);

            if (response?.status === "connected") {
              window.FB.api(
                "/me",
                { fields: "name,email,picture" },
                (userInfo) => {
                  console.log("Informações do usuário:", userInfo);
                  resolve({
                    ...response.authResponse,
                    ...userInfo,
                    status: response.status,
                  });
                }
              );
            } else if (response?.status === "not_authorized") {
              resolve({ status: "not_authorized" });
            } else {
              resolve({ status: "unknown" });
            }
          },
          { scope: scopeString }
        );
      } catch (error) {
        console.error("Erro no FB.login:", error);
        reject(error);
      }
    });
  }
}

const facebookSDK = new FacebookSDK();

export default function FacebookLoginWrapper({
  appId,
  scope = [],
  fields = "name,email,picture",
  version = "v18.0",
  autoLoad = false,
  callback,
  render,
}) {
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = useCallback(async () => {
    if (!isReady || isLoading) {
      console.log("Login cancelado - não está pronto ou já está carregando");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const scopeArray = Array.isArray(scope)
        ? scope
        : scope.split(",").map((s) => s.trim());
      console.log("Executando login com scope:", scopeArray);

      const response = await facebookSDK.login(scopeArray);
      console.log("Login concluído:", response);

      callback?.(response);
    } catch (error) {
      console.error("Erro no login do Facebook:", error);
      setError(error.message);
      callback?.({
        status: "error",
        error: error.message,
        message: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [isReady, isLoading, scope, callback]);

  useEffect(() => {
    const initFacebook = async () => {
      try {
        setError(null);
        console.log("Inicializando Facebook SDK...", { appId, version });

        await facebookSDK.init({
          appId,
          graphVersion: version,
        });

        setIsReady(true);
        console.log("Facebook SDK pronto para uso");

        if (autoLoad) {
          console.log("Auto-load ativado, executando login...");
          setTimeout(handleLogin, 100);
        }
      } catch (error) {
        console.error("Erro ao inicializar Facebook SDK:", error);
        setError(error.message);
        setIsReady(false);
      }
    };

    if (appId) {
      initFacebook();
    }
  }, [appId, version, autoLoad, handleLogin]);

  if (typeof render === "function") {
    return render({
      onClick: handleLogin,
      isLoading,
      isReady,
      error,
    });
  }

  return (
    <button
      type="button"
      onClick={handleLogin}
      disabled={!isReady || isLoading}
      style={{
        opacity: !isReady || isLoading ? 0.6 : 1,
        cursor: !isReady || isLoading ? "not-allowed" : "pointer",
      }}
    >
      {isLoading
        ? "Conectando..."
        : error
        ? "Erro - Tente novamente"
        : !isReady
        ? "Preparando..."
        : "Login with Facebook"}
    </button>
  );
}
