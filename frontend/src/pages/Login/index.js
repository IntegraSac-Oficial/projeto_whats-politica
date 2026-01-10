import React, { useState, useContext, useEffect } from "react";
import { AuthContext } from "../../context/Auth/AuthContext";
import useSettings from "../../hooks/useSettings";
import usePlans from "../../hooks/usePlans";
import { useToast } from "../../hooks/useToast";
import { openApi } from "../../services/api";
import { i18n } from "../../translate/i18n";
import "./style.css";
import ColorModeContext from "../../layout/themeContext";
import { Helmet } from "react-helmet-async";
import { Brightness4, Brightness7 } from "@material-ui/icons";

const hexToRgb = (hex) => {
  hex = hex.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
};

const onlyDigits = (value) => (value || "").replace(/\D/g, "");

const stripBrazilDDIIfPresent = (digits) => {
  if (digits.length > 11 && digits.startsWith("55")) {
    return digits.slice(2);
  }
  return digits;
};

const formatPhoneBR = (digits) => {
  const d = digits.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

const normalizePhoneBR = (value) => {
  let digits = stripBrazilDDIIfPresent(onlyDigits(value));
  if (digits.length === 12 && digits.startsWith("55")) digits = digits.slice(2);
  if (digits.length === 13 && digits.startsWith("55")) digits = digits.slice(2);
  if (digits.length === 10 || digits.length === 11) return digits;
  return null;
};

const Login = () => {
  const [user, setUser] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState({
    companyName: "",
    name: "",
    email: "",
    password: "",
    phone: "",
    planId: "",
  });
  const [allowSignup, setAllowSignup] = useState(false);
  const [isSignupMode, setIsSignupMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [nonce] = useState(() => Math.random().toString(36).slice(2));
  const [error, setError] = useState("");

  const { getPublicSetting } = useSettings();
  const { handleLogin } = useContext(AuthContext);
  const { getPlanList } = usePlans();
  const toast = useToast();
  const [plans, setPlans] = useState([]);

  const colorModeContext = useContext(ColorModeContext);
  const { mode, appName, appLogoFavicon } = colorModeContext;

  const appLogoLight = colorModeContext.appLogoLight;
  const appLogoDark = colorModeContext.appLogoDark;
  const primaryColorLight = colorModeContext.primaryColorLight;
  const primaryColorDark = colorModeContext.primaryColorDark;

  const currentLogo = mode === "light" ? appLogoLight : appLogoDark;

  const handleToggleMode = () => {
    colorModeContext.toggleColorMode();
  };

  const handleChangeInput = (e) => {
    setError("");
    const { name, value } = e.target;
    setUser({ ...user, [name]: value });
  };

  const handleSignupChange = (e) => {
    setError("");
    const { name, value } = e.target;
    if (name === "phone") {
      let digits = onlyDigits(value);
      digits = stripBrazilDDIIfPresent(digits);
      digits = digits.slice(0, 11);
      const formatted = formatPhoneBR(digits);
      setSignupData({ ...signupData, phone: formatted });
      return;
    }
    if (name.startsWith("fullName")) {
      setSignupData({ ...signupData, name: value });
      return;
    }
    if (name.startsWith("signupPwd")) {
      setSignupData({ ...signupData, password: value });
      return;
    }
    setSignupData({ ...signupData, [name]: value });
  };

  const handleSubmitLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await handleLogin(user);
    } catch (err) {
      // Extrai a mensagem de erro do mesmo jeito que toastError faz
      const backendError =
        err && err.response && err.response.data && err.response.data.error;
      const errorMessage = backendError || (typeof err === "string" ? err : null);
      
      // Se houver uma tradução para o erro, usa ela, senão usa a mensagem padrão
      if (backendError && i18n.exists(`backendErrors.${backendError}`)) {
        setError(i18n.t(`backendErrors.${backendError}`));
      } else if (errorMessage) {
        setError(errorMessage);
      } else {
        setError("Erro ao fazer login. Verifique suas credenciais.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const normalizedPhone = normalizePhoneBR(signupData.phone);
      if (!normalizedPhone) {
        setError(
          "Telefone inválido. Digite DDD + número (10 ou 11 dígitos), sem 55."
        );
        return;
      }

      const payload = { ...signupData, phone: normalizedPhone };

      await openApi.post("/auth/signup", payload);
      toast.success(i18n.t("signup.toasts.success"));
      setIsSignupMode(false);
      setSignupData({
        companyName: "",
        name: "",
        email: "",
        password: "",
        phone: "",
        planId: "",
      });
    } catch (err) {
      setError(err.response?.data?.error || "Erro ao criar conta");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getPublicSetting("userCreation")
      .then((data) => {
        setAllowSignup(data === "enabled");
      })
      .catch((error) => {
        console.log("Erro ao ler a configuração", error);
      });
  }, [getPublicSetting]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const planList = await getPlanList({ listPublic: "false" });
        setPlans(planList);
      } catch (error) {
        console.error("Erro ao buscar planos:", error);
      }
    };

    fetchData();
  }, [getPlanList]);

  useEffect(() => {
    document.body.classList.add("login-page-body");
    if (mode === "dark") {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }

    return () => {
      document.body.classList.remove("login-page-body");
      document.body.classList.remove("dark");
    };
  }, [mode]);

  useEffect(() => {
    const currentPrimaryColor =
      mode === "light" ? primaryColorLight : primaryColorDark;
    const primaryRgb = hexToRgb(currentPrimaryColor);
    const root = document.documentElement;

    root.style.setProperty("--primaryColor", currentPrimaryColor);
    root.style.setProperty("--primary-rgb", primaryRgb);

    if (mode === "light") {
      root.style.setProperty("--theme-background-default", "#E8E8E8");
      root.style.setProperty("--theme-background-paper", "#FFFFFF");
      root.style.setProperty("--theme-text-primary", "#1a1a1a");
      root.style.setProperty("--theme-text-secondary", "#4a5568");
      root.style.setProperty("--theme-text-disabled", "#718096");
      root.style.setProperty("--theme-border-light", "#e2e8f0");
      root.style.setProperty("--theme-border-medium", "#cbd5e0");
      root.style.setProperty("--theme-action-hover", "rgba(30, 58, 138, 0.08)");
      root.style.setProperty(
        "--theme-shadow-light",
        "0 4px 14px 0 rgba(34, 41, 47, 0.1)"
      );
      root.style.setProperty(
        "--theme-shadow-medium",
        "0 5px 15px rgba(34, 41, 47, 0.1)"
      );
    } else {
      root.style.setProperty("--theme-background-default", "#121212");
      root.style.setProperty("--theme-background-paper", "#1e1e1e");
      root.style.setProperty("--theme-text-primary", "#f7fafc");
      root.style.setProperty("--theme-text-secondary", "#a0aec0");
      root.style.setProperty("--theme-text-disabled", "#718096");
      root.style.setProperty("--theme-border-light", "#2d3748");
      root.style.setProperty("--theme-border-medium", "#4a5568");
      root.style.setProperty(
        "--theme-action-hover",
        "rgba(96, 165, 250, 0.15)"
      );
      root.style.setProperty(
        "--theme-shadow-light",
        "0 4px 14px 0 rgba(0, 0, 0, 0.3)"
      );
      root.style.setProperty(
        "--theme-shadow-medium",
        "0 5px 15px rgba(0, 0, 0, 0.25)"
      );
    }
  }, [mode, primaryColorLight, primaryColorDark]);

  return (
    <>
      <Helmet>
        <title>{appName || "OnTicket"}</title>
        <link rel="icon" href={appLogoFavicon || "/favicon.ico"} />
      </Helmet>

      <div className="login-page-body">
        <button
          className="login-theme-toggle login-theme-toggle--desktop"
          onClick={handleToggleMode}
          aria-label="Alternar tema"
        >
          {mode === "dark" ? <Brightness7 /> : <Brightness4 />}
        </button>

        <div className="login-branding-section">
          <div className="login-branding-header">
            <div className="login-branding-logo">
              <img src={currentLogo} alt={appName || "Logo"} />
            </div>
            <p className="login-branding-description">
              Sua solução completa para atendimento ao cliente. Gerencie
              tickets, organize conversas e ofereça suporte excepcional aos seus
              clientes.
            </p>
          </div>
          <div className="login-branding-footer">
            Sistema de atendimento profissional
          </div>
        </div>

        <div className="login-form-section">
          <div className="login-form-card">
            <button
              className="login-theme-toggle login-theme-toggle--mobile"
              onClick={handleToggleMode}
              aria-label="Alternar tema"
            >
              {mode === "dark" ? <Brightness7 /> : <Brightness4 />}
            </button>

            {!isSignupMode ? (
              <div className="login-form-content">
                <h2 className="login-form-title">Bem-vindo de volta</h2>
                <p className="login-form-subtitle">
                  Entre na sua conta para continuar
                </p>

                {error && <div className="login-error">{error}</div>}

                <form
                  onSubmit={handleSubmitLogin}
                  className="login-form"
                  autoComplete="on"
                >
                  <div className="login-input-group">
                    <label className="login-input-label">Email</label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="email"
                        placeholder={
                          i18n.t("login.form.email") || "Digite seu email"
                        }
                        name="email"
                        value={user.email}
                        onChange={handleChangeInput}
                        required
                        autoComplete="username"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-label">Senha</label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="password"
                        placeholder={
                          i18n.t("login.form.password") || "Digite sua senha"
                        }
                        name="password"
                        value={user.password}
                        onChange={handleChangeInput}
                        required
                        autoComplete="current-password"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="login-button"
                    disabled={loading}
                  >
                    {loading && <div className="login-button-spinner"></div>}
                    {loading
                      ? "Entrando..."
                      : i18n.t("login.buttons.submit") || "Acessar"}
                  </button>
                </form>

                {allowSignup && (
                  <div className="login-toggle-section">
                    <p className="login-toggle-text">Não tem uma conta?</p>
                    <button
                      type="button"
                      className="login-toggle-button"
                      onClick={() => setIsSignupMode(true)}
                    >
                      Cadastre-se aqui
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="login-form-content">
                <h2 className="login-form-title">Criar conta</h2>
                <p className="login-form-subtitle">
                  Preencha os dados para criar sua conta
                </p>

                {error && <div className="login-error">{error}</div>}

                <form
                  onSubmit={handleSignUp}
                  className="login-form"
                  autoComplete="off"
                >
                  <input
                    type="text"
                    name="fakeuser"
                    autoComplete="username"
                    style={{
                      position: "absolute",
                      left: "-10000px",
                      width: 0,
                      height: 0,
                      opacity: 0,
                      pointerEvents: "none",
                    }}
                    aria-hidden="true"
                  />
                  <input
                    type="password"
                    name="fakepass"
                    autoComplete="current-password"
                    style={{
                      position: "absolute",
                      left: "-10000px",
                      width: 0,
                      height: 0,
                      opacity: 0,
                      pointerEvents: "none",
                    }}
                    aria-hidden="true"
                  />
                  <div className="login-input-group">
                    <label className="login-input-label">Nome da empresa</label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="text"
                        placeholder={
                          i18n.t("signup.form.company") || "Nome da sua empresa"
                        }
                        name="companyName"
                        value={signupData.companyName}
                        onChange={handleSignupChange}
                        required
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-lpignore="true"
                        readOnly
                        onFocus={(e) => (e.target.readOnly = false)}
                        onMouseDown={(e) => (e.currentTarget.readOnly = false)}
                      />
                    </div>
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-label">Nome completo</label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="text"
                        placeholder={
                          i18n.t("signup.form.name") || "Seu nome completo"
                        }
                        name={`fullName_${nonce}`}
                        value={signupData.name}
                        onChange={handleSignupChange}
                        required
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-lpignore="true"
                        data-1p-ignore="true"
                        readOnly
                        onFocus={(e) => (e.target.readOnly = false)}
                        onMouseDown={(e) => (e.currentTarget.readOnly = false)}
                      />
                    </div>
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-label">Email</label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="email"
                        placeholder={
                          i18n.t("signup.form.email") || "Seu melhor email"
                        }
                        name="email"
                        value={signupData.email}
                        onChange={handleSignupChange}
                        required
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-label">Senha</label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="text"
                        placeholder={
                          i18n.t("signup.form.password") ||
                          "Crie uma senha forte"
                        }
                        name={`signupPwd_${nonce}`}
                        value={signupData.password}
                        onChange={handleSignupChange}
                        required
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-lpignore="true"
                        data-1p-ignore="true"
                        readOnly
                        onFocus={(e) => {
                          e.target.readOnly = false;
                        }}
                        onMouseDown={(e) => {
                          e.currentTarget.readOnly = false;
                        }}
                        style={{
                          WebkitTextSecurity: "disc",
                          textSecurity: "disc",
                        }}
                      />
                    </div>
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-label">
                      Telefone Whatsapp
                    </label>
                    <div className="login-input-wrapper">
                      <input
                        className="login-input"
                        type="tel"
                        inputMode="numeric"
                        placeholder={
                          i18n.t("signup.form.phone") || "DDD + número (sem 55)"
                        }
                        name="phone"
                        value={signupData.phone}
                        onChange={handleSignupChange}
                        required
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-lpignore="true"
                        readOnly
                        onFocus={(e) => (e.target.readOnly = false)}
                        onMouseDown={(e) => (e.currentTarget.readOnly = false)}
                      />
                    </div>
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-label">Plano</label>
                    <div className="login-input-wrapper">
                      <select
                        className="login-input"
                        name="planId"
                        value={signupData.planId}
                        onChange={handleSignupChange}
                        required
                        autoComplete="off"
                        data-lpignore="true"
                      >
                        <option value="">
                          {i18n.t("Selecione um plano") || "Selecione um plano"}
                        </option>
                        {plans.map((plan) => (
                          <option key={plan.id} value={plan.id}>
                            {plan.name} - R$ {plan.amount}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="login-button"
                    disabled={loading}
                  >
                    {loading && <div className="login-button-spinner"></div>}
                    {loading
                      ? "Criando conta..."
                      : i18n.t("signup.buttons.submit") || "Criar conta"}
                  </button>
                </form>

                <div className="login-toggle-section">
                  <p className="login-toggle-text">Já tem uma conta?</p>
                  <button
                    type="button"
                    className="login-toggle-button"
                    onClick={() => setIsSignupMode(false)}
                  >
                    Faça login aqui
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;
