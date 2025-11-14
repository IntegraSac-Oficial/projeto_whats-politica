import React, { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import * as Yup from "yup";
import { Formik, FieldArray, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import {
  makeStyles,
  Typography,
  Button,
  TextField,
  DialogContent,
  IconButton,
  Switch,
  Grid,
  Paper,
  Box,
  Divider,
} from "@material-ui/core";
import {
  Delete as DeleteOutlineIcon,
  Person as PersonIcon,
} from "@material-ui/icons";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { TagsContainer } from "../TagsContainer";
import StandardModal from "../ui/StandardModal";
import UserSelector from "../UserSelector";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0, 1),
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
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 12px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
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
  extraAttrContainer: {
    marginTop: theme.spacing(0.5),
    padding: theme.spacing(0.5),
    borderRadius: 12,
    backgroundColor: theme.palette.background.default,
  },
  extraAttr: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.5),
    margin: theme.spacing(1, 0),
  },
  addButton: {
    borderRadius: 8,
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
    padding: theme.spacing(0.3, 2),
    fontSize: "0.85rem",
    fontWeight: 500,
    textTransform: "none",
    boxShadow: "none",
  },
  deleteButton: {
    width: 30,
    height: 30,
    minWidth: 30,
    minHeight: 30,
    borderRadius: 15,
    padding: 0,
    color: theme.palette.error.main,
    "&:hover": {
      backgroundColor: theme.palette.error.light + "20",
    },
  },
  switchContainer: {
    display: "flex",
    alignItems: "center",
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
  },
  infoText: {
    color: theme.palette.text.secondary,
    fontSize: "0.85rem",
    marginBottom: 0,
  },
  divider: {
    margin: theme.spacing(1, 0),
  },
  tagsContainer: {
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
  },
  btnWrapper: {
    position: "relative",
  },
  buttonProgress: {
    color: theme.palette.success.main,
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  gridContainer: {
    marginBottom: theme.spacing(0.5),
  },
}));

const ContactSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Too Short!")
    .max(250, "Too Long!")
    .required("Required"),
  number: Yup.string().min(8, "Too Short!").max(50, "Too Long!"),
  email: Yup.string().email("Invalid email"),
});

const ContactModal = ({ open, onClose, contactId, initialValues, onSave }) => {
  const classes = useStyles();

  const toast = useToast();
  const isMounted = useRef(true);
  const [selecteds, setSelecteds] = useState([]);

  const initialState = {
    name: "",
    number: "",
    email: "",
    disableBot: false,
    extraInfo: [],
    lgpdAcceptedAt: "",
  };

  const [contact, setContact] = useState(initialState);
  const [disableBot, setDisableBot] = useState(false);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const fetchContact = async () => {
      if (initialValues) {
        setContact((prevState) => {
          return { ...prevState, ...initialValues };
        });
      }

      if (!contactId) return;

      try {
        const { data } = await api.get(`/contacts/${contactId}`);
        if (isMounted.current) {
          setContact(data);
          setDisableBot(data.disableBot);
        }
      } catch (err) {
        toastError(err);
      }
    };

    fetchContact();
  }, [contactId, open, initialValues]);

  const handleClose = () => {
    onClose();
    setContact(initialState);
    setSelecteds([]);
    setDisableBot(false);
  };

  const handleSaveContact = async (values, { setSubmitting }) => {
    try {
      let savedContact;
      if (contactId) {
        savedContact = await api.put(`/contacts/${contactId}`, {
          ...values,
          disableBot: disableBot,
        });

        if (savedContact && savedContact.id && selecteds.length > 0) {
          await syncTags({ contactId: savedContact.id, tags: selecteds });
        }
      } else {
        const response = await api.post("/contacts", {
          ...values,
          disableBot: disableBot,
        });
        savedContact = response.data;

        if (savedContact && savedContact.id && selecteds.length > 0) {
          await syncTags({ contactId: savedContact.id, tags: selecteds });
        }
      }

      toast.success(i18n.t("contactModal.success"));
      handleClose();
      if (onSave) onSave(savedContact);
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const syncTags = async ({ contactId, tags }) => {
    try {
      await api.post(`/tags/sync`, { contactId, tags });
    } catch (err) {
      toastError(err);
    }
  };

  const renderFormContent = ({
    values,
    errors,
    touched,
    isSubmitting,
    setFieldValue,
  }) => (
    <DialogContent className={classes.formContainer}>
      <Typography className={classes.sectionTitle} variant="subtitle1">
        <PersonIcon fontSize="small" />
        {i18n.t("contactModal.form.mainInfo")}
      </Typography>

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label={i18n.t("contactModal.form.name")}
            name="name"
            autoFocus
            error={touched.name && Boolean(errors.name)}
            helperText={touched.name && errors.name}
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label={i18n.t("contactModal.form.number")}
            name="number"
            error={touched.number && Boolean(errors.number)}
            helperText={touched.number && errors.number}
            placeholder="5513912344321"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12}>
          <Field
            as={TextField}
            label={i18n.t("contactModal.form.email")}
            name="email"
            error={touched.email && Boolean(errors.email)}
            helperText={touched.email && errors.email}
            placeholder="Email address"
            fullWidth
            className={classes.textField}
            variant="outlined"
            margin="dense"
          />
        </Grid>
      </Grid>

      <Typography className={classes.sectionTitle} variant="subtitle1">
        Tags
      </Typography>
      <div className={classes.tagsContainer}>
        <TagsContainer
          contact={contactId ? contact : null}
          selecteds={selecteds}
          setSelecteds={setSelecteds}
        />
      </div>

      {contactId && (
        <>
          <Divider className={classes.divider} />
          <Typography className={classes.sectionTitle} variant="subtitle1">
            <PersonIcon fontSize="small" />
            Carteira (Usuário Responsável)
          </Typography>
          <UserSelector
            contactId={contactId}
            initialWallets={contact?.wallets || []}
            onChange={(userId) => {
              // Atualizar o contato local se necessário
              if (contact) {
                setContact({
                  ...contact,
                  wallets: userId ? [{ id: userId }] : []
                });
              }
            }}
          />
        </>
      )}

      <Box className={classes.switchContainer}>
        <Switch
          size="small"
          checked={disableBot}
          onChange={() => setDisableBot(!disableBot)}
          name="disableBot"
          color="primary"
        />
        <Typography variant="body2">
          {i18n.t("contactModal.form.chatBotContact")}
        </Typography>
      </Box>

      {(contact?.whatsapp || contact?.lgpdAcceptedAt) && (
        <>
          <Divider className={classes.divider} />

          <Typography className={classes.sectionTitle} variant="subtitle1">
            Informações do Sistema
          </Typography>

          <Grid container spacing={1}>
            {contact?.whatsapp && (
              <Grid item xs={12} sm={6}>
                <Paper
                  variant="outlined"
                  style={{
                    padding: 6,
                    borderRadius: 8,
                    backgroundColor: "rgba(0,0,0,0.03)",
                  }}
                >
                  <Typography variant="body2" className={classes.infoText}>
                    <strong>{i18n.t("contactModal.form.whatsapp")}</strong>{" "}
                    {contact?.whatsapp.name}
                  </Typography>
                </Paper>
              </Grid>
            )}

            {contact?.lgpdAcceptedAt && (
              <Grid item xs={12} sm={contact?.whatsapp ? 6 : 12}>
                <Paper
                  variant="outlined"
                  style={{
                    padding: 6,
                    borderRadius: 8,
                    backgroundColor: "rgba(76,175,80,0.08)",
                  }}
                >
                  <Typography variant="body2" className={classes.infoText}>
                    <strong>{i18n.t("contactModal.form.termsLGDP")}</strong>{" "}
                    {format(
                      new Date(contact?.lgpdAcceptedAt),
                      "dd/MM/yyyy 'às' HH:mm"
                    )}
                  </Typography>
                </Paper>
              </Grid>
            )}
          </Grid>
        </>
      )}

      <Divider className={classes.divider} />

      <Typography className={classes.sectionTitle} variant="subtitle1">
        {i18n.t("contactModal.form.extraInfo")}
      </Typography>

      <FieldArray name="extraInfo">
        {({ push, remove }) => (
          <Paper variant="outlined" className={classes.extraAttrContainer}>
            {values.extraInfo &&
              values.extraInfo.length > 0 &&
              values.extraInfo.map((info, index) => (
                <div className={classes.extraAttr} key={`${index}-info`}>
                  <Field
                    as={TextField}
                    label={i18n.t("contactModal.form.extraName")}
                    name={`extraInfo[${index}].name`}
                    variant="outlined"
                    size="small"
                    fullWidth
                    className={classes.textField}
                  />
                  <Field
                    as={TextField}
                    label={i18n.t("contactModal.form.extraValue")}
                    name={`extraInfo[${index}].value`}
                    variant="outlined"
                    size="small"
                    fullWidth
                    className={classes.textField}
                  />
                  <IconButton
                    size="small"
                    onClick={() => remove(index)}
                    className={classes.deleteButton}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </div>
              ))}
            <Box display="flex" justifyContent="center">
              <Button
                variant="contained"
                color="primary"
                onClick={() => push({ name: "", value: "" })}
                className={classes.addButton}
                size="small"
              >
                {i18n.t("contactModal.buttons.addExtraInfo")}
              </Button>
            </Box>
          </Paper>
        )}
      </FieldArray>
    </DialogContent>
  );

  return (
    <div className={classes.root}>
      <Formik
        initialValues={contact}
        enableReinitialize={true}
        validationSchema={ContactSchema}
        onSubmit={(values, actions) => {
          handleSaveContact(values, actions);
        }}
      >
        {(formikProps) => {
          const {
            values,
            errors,
            touched,
            isSubmitting,
            setFieldValue,
            handleSubmit,
          } = formikProps;

          return (
            <Form className={classes.root}>
              <StandardModal
                open={open}
                onClose={handleClose}
                title={
                  contactId
                    ? `${i18n.t("contactModal.title.edit")}`
                    : `${i18n.t("contactModal.title.add")}`
                }
                titleIcon={<PersonIcon />}
                maxWidth="sm"
                showFooter={true}
                primaryButton={{
                  text: contactId
                    ? `${i18n.t("contactModal.buttons.okEdit")}`
                    : `${i18n.t("contactModal.buttons.okAdd")}`,
                  color: "primary",
                  onClick: () => handleSubmit(),
                  disabled: isSubmitting,
                  loading: isSubmitting,
                }}
                secondaryButton={{
                  text: i18n.t("contactModal.buttons.cancel"),
                  color: "secondary",
                  onClick: handleClose,
                  disabled: isSubmitting,
                }}
              >
                {renderFormContent({
                  values,
                  errors,
                  touched,
                  isSubmitting,
                  setFieldValue,
                })}
              </StandardModal>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};

export default ContactModal;
