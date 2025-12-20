# 💻 EXEMPLO DE CÓDIGO FRONTEND - META API

**Código pronto para copiar e colar no seu frontend**

---

## 📝 1. MODIFICAR WhatsAppModal - Adicionar opção Meta

### Arquivo: `frontend/src/components/WhatsAppModal/index.js`

#### **Encontrar o select de provider e adicionar opção Meta:**

```javascript
// Procure por algo como:
<FormControl fullWidth>
  <InputLabel>Provider</InputLabel>
  <Select
    value={values.provider}
    onChange={(e) => setFieldValue("provider", e.target.value)}
  >
    <MenuItem value="baileys">Baileys (QR Code)</MenuItem>
    <MenuItem value="whatsmeow">WhatsMeow</MenuItem>
    <MenuItem value="meta">Meta API (Oficial)</MenuItem> {/* 🆕 ADICIONAR ESTA LINHA */}
  </Select>
</FormControl>
```

#### **Adicionar campos Meta após o select:**

```javascript
// Adicionar logo após o FormControl do provider
{values.provider === "meta" && (
  <Box mt={2} p={2} border={1} borderColor="divider" borderRadius={1}>
    <Typography variant="h6" gutterBottom>
      🔗 Configuração Meta API
    </Typography>
    
    {whatsAppId && whatsapp?.metaAccessToken ? (
      <Box>
        <Alert severity="success" style={{ marginBottom: 8 }}>
          ✅ Conectado à Meta API
        </Alert>
        <Typography variant="body2" color="textSecondary">
          WABA: {whatsapp.metaWabaId || "N/A"}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Número: {whatsapp.metaPhoneNumberId || "N/A"}
        </Typography>
        <Button
          variant="outlined"
          color="error"
          onClick={handleDisconnectMeta}
          style={{ marginTop: 8 }}
          fullWidth
        >
          Desconectar Meta API
        </Button>
      </Box>
    ) : (
      <Box>
        <Button
          variant="contained"
          color="primary"
          onClick={handleConnectMeta}
          fullWidth
          startIcon={<Facebook />}
        >
          Conectar com Meta API
        </Button>
        <Typography variant="caption" color="textSecondary" style={{ marginTop: 8, display: "block" }}>
          Você será redirecionado para autorizar no Facebook
        </Typography>
      </Box>
    )}
  </Box>
)}
```

#### **Adicionar funções no componente:**

```javascript
// Adicionar estas funções no componente WhatsAppModal

const handleConnectMeta = async () => {
  try {
    if (!whatsAppId) {
      toast.error("Salve a conexão primeiro antes de conectar com Meta");
      return;
    }

    const response = await api.post(`/whatsapp/${whatsAppId}/meta/connect`);
    const { oauthUrl } = response.data;
    
    // Abrir em nova janela ou redirecionar
    window.location.href = oauthUrl;
  } catch (error) {
    toast.error(error.response?.data?.error || "Erro ao iniciar conexão com Meta API");
    console.error(error);
  }
};

const handleDisconnectMeta = async () => {
  try {
    await api.post(`/whatsapp/${whatsAppId}/meta/disconnect`);
    toast.success("Meta API desconectada com sucesso");
    
    // Recarregar dados
    if (onSave) {
      onSave();
    }
  } catch (error) {
    toast.error(error.response?.data?.error || "Erro ao desconectar Meta API");
    console.error(error);
  }
};
```

#### **Importar Alert se necessário:**

```javascript
// No topo do arquivo, adicionar se não existir:
import { Alert } from "@material-ui/lab";
import { Facebook } from "@material-ui/icons";
```

---

## 📝 2. CRIAR COMPONENTE MetaConfigModal

### Arquivo: `frontend/src/components/MetaConfigModal/index.js`

```javascript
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
  Alert,
} from '@material-ui/core';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';

const MetaConfigModal = ({ open, onClose, whatsappId, accessToken }) => {
  const toast = useToast();
  const [wabas, setWabas] = useState([]);
  const [phones, setPhones] = useState([]);
  const [selectedWaba, setSelectedWaba] = useState(null);
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingWabas, setLoadingWabas] = useState(false);
  const [loadingPhones, setLoadingPhones] = useState(false);

  useEffect(() => {
    if (open && accessToken) {
      loadWabas();
    }
  }, [open, accessToken]);

  const loadWabas = async () => {
    setLoadingWabas(true);
    try {
      const response = await api.get(`/whatsapp/meta/wabas`, {
        params: { accessToken }
      });
      setWabas(response.data);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao carregar WABAs');
      console.error('Erro ao carregar WABAs:', error);
    } finally {
      setLoadingWabas(false);
    }
  };

  const loadPhones = async (wabaId) => {
    setLoadingPhones(true);
    try {
      const response = await api.get(`/whatsapp/meta/wabas/${wabaId}/phones`, {
        params: { accessToken }
      });
      setPhones(response.data);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao carregar números');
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
      toast.error('Selecione uma WABA e um número');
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
      toast.error(error.response?.data?.error || 'Erro ao configurar Meta API');
      console.error('Erro ao configurar:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => onClose(false)} maxWidth="md" fullWidth>
      <DialogTitle>Selecione WABA e Número de Telefone</DialogTitle>
      <DialogContent>
        {loadingWabas ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        ) : wabas.length === 0 ? (
          <Alert severity="warning">
            Nenhuma WABA encontrada. Certifique-se de que você tem uma conta WhatsApp Business aprovada.
          </Alert>
        ) : (
          <>
            <Typography variant="h6" gutterBottom>
              1. Selecione uma WABA (WhatsApp Business Account):
            </Typography>
            <List>
              {wabas.map((waba) => (
                <ListItem
                  key={waba.id}
                  button
                  selected={selectedWaba?.id === waba.id}
                  onClick={() => handleWabaSelect(waba)}
                >
                  <ListItemText
                    primary={waba.name || `WABA ${waba.id}`}
                    secondary={`Business: ${waba.businessName || 'N/A'}`}
                  />
                </ListItem>
              ))}
            </List>

            {selectedWaba && (
              <>
                <Typography variant="h6" style={{ marginTop: 24 }} gutterBottom>
                  2. Selecione um número de telefone:
                </Typography>
                {loadingPhones ? (
                  <Box display="flex" justifyContent="center" p={2}>
                    <CircularProgress size={24} />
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
                      >
                        <ListItemText
                          primary={phone.display_phone_number}
                          secondary={`Status: ${phone.quality_rating || 'N/A'} | ID: ${phone.id}`}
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
        <Button onClick={() => onClose(false)}>Cancelar</Button>
        <Button
          onClick={handleConfigure}
          variant="contained"
          color="primary"
          disabled={!selectedWaba || !selectedPhone || loading}
        >
          {loading ? <CircularProgress size={24} /> : 'Configurar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MetaConfigModal;
```

---

## 📝 3. PROCESSAR CALLBACK OAuth

### Arquivo: `frontend/src/pages/Connections/index.js`

#### **Adicionar lógica para processar callback:**

```javascript
// Adicionar no useEffect do componente Connections

useEffect(() => {
  // Verificar se veio do callback OAuth Meta
  const urlParams = new URLSearchParams(window.location.search);
  const metaStatus = urlParams.get('meta');
  
  if (metaStatus === 'connected') {
    toast.success('Meta API conectada com sucesso!');
    // Limpar URL
    window.history.replaceState({}, document.title, window.location.pathname);
    // Recarregar conexões
    loadWhatsApps();
  } else if (metaStatus === 'error') {
    const error = urlParams.get('error');
    toast.error(`Erro ao conectar Meta API: ${error || 'Erro desconhecido'}`);
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}, []);
```

---

## 📝 4. EXEMPLO COMPLETO DE INTEGRAÇÃO

### Arquivo: `frontend/src/components/WhatsAppModal/index.js` (trecho completo)

```javascript
// ... imports existentes ...
import { Alert } from "@material-ui/lab";
import { Facebook } from "@material-ui/icons";
import MetaConfigModal from "../MetaConfigModal";

const WhatsAppModal = ({ open, onClose, whatsAppId, onSave }) => {
  // ... código existente ...
  
  const [metaConfigModalOpen, setMetaConfigModalOpen] = useState(false);
  const [metaAccessToken, setMetaAccessToken] = useState(null);

  // ... código existente ...

  const handleConnectMeta = async () => {
    try {
      if (!whatsAppId) {
        toast.error("Salve a conexão primeiro antes de conectar com Meta");
        return;
      }

      const response = await api.post(`/whatsapp/${whatsAppId}/meta/connect`);
      const { oauthUrl } = response.data;
      
      // Abrir em nova janela ou redirecionar
      window.location.href = oauthUrl;
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao iniciar conexão com Meta API");
      console.error(error);
    }
  };

  const handleDisconnectMeta = async () => {
    try {
      await api.post(`/whatsapp/${whatsAppId}/meta/disconnect`);
      toast.success("Meta API desconectada com sucesso");
      
      if (onSave) {
        onSave();
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao desconectar Meta API");
      console.error(error);
    }
  };

  // Processar callback OAuth (se retornou com múltiplas WABAs)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const metaCallback = urlParams.get('meta_callback');
    
    if (metaCallback === 'select' && whatsAppId) {
      // Se o backend retornou que precisa selecionar WABA
      // Isso seria implementado no callback do backend
      // Por enquanto, vamos assumir que o callback já configura automaticamente
    }
  }, []);

  return (
    <>
      {/* ... código existente do modal ... */}
      
      {/* Adicionar campos Meta na aba "general" */}
      {values.provider === "meta" && (
        <Box mt={2} p={2} border={1} borderColor="divider" borderRadius={1}>
          <Typography variant="h6" gutterBottom>
            🔗 Configuração Meta API
          </Typography>
          
          {whatsAppId && whatsapp?.metaAccessToken ? (
            <Box>
              <Alert severity="success" style={{ marginBottom: 8 }}>
                ✅ Conectado à Meta API
              </Alert>
              <Typography variant="body2" color="textSecondary">
                WABA: {whatsapp.metaWabaId || "N/A"}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Número: {whatsapp.metaPhoneNumberId || "N/A"}
              </Typography>
              <Button
                variant="outlined"
                color="error"
                onClick={handleDisconnectMeta}
                style={{ marginTop: 8 }}
                fullWidth
              >
                Desconectar Meta API
              </Button>
            </Box>
          ) : (
            <Box>
              <Button
                variant="contained"
                color="primary"
                onClick={handleConnectMeta}
                fullWidth
                startIcon={<Facebook />}
              >
                Conectar com Meta API
              </Button>
              <Typography variant="caption" color="textSecondary" style={{ marginTop: 8, display: "block" }}>
                Você será redirecionado para autorizar no Facebook
              </Typography>
            </Box>
          )}
        </Box>
      )}

      {/* Modal de seleção de WABA/Número */}
      <MetaConfigModal
        open={metaConfigModalOpen}
        onClose={(success) => {
          setMetaConfigModalOpen(false);
          if (success && onSave) {
            onSave();
          }
        }}
        whatsappId={whatsAppId}
        accessToken={metaAccessToken}
      />
    </>
  );
};
```

---

## ✅ CHECKLIST DE IMPLEMENTAÇÃO FRONTEND

- [ ] Adicionar opção "Meta API" no select de provider
- [ ] Adicionar campos de configuração Meta quando provider = "meta"
- [ ] Criar função `handleConnectMeta()`
- [ ] Criar função `handleDisconnectMeta()`
- [ ] Criar componente `MetaConfigModal` (se necessário para múltiplas WABAs)
- [ ] Processar callback OAuth na página Connections
- [ ] Testar fluxo completo de conexão
- [ ] Testar desconexão
- [ ] Testar com múltiplas WABAs (se aplicável)

---

**Pronto para usar!** 🚀



















