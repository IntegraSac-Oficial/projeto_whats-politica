import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Select,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Stack,
  IconButton,
} from '@mui/material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import CloseIcon from '@mui/icons-material/Close';
import { GrTest } from 'react-icons/gr';
import ReactJson from 'react-json-view';
import { toast } from 'react-toastify';
import api from '../../services/api';
// import { switchVariables } from '../../utils/switchVariables'; // Função não existe
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';
import { BiMoney, BiCreditCard, BiTransferAlt } from 'react-icons/bi';
import { FaBarcode } from 'react-icons/fa';
import { RiUserSettingsFill } from 'react-icons/ri';
import { HiDocumentText } from 'react-icons/hi';

const useStyles = makeStyles(theme => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  textField: {
    marginLeft: theme.spacing(1),
    marginRight: theme.spacing(1),
    flex: 1,
  },
  btnWrapper: {
    position: 'relative',
  },
  buttonProgress: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -12,
    marginLeft: -12,
  },
  jsonEditor: {
    fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
    fontSize: '12px',
  },
  parameterRow: {
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'center',
    marginBottom: theme.spacing(2),
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    padding: theme.spacing(2),
    borderRadius: theme.spacing(1),
  },
  parameterContainer: {
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    padding: theme.spacing(2),
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  categoryIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    marginRight: theme.spacing(1),
  }
}));

type TModalAdd = 'create' | 'edit' | null;
type TAsaasEndpoint = string;

interface IAsaasNodeData {
  apiKey: string;
  environment: 'sandbox' | 'production';
  category: string;
  endpoint: string;
  parameters: Record<string, any>;
  variablesTestValues?: Record<string, string>;
  setters?: Record<string, any>;
}

interface IAsaasNode {
  id: string;
  type: string;
  data: IAsaasNodeData;
}

interface FlowBuilderAddAsaasModalProps {
  open: TModalAdd;
  onClose: () => void;
  onSave: (data: IAsaasNodeData) => void;
  onUpdate: (node: IAsaasNode) => void;
  data?: IAsaasNode;
  variables?: Record<string, string>;
  setVariables?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

// Definição dos endpoints por categoria
const endpointsByCategory: Record<string, TAsaasEndpoint[]> = {
  payments: [
    'createPayment',
    'getPayment',
    'listPayments',
    'updatePayment',
    'deletePayment',
    'restorePayment',
    'getPaymentStatus',
    'getBankSlipBarCode',
    'getPixQRCode',
    'confirmReceiveInCash',
    'undoReceivedInCash',
    'createPaymentWithCreditCard',
    'payWithCreditCard',
    'captureAuthorizedPayment',
    'tokenizeCreditCard',
  ],
  pix: [
    'createPixKey',
    'listPixKeys',
    'getPixKey',
    'deletePixKey',
    'createStaticQrCode',
    'deleteStaticQrCode',
    'payQRCode',
    'decodeQRCode',
    'getTransaction',
    'listTransactions',
    'cancelScheduledTransaction',
    'listRecurrences',
    'getRecurrence',
    'cancelRecurrence',
    'listRecurrenceItems',
    'cancelRecurrenceItem',
  ],
  customers: [
    'createCustomer',
    'listCustomers',
    'getCustomer',
    'updateCustomer',
    'deleteCustomer',
    'restoreCustomer',
  ],
  invoices: [
    'scheduleInvoice',
    'listInvoices',
    'updateInvoice',
    'getInvoice',
    'issueInvoice',
    'cancelInvoice',
  ],
  subscriptions: [
    'createSubscription',
    'listSubscriptions',
    'createSubscriptionWithCreditCard',
    'getSubscription',
    'updateSubscription',
    'deleteSubscription',
    'updateCreditCardWithoutCharge',
    'listSubscriptionPayments',
    'generateSubscriptionBooklet',
    'createInvoiceConfiguration',
    'getInvoiceConfiguration',
    'deleteInvoiceConfiguration',
    'updateInvoiceConfiguration',
    'listSubscriptionInvoices',
  ],
  transfers: [
    'transferToBank',
    'listTransfers',
    'transferToAsaas',
    'getTransfer',
    'cancelTransfer',
  ],
  refunds: [
    'listPaymentRefunds',
    'refundBankSlip',
    'refundCreditCard',
    'refundPix',
  ],
};

// Mapeamento de endpoints para estruturas de dados necessárias
const endpointParametersMap: Record<string, Record<string, any>> = {
  createPayment: {
    customer: { required: true, description: 'ID do cliente', type: 'text' },
    billingType: { required: true, description: 'Tipo de cobrança', type: 'select', options: ['BOLETO', 'CREDIT_CARD', 'PIX', 'UNDEFINED'] },
    value: { required: true, description: 'Valor da cobrança', type: 'number' },
    dueDate: { required: true, description: 'Data de vencimento', type: 'date' },
    description: { required: false, description: 'Descrição da cobrança', type: 'text' },
    externalReference: { required: false, description: 'Referência externa', type: 'text' },
  },
  getPayment: {
    id: { required: true, description: 'ID da cobrança', type: 'text' },
  },
  listPayments: {
    customer: { required: false, description: 'ID do cliente (filtro)', type: 'text' },
    billingType: { required: false, description: 'Tipo de cobrança (filtro)', type: 'select', options: ['BOLETO', 'CREDIT_CARD', 'PIX', 'UNDEFINED'] },
    status: { required: false, description: 'Status da cobrança (filtro)', type: 'select', options: ['PENDING', 'RECEIVED', 'CONFIRMED', 'OVERDUE', 'REFUNDED', 'RECEIVED_IN_CASH', 'CANCELED'] },
    offset: { required: false, description: 'Offset para paginação', type: 'number' },
    limit: { required: false, description: 'Limite de resultados', type: 'number' },
  },
  createCustomer: {
    name: { required: true, description: 'Nome do cliente', type: 'text' },
    cpfCnpj: { required: true, description: 'CPF ou CNPJ', type: 'text' },
    email: { required: false, description: 'Email do cliente', type: 'email' },
    phone: { required: false, description: 'Telefone', type: 'text' },
    mobilePhone: { required: false, description: 'Celular', type: 'text' },
  },
  getCustomer: {
    id: { required: true, description: 'ID do cliente', type: 'text' },
  },
  listCustomers: {
    name: { required: false, description: 'Nome do cliente (filtro)', type: 'text' },
    email: { required: false, description: 'Email do cliente (filtro)', type: 'email' },
    cpfCnpj: { required: false, description: 'CPF/CNPJ (filtro)', type: 'text' },
    offset: { required: false, description: 'Offset para paginação', type: 'number' },
    limit: { required: false, description: 'Limite de resultados', type: 'number' },
  },
};

export default function FlowBuilderAddAsaasModal({
  open,
  onClose,
  onSave,
  onUpdate,
  data,
  variables = {},
  setVariables,
}: FlowBuilderAddAsaasModalProps) {
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);
  const [activeModal, setActiveModal] = useState(false);

  // Estados principais
  const [apiKey, setApiKey] = useState('');
  const [environment, setEnvironment] = useState('sandbox');
  const [category, setCategory] = useState('payments');
  const [endpoint, setEndpoint] = useState('createPayment');
  const [parameters, setParameters] = useState({});

  // Estados para testes
  const [testResult, setTestResult] = useState({});
  const [variablesTestValues, setVariablesTestValues] = useState({});

  // Estados para definir variáveis de retorno
  const [setters, setSetters] = useState({});

  // Estado para o clipboard
  const [clipboard, setClipboard] = useState(false);

  // Inicializar o modal com dados caso seja edição
  useEffect(() => {
    if (open === 'edit' && data) {
      setApiKey(data.data?.apiKey || '');
      setEnvironment(data.data?.environment || 'sandbox');
      setCategory(data.data?.category || '');
      setEndpoint(data.data?.endpoint || '');
      setParameters(data.data.parameters || {});
      setActiveModal(true);
      setVariablesTestValues(data.data.variablesTestValues || {});
      setSetters(data.data.setters || {});
    } else if (open === 'create') {
      setActiveModal(true);
      // Valores padrão para criação
      setApiKey('');
      setEnvironment('sandbox');
      setCategory('payments');
      setEndpoint('createPayment');
      setParameters({});
      setVariablesTestValues({});
      setSetters({});
    }
    
    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  // Atualizar endpoints disponíveis quando a categoria muda
  useEffect(() => {
    if (endpointsByCategory[category] && endpointsByCategory[category].length > 0) {
      setEndpoint(endpointsByCategory[category][0]);
    }
  }, [category]);

  // Limpar e redefinir os parâmetros quando o endpoint muda
  useEffect(() => {
    const defaultParams: Record<string, any> = {};
    const endpointParams = endpointParametersMap[endpoint] || {};
    
    Object.entries(endpointParams).forEach(([key, config]) => {
      // Inicializar com valores vazios
      defaultParams[key] = '';
    });
    
    setParameters(defaultParams);
  }, [endpoint]);

  const handleClose = () => {
    onClose();
    setActiveModal(false);
    setApiKey('');
    setEnvironment('sandbox');
    setCategory('payments');
    setEndpoint('createPayment');
    setParameters({});
    setVariablesTestValues({});
    setSetters({});
  };

  const handleSave = () => {
    if (!apiKey) {
      toast.error('Por favor, insira uma API key');
      return;
    }

    // Validar campos obrigatórios
    const endpointParams = endpointParametersMap[endpoint] || {};
    const missingRequiredParams = Object.entries(endpointParams)
      .filter(([_, config]) => config.required && !parameters[_])
      .map(([key]) => key);

    if (missingRequiredParams.length > 0) {
      toast.error(`Campos obrigatórios ausentes: ${missingRequiredParams.join(', ')}`);
      return;
    }

    const formData: IAsaasNodeData = {
      apiKey,
      environment,
      category,
      endpoint,
      parameters,
      variablesTestValues,
      setters,
    };

    if (open === 'edit' && data) {
      onUpdate({
        ...data,
        data: formData,
      });
    } else if (open === 'create') {
      onSave(formData);
    }
    handleClose();
  };

  const handleParameterChange = (key: string, value: any) => {
    setParameters({
      ...parameters,
      [key]: value,
    });
  };

  const handleSaveVariablesTestValues = (vars: Record<string, string>) => {
    if (!data) {
      toast.error('Salve o node antes de criar variáveis de teste!');
      return;
    }

    onUpdate({
      ...data,
      data: {
        ...data.data,
        variablesTestValues: vars,
      },
    });
  };

  const handleSelect = (select: any) => {
    const path = select.namespace.reduce((acc: string, curr: string) => {
      if (isNaN(Number(curr))) {
        return acc + '.' + curr;
      }
      return acc + '[' + curr + ']';
    }, '');

    let fullPath = '{{asaas}}';

    if (path) {
      fullPath += path;
    }

    fullPath += '.' + select.name;

    // Salvar para o clipboard
    navigator.clipboard
      .writeText(fullPath)
      .then(() => {
        toast.success('Caminho copiado para o clipboard!');
        setClipboard(true);
      })
      .catch(err => {
        console.error(err);
        toast.error('Erro ao copiar para o clipboard!');
      });
  };

  const handleTest = async () => {
    try {
      const testData = {
        apiKey,
        environment,
        endpoint,
        parameters: Object.fromEntries(
          Object.entries(parameters).map(([key, value]) => [
            key,
            String(value), // Substituindo switchVariables por conversão simples
          ])
        ),
      };
      
      const response = await api.post('/flowbuilder/test/asaas', testData);
      
      if (response.data.success) {
        toast.success('Requisição Asaas realizada com sucesso!');
        setTestResult(response.data);
      } else {
        toast.error(`Erro na requisição Asaas: ${response.data.error}`);
        setTestResult(response.data);
      }
    } catch (error) {
      console.error('Erro ao testar Asaas:', error);
      toast.error('Erro ao realizar teste na API Asaas');
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'payments':
        return <BiMoney size={20} color="#16a34a" />;
      case 'pix':
        return <BiCreditCard size={20} color="#3b82f6" />;
      case 'customers':
        return <RiUserSettingsFill size={20} color="#8b5cf6" />;
      case 'invoices':
        return <HiDocumentText size={20} color="#f59e0b" />;
      case 'subscriptions':
        return <FaBarcode size={20} color="#ef4444" />;
      case 'transfers':
        return <BiTransferAlt size={20} color="#06b6d4" />;
      default:
        return <BiMoney size={20} color="#16a34a" />;
    }
  };

  // Função para renderizar os campos de parâmetro baseados no endpoint
  const renderParameterFields = () => {
    const endpointParams = endpointParametersMap[endpoint] || {};
    
    return Object.entries(endpointParams).map(([key, config]) => {
      const value = parameters[key] || '';
      
      if (config.type === 'select') {
        return (
          <FormControl key={key} fullWidth margin="normal" variant="outlined">
            <InputLabel>{config.description}</InputLabel>
            <Select
              value={value}
              onChange={(e) => handleParameterChange(key, e.target.value)}
              label={config.description}
            >
              {config.options?.map((option: string) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );
      } else if (config.type === 'date') {
        return (
          <TextField
            key={key}
            label={config.description}
            type="date"
            value={value}
            onChange={(e) => handleParameterChange(key, e.target.value)}
            required={config.required}
            fullWidth
            margin="normal"
            variant="outlined"
            InputLabelProps={{
              shrink: true,
            }}
          />
        );
      } else {
        return (
          <VariableInput
            key={key}
            label={config.description}
            value={value}
            onChange={(str) => handleParameterChange(key, str)}
            required={config.required}
            fullWidth
            margin="normal"
            variant="outlined"
          />
        );
      }
    });
  };

  // Função para formatar o nome do endpoint para exibição
  const getEndpointDisplayName = (ep: string) => {
    const translations: Record<string, string> = {
      'createPayment': 'Criar Cobrança',
      'getPayment': 'Obter Cobrança',
      'listPayments': 'Listar Cobranças',
      'updatePayment': 'Atualizar Cobrança',
      'deletePayment': 'Excluir Cobrança',
      'restorePayment': 'Restaurar Cobrança',
      'getPaymentStatus': 'Obter Status da Cobrança',
      'getBankSlipBarCode': 'Obter Código de Barras',
      'getPixQRCode': 'Obter QR Code PIX',
      'confirmReceiveInCash': 'Confirmar Recebimento em Dinheiro',
      'undoReceivedInCash': 'Desfazer Recebimento em Dinheiro',
      'createPixKey': 'Criar Chave PIX',
      'listPixKeys': 'Listar Chaves PIX',
      'getPixKey': 'Obter Chave PIX',
      'deletePixKey': 'Excluir Chave PIX',
      'createStaticQrCode': 'Criar QR Code Estático',
      'deleteStaticQrCode': 'Excluir QR Code Estático',
      'createCustomer': 'Criar Cliente',
      'listCustomers': 'Listar Clientes',
      'getCustomer': 'Obter Cliente',
      'updateCustomer': 'Atualizar Cliente',
      'deleteCustomer': 'Excluir Cliente',
      'restoreCustomer': 'Restaurar Cliente',
    };

    if (translations[ep]) {
      return translations[ep];
    }
    
    return ep
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase());
  };

  const darkMode = theme.palette.type === 'dark';

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
        },
      }}
    >
      <DialogTitle
        style={{
          backgroundColor: darkMode ? '#2c2c2c' : '#f5f5f5',
          borderBottom: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
          padding: '16px 24px',
          margin: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {open === 'create' ? 'Adicionar Integração Asaas' : 'Editar Integração Asaas'}
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.5)',
              padding: '8px'
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      </DialogTitle>

      <DialogContent style={{ padding: '24px' }}>
        <Stack spacing={3}>
          {/* Configurações da API */}
          <div className={classes.sectionHeader}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              Configuração da API
            </Typography>
          </div>

          {/* API Key */}
          <VariableInput
            label="API Key"
            value={apiKey}
            onChange={(str) => setApiKey(str)}
            fullWidth
            required
            type="password"
            variant="outlined"
          />
          
          {/* Ambiente */}
          <FormControl fullWidth variant="outlined">
            <InputLabel>Ambiente</InputLabel>
            <Select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              label="Ambiente"
            >
              <MenuItem value="sandbox">Sandbox</MenuItem>
              <MenuItem value="production">Produção</MenuItem>
            </Select>
          </FormControl>

          {/* Categorias e Endpoints */}
          <div className={classes.sectionHeader}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              Funcionalidade
            </Typography>
          </div>

          {/* Categoria */}
          <FormControl fullWidth variant="outlined">
            <InputLabel>Categoria</InputLabel>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              label="Categoria"
            >
              <MenuItem value="payments">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('payments')}
                  Cobranças
                </div>
              </MenuItem>
              <MenuItem value="pix">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('pix')}
                  PIX
                </div>
              </MenuItem>
              <MenuItem value="customers">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('customers')}
                  Clientes
                </div>
              </MenuItem>
              <MenuItem value="invoices">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('invoices')}
                  Notas Fiscais
                </div>
              </MenuItem>
              <MenuItem value="subscriptions">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('subscriptions')}
                  Assinaturas
                </div>
              </MenuItem>
              <MenuItem value="transfers">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('transfers')}
                  Transferências
                </div>
              </MenuItem>
              <MenuItem value="refunds">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {getCategoryIcon('refunds')}
                  Estornos
                </div>
              </MenuItem>
            </Select>
          </FormControl>

          {/* Endpoint */}
          <FormControl fullWidth variant="outlined">
            <InputLabel>Endpoint</InputLabel>
            <Select
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              label="Endpoint"
            >
              {endpointsByCategory[category]?.map((ep) => (
                <MenuItem key={ep} value={ep}>
                  {getEndpointDisplayName(ep)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <div className={classes.sectionHeader}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              Parâmetros
            </Typography>
          </div>

          {renderParameterFields()}
          
          {Object.keys(endpointParametersMap[endpoint] || {}).length === 0 && (
            <Typography variant="body2" color="textSecondary">
              Este endpoint não requer parâmetros adicionais.
            </Typography>
          )}

          <Button
            onClick={handleTest}
            variant="outlined"
            startIcon={<GrTest />}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '12px 24px',
            }}
          >
            Testar Requisição Asaas
          </Button>

          {Object.keys(testResult).length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <Typography variant="h6" style={{ marginBottom: '8px' }}>
                Resultado do Teste:
              </Typography>
              <ReactJson
                src={testResult}
                theme={darkMode ? "monokai" : "rjv-default"}
                displayDataTypes={false}
                displayObjectSize={false}
                enableClipboard={false}
                collapsed={false}
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : '#e0e0e0'}`,
                  boxShadow: darkMode ? '0 0 10px 0 rgba(0, 0, 0, 0.5)' : '0 0 10px 0 rgba(0, 0, 0, 0.1)',
                }}
              />
            </div>
          )}

          {/* Seção de Variáveis de Retorno */}
          {Object.keys(testResult).length > 0 && (
            <FlowBuilderJSONReturnVariableSetter
              jsonData={testResult}
              onSelect={handleSelect}
              setters={setters}
              setSetters={setSetters}
            />
          )}
        </Stack>
      </DialogContent>

      <DialogActions style={{ padding: '16px 24px' }}>
        <Button onClick={handleClose} color="secondary" variant="outlined">
          Cancelar
        </Button>
        <Button onClick={handleSave} color="primary" variant="contained">
          {open === 'create' ? 'Salvar' : 'Editar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}