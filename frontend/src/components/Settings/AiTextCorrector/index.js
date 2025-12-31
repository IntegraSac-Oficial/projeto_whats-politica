import React, { useState, useEffect, useContext } from "react";
import {
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@material-ui/core";
import { i18n } from "../../../translate/i18n";
import { toast } from "react-toastify";
import useCompanySettings from "../../../hooks/useSettings/companySettings";
import usePlans from "../../../hooks/usePlans";
import { AuthContext } from "../../../context/Auth/AuthContext";

const AiTextCorrector = ({ settings }) => {
  const { update: updateCompanySettings } = useCompanySettings();
  const { getPlanCompany } = usePlans();
  const { user } = useContext(AuthContext);
  const [textCorrectorEnabled, setTextCorrectorEnabled] = useState(false);

  const [settingsState, setSettingsState] = useState({
    textCorrectorModel: "",
    textCorrectorOpenAiApiKey: "",
    textCorrectorGroqApiKey: "",
    textCorrectorGeminiApiKey: "",
  });

  useEffect(() => {
    const checkPlanAccess = async () => {
      if (!user?.companyId) return;

      try {
        const planConfigs = await getPlanCompany({}, user.companyId);
        setTextCorrectorEnabled(planConfigs?.plan?.useTextCorrector || false);
      } catch (error) {
        console.error("Error checking plan access:", error);
        setTextCorrectorEnabled(false);
      }
    };

    checkPlanAccess();
  }, [user?.companyId, getPlanCompany]);

  useEffect(() => {
    if (settings) {
      setSettingsState({
        textCorrectorModel: settings.textCorrectorModel || "",
        textCorrectorOpenAiApiKey: settings.textCorrectorOpenAiApiKey || "",
        textCorrectorGroqApiKey: settings.textCorrectorGroqApiKey || "",
        textCorrectorGeminiApiKey: settings.textCorrectorGeminiApiKey || "",
      });
    }
  }, [settings]);

  if (!textCorrectorEnabled) {
    return null;
  }

  return (
    <div>
      <Typography variant="h6" color="primary" gutterBottom>
        Correção de Texto via IA
      </Typography>

      <Divider />
      <br />

      <Typography variant="body2" color="primary" gutterBottom>
        Chaves de API para correção de texto via IA
      </Typography>

      <Grid container spacing={3}>
        {/* CHAVE DE API DO OPENAI */}
        <Grid xs={12} sm={6} md={4} item>
          <FormControl variant="outlined" size="small" fullWidth>
            <TextField
              id="textCorrectorOpenAiApiKey"
              name="textCorrectorOpenAiApiKey"
              margin="dense"
              label="OpenAI API Key"
              variant="outlined"
              value={settingsState.textCorrectorOpenAiApiKey}
              onChange={(e) => {
                setSettingsState((prev) => ({
                  ...prev,
                  textCorrectorOpenAiApiKey: e.target.value,
                }));
              }}
              onBlur={async (e) => {
                const value = e.target.value;
                try {
                  await updateCompanySettings({
                    column: "textCorrectorOpenAiApiKey",
                    data: value,
                  });
                  toast.success("Chave de API OpenAI atualizada!");
                } catch (error) {
                  toast.error(
                    error?.message || "Erro ao atualizar chave de API OpenAI"
                  );
                }
              }}
            />
          </FormControl>
        </Grid>

        {/* CHAVE DE API DO GROQ */}
        <Grid xs={12} sm={6} md={4} item>
          <FormControl variant="outlined" size="small" fullWidth>
            <TextField
              id="textCorrectorGroqApiKey"
              name="textCorrectorGroqApiKey"
              margin="dense"
              label="Groq API Key"
              variant="outlined"
              value={settingsState.textCorrectorGroqApiKey}
              onChange={(e) => {
                setSettingsState((prev) => ({
                  ...prev,
                  textCorrectorGroqApiKey: e.target.value,
                }));
              }}
              onBlur={async (e) => {
                const value = e.target.value;
                try {
                  await updateCompanySettings({
                    column: "textCorrectorGroqApiKey",
                    data: value,
                  });
                  toast.success("Chave de API Groq atualizada!");
                } catch (error) {
                  toast.error(
                    error?.message || "Erro ao atualizar chave de API Groq"
                  );
                }
              }}
            />
          </FormControl>
        </Grid>

        {/* CHAVE DE API DO GEMINI */}
        <Grid xs={12} sm={6} md={4} item>
          <FormControl variant="outlined" size="small" fullWidth>
            <TextField
              id="textCorrectorGeminiApiKey"
              name="textCorrectorGeminiApiKey"
              margin="dense"
              label="Gemini API Key"
              variant="outlined"
              value={settingsState.textCorrectorGeminiApiKey}
              onChange={(e) => {
                setSettingsState((prev) => ({
                  ...prev,
                  textCorrectorGeminiApiKey: e.target.value,
                }));
              }}
              onBlur={async (e) => {
                const value = e.target.value;
                try {
                  await updateCompanySettings({
                    column: "textCorrectorGeminiApiKey",
                    data: value,
                  });
                  toast.success("Chave de API Gemini atualizada!");
                } catch (error) {
                  toast.error(
                    error?.message || "Erro ao atualizar chave de API Gemini"
                  );
                }
              }}
            />
          </FormControl>
        </Grid>
      </Grid>

      <Typography
        variant="body2"
        color="primary"
        gutterBottom
        style={{ paddingBlock: 10, marginTop: 20 }}
      >
        Modelo de Correção de Texto
      </Typography>

      <Grid container spacing={3}>
        <Grid xs={12} sm={6} md={4} item>
          <FormControl variant="outlined" size="small" fullWidth>
            <InputLabel id="textCorrectorModel-label">
              Modelo de Correção de Texto
            </InputLabel>
            <Select
              labelId="textCorrectorModel-label"
              value={settingsState.textCorrectorModel}
              label="Modelo de Correção de Texto"
              onChange={async (e) => {
                const value = e.target.value;

                await updateCompanySettings({
                  column: "textCorrectorModel",
                  data: value,
                })
                  .then(() => {
                    setSettingsState((prev) => ({
                      ...prev,
                      textCorrectorModel: value,
                    }));

                    toast.success("Modelo de correção de texto atualizado!");
                  })
                  .catch((error) => {
                    toast.error(
                      error?.message ||
                        "Erro ao atualizar modelo de correção de texto"
                    );
                  });
              }}
            >
              {/* OpenAI */}
              <MenuItem value="gpt-4o-mini">OpenAI - gpt-4o-mini</MenuItem>
              <MenuItem value="gpt-4o">OpenAI - gpt-4o</MenuItem>
              <MenuItem value="gpt-3.5-turbo">OpenAI - gpt-3.5-turbo</MenuItem>

              {/* Groq */}
              <MenuItem value="llama-3.3-70b-versatile">
                Groq - llama-3.3-70b-versatile
              </MenuItem>
              <MenuItem value="llama3-70b-8192">
                Groq - llama3-70b-8192
              </MenuItem>
              <MenuItem value="gemma2-9b-it">Groq - gemma2-9b-it</MenuItem>

              {/* Gemini */}
              <MenuItem value="gemini-2.5-flash">
                Google - gemini-2.5-flash
              </MenuItem>
              <MenuItem value="gemini-2.5-flash-lite">
                Google - gemini-2.5-flash-lite
              </MenuItem>
              <MenuItem value="gemini-2.5-pro">
                Google - gemini-2.5-pro
              </MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>
    </div>
  );
};

export default AiTextCorrector;

