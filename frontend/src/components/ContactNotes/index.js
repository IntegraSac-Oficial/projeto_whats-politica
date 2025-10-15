import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Formik } from "formik";
import * as Yup from "yup";
import { useToast } from "../../hooks/useToast";

import {
  Button,
  TextField,
  List,
  Typography,
  Box,
  Fade,
  IconButton,
} from "@material-ui/core";

import AddIcon from "@material-ui/icons/Add";
import ClearIcon from "@material-ui/icons/Clear";

import ContactNotesDialogListItem from "../ContactNotesDialogListItem";
import ConfirmationModal from "../ConfirmationModal";
import ButtonWithSpinner from "../ButtonWithSpinner";

import useTicketNotes from "../../hooks/useTicketNotes";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  noteContainer: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    flex: 1,
    width: "100%",
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    width: "100%",
  },
  noteField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
      padding: theme.spacing(1, 1.5),
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.05)"
          : "rgba(0, 0, 0, 0.02)",
      "&:hover": {
        backgroundColor:
          theme.palette.type === "dark"
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(0, 0, 0, 0.03)",
        borderColor: theme.palette.primary.main,
        boxShadow: `0 0 0 1px ${theme.palette.primary.main}20`,
      },
      "&.Mui-focused": {
        boxShadow: `0 0 0 2px ${theme.palette.primary.main}40`,
      },
    },
    "& .MuiOutlinedInput-input": {
      fontSize: "0.8rem",
    },
    "& .MuiOutlinedInput-notchedOutline": {
      borderColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.15)"
          : "rgba(0, 0, 0, 0.15)",
    },
  },
  noteList: {
    flex: 1,
    minHeight: 0,
    overflow: "auto",
    overflowX: "hidden",
    borderRadius: 8,
    backgroundColor: theme.palette.background.paper,
    ...theme.scrollbarStyles,
    width: "100%",
  },
  buttonContainer: {
    display: "flex",
    justifyContent: "flex-end",
    gap: theme.spacing(0.8),
  },
  actionButton: {
    borderRadius: 8,
    padding: theme.spacing(0.5, 1),
    fontSize: "0.75rem",
    minHeight: "28px",
    fontWeight: 500,
    textTransform: "none",
    boxShadow: "none",
    "&:hover": {
      boxShadow: theme.palette.shadow.light,
    },
    "& .MuiButton-startIcon": {
      marginRight: theme.spacing(0.5),
      "& svg": {
        fontSize: "0.9rem",
      },
    },
  },
  cancelButton: {
    color: theme.palette.text.secondary,
    borderColor: theme.palette.divider,
  },
  sendButton: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  errorText: {
    fontSize: "0.7rem",
    color: theme.palette.error.main,
    marginTop: theme.spacing(0.2),
    marginLeft: theme.spacing(1),
  },
  emptyList: {
    padding: theme.spacing(1),
    textAlign: "center",
    color: theme.palette.text.secondary,
    fontStyle: "italic",
    fontSize: "0.8rem",
  },
  addIconButton: {
    alignSelf: "flex-end",
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    boxShadow: theme.palette.shadow.light,
    padding: 6,
    width: 28,
    height: 28,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
      boxShadow: theme.palette.shadow.medium,
    },
    "& svg": {
      fontSize: "0.9rem",
    },
  },
}));

export function ContactNotes({
  ticket,
  showForm: externalShowForm,
  setShowForm: setExternalShowForm,
}) {
  const { id: ticketId, contactId } = ticket;
  const classes = useStyles();
  const toast = useToast();
  const [newNote, setNewNote] = useState({ note: "" });
  const [loading, setLoading] = useState(false);
  const [showOnDeleteDialog, setShowOnDeleteDialog] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [notes, setNotes] = useState([]);
  const [internalShowForm, setInternalShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const { saveNote, deleteNote, listNotes, editNote } = useTicketNotes();

  const usingExternalControl =
    externalShowForm !== undefined && setExternalShowForm !== undefined;

  const showForm = usingExternalControl ? externalShowForm : internalShowForm;
  const setShowForm = usingExternalControl
    ? setExternalShowForm
    : setInternalShowForm;

  useEffect(() => {
    const isMountedRef = { current: true };

    async function openAndFetchData() {
      if (isMountedRef.current) {
        setNewNote({ note: "" });
        setLoading(false);
      }
      await loadNotes(isMountedRef);
    }

    openAndFetchData();

    return () => {
      isMountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadNotes = async (isMountedRef) => {
    if (!isMountedRef) {
      isMountedRef = { current: true };
    }

    if (isMountedRef.current) {
      setLoading(true);
    }

    try {
      const notes = await listNotes({ ticketId, contactId });
      if (isMountedRef.current) {
        setNotes(notes);
      }
    } catch (e) {
      if (isMountedRef.current) {
        toast.error(e);
      }
    }

    if (isMountedRef.current) {
      setLoading(false);
    }
  };

  const handleSave = async (values) => {
    const isMountedRef = { current: true };

    if (isMountedRef.current) {
      setLoading(true);
    }

    try {
      if (isEditing) {
        await editNote({
          id: editingNoteId,
          note: values.note,
          ticketId,
          contactId,
        });
        if (isMountedRef.current) {
          toast.success("Observação atualizada");
          setIsEditing(false);
          setEditingNoteId(null);
        }
      } else {
        await saveNote({ ...values, ticketId, contactId });
        if (isMountedRef.current) {
          toast.success("Observação adicionada");
        }
      }
      await loadNotes(isMountedRef);
      if (isMountedRef.current) {
        setNewNote({ note: "" });
        setShowForm(false);
      }
    } catch (e) {
      if (isMountedRef.current) {
        toast.error(e);
      }
    }

    if (isMountedRef.current) {
      setLoading(false);
    }
  };

  const handleOpenDialogDelete = (item) => {
    setSelectedNote(item);
    setShowOnDeleteDialog(true);
  };

  const handleDelete = async () => {
    const isMountedRef = { current: true };

    if (isMountedRef.current) {
      setLoading(true);
    }

    try {
      await deleteNote(selectedNote.id);
      await loadNotes(isMountedRef);
      if (isMountedRef.current) {
        setSelectedNote(null);
        toast.success("Observação excluída");
      }
    } catch (e) {
      if (isMountedRef.current) {
        toast.error(e);
      }
    }

    if (isMountedRef.current) {
      setLoading(false);
      setShowOnDeleteDialog(false);
    }
  };

  const handleEdit = (note) => {
    setIsEditing(true);
    setEditingNoteId(note.id);
    setNewNote({ note: note.note });
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingNoteId(null);
    setNewNote({ note: "" });
    setShowForm(false);
  };

  return (
    <>
      <ConfirmationModal
        title="Excluir Registro"
        open={showOnDeleteDialog}
        onClose={() => setShowOnDeleteDialog(false)}
        onConfirm={handleDelete}
      >
        Deseja realmente excluir este registro?
      </ConfirmationModal>

      <div className={classes.noteContainer}>
        {!showForm && !usingExternalControl && (
          <Box display="flex" justifyContent="flex-end">
            <IconButton
              className={classes.addIconButton}
              onClick={() => setShowForm(true)}
              size="small"
            >
              <AddIcon />
            </IconButton>
          </Box>
        )}

        {showForm && (
          <Fade in={showForm}>
            <Formik
              initialValues={newNote}
              enableReinitialize
              validationSchema={Yup.object().shape({
                note: Yup.string()
                  .min(2, "Muito curto!")
                  .required("Obrigatório"),
              })}
              onSubmit={async (values, actions) => {
                await handleSave(values);
                actions.resetForm();
              }}
            >
              {({
                touched,
                errors,
                isSubmitting,
                setErrors,
                handleSubmit,
                values,
                handleChange,
              }) => (
                <form onSubmit={handleSubmit} className={classes.formContainer}>
                  <TextField
                    name="note"
                    multiline
                    minRows={2}
                    variant="outlined"
                    fullWidth
                    placeholder={i18n.t(
                      "ticketOptionsMenu.appointmentsModal.placeholder"
                    )}
                    error={touched.note && Boolean(errors.note)}
                    value={values.note}
                    onChange={handleChange}
                    className={classes.noteField}
                  />
                  {touched.note && errors.note && (
                    <Typography className={classes.errorText}>
                      {errors.note}
                    </Typography>
                  )}

                  <Box className={classes.buttonContainer}>
                    <Button
                      variant="outlined"
                      className={`${classes.actionButton} ${classes.cancelButton}`}
                      onClick={handleCancelEdit}
                      disabled={isSubmitting}
                      startIcon={<ClearIcon />}
                    >
                      Cancelar
                    </Button>
                    <ButtonWithSpinner
                      loading={loading}
                      type="submit"
                      variant="contained"
                      className={`${classes.actionButton} ${classes.sendButton}`}
                    >
                      {isEditing ? "Atualizar" : "Salvar"}
                    </ButtonWithSpinner>
                  </Box>
                </form>
              )}
            </Formik>
          </Fade>
        )}

        {notes.length > 0 ? (
          <Fade in={true}>
            <List disablePadding className={classes.noteList}>
              {notes.map((note) => (
                <ContactNotesDialogListItem
                  key={note.id}
                  note={note}
                  deleteItem={handleOpenDialogDelete}
                  editItem={handleEdit}
                />
              ))}
            </List>
          </Fade>
        ) : (
          <Typography className={classes.emptyList}>
            Nenhuma observação
          </Typography>
        )}
      </div>
    </>
  );
}
