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

const AiTranscriber = ({ settings }) => {
  const { update: updateCompanySettings } = useCompanySettings();
  const { getPlanCompany } = usePlans();
  const { user } = useContext(AuthContext);
  const [aiTranscriberEnabled, setAiTranscriberEnabled] = useState(false);

  const [settingsState, setSettingsState] = useState({
    aiTranscriptionExecutionMethodOnNormalTickets: "manual",
    aiTranscriptionExecutionMethodOnGroupTickets: "manual",
    aiTranscriptionPrivateModeOnNormalTickets: "disabled",
    aiTranscriptionPrivateModeOnGroupTickets: "disabled",
    aiTranscriptionModelOnNormalTickets: "",
    aiTranscriptionModelOnGroupTickets: "",
    aiTranscriberOpenAiApiKey: "",
    aiTranscriberGroqApiKey: "",
    aiTranscriberGeminiApiKey: "",
  });

  useEffect(() => {
    const checkPlanAccess = async () => {
      if (!user?.companyId) return;

      try {
        const planConfigs = await getPlanCompany({}, user.companyId);
        setAiTranscriberEnabled(planConfigs?.plan?.useAiTranscriber || false);
      } catch (error) {
        console.error("Error checking plan access:", error);
        setAiTranscriberEnabled(false);
      }
    };

    checkPlanAccess();
  }, [user?.companyId, getPlanCompany]);

  useEffect(() => {
    if (settings) {
      setSettingsState({
        aiTranscriptionExecutionMethodOnNormalTickets:
          settings.aiTranscriptionExecutionMethodOnNormalTickets || "manual",
        aiTranscriptionExecutionMethodOnGroupTickets:
          settings.aiTranscriptionExecutionMethodOnGroupTickets || "manual",
        aiTranscriptionPrivateModeOnNormalTickets:
          settings.aiTranscriptionPrivateModeOnNormalTickets || "disabled",
        aiTranscriptionPrivateModeOnGroupTickets:
          settings.aiTranscriptionPrivateModeOnGroupTickets || "disabled",
        aiTranscriptionModelOnNormalTickets:
          settings.aiTranscriptionModelOnNormalTickets || "",
        aiTranscriptionModelOnGroupTickets:
          settings.aiTranscriptionModelOnGroupTickets || "",
        aiTranscriberOpenAiApiKey: settings.aiTranscriberOpenAiApiKey || "",
        aiTranscriberGroqApiKey: settings.aiTranscriberGroqApiKey || "",
        aiTranscriberGeminiApiKey: settings.aiTranscriberGeminiApiKey || "",
      });
    }
  }, [settings]);

  if (!aiTranscriberEnabled) {
    return null;
  }

  return (
    <div>
        <Typography variant="h6" color="primary" gutterBottom>
          Transcrição de Áudio via IA
        </Typography>

        <Divider />
        <br />

        <Typography variant="body2" color="primary" gutterBottom>
          Chaves de API para transcrição de áudio via IA
        </Typography>

        <Grid container spacing={3}>
          {/* CHAVE DE API DO OPENAI */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <TextField
                id="aiTranscriberOpenAiApiKey"
                name="aiTranscriberOpenAiApiKey"
                margin="dense"
                label="OpenAI API Key"
                variant="outlined"
                value={settingsState.aiTranscriberOpenAiApiKey}
                onChange={(e) => {
                  setSettingsState((prev) => ({
                    ...prev,
                    aiTranscriberOpenAiApiKey: e.target.value,
                  }));
                }}
                onBlur={async (e) => {
                  const value = e.target.value;
                  try {
                    await updateCompanySettings({
                      column: "aiTranscriberOpenAiApiKey",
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
                id="aiTranscriberGroqApiKey"
                name="aiTranscriberGroqApiKey"
                margin="dense"
                label="Groq API Key"
                variant="outlined"
                value={settingsState.aiTranscriberGroqApiKey}
                onChange={(e) => {
                  setSettingsState((prev) => ({
                    ...prev,
                    aiTranscriberGroqApiKey: e.target.value,
                  }));
                }}
                onBlur={async (e) => {
                  const value = e.target.value;
                  try {
                    await updateCompanySettings({
                      column: "aiTranscriberGroqApiKey",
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
                id="aiTranscriberGeminiApiKey"
                name="aiTranscriberGeminiApiKey"
                margin="dense"
                label="Gemini API Key"
                variant="outlined"
                value={settingsState.aiTranscriberGeminiApiKey}
                onChange={(e) => {
                  setSettingsState((prev) => ({
                    ...prev,
                    aiTranscriberGeminiApiKey: e.target.value,
                  }));
                }}
                onBlur={async (e) => {
                  const value = e.target.value;
                  try {
                    await updateCompanySettings({
                      column: "aiTranscriberGeminiApiKey",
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
          Em Tickets Normais (não grupo)
        </Typography>

        <Grid container spacing={3}>
          {/* USAR INTELIGÊNCIA ARTIFICIAL PARA TRANSCREVER */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <InputLabel id="aiTranscriptionExecutionMethodOnNormalTickets-label">
                Transcrição de Áudio via IA
              </InputLabel>
              <Select
                labelId="aiTranscriptionExecutionMethodOnNormalTickets-label"
                value={settingsState.aiTranscriptionExecutionMethodOnNormalTickets}
                label="Transcrição de Áudio via IA"
                onChange={async (e) => {
                  const value = e.target.value;

                  await updateCompanySettings({
                    column: "aiTranscriptionExecutionMethodOnNormalTickets",
                    data: value,
                  })
                    .then(() => {
                      setSettingsState((prev) => ({
                        ...prev,
                        aiTranscriptionExecutionMethodOnNormalTickets: value,
                      }));

                      toast.success("Execução de transcrição atualizada!");
                    })
                    .catch((error) => {
                      toast.error(
                        error?.message ||
                          "Erro ao atualizar execução de transcrição"
                      );
                    });
                }}
              >
                <MenuItem value="manual">Manual</MenuItem>
                <MenuItem value="auto">Automático</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* TRANSCRIÇÃO PRIVADA OU PÚBLICA */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <InputLabel id="aiTranscriptionPrivateModeOnNormalTickets-label">
                Transcrição em Modo Privado
              </InputLabel>
              <Select
                labelId="aiTranscriptionPrivateModeOnNormalTickets-label"
                value={settingsState.aiTranscriptionPrivateModeOnNormalTickets}
                label="Transcrição em Modo Privado"
                onChange={async (e) => {
                  const value = e.target.value;

                  await updateCompanySettings({
                    column: "aiTranscriptionPrivateModeOnNormalTickets",
                    data: value,
                  })
                    .then(() => {
                      setSettingsState((prev) => ({
                        ...prev,
                        aiTranscriptionPrivateModeOnNormalTickets: value,
                      }));

                      toast.success("Modo de transcrição atualizado!");
                    })
                    .catch((error) => {
                      toast.error(
                        error?.message ||
                          "Erro ao atualizar modo de transcrição"
                      );
                    });
                }}
              >
                <MenuItem value="disabled">
                  {i18n.t("settings.settings.options.disabled")}
                </MenuItem>
                <MenuItem value="enabled">
                  {i18n.t("settings.settings.options.enabled")}
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* MODELO DE TRANSCRIÇÃO */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <InputLabel id="aiTranscriptionModelOnNormalTickets-label">
                Modelo de Transcrição
              </InputLabel>
              <Select
                labelId="aiTranscriptionModelOnNormalTickets-label"
                value={settingsState.aiTranscriptionModelOnNormalTickets}
                label="Modelo de Transcrição"
                onChange={async (e) => {
                  const value = e.target.value;

                  await updateCompanySettings({
                    column: "aiTranscriptionModelOnNormalTickets",
                    data: value,
                  })
                    .then(() => {
                      setSettingsState((prev) => ({
                        ...prev,
                        aiTranscriptionModelOnNormalTickets: value,
                      }));

                      toast.success("Modelo de transcrição atualizado!");
                    })
                    .catch((error) => {
                      toast.error(
                        error?.message ||
                          "Erro ao atualizar modelo de transcrição"
                      );
                    });
                }}
              >
                {/* OpenAI */}
                <MenuItem value="whisper-1">OpenAI - whisper-1</MenuItem>
                {/* Groq */}
                <MenuItem value="whisper-large-v3">
                  Groq - whisper-large-v3
                </MenuItem>
                <MenuItem value="whisper-large-v3-turbo">
                  Groq - whisper-large-v3-turbo
                </MenuItem>
                <MenuItem value="distil-whisper-large-v3-en">
                  Groq - distil-whisper-large-v3-en
                </MenuItem>
                {/* Gemini - Apenas o Pro suporta áudio */}
                <MenuItem value="gemini-2.5-pro">
                  Gemini - gemini-2.5-pro (único que suporta áudio)
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Typography
          variant="body2"
          color="primary"
          gutterBottom
          style={{ paddingBlock: 10, marginTop: 20 }}
        >
          Em Tickets Grupo
        </Typography>

        <Grid container spacing={3}>
          {/* USAR INTELIGÊNCIA ARTIFICIAL PARA TRANSCREVER */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <InputLabel id="aiTranscriptionExecutionMethodOnGroupTickets-label">
                Transcrição de Áudio via IA
              </InputLabel>
              <Select
                labelId="aiTranscriptionExecutionMethodOnGroupTickets-label"
                value={settingsState.aiTranscriptionExecutionMethodOnGroupTickets}
                label="Transcrição de Áudio via IA"
                onChange={async (e) => {
                  const value = e.target.value;

                  await updateCompanySettings({
                    column: "aiTranscriptionExecutionMethodOnGroupTickets",
                    data: value,
                  })
                    .then(() => {
                      setSettingsState((prev) => ({
                        ...prev,
                        aiTranscriptionExecutionMethodOnGroupTickets: value,
                      }));

                      toast.success("Execução de transcrição atualizada!");
                    })
                    .catch((error) => {
                      toast.error(
                        error?.message ||
                          "Erro ao atualizar execução de transcrição"
                      );
                    });
                }}
              >
                <MenuItem value="manual">Manual</MenuItem>
                <MenuItem value="auto">Automático</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* TRANSCRIÇÃO PRIVADA OU PÚBLICA */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <InputLabel id="aiTranscriptionPrivateModeOnGroupTickets-label">
                Transcrição em Modo Privado
              </InputLabel>
              <Select
                labelId="aiTranscriptionPrivateModeOnGroupTickets-label"
                value={settingsState.aiTranscriptionPrivateModeOnGroupTickets}
                label="Transcrição em Modo Privado"
                onChange={async (e) => {
                  const value = e.target.value;

                  await updateCompanySettings({
                    column: "aiTranscriptionPrivateModeOnGroupTickets",
                    data: value,
                  })
                    .then(() => {
                      setSettingsState((prev) => ({
                        ...prev,
                        aiTranscriptionPrivateModeOnGroupTickets: value,
                      }));

                      toast.success("Modo de transcrição atualizado!");
                    })
                    .catch((error) => {
                      toast.error(
                        error?.message ||
                          "Erro ao atualizar modo de transcrição"
                      );
                    });
                }}
              >
                <MenuItem value="disabled">
                  {i18n.t("settings.settings.options.disabled")}
                </MenuItem>
                <MenuItem value="enabled">
                  {i18n.t("settings.settings.options.enabled")}
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* MODELO DE TRANSCRIÇÃO */}
          <Grid xs={12} sm={6} md={4} item>
            <FormControl variant="outlined" size="small" fullWidth>
              <InputLabel id="aiTranscriptionModelOnGroupTickets-label">
                Modelo de Transcrição
              </InputLabel>
              <Select
                labelId="aiTranscriptionModelOnGroupTickets-label"
                value={settingsState.aiTranscriptionModelOnGroupTickets}
                label="Modelo de Transcrição"
                onChange={async (e) => {
                  const value = e.target.value;

                  await updateCompanySettings({
                    column: "aiTranscriptionModelOnGroupTickets",
                    data: value,
                  })
                    .then(() => {
                      setSettingsState((prev) => ({
                        ...prev,
                        aiTranscriptionModelOnGroupTickets: value,
                      }));

                      toast.success("Modelo de transcrição atualizado!");
                    })
                    .catch((error) => {
                      toast.error(
                        error?.message ||
                          "Erro ao atualizar modelo de transcrição"
                      );
                    });
                }}
              >
                {/* OpenAI */}
                <MenuItem value="whisper-1">OpenAI - whisper-1</MenuItem>
                {/* Groq */}
                <MenuItem value="whisper-large-v3">
                  Groq - whisper-large-v3
                </MenuItem>
                <MenuItem value="whisper-large-v3-turbo">
                  Groq - whisper-large-v3-turbo
                </MenuItem>
                <MenuItem value="distil-whisper-large-v3-en">
                  Groq - distil-whisper-large-v3-en
                </MenuItem>
                {/* Gemini - Apenas o Pro suporta áudio */}
                <MenuItem value="gemini-2.5-pro">
                  Gemini - gemini-2.5-pro (único que suporta áudio)
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
    </div>
  );
};

export default AiTranscriber;

