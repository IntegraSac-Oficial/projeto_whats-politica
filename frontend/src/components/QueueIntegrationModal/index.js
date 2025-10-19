import React, { useState, useEffect } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from "@material-ui/core";

import { Code as CodeIcon } from "@material-ui/icons";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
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
    margin: theme.spacing(1, 0),
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1.1rem",
      color: theme.palette.primary.main,
    },
  },
  gridContainer: {
    marginTop: theme.spacing(0.25),
    overflow: "hidden",
  },
  gridSpacing: {
    padding: theme.spacing(0, 0.5),
  },
  multilineField: {
    minHeight: 100,
    "& .MuiOutlinedInput-input": {
      height: "auto",
    },
  },
}));

const DialogflowSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Muito curto!")
    .max(50, "Muito longo!")
    .required("Obrigatório"),
});

const QueueIntegration = ({ open, onClose, integrationId }) => {
  const classes = useStyles();

  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState = {
    type: "typebot",
    name: "",
    projectName: "",
    jsonContent: "",
    language: "",
    urlN8N: "",
    typebotDelayMessage: 1000,
    typebotExpires: 1,
    typebotKeywordFinish: "",
    typebotKeywordRestart: "",
    typebotRestartMessage: "",
    typebotSlug: "",
    typebotUnknownMessage: "",
  };

  const [integration, setIntegration] = useState(initialState);

  useEffect(() => {
    (async () => {
      if (!integrationId) return;
      try {
        const { data } = await api.get(`/queueIntegration/${integrationId}`);
        setIntegration((prevState) => {
          return { ...prevState, ...data };
        });
      } catch (err) {
        toastError(err);
      }
    })();

    return () => {
      setIntegration(initialState);
    };
  }, [integrationId, open]);

  const handleClose = () => {
    onClose();
    setIntegration(initialState);
  };

  const handleTestSession = async (values) => {
    try {
      const { projectName, jsonContent, language } = values;

      await api.post(`/queueIntegration/testSession`, {
        projectName,
        jsonContent,
        language,
      });

      toast.success(i18n.t("queueIntegrationModal.messages.testSuccess"));
    } catch (err) {
      toastError(err);
    }
  };

  const handleSaveDialogflow = async (values) => {
    setIsSubmitting(true);
    try {
      if (
        values.type === "n8n" ||
        values.type === "webhook" ||
        values.type === "typebot" ||
        values.type === "flowbuilder"
      ) {
        values.projectName = values.name;
      }

      if (integrationId) {
        await api.put(`/queueIntegration/${integrationId}`, values);
        toast.success(i18n.t("queueIntegrationModal.messages.editSuccess"));
      } else {
        await api.post("/queueIntegration", values);
        toast.success(i18n.t("queueIntegrationModal.messages.addSuccess"));
      }
      handleClose();
    } catch (err) {
      toastError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFormContent = ({ touched, errors, values }) => (
    <>
      <Grid container className={classes.gridContainer}>
        <Grid item xs={12} md={6} className={classes.gridSpacing}>
          <FormControl variant="outlined" margin="dense" fullWidth>
            <InputLabel id="type-selection-input-label">
              {i18n.t("queueIntegrationModal.form.type")}
            </InputLabel>

            <Field
              as={Select}
              label={i18n.t("queueIntegrationModal.form.type")}
              name="type"
              labelId="type-selection-label"
              error={touched.type && Boolean(errors.type)}
              helpertext={touched.type && errors.type}
              id="type"
              required
              style={{ borderRadius: 12 }}
            >
              <MenuItem value="dialogflow">DialogFlow</MenuItem>
                          <MenuItem value="n8n">N8N</MenuItem>
                          <MenuItem value="webhook">WebHooks</MenuItem>
                          <MenuItem value="typebot">Typebot</MenuItem>
                          <MenuItem value="flowbuilder">FlowBuilder</MenuItem>
            </Field>
          </FormControl>
        </Grid>

        {values.type === "dialogflow" && (
          <>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.name")}
                autoFocus
                name="name"
                fullWidth
                error={touched.name && Boolean(errors.name)}
                helpertext={touched.name && errors.name}
                variant="outlined"
                margin="dense"
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <FormControl variant="outlined" margin="dense" fullWidth>
                <InputLabel id="language-selection-input-label">
                  {i18n.t("queueIntegrationModal.form.language")}
                </InputLabel>

                <Field
                  as={Select}
                  label={i18n.t("queueIntegrationModal.form.language")}
                  name="language"
                  labelId="language-selection-label"
                  fullWidth
                  error={touched.language && Boolean(errors.language)}
                  helpertext={touched.language && errors.language}
                  id="language-selection"
                  required
                  style={{ borderRadius: 12 }}
                >
                  <MenuItem value="pt-BR">Portugues</MenuItem>
                  <MenuItem value="en">Inglês</MenuItem>
                  <MenuItem value="es">Español</MenuItem>
                </Field>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.projectName")}
                name="projectName"
                error={touched.projectName && Boolean(errors.projectName)}
                helpertext={touched.projectName && errors.projectName}
                fullWidth
                variant="outlined"
                margin="dense"
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.jsonContent")}
                name="jsonContent"
                multiline
                rows={5}
                fullWidth
                error={touched.jsonContent && Boolean(errors.jsonContent)}
                helpertext={touched.jsonContent && errors.jsonContent}
                variant="outlined"
                margin="dense"
                className={`${classes.textField} ${classes.multilineField}`}
              />
            </Grid>
          </>
        )}

        {(values.type === "n8n" || values.type === "webhook") && (
          <>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.name")}
                autoFocus
                required
                name="name"
                error={touched.name && Boolean(errors.name)}
                helpertext={touched.name && errors.name}
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.urlN8N")}
                name="urlN8N"
                error={touched.urlN8N && Boolean(errors.urlN8N)}
                helpertext={touched.urlN8N && errors.urlN8N}
                variant="outlined"
                margin="dense"
                required
                fullWidth
                className={classes.textField}
              />
            </Grid>
          </>
        )}

        {values.type === "typebot" && (
          <>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.name")}
                autoFocus
                name="name"
                error={touched.name && Boolean(errors.name)}
                helpertext={touched.name && errors.name}
                variant="outlined"
                margin="dense"
                required
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.urlN8N")}
                name="urlN8N"
                error={touched.urlN8N && Boolean(errors.urlN8N)}
                helpertext={touched.urlN8N && errors.urlN8N}
                variant="outlined"
                margin="dense"
                required
                fullWidth
                className={classes.textField}
              />
            </Grid>

            <Grid item xs={12} className={classes.gridSpacing}>
              <div className={classes.sectionTitle}>
                <CodeIcon />
                {i18n.t("queueIntegrationModal.form.typebotSettings")}
              </div>
            </Grid>

            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.typebotSlug")}
                name="typebotSlug"
                error={touched.typebotSlug && Boolean(errors.typebotSlug)}
                helpertext={touched.typebotSlug && errors.typebotSlug}
                required
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.typebotExpires")}
                name="typebotExpires"
                error={touched.typebotExpires && Boolean(errors.typebotExpires)}
                helpertext={touched.typebotExpires && errors.typebotExpires}
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("queueIntegrationModal.form.typebotDelayMessage")}
                name="typebotDelayMessage"
                error={
                  touched.typebotDelayMessage &&
                  Boolean(errors.typebotDelayMessage)
                }
                helpertext={
                  touched.typebotDelayMessage && errors.typebotDelayMessage
                }
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t(
                  "queueIntegrationModal.form.typebotKeywordFinish"
                )}
                name="typebotKeywordFinish"
                error={
                  touched.typebotKeywordFinish &&
                  Boolean(errors.typebotKeywordFinish)
                }
                helpertext={
                  touched.typebotKeywordFinish && errors.typebotKeywordFinish
                }
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t(
                  "queueIntegrationModal.form.typebotKeywordRestart"
                )}
                name="typebotKeywordRestart"
                error={
                  touched.typebotKeywordRestart &&
                  Boolean(errors.typebotKeywordRestart)
                }
                helpertext={
                  touched.typebotKeywordRestart && errors.typebotKeywordRestart
                }
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t(
                  "queueIntegrationModal.form.typebotUnknownMessage"
                )}
                name="typebotUnknownMessage"
                error={
                  touched.typebotUnknownMessage &&
                  Boolean(errors.typebotUnknownMessage)
                }
                helpertext={
                  touched.typebotUnknownMessage && errors.typebotUnknownMessage
                }
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
            <Grid item xs={12} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t(
                  "queueIntegrationModal.form.typebotRestartMessage"
                )}
                name="typebotRestartMessage"
                error={
                  touched.typebotRestartMessage &&
                  Boolean(errors.typebotRestartMessage)
                }
                helpertext={
                  touched.typebotRestartMessage && errors.typebotRestartMessage
                }
                variant="outlined"
                margin="dense"
                fullWidth
                className={classes.textField}
              />
            </Grid>
          </>
        )}

        {values.type === "flowbuilder" && (
          <Grid item xs={12} md={6} className={classes.gridSpacing}>
            <Field
              as={TextField}
              label={i18n.t("queueIntegrationModal.form.name")}
              autoFocus
              required
              name="name"
              error={touched.name && Boolean(errors.name)}
              helpertext={touched.name && errors.name}
              variant="outlined"
              margin="dense"
              fullWidth
              className={classes.textField}
            />
          </Grid>
        )}
      </Grid>
    </>
  );

  return (
    <div className={classes.root}>
      <Formik
        initialValues={integration}
        enableReinitialize={true}
        validationSchema={DialogflowSchema}
        onSubmit={(values, actions) => {
          handleSaveDialogflow(values);
          actions.setSubmitting(false);
        }}
      >
        {(formikProps) => (
          <Form className={classes.root}>
            <StandardModal
              open={open}
              onClose={handleClose}
              title={
                integrationId
                  ? `${i18n.t("queueIntegrationModal.title.edit")}`
                  : `${i18n.t("queueIntegrationModal.title.add")}`
              }
              maxWidth="md"
              titleIcon={<CodeIcon />}
              showFooter={true}
              primaryButton={{
                text: integrationId
                  ? `${i18n.t("queueIntegrationModal.buttons.okEdit")}`
                  : `${i18n.t("queueIntegrationModal.buttons.okAdd")}`,
                color: "primary",
                onClick: () => formikProps.handleSubmit(),
                disabled: isSubmitting,
                loading: isSubmitting,
              }}
              secondaryButton={{
                text: i18n.t("queueIntegrationModal.buttons.cancel"),
                color: "secondary",
                onClick: handleClose,
                disabled: isSubmitting,
              }}
              tertiaryButton={
                formikProps.values.type === "dialogflow"
                  ? {
                      text: i18n.t("queueIntegrationModal.buttons.test"),
                      color: "default",
                      onClick: () => handleTestSession(formikProps.values),
                      visible: true,
                      align: "left",
                    }
                  : { visible: false }
              }
            >
              {renderFormContent(formikProps)}
            </StandardModal>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default QueueIntegration;
