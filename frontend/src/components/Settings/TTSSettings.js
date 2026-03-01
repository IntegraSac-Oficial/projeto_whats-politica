import React, { useState, useEffect } from "react";
import {
  Paper,
  Typography,
  Select,
  MenuItem,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Grid,
  Divider,
  Box,
  CircularProgress,
  Slider,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { useToast } from "../../hooks/useToast";
import api from "../../services/api";
import toastError from "../../errors/toastError";

const useStyles = makeStyles((theme) => ({
  paper: {
    padding: theme.spacing(3),
    marginBottom: theme.spacing(2),
  },
  formControl: {
    width: "100%",
    marginBottom: theme.spacing(2),
  },
  section: {
    marginBottom: theme.spacing(3),
  },
  sectionTitle: {
    marginBottom: theme.spacing(2),
    fontWeight: 600,
  },
  divider: {
    margin: theme.spacing(3, 0),
  },
  buttonContainer: {
    display: "flex",
    justifyContent: "flex-end",
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
  },
  helperText: {
    fontSize: "0.875rem",
    color: theme.palette.text.secondary,
    marginTop: theme.spacing(1),
  },
}));

const TTSSettings = ({ companyId }) => {
  const classes = useStyles();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [ttsProvider, setTtsProvider] = useState("disabled");
  const [ttsConfig, setTtsConfig] = useState({
    apiKey: "",
    azureRegion: "",
    voice: "",
    format: "mp3",
    speed: 1.0,
    expressiveness: 0.667,
    sentenceSilence: 0,
  });

  useEffect(() => {
    const fetchTTSConfig = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/companies/${companyId}`);
        if (data.ttsProvider) {
          setTtsProvider(data.ttsProvider);
        }
        if (data.ttsConfig) {
          setTtsConfig({
            apiKey: data.ttsConfig.apiKey || "",
            azureRegion: data.ttsConfig.azureRegion || "",
            voice: data.ttsConfig.voice || "",
            format: data.ttsConfig.format || "mp3",
            speed: data.ttsConfig.speed ?? 1.0,
            expressiveness: data.ttsConfig.expressiveness ?? 0.667,
            sentenceSilence: data.ttsConfig.sentenceSilence ?? 0,
          });
        }
      } catch (err) {
        toastError(err);
      }
      setLoading(false);
    };

    if (companyId) {
      fetchTTSConfig();
    }
  }, [companyId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/companies/${companyId}`, {
        ttsProvider,
        ttsConfig,
      });
      toast.success("Configuracoes de TTS salvas com sucesso!");
    } catch (err) {
      toastError(err);
    }
    setSaving(false);
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      toast.info("Gerando audio de teste...");
      const response = await api.post(`/companies/${companyId}/test-tts`, {
        provider: ttsProvider,
        config: ttsConfig,
      });
      
      if (response.data.success && response.data.audio) {
        const audio = new Audio(response.data.audio);
        audio.play();
        toast.success(`Audio gerado com sucesso! (${(response.data.size / 1024).toFixed(1)} KB)`);
      } else {
        toast.error("Erro ao gerar audio de teste");
      }
    } catch (err) {
      toastError(err);
    }
    setTesting(false);
  };

  const getVoiceOptions = () => {
    switch (ttsProvider) {
      case "piper":
        return [
          { value: "pt_BR-faber-medium", label: "Faber (PT-BR) - Masculina" },
          { value: "pt_BR-dii-medium", label: "Dii (PT-BR) - Feminina" },
        ];
      case "openai":
        return [
          { value: "alloy", label: "Alloy - Neutra" },
          { value: "echo", label: "Echo - Masculina" },
          { value: "fable", label: "Fable - Neutra" },
          { value: "onyx", label: "Onyx - Masculina" },
          { value: "nova", label: "Nova - Feminina" },
          { value: "shimmer", label: "Shimmer - Feminina" },
        ];
      case "azure":
        return [
          { value: "pt-BR-FabioNeural", label: "Fabio (PT-BR) - Masculina" },
          { value: "pt-BR-FranciscaNeural", label: "Francisca (PT-BR) - Feminina" },
          { value: "pt-BR-AntonioNeural", label: "Antonio (PT-BR) - Masculina" },
        ];
      default:
        return [];
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div>
      <Paper className={classes.paper}>
        <div className={classes.section}>
          <Typography variant="h6" className={classes.sectionTitle}>
            Configuracao de Text-to-Speech (TTS)
          </Typography>
          <Typography variant="body2" className={classes.helperText}>
            Configure a conversao de texto em audio para respostas dos agentes de IA.
            O audio sera enviado automaticamente quando habilitado nos nodes do FlowBuilder.
          </Typography>
        </div>

        <Divider className={classes.divider} />

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <FormControl variant="outlined" className={classes.formControl}>
              <InputLabel>Provedor TTS</InputLabel>
              <Select
                value={ttsProvider}
                onChange={(e) => setTtsProvider(e.target.value)}
                label="Provedor TTS"
              >
                <MenuItem value="disabled">Desabilitado</MenuItem>
                <MenuItem value="piper">Piper (Local - Gratis)</MenuItem>
                <MenuItem value="openai">OpenAI (API - Qualidade Alta)</MenuItem>
                <MenuItem value="azure">Azure (API - Existente)</MenuItem>
              </Select>
            </FormControl>
            <Typography variant="caption" className={classes.helperText}>
              <strong>Piper:</strong> TTS local, gratuito, boa qualidade.<br />
              <strong>OpenAI:</strong> TTS via API, qualidade excelente, custo baixo (~$15/1M caracteres).<br />
              <strong>Azure:</strong> TTS via API, qualidade alta, usa credenciais Azure existentes.
            </Typography>
          </Grid>

          {ttsProvider !== "disabled" && (
            <>
              <Grid item xs={12} md={6}>
                <FormControl variant="outlined" className={classes.formControl}>
                  <InputLabel>Voz Padrao</InputLabel>
                  <Select
                    value={ttsConfig.voice}
                    onChange={(e) => setTtsConfig({ ...ttsConfig, voice: e.target.value })}
                    label="Voz Padrao"
                  >
                    {getVoiceOptions().map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl variant="outlined" className={classes.formControl}>
                  <InputLabel>Formato de Audio</InputLabel>
                  <Select
                    value={ttsConfig.format}
                    onChange={(e) => setTtsConfig({ ...ttsConfig, format: e.target.value })}
                    label="Formato de Audio"
                  >
                    <MenuItem value="mp3">MP3 (Recomendado)</MenuItem>
                    <MenuItem value="wav">WAV</MenuItem>
                    <MenuItem value="ogg">OGG</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {ttsProvider === "openai" && (
                <Grid item xs={12}>
                  <TextField
                    label="OpenAI API Key"
                    variant="outlined"
                    fullWidth
                    type="password"
                    value={ttsConfig.apiKey}
                    onChange={(e) => setTtsConfig({ ...ttsConfig, apiKey: e.target.value })}
                    placeholder="sk-..."
                    helperText="Sua chave de API da OpenAI. Deixe vazio para usar a chave do ambiente."
                  />
                </Grid>
              )}

              {ttsProvider === "azure" && (
                <>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Azure API Key"
                      variant="outlined"
                      fullWidth
                      type="password"
                      value={ttsConfig.apiKey}
                      onChange={(e) => setTtsConfig({ ...ttsConfig, apiKey: e.target.value })}
                      helperText="Chave de API do Azure Speech Service"
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Azure Region"
                      variant="outlined"
                      fullWidth
                      value={ttsConfig.azureRegion}
                      onChange={(e) => setTtsConfig({ ...ttsConfig, azureRegion: e.target.value })}
                      placeholder="brazilsouth"
                      helperText="Regiao do Azure (ex: brazilsouth, eastus)"
                    />
                  </Grid>
                </>
              )}

              {ttsProvider === "piper" && (
                <>
                  <Grid item xs={12}>
                    <Divider style={{ margin: "16px 0" }} />
                    <Typography variant="subtitle1" style={{ fontWeight: 600, marginBottom: "16px" }}>
                      Controles Avancados (Piper)
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Velocidade: {ttsConfig.speed?.toFixed(2) || "1.00"}x
                    </Typography>
                    <Slider
                      value={ttsConfig.speed || 1.0}
                      onChange={(e, value) => setTtsConfig({ ...ttsConfig, speed: value })}
                      min={0.75}
                      max={1.5}
                      step={0.05}
                      marks={[
                        { value: 0.75, label: "Lento" },
                        { value: 1.0, label: "Normal" },
                        { value: 1.5, label: "Rapido" }
                      ]}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(value) => `${value.toFixed(2)}x`}
                    />
                    <Typography variant="caption" color="textSecondary">
                      Ajusta a velocidade da fala.
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Expressividade: {((ttsConfig.expressiveness || 0.667) * 100).toFixed(0)}%
                    </Typography>
                    <Slider
                      value={ttsConfig.expressiveness || 0.667}
                      onChange={(e, value) => setTtsConfig({ ...ttsConfig, expressiveness: value })}
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      marks={[
                        { value: 0.1, label: "Robotico" },
                        { value: 0.5, label: "Neutro" },
                        { value: 1.0, label: "Expressivo" }
                      ]}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(value) => `${(value * 100).toFixed(0)}%`}
                    />
                    <Typography variant="caption" color="textSecondary">
                      Controla a variacao na entonacao.
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Pausa entre Frases: {(ttsConfig.sentenceSilence || 0).toFixed(1)}s
                    </Typography>
                    <Slider
                      value={ttsConfig.sentenceSilence || 0}
                      onChange={(e, value) => setTtsConfig({ ...ttsConfig, sentenceSilence: value })}
                      min={0}
                      max={2}
                      step={0.1}
                      marks={[
                        { value: 0, label: "0s" },
                        { value: 1, label: "1s" },
                        { value: 2, label: "2s" }
                      ]}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(value) => `${value.toFixed(1)}s`}
                    />
                    <Typography variant="caption" color="textSecondary">
                      Adiciona pausa entre frases.
                    </Typography>
                  </Grid>
                </>
              )}
            </>
          )}
        </Grid>

        <div className={classes.buttonContainer}>
          {ttsProvider !== "disabled" && (
            <Button
              variant="outlined"
              color="primary"
              onClick={handleTest}
              disabled={testing}
            >
              {testing ? <CircularProgress size={24} /> : "Testar Configuracao"}
            </Button>
          )}
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? <CircularProgress size={24} /> : "Salvar"}
          </Button>
        </div>
      </Paper>

      {ttsProvider !== "disabled" && (
        <Paper className={classes.paper}>
          <Typography variant="h6" className={classes.sectionTitle}>
            Como Usar
          </Typography>
          <Typography variant="body2" paragraph>
            1. Configure o provedor TTS acima e salve as configuracoes.
          </Typography>
          <Typography variant="body2" paragraph>
            2. No FlowBuilder, ao editar um node de "Agente IA", va ate a aba "TTS".
          </Typography>
          <Typography variant="body2" paragraph>
            3. Habilite o TTS e escolha se deseja usar as configuracoes da empresa ou configurar especifico para o node.
          </Typography>
          <Typography variant="body2" paragraph>
            4. Quando o agente responder, o texto sera convertido em audio e enviado automaticamente ao cliente.
          </Typography>
        </Paper>
      )}
    </div>
  );
};

export default TTSSettings;
