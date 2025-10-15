import React, { useState, useEffect } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  IconButton,
  Typography,
  Grid,
} from "@material-ui/core";

import {
  Visibility,
  VisibilityOff,
  Code as CodeIcon,
} from "@material-ui/icons";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import QueueSelectSingle from "../QueueSelectSingle";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.5),
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
    "& .MuiOutlinedInput-input": {
      padding: "10px 14px",
      height: 20,
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 14px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  select: {
    borderRadius: 12,
  },
  sectionTitle: {
    fontWeight: 600,
    fontSize: "0.95rem",
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1.1rem",
      color: theme.palette.primary.main,
    },
  },
  btnWrapper: {
    position: "relative",
  },
  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  multFieldLine: {
    display: "flex",
    "& > *:not(:last-child)": {
      marginRight: theme.spacing(1),
    },
  },
  gridContainer: {
    marginTop: theme.spacing(0.25),
  },
  gridSpacing: {
    padding: theme.spacing(0, 0.5),
  },
  promptField: {
    minHeight: 150,
    "& .MuiOutlinedInput-input": {
      height: "auto",
    },
  },
  inputAdornment: {
    "& .MuiIconButton-root": {
      marginRight: -12,
    },
  },
}));

const PromptSchema = Yup.object().shape({
  name: Yup.string()
    .min(5, "Muito curto!")
    .max(100, "Muito longo!")
    .required("Obrigatório"),
  prompt: Yup.string()
    .min(50, "Muito curto!")
    .required("Descreva o treinamento para Inteligência Artificial"),
  voice: Yup.string().required("Informe o modo para Voz"),
  maxTokens: Yup.number().required("Informe o número máximo de tokens"),
  temperature: Yup.number().required("Informe a temperatura"),
  apiKey: Yup.string().required("Informe a API Key"),
  queueId: Yup.number().required("Informe a fila"),
  maxMessages: Yup.number().required("Informe o número máximo de mensagens"),
});

const PromptModal = ({ open, onClose, promptId }) => {
  const classes = useStyles();

  const toast = useToast();
  const [selectedVoice, setSelectedVoice] = useState("texto");
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState = {
    name: "",
    prompt: "",
    voice: "texto",
    voiceKey: "",
    voiceRegion: "",
    maxTokens: 100,
    temperature: 1,
    apiKey: "",
    queueId: null,
    maxMessages: 10,
  };

  const [prompt, setPrompt] = useState(initialState);

  useEffect(() => {
    const fetchPrompt = async () => {
      if (!promptId) {
        setPrompt(initialState);
        return;
      }
      try {
        const { data } = await api.get(`/prompt/${promptId}`);
        setPrompt((prevState) => {
          return { ...prevState, ...data };
        });
        setSelectedVoice(data.voice);
      } catch (err) {
        toastError(err);
      }
    };

    fetchPrompt();
  }, [promptId, open]);

  const handleClose = () => {
    setPrompt(initialState);
    setSelectedVoice("texto");
    onClose();
  };

  const handleSavePrompt = async (values) => {
    setIsSubmitting(true);
    const promptData = { ...values, voice: selectedVoice };

    if (!values.queueId) {
      toast.error("Informe o setor");
      setIsSubmitting(false);
      return;
    }

    try {
      if (promptId) {
        await api.put(`/prompt/${promptId}`, promptData);
      } else {
        await api.post("/prompt", promptData);
      }
      toast.success(i18n.t("promptModal.success"));
      handleClose();
    } catch (err) {
      toastError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFormContent = ({ touched, errors, values, setFieldValue }) => (
    <>
      <Typography className={classes.sectionTitle}>
        <CodeIcon />
        {i18n.t("promptModal.form.basicInfo")}
      </Typography>

      <Grid container className={classes.gridContainer}>
        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.name")}
            name="name"
            error={touched.name && Boolean(errors.name)}
            helperText={touched.name && errors.name}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
            required
          />
        </Grid>

        <Grid item xs={12} className={classes.gridSpacing}>
          <FormControl fullWidth margin="dense" variant="outlined">
            <Field
              as={TextField}
              label={i18n.t("promptModal.form.apikey")}
              name="apiKey"
              type={showApiKey ? "text" : "password"}
              error={touched.apiKey && Boolean(errors.apiKey)}
              helperText={touched.apiKey && errors.apiKey}
              variant="outlined"
              margin="dense"
              fullWidth
              required
              className={classes.textField}
              InputProps={{
                endAdornment: (
                  <InputAdornment
                    position="end"
                    className={classes.inputAdornment}
                  >
                    <IconButton onClick={() => setShowApiKey(!showApiKey)}>
                      {showApiKey ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </FormControl>
        </Grid>

        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.prompt")}
            name="prompt"
            error={touched.prompt && Boolean(errors.prompt)}
            helperText={touched.prompt && errors.prompt}
            variant="outlined"
            margin="dense"
            fullWidth
            required
            rows={8}
            multiline={true}
            className={`${classes.textField} ${classes.promptField}`}
          />
        </Grid>

        <Grid item xs={12}>
          <QueueSelectSingle
            selectedQueueIds={values.queueId ? [values.queueId] : []}
            onChange={(selectedIds) => {
              setFieldValue(
                "queueId",
                selectedIds.length > 0 ? selectedIds[0] : null
              );
            }}
            label={i18n.t("promptModal.form.queueLabel")}
          />
        </Grid>

        <Grid item xs={12} className={classes.gridSpacing}>
          <Typography className={classes.sectionTitle}>
            <CodeIcon />
            {i18n.t("promptModal.form.voiceSettings")}
          </Typography>
        </Grid>

        <Grid item xs={12} md={4} className={classes.gridSpacing}>
          <FormControl fullWidth variant="outlined" margin="dense">
            <InputLabel id="voice-select-label">
              {i18n.t("promptModal.form.voice")}
            </InputLabel>
            <Select
              labelId="voice-select-label"
              id="voice-select"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              label={i18n.t("promptModal.form.voice")}
              style={{ borderRadius: 12 }}
            >
              <MenuItem value={"texto"}>Texto</MenuItem>
              <MenuItem value={"pt-BR-FranciscaNeural"}>Francisa</MenuItem>
              <MenuItem value={"pt-BR-AntonioNeural"}>Antônio</MenuItem>
              <MenuItem value={"pt-BR-BrendaNeural"}>Brenda</MenuItem>
              <MenuItem value={"pt-BR-DonatoNeural"}>Donato</MenuItem>
              <MenuItem value={"pt-BR-ElzaNeural"}>Elza</MenuItem>
              <MenuItem value={"pt-BR-FabioNeural"}>Fábio</MenuItem>
              <MenuItem value={"pt-BR-GiovannaNeural"}>Giovanna</MenuItem>
              <MenuItem value={"pt-BR-HumbertoNeural"}>Humberto</MenuItem>
              <MenuItem value={"pt-BR-JulioNeural"}>Julio</MenuItem>
              <MenuItem value={"pt-BR-LeilaNeural"}>Leila</MenuItem>
              <MenuItem value={"pt-BR-LeticiaNeural"}>Letícia</MenuItem>
              <MenuItem value={"pt-BR-ManuelaNeural"}>Manuela</MenuItem>
              <MenuItem value={"pt-BR-NicolauNeural"}>Nicolau</MenuItem>
              <MenuItem value={"pt-BR-ValerioNeural"}>Valério</MenuItem>
              <MenuItem value={"pt-BR-YaraNeural"}>Yara</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} md={4} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.voiceKey")}
            name="voiceKey"
            error={touched.voiceKey && Boolean(errors.voiceKey)}
            helperText={touched.voiceKey && errors.voiceKey}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
          />
        </Grid>

        <Grid item xs={12} md={4} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.voiceRegion")}
            name="voiceRegion"
            error={touched.voiceRegion && Boolean(errors.voiceRegion)}
            helperText={touched.voiceRegion && errors.voiceRegion}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
          />
        </Grid>

        <Grid item xs={12} className={classes.gridSpacing}>
          <Typography className={classes.sectionTitle}>
            <CodeIcon />
            {i18n.t("promptModal.form.aiSettings")}
          </Typography>
        </Grid>

        <Grid item xs={12} md={4} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.temperature")}
            name="temperature"
            error={touched.temperature && Boolean(errors.temperature)}
            helperText={touched.temperature && errors.temperature}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
          />
        </Grid>

        <Grid item xs={12} md={4} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.max_tokens")}
            name="maxTokens"
            error={touched.maxTokens && Boolean(errors.maxTokens)}
            helperText={touched.maxTokens && errors.maxTokens}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
          />
        </Grid>

        <Grid item xs={12} md={4} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("promptModal.form.max_messages")}
            name="maxMessages"
            error={touched.maxMessages && Boolean(errors.maxMessages)}
            helperText={touched.maxMessages && errors.maxMessages}
            variant="outlined"
            margin="dense"
            fullWidth
            className={classes.textField}
          />
        </Grid>
      </Grid>
    </>
  );

  return (
    <div className={classes.root}>
      <Formik
        initialValues={prompt}
        enableReinitialize={true}
        validationSchema={PromptSchema}
        onSubmit={(values, actions) => {
          handleSavePrompt(values);
          actions.setSubmitting(false);
        }}
      >
        {(formikProps) => (
          <Form className={classes.root}>
            <StandardModal
              open={open}
              onClose={handleClose}
              title={
                promptId
                  ? `${i18n.t("promptModal.title.edit")}`
                  : `${i18n.t("promptModal.title.add")}`
              }
              maxWidth="md"
              titleIcon={<CodeIcon />}
              showFooter={true}
              primaryButton={{
                text: promptId
                  ? `${i18n.t("promptModal.buttons.okEdit")}`
                  : `${i18n.t("promptModal.buttons.okAdd")}`,
                color: "primary",
                onClick: () => formikProps.handleSubmit(),
                disabled: isSubmitting,
                loading: isSubmitting,
              }}
              secondaryButton={{
                text: i18n.t("promptModal.buttons.cancel"),
                color: "secondary",
                onClick: handleClose,
                disabled: isSubmitting,
              }}
            >
              {renderFormContent(formikProps)}
            </StandardModal>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default PromptModal;
