/**
 * Modal para seleção de WABA e Número de Telefone da Meta API
 * Usado quando o usuário tem múltiplas WABAs após OAuth
 */

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Typography,
  Box,
  Divider,
} from '@material-ui/core';
import { Alert } from '@material-ui/lab';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import toastError from '../../errors/toastError';

const MetaConfigModal = ({ open, onClose, whatsappId, accessToken }) => {
  const toast = useToast();
  const [wabas, setWabas] = useState([]);
  const [phones, setPhones] = useState([]);
  const [selectedWaba, setSelectedWaba] = useState(null);
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingWabas, setLoadingWabas] = useState(false);
  const [loadingPhones, setLoadingPhones] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && accessToken) {
      loadWabas();
    } else if (open && !accessToken) {
      setError('Access token não fornecido');
    }
  }, [open, accessToken]);

  const loadWabas = async () => {
    setLoadingWabas(true);
    setError(null);
    try {
      const response = await api.get(`/whatsapp/meta/wabas`, {
        params: { accessToken }
      });
      setWabas(response.data || []);
      if (response.data && response.data.length === 0) {
        setError('Nenhuma WABA encontrada. Certifique-se de que você tem uma conta WhatsApp Business aprovada.');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Erro ao carregar WABAs';
      setError(errorMsg);
      toastError(error);
      console.error('Erro ao carregar WABAs:', error);
    } finally {
      setLoadingWabas(false);
    }
  };

  const loadPhones = async (wabaId) => {
    setLoadingPhones(true);
    setError(null);
    try {
      const response = await api.get(`/whatsapp/meta/wabas/${wabaId}/phones`, {
        params: { accessToken }
      });
      setPhones(response.data || []);
      if (response.data && response.data.length === 0) {
        setError('Nenhum número encontrado nesta WABA.');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Erro ao carregar números';
      setError(errorMsg);
      toastError(error);
      console.error('Erro ao carregar números:', error);
    } finally {
      setLoadingPhones(false);
    }
  };

  const handleWabaSelect = (waba) => {
    setSelectedWaba(waba);
    setSelectedPhone(null);
    setPhones([]);
    loadPhones(waba.id);
  };

  const handleConfigure = async () => {
    if (!selectedWaba || !selectedPhone) {
      toast.error('Selecione uma WABA e um número de telefone');
      return;
    }

    setLoading(true);
    try {
      await api.post(`/whatsapp/${whatsappId}/meta/configure`, {
        accessToken,
        phoneNumberId: selectedPhone.id,
        wabaId: selectedWaba.id
      });
      toast.success('Meta API configurada com sucesso!');
      onClose(true); // true = sucesso, recarregar dados
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Erro ao configurar Meta API';
      toastError(error);
      console.error('Erro ao configurar:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedWaba(null);
    setSelectedPhone(null);
    setWabas([]);
    setPhones([]);
    setError(null);
    onClose(false);
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Selecione WABA e Número de Telefone
      </DialogTitle>
      <DialogContent>
        {loadingWabas ? (
          <Box display="flex" justifyContent="center" alignItems="center" p={3}>
            <CircularProgress />
            <Typography variant="body2" style={{ marginLeft: 16 }}>
              Carregando WABAs...
            </Typography>
          </Box>
        ) : error && wabas.length === 0 ? (
          <Alert severity="warning">{error}</Alert>
        ) : (
          <>
            <Typography variant="h6" gutterBottom>
              1. Selecione uma WABA (WhatsApp Business Account):
            </Typography>
            {wabas.length > 0 ? (
              <List>
                {wabas.map((waba) => (
                  <ListItem
                    key={waba.id}
                    button
                    selected={selectedWaba?.id === waba.id}
                    onClick={() => handleWabaSelect(waba)}
                    style={{
                      backgroundColor: selectedWaba?.id === waba.id ? 'rgba(25, 118, 210, 0.08)' : 'transparent',
                      borderRadius: 4,
                      marginBottom: 8
                    }}
                  >
                    <ListItemText
                      primary={waba.name || `WABA ${waba.id}`}
                      secondary={
                        <Box>
                          <Typography variant="caption" display="block">
                            Business: {waba.businessName || 'N/A'}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            ID: {waba.id}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Alert severity="info">
                Nenhuma WABA encontrada. Certifique-se de que você tem uma conta WhatsApp Business aprovada.
              </Alert>
            )}

            {selectedWaba && (
              <>
                <Divider style={{ margin: '24px 0' }} />
                <Typography variant="h6" gutterBottom>
                  2. Selecione um número de telefone:
                </Typography>
                {loadingPhones ? (
                  <Box display="flex" justifyContent="center" alignItems="center" p={2}>
                    <CircularProgress size={24} />
                    <Typography variant="body2" style={{ marginLeft: 16 }}>
                      Carregando números...
                    </Typography>
                  </Box>
                ) : phones.length === 0 ? (
                  <Alert severity="info">
                    Nenhum número encontrado nesta WABA.
                  </Alert>
                ) : (
                  <List>
                    {phones.map((phone) => (
                      <ListItem
                        key={phone.id}
                        button
                        selected={selectedPhone?.id === phone.id}
                        onClick={() => setSelectedPhone(phone)}
                        style={{
                          backgroundColor: selectedPhone?.id === phone.id ? 'rgba(25, 118, 210, 0.08)' : 'transparent',
                          borderRadius: 4,
                          marginBottom: 8
                        }}
                      >
                        <ListItemText
                          primary={phone.display_phone_number}
                          secondary={
                            <Box>
                              <Typography variant="caption" display="block">
                                Status: {phone.quality_rating || 'N/A'}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                ID: {phone.id}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          onClick={handleConfigure}
          variant="contained"
          color="primary"
          disabled={!selectedWaba || !selectedPhone || loading || loadingWabas || loadingPhones}
        >
          {loading ? (
            <>
              <CircularProgress size={20} style={{ marginRight: 8 }} />
              Configurando...
            </>
          ) : (
            'Configurar'
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MetaConfigModal;



















