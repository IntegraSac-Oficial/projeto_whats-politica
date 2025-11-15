import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  makeStyles,
  TextField,
  Switch,
  FormControlLabel,
  Box,
} from '@material-ui/core';
import { green } from '@material-ui/core/colors';
import { Field, Form, Formik } from 'formik';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import * as Yup from 'yup';
import api from '../../services/api';
import { i18n } from '../../translate/i18n';

const useStyles = makeStyles(theme => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  dialog: {
    '& .MuiDialog-paper': {
      maxHeight: '90vh',
      borderRadius: '16px',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    },
  },
  dialogTitle: {
    padding: theme.spacing(2.5, 3),
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
    flexShrink: 0,
  },
  dialogContent: {
    padding: theme.spacing(3),
    overflowY: 'auto',
    overflowX: 'hidden',
    flex: '1 1 auto',
    minHeight: 0,
    '&::-webkit-scrollbar': {
      width: '8px',
    },
    '&::-webkit-scrollbar-track': {
      background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
      borderRadius: '4px',
    },
    '&::-webkit-scrollbar-thumb': {
      background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
      borderRadius: '4px',
      '&:hover': {
        background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
      },
    },
  },
  dialogActions: {
    padding: theme.spacing(2, 3),
    borderTop: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
    flexShrink: 0,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.5)' 
      : 'rgba(248, 250, 252, 0.8)',
    justifyContent: 'flex-end',
    gap: theme.spacing(1.5),
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1,
    width: '100%',
  },
  buttonProgress: {
    color: green[500],
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -12,
    marginLeft: -12,
  },
  modernButton: {
    borderRadius: '8px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 24px',
    fontSize: '14px',
    transition: 'all 0.2s ease',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
}));

// Schema de validação será criado dinamicamente para ter acesso aos fluxos disponíveis
const createValidationSchema = (availableFlows, currentFlowId) => {
  return Yup.object().shape({
    name: Yup.string()
      .min(2, 'Muito curto!')
      .max(50, 'Muito longo!')
      .required('Digite um nome!')
      .test(
        'unique-name',
        'Já existe um fluxo com este nome',
        function(value) {
          if (!value) return true; // Se vazio, a validação required já trata
          
          // Verificar se existe outro fluxo com o mesmo nome (ignorando o fluxo atual se estiver editando)
          const duplicateFlow = availableFlows.find(
            flow => flow.name.toLowerCase().trim() === value.toLowerCase().trim() && 
            (!currentFlowId || flow.id !== currentFlowId)
          );
          
          return !duplicateFlow;
        }
      ),
  });
};

export default function FlowBuilderModal({
  open,
  onClose,
  flowId,
  nameWebhook = '',
  onSave,
}) {
  const classes = useStyles();
  const isMounted = useRef(true);

  const [flowBuilder, setFlowBuilder] = useState({ name: nameWebhook, active: true });
  const [availableFlows, setAvailableFlows] = useState([]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Carregar lista de fluxos e dados do fluxo quando o modal abrir
  useEffect(() => {
    const loadData = async () => {
      if (open) {
        try {
          // Carregar lista de fluxos para validação
          const { data: flowsData } = await api.get('/flowbuilder');
          setAvailableFlows(flowsData.flows || []);
          
          // Carregar dados do fluxo se estiver editando
          if (flowId) {
            try {
              const { data } = await api.get(`/flowbuilder/${flowId}`);
              setFlowBuilder({ 
                name: data.name || nameWebhook, 
                active: data.active !== undefined ? data.active : true 
              });
            } catch (err) {
              console.error('Erro ao carregar dados do fluxo:', err);
              setFlowBuilder({ name: nameWebhook, active: true });
            }
          } else {
            setFlowBuilder({ name: nameWebhook, active: true });
          }
        } catch (err) {
          console.error('Erro ao carregar lista de fluxos:', err);
        }
      }
    };
    loadData();
  }, [flowId, nameWebhook, open]);

  const handleClose = useCallback(() => {
    onClose();
    setFlowBuilder({ name: '', active: true });
  }, [onClose]);

  const handleSaveFlowBuilder = useCallback(
    async (values) => {
      console.log('💾 [FlowBuilderModal] Salvando fluxo:', { flowId, values });
      
      try {
        let response;
        
        if (flowId) {
          // Atualizar fluxo existente
          console.log('💾 [FlowBuilderModal] Atualizando fluxo:', flowId);
          response = await api.put(`/flowbuilder/${flowId}`, { 
            name: values.name, 
            active: values.active !== undefined ? values.active : true
          });
          console.log('✅ [FlowBuilderModal] Fluxo atualizado:', response.data);
        } else {
          // Criar novo fluxo
          console.log('💾 [FlowBuilderModal] Criando novo fluxo');
          response = await api.post('/flowbuilder', { 
            name: values.name, 
            active: values.active !== undefined ? values.active : true
          });
          console.log('✅ [FlowBuilderModal] Fluxo criado:', response.data);
        }

        if (response && response.data) {
          onSave(response.data);
          handleClose();
          
          toast.success(
            flowId
              ? i18n.t('webhookModal.toasts.update')
              : i18n.t('webhookModal.saveSuccess'),
          );
        } else {
          throw new Error('Resposta inválida do servidor');
        }
      } catch (err) {
        console.error('❌ [FlowBuilderModal] Erro ao salvar flow:', err);
        console.error('❌ [FlowBuilderModal] Erro completo:', {
          message: err?.message,
          response: err?.response?.data,
          status: err?.response?.status,
          statusText: err?.response?.statusText
        });
        
        const errorMessage = err?.response?.data || err?.message || err;
        const errorText = typeof errorMessage === 'string' 
          ? errorMessage 
          : (errorMessage?.error || errorMessage?.message || 'Erro ao salvar flow');
        
        // Verificar se é erro de nome duplicado
        if (
          errorText === 'exist' || 
          errorText === 'ERR_FLOWBUILDER_NAME_EXISTS' ||
          errorText?.includes('ERR_FLOWBUILDER_NAME_EXISTS') ||
          errorText?.includes('já existe') ||
          errorText?.includes('duplicate') ||
          errorText?.includes('unique')
        ) {
          toast.error('Já existe um fluxo com este nome. Por favor, escolha outro nome.');
        } else {
          toast.error(errorText);
        }

        throw err; // Re-throw para que o Formik possa tratar
      }
    },
    [flowId, handleClose, onSave],
  );

  return (
    <div className={classes.root}>
      <Dialog 
        open={open} 
        onClose={handleClose} 
        fullWidth 
        maxWidth="sm"
        className={classes.dialog}
        PaperProps={{
          style: {
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '90vh',
          }
        }}
      >
        <DialogTitle id="form-dialog-title" className={classes.dialogTitle}>
          {flowId ? 'Editar Fluxo' : 'Adicionar Fluxo'}
        </DialogTitle>
        <Formik
          initialValues={flowBuilder}
          enableReinitialize
          validationSchema={createValidationSchema(availableFlows, flowId)}
          onSubmit={async (values, actions) => {
            console.log('📝 [FlowBuilderModal] onSubmit chamado:', values);
            actions.setSubmitting(true);
            try {
              await handleSaveFlowBuilder(values);
            } catch (err) {
              // Erro já foi tratado no handleSaveFlowBuilder
              console.error('📝 [FlowBuilderModal] Erro no onSubmit:', err);
            } finally {
              actions.setSubmitting(false);
            }
          }}
        >
          {({ errors, touched, isSubmitting, values, setFieldValue }) => (
            <Form style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <DialogContent className={classes.dialogContent}>
                <Field
                  as={TextField}
                  label={i18n.t('contactModal.form.name')}
                  name="name"
                  autoFocus
                  error={Boolean(errors.name && touched.name)}
                  helperText={touched.name && errors.name}
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  className={classes.textField}
                />
                <Box style={{ marginTop: 16 }}>
                  <FormControlLabel
                    control={
                      <Field
                        as={Switch}
                        color="primary"
                        name="active"
                        checked={values.active !== undefined ? values.active : true}
                      />
                    }
                    label="Ativo"
                  />
                </Box>
              </DialogContent>
              <DialogActions className={classes.dialogActions}>
                <Button
                  type="button"
                  onClick={handleClose}
                  color="secondary"
                  disabled={isSubmitting}
                  variant="outlined"
                  className={classes.modernButton}
                >
                  {i18n.t('contactModal.buttons.cancel')}
                </Button>
                <Button
                  type="submit"
                  color="primary"
                  disabled={isSubmitting}
                  variant="contained"
                  className={classes.modernButton}
                  style={{ position: 'relative' }}
                  onClick={(e) => {
                    console.log('🔘 [FlowBuilderModal] Botão Salvar clicado');
                    console.log('🔘 [FlowBuilderModal] isSubmitting:', isSubmitting);
                    console.log('🔘 [FlowBuilderModal] errors:', errors);
                    console.log('🔘 [FlowBuilderModal] touched:', touched);
                    console.log('🔘 [FlowBuilderModal] values:', values);
                  }}
                >
                  {flowId
                    ? i18n.t('contactModal.buttons.okEdit')
                    : i18n.t('contactModal.buttons.okAdd')}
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