import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  makeStyles,
  TextField,
} from '@material-ui/core';
import { green } from '@material-ui/core/colors';
import { Field, Form, Formik } from 'formik';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import * as Yup from 'yup';
import api from '../../services/api';

const useStyles = makeStyles(theme => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1,
    width: '95%',
  },
  buttonProgress: {
    color: green[500],
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -12,
    marginLeft: -12,
  },
}));

const ContactSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, 'Muito curto!')
    .max(50, 'Muito longo!')
    .required('Digite um nome!'),
});

export default function FlowBuilderModal({
  open,
  onClose,
  flowId,
  nameWebhook = '',
  onSave,
}) {
  const classes = useStyles();
  const isMounted = useRef(true);

  const { t } = useTranslation();

  const [flowBuilder, setFlowBuilder] = useState({ name: nameWebhook });

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Para garantir que o nome do fluxo seja atualizado quando o nome do webhook mudar
  useEffect(() => {
    setFlowBuilder({ name: nameWebhook });
  }, [nameWebhook]);

  const handleClose = useCallback(() => {
    onClose();
    setFlowBuilder({ name: '' });
  }, [onClose]);

  const handleSaveFlowBuilder = useCallback(
    async (values) => {
      const endpoint = flowId ? '/flowbuilder' : '/flowbuilder';
      const method = flowId ? api.put : api.post;

      try {
        const response = await method(endpoint, { name: values.name, flowId }).catch(err => {
          throw err.response.data;
        });

        onSave(response.data);

        handleClose();

        toast.success(
          t(
            flowId
              ? t('webhookModal.toasts.update')
              : t('webhookModal.saveSuccess'),
          ),
        );
      } catch (err) {
        if (err === 'exist') {
          toast.error('Flow com o nome informado já existe');
        } else {
          toast.error('Erro ao salvar flow');
        }

        console.error(err);
      }
    },
    [flowId, handleClose, onSave, t],
  );

  return (
    <div className={classes.root}>
      <Dialog open={open} onClose={handleClose} fullWidth scroll="paper">
        <DialogTitle id="form-dialog-title">
          {flowId ? 'Editar Fluxo' : 'Adicionar Fluxo'}
        </DialogTitle>
        <Formik
          initialValues={flowBuilder}
          enableReinitialize
          validationSchema={ContactSchema}
          onSubmit={(values, actions) => {
            handleSaveFlowBuilder(values);
            actions.setSubmitting(false);
          }}
        >
          {({ errors, touched, isSubmitting }) => (
            <Form>
              <DialogContent dividers>
                <Field
                  as={TextField}
                  label={t('contactModal.form.name')}
                  name="name"
                  autoFocus
                  error={Boolean(errors.name && touched.name)}
                  helperText={touched.name && errors.name}
                  variant="outlined"
                  margin="dense"
                  className={classes.textField}
                />
              </DialogContent>
              <DialogActions>
                <Button
                  onClick={handleClose}
                  color="secondary"
                  disabled={isSubmitting}
                  variant="outlined"
                >
                  {t('contactModal.buttons.cancel')}
                </Button>
                <Button
                  type="submit"
                  color="primary"
                  disabled={isSubmitting}
                  variant="contained"
                >
                  {flowId
                    ? t('contactModal.buttons.okEdit')
                    : t('contactModal.buttons.okAdd')}
                  {isSubmitting && (
                    <CircularProgress
                      size={24}
                      className={classes.buttonProgress}
                    />
                  )}
                </Button>
              </DialogActions>
            </Form>
          )}
        </Formik>
      </Dialog>
    </div>
  );
}