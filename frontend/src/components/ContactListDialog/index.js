import React, { useState, useEffect } from "react";

import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import TextField from "@material-ui/core/TextField";

import { i18n } from "../../translate/i18n";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import StandardModal from "../../components/ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(1),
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
      padding: "8px 14px",
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 10px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
}));

const ContactListSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Too Short!")
    .max(50, "Too Long!")
    .required("Required"),
});

const ContactListModal = ({ open, onClose, contactListId }) => {
  const classes = useStyles();

  const toast = useToast();
  const initialState = {
    name: "",
  };

  const [contactList, setContactList] = useState(initialState);

  useEffect(() => {
    const fetchContactList = async () => {
      if (!contactListId) return;
      try {
        const { data } = await api.get(`/contact-lists/${contactListId}`);
        setContactList((prevState) => {
          return { ...prevState, ...data };
        });
      } catch (err) {
        toastError(err);
      }
    };

    fetchContactList();
  }, [contactListId, open]);

  const handleClose = () => {
    onClose();
    setContactList(initialState);
  };

  const handleSaveContactList = async (values) => {
    const contactListData = { ...values };
    try {
      if (contactListId) {
        await api.put(`/contact-lists/${contactListId}`, contactListData);
      } else {
        await api.post("/contact-lists", contactListData);
      }
      toast.success(i18n.t("contactList.dialog"));
    } catch (err) {
      toastError(err);
    }
    handleClose();
  };

  return (
    <div className={classes.root}>
      <Formik
        initialValues={contactList}
        enableReinitialize={true}
        validationSchema={ContactListSchema}
        onSubmit={async (values, actions) => {
          await handleSaveContactList(values);
          actions.setSubmitting(false);
        }}
      >
        {({ touched, errors, isSubmitting, submitForm }) => (
          <StandardModal
            open={open}
            onClose={handleClose}
            maxWidth="xs"
            title={
              contactListId
                ? i18n.t("contactLists.dialog.edit")
                : i18n.t("contactLists.dialog.add")
            }
            primaryButton={{
              text: contactListId
                ? i18n.t("contactLists.dialog.okEdit")
                : i18n.t("contactLists.dialog.okAdd"),
              color: "primary",
              onClick: submitForm,
              visible: true,
              disabled: isSubmitting || Boolean(touched.name && errors.name),
              loading: isSubmitting,
            }}
            secondaryButton={{
              text: i18n.t("contactLists.dialog.cancel"),
              color: "secondary",
              onClick: handleClose,
              visible: true,
              disabled: isSubmitting,
            }}
            useButtonSpinner
          >
            <Form>
              <div className={classes.formContainer}>
                <Field
                  as={TextField}
                  label={i18n.t("contactLists.dialog.name")}
                  autoFocus
                  name="name"
                  error={touched.name && Boolean(errors.name)}
                  helperText={touched.name && errors.name}
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  className={classes.textField}
                  size="small"
                />
              </div>
            </Form>
          </StandardModal>
        )}
      </Formik>
    </div>
  );
};

export default ContactListModal;
