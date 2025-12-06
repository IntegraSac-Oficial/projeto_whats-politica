import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  IconButton,
  Toolbar,
  AppBar,
  Button,
  Tooltip,
  Divider
} from '@material-ui/core';
import {
  Save,
  PlayArrow,
  Stop,
  ZoomIn,
  ZoomOut,
  CenterFocusStrong,
  Add,
  Settings,
  GetApp,
  Publish,
  Help,
  Close
} from '@material-ui/icons';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { useParams, useHistory } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { debounce } from 'lodash';

// React Flow imports
import ReactFlow, {
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  MiniMap,
  Background,
  useReactFlow,
  Panel
} from 'reactflow';
import 'reactflow/dist/style.css';

// Local imports
import { TNodeTypes, TModalAdd, NodeColors } from './types';
import { actions } from './actions';

// Node components
import StartNode from './nodes/startNode';
import EndNode from './nodes/endNode';
import MenuNode from './nodes/menuNode';
import DynamicMenuNode from './nodes/dynamicMenuNode';
import SingleBlockNode from './nodes/singleBlockNode';

// Fase 2 - Nodes funcionais
import HttpNode from './nodes/httpNode';
import IfNode from './nodes/ifNode';
import InputNode from './nodes/inputNode';
import LaneNode from './nodes/laneNode';
import SetVariableNode from './nodes/setVariableNode';
import TagNode from './nodes/tagNode';
import IntervalNode from './nodes/intervalNode';
import MessageBufferNode from './nodes/messageBufferNode';
import RandomizerNode from './nodes/randomizerNode';

// Fase 3 - Nodes avanÃ§ados
import SqlNode from './nodes/sqlNode';
import TicketNode from './nodes/ticketNode';
import CallFlowNode from './nodes/callFlowNode';
import ScheduleNode from './nodes/scheduleNode';
import AgendamentoNode from './nodes/agendamentoNode';
import CarteiraNode from './nodes/carteiraNode';
import IAAgentNode from './nodes/iaAgentNode';
import ClassifierNode from './nodes/classifierNode';
import withNodeHeader from '../../components/FlowBuilderNodeHeader/withNodeHeader';

// Components (will be created)
import FlowBuilderNodeModals from '../../components/FlowBuilderNodeModals';
import FlowBuilderNodesAddPanel from '../../components/FlowBuilderNodesAddPanel';
import FlowBuilderVariablesButton from '../../components/FlowBuilderVariablesButton';
import FlowBuildImportFlowModal from '../../components/FlowBuildImportFlowModal';
import FlowBuilderTestModal from '../../components/FlowBuilderTestModal';
import CustomAnimatedEdge, { customEdgeTypes } from '../../components/CustomAnimatedEdge';

// Hooks

// Função para escapar caracteres especiais de regex
const escapeRegex = (str) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Função para corrigir encoding corrompido
const fixEncoding = (text) => {
  if (!text || typeof text !== 'string') return text;
  
  // Mapeamento de caracteres corrompidos comuns para caracteres corretos
  const encodingMap = {
    'CÃ³pia': 'Cópia',
    'InformaÃ§Ãµes': 'Informações',
    'ConexÃµes': 'Conexões',
    'NÃ³s': 'Nós',
    'OpÃ§Ã£o': 'Opção',
    'OpÃ§Ãµes': 'Opções',
    'NavegaÃ§Ã£o': 'Navegação',
    'SeleÃ§Ã£o': 'Seleção',
    'EdiÃ§Ã£o': 'Edição',
    'VisualizaÃ§Ã£o': 'Visualização',
    'InÃ­cio': 'Início',
    'NÃ£o': 'Não',
    'possÃ­vel': 'possível',
    'nÃ³': 'nó',
    'nÃ³s': 'nós',
    'conexÃµes': 'conexões',
    'saÃ­da': 'saída',
    'disponÃ­vel': 'disponível',
    'disponÃ­veis': 'disponíveis',
    'invÃ¡lido': 'inválido',
    'invÃ¡lida': 'inválida',
    'opÃ§Ã£o': 'opção',
    'opÃ§Ãµes': 'opções',
    'nÃ£o': 'não',
    'JÃ¡': 'Já',
    'â€¢': '•',
  };
  
  let fixed = text;
  
  // Substituir caracteres corrompidos (escapando caracteres especiais de regex)
  Object.keys(encodingMap).forEach(corrupted => {
    const correct = encodingMap[corrupted];
    const escaped = escapeRegex(corrupted);
    fixed = fixed.replace(new RegExp(escaped, 'g'), correct);
  });
  
  return fixed;
};

// Função para corrigir encoding em nodes
const fixNodeEncoding = (node) => {
  if (!node) return node;
  
  const fixedNode = { ...node };
  
  // Corrigir label
  if (fixedNode.data?.label) {
    fixedNode.data = {
      ...fixedNode.data,
      label: fixEncoding(fixedNode.data.label)
    };
  }
  
  return fixedNode;
};

const useStyles = makeStyles((theme) => ({
  root: {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: theme.palette.type === 'dark' ? '#121212' : '#f5f5f5'
  },
  appBar: {
    zIndex: theme.zIndex.drawer + 1,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#1976d2',
    borderBottom: theme.palette.type === 'dark' 
      ? '1px solid rgba(255, 255, 255, 0.1)' 
      : 'none',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(0, 2)
  },
  title: {
    flexGrow: 1,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'white',
    fontWeight: 'bold'
  },
  flowContainer: {
    flex: 1,
    position: 'relative'
  },
  reactFlow: {
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#fafafa'
  },
  sidebar: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 1000,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.95)' 
      : 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    boxShadow: theme.palette.type === 'dark' 
      ? '0 8px 32px rgba(0, 0, 0, 0.4)' 
      : theme.shadows[3],
    padding: theme.spacing(1),
    maxWidth: 250,
    maxHeight: 'calc(100vh - 120px)',
    overflowY: 'auto',
    border: theme.palette.type === 'dark' 
      ? '1px solid rgba(255, 255, 255, 0.1)' 
      : '1px solid rgba(0, 0, 0, 0.08)',
    backdropFilter: 'blur(10px)',
  },
  sidebarTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: theme.spacing(1),
    color: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.9)' 
      : theme.palette.primary.main
  },
  nodeItem: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1),
    margin: theme.spacing(0.5, 0),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.05)' 
      : '#f8f9fa',
    borderRadius: 8,
    cursor: 'grab',
    border: theme.palette.type === 'dark' 
      ? '1px solid rgba(255, 255, 255, 0.1)' 
      : '1px solid #e0e0e0',
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(33, 150, 243, 0.15)' 
        : '#e3f2fd',
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(33, 150, 243, 0.4)' 
        : '#2196f3',
      transform: 'translateY(-1px)',
      boxShadow: theme.shadows[2]
    },
    '&:active': {
      cursor: 'grabbing'
    }
  },
  nodeIcon: {
    marginRight: theme.spacing(1),
    color: theme.palette.type === 'dark' 
      ? '#90caf9' 
      : theme.palette.primary.main,
    fontSize: 18
  },
  nodeName: {
    fontSize: 12,
    fontWeight: 500,
    color: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.9)' 
      : 'inherit'
  },
  actionButtons: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'center'
  },
  saveButton: {
    backgroundColor: '#4caf50',
    color: 'white',
    '&:hover': {
      backgroundColor: '#45a049'
    }
  },
  runButton: {
    backgroundColor: '#ff9800',
    color: 'white',
    '&:hover': {
      backgroundColor: '#f57c00'
    }
  }
}));

// Tipos de nodes disponÃ­veis
const nodeTypes = {
  // Todos os nodes envolvidos recebem o wrapper com NodeHeader
  start: withNodeHeader(StartNode),
  end: withNodeHeader(EndNode),
  menu: withNodeHeader(MenuNode),
  dynamicMenu: withNodeHeader(DynamicMenuNode),
  singleBlock: withNodeHeader(SingleBlockNode),
  
  // Fase 2 - Nodes funcionais
  http: withNodeHeader(HttpNode),
  if: withNodeHeader(IfNode),
  input: withNodeHeader(InputNode),
  lane: withNodeHeader(LaneNode),
  setVariable: withNodeHeader(SetVariableNode),
  tag: withNodeHeader(TagNode),
  interval: withNodeHeader(IntervalNode),
  messageBuffer: withNodeHeader(MessageBufferNode),
  randomizer: withNodeHeader(RandomizerNode),
  
  // Fase 3 - Nodes avanÃ§ados
  sql: withNodeHeader(SqlNode),
  ticket: withNodeHeader(TicketNode),
  callFlow: withNodeHeader(CallFlowNode),
  schedule: withNodeHeader(ScheduleNode),
  agendamento: withNodeHeader(AgendamentoNode),
  carteira: withNodeHeader(CarteiraNode),
  iaAgent: withNodeHeader(IAAgentNode),
  classifier: withNodeHeader(ClassifierNode)
};

// Tipos de edges customizados
const edgeTypes = {
  ...customEdgeTypes
};

// Helpers para injetar handlers globais nos nodes
const addGlobalHandlers = (node, { setNodes, setEdges, debouncedAutoSave, edges, toast }) => ({
  ...node,
  data: {
    ...node.data,
    onUpdateLabel: (nodeId, newLabel) => {
      setNodes((nds) => {
        const updated = nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, label: newLabel } } : n);
        setTimeout(() => { debouncedAutoSave(updated, edges); }, 500);
        return updated;
      });
    },
    onDelete: (nodeId) => {
      setNodes((nds) => {
        const nodeToDelete = nds.find(n => n.id === nodeId);
        if (!nodeToDelete) return nds;
        if (nodeToDelete.type === 'start') {
          toast.warning('Não é possível deletar o nó de início');
          return nds;
        }
        const newNodes = nds.filter(n => n.id !== nodeId);
        const newEdges = edges.filter(e => e.source !== nodeId && e.target !== nodeId);
        setEdges(newEdges);
        setTimeout(() => { debouncedAutoSave(newNodes, newEdges); }, 500);
        return newNodes;
      });
    },
    onDuplicate: (nodeId) => {
      setNodes((nds) => {
        const original = nds.find(n => n.id === nodeId);
        if (!original) return nds;
        if (original.type === 'start') {
          toast.warning('Apenas um nó de início é permitido');
          return nds;
        }
        if (original.type === 'end') {
          toast.warning('Apenas um nó de fim é permitido');
          return nds;
        }
        const newNode = {
          ...original,
          id: `${original.type}-${Date.now()}`,
          position: { x: original.position.x + 50, y: original.position.y + 50 },
          selected: false
        };
        const newNodes = [...nds, newNode];
        setTimeout(() => { debouncedAutoSave(newNodes, edges); }, 500);
        return newNodes;
      });
    }
  }
});

// ConfiguraÃ§Ã£o inicial de nodes
const initialNodes = [
  {
    id: '1',
    type: 'start',
    position: { x: 250, y: 50 },
    data: { 
      label: 'Início do Fluxo',
      config: {}
    }
  }
];

// ConfiguraÃ§Ã£o inicial de edges
const initialEdges = [];

// Componente principal do FlowBuilder
const FlowBuilderConfigContent = () => {
  const classes = useStyles();
  const theme = useTheme();
  const darkMode = theme.palette.type === 'dark';
  const { flowId } = useParams();
  const history = useHistory();
  const reactFlowWrapper = useRef(null);
  const { project } = useReactFlow();

  // FunÃ§Ãµes auxiliares (nÃ£o dependem de estados)
  const getDefaultConfig = (type) => {
    switch (type) {
      case 'start':
        return { message: 'Bem-vindo ao nosso atendimento!' };
      case 'end':
        return { message: 'Obrigado pelo contato!' };
      case 'menu':
        return { 
          message: 'Escolha uma opção:',
          options: [
            { id: 1, text: 'Opção 1', value: 'opcao1' },
            { id: 2, text: 'Opção 2', value: 'opcao2' }
          ]
        };
      case 'dynamicMenu':
        return {
          message: 'Escolha uma opção:',
          sourceVariable: '',
          displayTemplate: '{{item.name}}',
          valueTemplate: '{{item.id}}',
          identifierType: 'numbers',
          customErrorMessage: '',
          showOptionsOnError: false,
          filterCondition: '',
          sortBy: '',
          sortOrder: 'asc',
          maxOptions: 10,
          emptyMessage: 'Nenhuma opção disponível.'
        };
      case 'singleBlock':
        return { message: 'Digite sua mensagem aqui...' };
      default:
        return {};
    }
  };

  const getNodeLabel = (type) => {
    const action = actions.find(action => action.type === type);
    return action ? action.name : type;
  };

  // Estados do React Flow
  const [nodes, setNodes, onNodesChangeOriginal] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChangeOriginal] = useEdgesState(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  // Estados do FlowBuilder
  const [selectedNodes, setSelectedNodes] = useState([]);
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);
  const [flowName, setFlowName] = useState('Novo Fluxo');
  const [isSaving, setIsSaving] = useState(false);
  const [viewportRestored, setViewportRestored] = useState(false);

  // Estados dos modais
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedNodeType, setSelectedNodeType] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Estados para funcionalidades de cÃ³pia/cola
  const [copiedNodes, setCopiedNodes] = useState([]);
  const [showHelpPanel, setShowHelpPanel] = useState(false);

  // Estado para feedback visual do drag
  const [isDragOver, setIsDragOver] = useState(false);

  // Estado para gerenciamento de variÃ¡veis
  const [variables, setVariables] = useState({});

  // Estado para lista de fluxos (para importação)
  const [availableFlows, setAvailableFlows] = useState([]);

  // Estado para modal de teste
  const [testModalOpen, setTestModalOpen] = useState(false);

  // FunÃ§Ã£o para carregar fluxo
  const handleLoad = useCallback(async () => {
    try {
      console.log('handleLoad called with flowId:', flowId);
      
      // Primeiro, tentar carregar do backend
      try {
        const response = await api.get(`/flowbuilder/flow/${flowId}`);
        const backendData = response.data;
        
        console.log('Backend data loaded:', backendData);
        
        if (backendData && backendData.flow) {
          const flowData = backendData.flow;
          
          // Converter connections para edges (formato do React Flow)
          const edges = (flowData.connections || []).map(conn => ({
            id: conn.id,
            source: conn.source,
            target: conn.target,
            sourceHandle: conn.sourceHandle,
            targetHandle: conn.targetHandle,
            type: 'custom',
            animated: true,
            data: {
              onDelete: handleDeleteEdge
            }
          }));
          
          console.log('Loading nodes from backend:', flowData.nodes);
          console.log('Loading edges from backend:', edges);
          console.log('Loading variables from backend:', backendData.variables);
          
          // Corrigir encoding dos nodes antes de exibir
          // Se nodes está vazio ou não existe, usar initialNodes (com node "Inicio")
          const nodesToUse = (flowData.nodes && Array.isArray(flowData.nodes) && flowData.nodes.length > 0) 
            ? flowData.nodes 
            : initialNodes;
          const fixedNodes = nodesToUse.map(n => fixNodeEncoding(n));
          setNodes(fixedNodes.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast })));
          setEdges(edges);
          setFlowName(backendData.name || 'Novo Fluxo');
          setVariables(backendData.variables || {});
          
          // Verificar se há viewport salvo no localStorage para este fluxo
          const savedFlows = JSON.parse(localStorage.getItem('flowbuilder_flows') || '{}');
          const localFlowData = savedFlows[flowId];
          
          // Se houver viewport salvo no localStorage, marcar para restaurar
          if (localFlowData && localFlowData.viewport) {
            // Viewport será restaurado no useEffect após reactFlowInstance estar pronto
            setViewportRestored(false);
          } else {
            // Se não houver viewport salvo, marcar para centralizar no "Inicio"
            setViewportRestored(false);
          }
          
          toast.success('Fluxo carregado do servidor!');
          return;
        }
      } catch (apiError) {
        console.log('Failed to load from backend, trying localStorage:', apiError);
      }
      
      // Se falhar no backend, carregar do localStorage como fallback
      const savedFlows = JSON.parse(localStorage.getItem('flowbuilder_flows') || '{}');
      const flowData = savedFlows[flowId];

      console.log('Loading flow with ID:', flowId);
      console.log('Saved flows in localStorage:', savedFlows);
      console.log('Flow data found:', flowData);

      if (flowData && flowData.nodes && flowData.nodes.length > 0) {
        console.log('Loading nodes from localStorage:', flowData.nodes);
        // Corrigir encoding dos nodes antes de exibir
        const fixedNodes = flowData.nodes.map(n => fixNodeEncoding(n));
        setNodes(fixedNodes.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast })));
        setEdges(flowData.edges || []);
        setFlowName(flowData.name || 'Novo Fluxo');
        setVariables(flowData.variables || {});
        
        // Viewport será restaurado no useEffect após reactFlowInstance estar pronto
        if (flowData.viewport) {
          setViewportRestored(false); // Marcar para restaurar viewport
        } else {
          setViewportRestored(false); // Marcar para centralizar no "Inicio"
        }
        
        toast.success('Fluxo carregado do cache local!');
      } else {
        console.log('No flow data found, creating new flow');
        // Se nÃ£o existe, criar fluxo novo com nÃ³ inicial
        setNodes(initialNodes.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast })));
        setEdges(initialEdges);
        setFlowName(`Fluxo ${flowId}`);
        // Marcar para centralizar no "Inicio" quando o ReactFlow estiver pronto
        setViewportRestored(false);
      }
      
    } catch (error) {
      console.error('Erro ao carregar fluxo:', error);
      toast.error('Erro ao carregar fluxo');
    }
  }, [flowId, reactFlowInstance, setNodes, setEdges]);

  // FunÃ§Ã£o para salvar fluxo automaticamente
  const autoSave = useCallback(async (currentNodes = nodes, currentEdges = edges) => {
    console.log('autoSave called with:', { currentNodes, currentEdges, flowId });
    
    if (!flowId || currentNodes.length === 0) {
      console.log('autoSave skipped - no flowId or empty nodes');
      return;
    }
    
    try {
      // Converter edges para connections (formato esperado pelo backend)
      const connections = currentEdges.map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle
      }));

      const flowData = {
        flowBuilderId: parseInt(flowId),
        nodes: currentNodes,
        connections,
        variables: variables || {}
      };

      console.log('Auto-saving flow data to API:', flowData);

      // Chamar API para salvar o flow
      const response = await api.post('/flowbuilder/flow', flowData);
      
      console.log('Flow auto-saved successfully:', response.data);
      
      // TambÃ©m salvar no localStorage como backup
      const localStorageData = {
        nodes: currentNodes,
        edges: currentEdges,
        name: flowName,
        viewport: reactFlowInstance?.getViewport(),
        variables: variables || {}
      };
      
      const savedFlows = JSON.parse(localStorage.getItem('flowbuilder_flows') || '{}');
      savedFlows[flowId] = localStorageData;
      localStorage.setItem('flowbuilder_flows', JSON.stringify(savedFlows));
      
      console.log('Data also saved to localStorage:', localStorageData);
      
      toast.success('Fluxo salvo automaticamente!', { autoClose: 2000 });
    } catch (error) {
      console.error('Erro ao salvar fluxo automaticamente:', error);
      toast.error('Erro ao salvar fluxo automaticamente');
    }
  }, [flowId, nodes, edges, variables, flowName, reactFlowInstance]);

  // Debounce para salvamento automÃ¡tico (evita salvar a cada mudanÃ§a mÃ­nima)
  const debouncedAutoSave = useCallback(
    debounce((currentNodes, currentEdges) => {
      autoSave(currentNodes, currentEdges);
    }, 3000), // Salva 3 segundos apÃ³s a Ãºltima mudanÃ§a para dar tempo de processar
    [autoSave]
  );

  // Salvar automaticamente quando variÃ¡veis mudarem (ex.: criar/editar/excluir)
  useEffect(() => {
    // Evita salvar se nÃ£o houver fluxo carregado
    if (!flowId) return;
    // Usa o mesmo debounce para nÃ£o salvar em excesso
    debouncedAutoSave(nodes, edges);
  }, [variables, flowId, nodes, edges, debouncedAutoSave]);

  // Handlers customizados com salvamento automÃ¡tico
  const onNodesChange = useCallback((changes) => {
    onNodesChangeOriginal(changes);
    // Salvar automaticamente apÃ³s mudanÃ§as nos nodes
    setTimeout(() => {
      debouncedAutoSave(nodes, edges);
    }, 500); // Aumentar timeout para dar tempo de processar
  }, [onNodesChangeOriginal, nodes, edges, debouncedAutoSave]);

  const onEdgesChange = useCallback((changes) => {
    onEdgesChangeOriginal(changes);
    // Salvar automaticamente apÃ³s mudanÃ§as nas conexÃµes
    setTimeout(() => {
      debouncedAutoSave(nodes, edges);
    }, 500); // Aumentar timeout para dar tempo de processar
  }, [onEdgesChangeOriginal, nodes, edges, debouncedAutoSave]);

  // FunÃ§Ã£o para salvar fluxo manual
  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Validar se o fluxo tem pelo menos um nÃ³ start
      const hasStart = nodes.some(node => node.type === 'start');
      if (!hasStart) {
        toast.warning('O fluxo deve ter pelo menos um nó de início');
        setIsSaving(false);
        return;
      }

      await autoSave();
      toast.success('Fluxo salvo manualmente!');
    } catch (error) {
      console.error('Erro ao salvar fluxo:', error);
      toast.error('Erro ao salvar fluxo');
    } finally {
      setIsSaving(false);
    }
  };

  // FunÃ§Ã£o para centralizar no node "Inicio"
  const centerOnStartNode = useCallback(() => {
    if (!reactFlowInstance || !nodes || nodes.length === 0) return;
    
    // Encontrar o node "Inicio" (type: 'start')
    const startNode = nodes.find(node => node.type === 'start');
    
    if (startNode) {
      // Centralizar no node "Inicio"
      const x = startNode.position.x + (startNode.width || 200) / 2;
      const y = startNode.position.y + (startNode.height || 100) / 2;
      
      reactFlowInstance.setCenter(x, y, { zoom: 1, duration: 400 });
      console.log('Centered on start node:', { x, y, nodeId: startNode.id });
    } else {
      // Se não encontrar node "Inicio", fazer fitView de todos os nodes
      reactFlowInstance.fitView({ padding: 0.1, duration: 400 });
      console.log('No start node found, fitting all nodes');
    }
  }, [reactFlowInstance, nodes]);

  // Resetar viewportRestored quando flowId mudar
  useEffect(() => {
    setViewportRestored(false);
  }, [flowId]);

  // Carregar fluxo quando o componente for montado ou flowId mudar
  useEffect(() => {
    if (flowId && reactFlowInstance) {
      handleLoad();
    }
  }, [flowId, reactFlowInstance, handleLoad]);

  // Restaurar viewport ou centralizar no node "Inicio" após carregar nodes
  useEffect(() => {
    if (!reactFlowInstance || !nodes || nodes.length === 0 || viewportRestored) return;
    
    // Pequeno delay para garantir que o ReactFlow renderizou os nodes
    const timer = setTimeout(() => {
      // Verificar se há viewport salvo no localStorage
      const savedFlows = JSON.parse(localStorage.getItem('flowbuilder_flows') || '{}');
      const flowData = savedFlows[flowId];
      
      if (flowData && flowData.viewport) {
        // Restaurar viewport salvo
        reactFlowInstance.setViewport(flowData.viewport, { duration: 400 });
        console.log('Viewport restored from localStorage:', flowData.viewport);
        setViewportRestored(true);
      } else {
        // Se não houver viewport salvo, centralizar no node "Inicio"
        centerOnStartNode();
        setViewportRestored(true);
      }
    }, 100);
    
    return () => clearTimeout(timer);
  }, [reactFlowInstance, nodes, flowId, viewportRestored, centerOnStartNode]);

  // Buscar lista de fluxos quando o modal de importação for aberto
  useEffect(() => {
    if (importModalOpen) {
      const fetchFlows = async () => {
        try {
          const { data } = await api.get('/flowbuilder');
          // Filtrar o fluxo atual da lista
          const filteredFlows = (data.flows || []).filter(flow => flow.id !== parseInt(flowId));
          setAvailableFlows(filteredFlows);
        } catch (err) {
          console.error('Erro ao buscar fluxos:', err);
          toast.error('Erro ao carregar lista de fluxos');
        }
      };
      fetchFlows();
    }
  }, [importModalOpen, flowId]);

  // FunÃ§Ã£o para deletar nÃ³s selecionados
  const deleteSelectedNodes = useCallback(() => {
    const selectedNodeIds = nodes.filter(node => node.selected).map(node => node.id);
    
    if (selectedNodeIds.length === 0) {
      toast.warning('Selecione pelo menos um nó para deletar');
      return;
    }

    // Verificar se estÃ¡ tentando deletar nÃ³ start
    const hasStartNode = nodes.some(node => node.selected && node.type === 'start');
    if (hasStartNode) {
      toast.warning('NÃ£o Ã© possÃ­vel deletar o nÃ³ de inÃ­cio');
      return;
    }

    // Remover nÃ³s selecionados
    setNodes(nds => nds.filter(node => !selectedNodeIds.includes(node.id)));
    
    // Remover edges conectadas aos nÃ³s deletados
    setEdges(eds => eds.filter(edge => 
      !selectedNodeIds.includes(edge.source) && !selectedNodeIds.includes(edge.target)
    ));

    toast.success(`${selectedNodeIds.length} nó(s) deletado(s) com sucesso!`);
  }, [nodes, setNodes, setEdges]);

  // FunÃ§Ã£o para deletar edge especÃ­fico
  const handleDeleteEdge = useCallback((edgeId) => {
    setEdges(eds => eds.filter(edge => edge.id !== edgeId));
    toast.success('Conexão deletada com sucesso!');
  }, [setEdges]);

  // FunÃ§Ã£o para copiar nÃ³s selecionados
  const copySelectedNodes = useCallback(() => {
    const selectedNodes = nodes.filter(node => node.selected);
    
    if (selectedNodes.length === 0) {
      toast.warning('Selecione pelo menos um nó para copiar');
      return;
    }

    setCopiedNodes(selectedNodes);
    toast.success(`${selectedNodes.length} nó(s) copiado(s)!`);
  }, [nodes]);

  // FunÃ§Ã£o para colar nÃ³s copiados
  const pasteNodes = useCallback(() => {
    if (copiedNodes.length === 0) {
      toast.warning('Nenhum nó foi copiado');
      return;
    }

    const newNodes = copiedNodes.map(node => {
      const newId = `${node.type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Verificar se Ã© nÃ³ start ou end (sÃ³ pode ter um de cada)
      if (node.type === 'start') {
        const hasStart = nodes.some(n => n.type === 'start');
        if (hasStart) {
          toast.warning('Só pode existir um nó de início');
          return null;
        }
      }
      
      if (node.type === 'end') {
        const hasEnd = nodes.some(n => n.type === 'end');
        if (hasEnd) {
          toast.warning('Só pode existir um nó de fim');
          return null;
        }
      }

      return {
        ...node,
        id: newId,
        position: {
          x: node.position.x + 50, // Offset para nÃ£o sobrepor
          y: node.position.y + 50
        },
        selected: false,
        data: {
          ...node.data,
          label: `${getNodeLabel(node.type)} (Cópia)`
        }
      };
    }).filter(Boolean); // Remove nÃ³s null

    if (newNodes.length > 0) {
      setNodes(nds => {
  const appended = [...nds, ...newNodes];
  return appended.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast }));
});
      toast.success(`${newNodes.length} nó(s) colado(s)!`);
    }
  }, [copiedNodes, nodes, setNodes]);

  // FunÃ§Ã£o para duplicar nÃ³s selecionados
  const duplicateSelectedNodes = useCallback(() => {
    copySelectedNodes();
    setTimeout(() => pasteNodes(), 100); // Pequeno delay para garantir que a cÃ³pia foi feita
  }, [copySelectedNodes, pasteNodes]);

  // FunÃ§Ã£o para centralizar visualizaÃ§Ã£o
  const handleFitView = () => {
    if (reactFlowInstance) {
      reactFlowInstance.fitView({ padding: 0.1, duration: 800 });
    }
  };

  // FunÃ§Ã£o para controlar zoom
  const handleZoom = useCallback((direction) => {
    if (!reactFlowInstance) return;

    const currentZoom = reactFlowInstance.getZoom();
    const zoomStep = 0.2;
    let newZoom;

    if (direction === 'in') {
      newZoom = Math.min(currentZoom + zoomStep, 2); // MÃ¡ximo 200%
    } else {
      newZoom = Math.max(currentZoom - zoomStep, 0.1); // MÃ­nimo 10%
    }

    reactFlowInstance.zoomTo(newZoom, { duration: 300 });
    toast.info(`Zoom: ${Math.round(newZoom * 100)}%`);
  }, [reactFlowInstance]);

  // FunÃ§Ã£o para resetar zoom
  const handleResetZoom = useCallback(() => {
    if (reactFlowInstance) {
      reactFlowInstance.zoomTo(1, { duration: 500 });
      toast.info('Zoom resetado para 100%');
    }
  }, [reactFlowInstance]);

  // FunÃ§Ã£o para selecionar todos os nÃ³s
  const selectAllNodes = useCallback(() => {
    setNodes(nds => nds.map(node => ({ ...node, selected: true })));
    toast.info(`${nodes.length} nó(s) selecionado(s)`);
  }, [setNodes, nodes.length]);

  // FunÃ§Ã£o para deselecionar todos os nÃ³s
  const deselectAllNodes = useCallback(() => {
    setNodes(nds => nds.map(node => ({ ...node, selected: false })));
    toast.info('Todos os nÃ³s foram desselecionados');
  }, [setNodes]);

  // FunÃ§Ã£o para lidar com teclas pressionadas
  const handleKeyDown = useCallback((event) => {
    // Verificar se o foco estÃ¡ em um campo de input/textarea ou dentro de um modal/dialog
    const activeElement = document.activeElement;
    const isInputFocused = activeElement && (
      activeElement.tagName === 'INPUT' ||
      activeElement.tagName === 'TEXTAREA' ||
      activeElement.contentEditable === 'true' ||
      activeElement.isContentEditable
    );
    const isDialogFocused = !!(activeElement && typeof activeElement.closest === 'function' && (
      activeElement.closest('[role="dialog"]') || activeElement.closest('.MuiDialog-root')
    ));
    const isTypingContext = isInputFocused || isDialogFocused;

    // NÃ£o interceptar atalhos globais enquanto o usuÃ¡rio estÃ¡ digitando/colando em inputs ou dentro de modais
    if (isTypingContext) {
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      deleteSelectedNodes();
    }
    
    if (event.key.toLowerCase() === 'escape') {
      event.preventDefault();
      deselectAllNodes();
    }
    
    if (event.key.toLowerCase() === 'h') {
      event.preventDefault();
      setShowHelpPanel(!showHelpPanel);
    }
    
    if (event.ctrlKey || event.metaKey) {
      switch (event.key.toLowerCase()) {
        case 's':
          event.preventDefault();
          handleSave();
          break;
        case 'c':
          event.preventDefault();
          copySelectedNodes();
          break;
        case 'v':
          event.preventDefault();
          pasteNodes();
          break;
        case 'd':
          event.preventDefault();
          duplicateSelectedNodes();
          break;
        case 'a':
          event.preventDefault();
          selectAllNodes();
          break;
        case '0':
          event.preventDefault();
          handleResetZoom();
          break;
        case '=':
        case '+':
          event.preventDefault();
          handleZoom('in');
          break;
        case '-':
          event.preventDefault();
          handleZoom('out');
          break;
        case 'f':
          event.preventDefault();
          handleFitView();
          break;
        case 'z':
          event.preventDefault();
          // TODO: Implementar undo
          toast.info('Undo ainda não implementado');
          break;
        case 'y':
          event.preventDefault();
          // TODO: Implementar redo
          toast.info('Redo ainda não implementado');
          break;
        default:
          break;
      }
    }
  }, [deleteSelectedNodes, handleSave, copySelectedNodes, pasteNodes, duplicateSelectedNodes, selectAllNodes, deselectAllNodes, handleResetZoom, handleZoom, handleFitView, showHelpPanel]);

  // Adicionar event listener para teclas
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // FunÃ§Ã£o para conectar nodes com validaÃ§Ã£o
  const onConnect = useCallback(
    (params) => {
      const sourceNode = nodes.find(node => node.id === params.source);
      const targetNode = nodes.find(node => node.id === params.target);

      // ValidaÃ§Ãµes de conexÃ£o
      if (!sourceNode || !targetNode) {
        toast.error('Erro: Nós não encontrados');
        return;
      }

      // NÃ£o permitir conexÃ£o de um nÃ³ com ele mesmo
      if (params.source === params.target) {
        toast.warning('Não é possível conectar um nó com ele mesmo');
        return;
      }

      // Validar tipos de conexÃ£o
      if (sourceNode.type === 'end') {
        toast.warning('Nós de fim não podem ter conexões de saída');
        return;
      }

      if (targetNode.type === 'start') {
        toast.warning('Nós de início não podem ter conexões de entrada');
        return;
      }

      // Verificar se jÃ¡ existe uma conexÃ£o entre estes nÃ³s
      const existingConnection = edges.find(
        edge => edge.source === params.source && edge.target === params.target
      );

      if (existingConnection) {
        toast.warning('Já existe uma conexão entre estes nós');
        return;
      }

      // Para nÃ³s de menu, validar se o handle de saÃ­da Ã© vÃ¡lido
      if (sourceNode.type === 'menu' && params.sourceHandle) {
        const optionNumber = parseInt(params.sourceHandle.replace('a', ''));
        const menuOptions = sourceNode.data.arrayOption || [];
        
        if (!menuOptions.find(option => option.number === optionNumber)) {
          toast.warning('Opção de menu inválida');
          return;
        }
      }

      // Criar a conexÃ£o
      const newEdge = {
        ...params,
        id: `edge-${params.source}-${params.target}-${Date.now()}`,
        type: 'custom',
        animated: true,
        style: { stroke: '#2196f3', strokeWidth: 2 },
        data: {
          onDelete: handleDeleteEdge
        }
      };

      setEdges((eds) => addEdge(newEdge, eds));
      toast.success('Conexão criada com sucesso!');
    },
    [setEdges, nodes, edges]
  );

  // FunÃ§Ã£o para adicionar novo node via drag & drop
  const onDrop = useCallback(
    (event) => {
      console.log('=== onDrop called ===');
      console.log('onDrop event:', event);
      console.log('onDrop event.dataTransfer:', event.dataTransfer);
      event.preventDefault();
      setIsDragOver(false);

      const type = event.dataTransfer.getData('application/reactflow');
      console.log('onDrop - type from dataTransfer:', type);
      
      // Tentar também outros formatos
      const typeAlt = event.dataTransfer.getData('text/plain');
      console.log('onDrop - type from text/plain:', typeAlt);

      if (typeof type === 'undefined' || !type) {
        console.log('onDrop - no type found, returning');
        return;
      }

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      
      if (!reactFlowInstance) {
        console.log('onDrop - no reactFlowInstance, returning');
        return;
      }

      const position = project({
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      });

      console.log('onDrop - position:', position);

      // ValidaÃ§Ã£o: apenas um nÃ³ start e end permitido
      if (type === 'start') {
        const hasStart = nodes.some(node => node.type === 'start');
        if (hasStart) {
          toast.warning('Apenas um nó de início é permitido por fluxo');
          return;
        }
      }

      if (type === 'end') {
        const hasEnd = nodes.some(node => node.type === 'end');
        if (hasEnd) {
          toast.warning('Apenas um nó de fim é permitido por fluxo');
          return;
        }
      }

      const newNode = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: { 
          label: getNodeLabel(type),
          config: getDefaultConfig(type)
        },
      };

      console.log('onDrop - creating newNode:', newNode);
      console.log('onDrop - current nodes before add:', nodes);

      setNodes((nds) => {
        const newNodesRaw = nds.concat(newNode);
const newNodes = newNodesRaw.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast }));
        console.log('onDrop - new nodes after add:', newNodes);
        
        // Trigger auto-save after adding node
        setTimeout(() => {
          debouncedAutoSave(newNodes, edges);
        }, 1000);
        
        return newNodes;
      });
      
      toast.success(`Nó ${getNodeLabel(type)} adicionado com sucesso!`);
    },
    [project, setNodes, nodes, reactFlowInstance, debouncedAutoSave, edges]
  );

  // FunÃ§Ã£o para permitir drop com feedback visual
  const onDragOver = useCallback((event) => {
    console.log('onDragOver called');
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  }, []);

  // FunÃ§Ã£o para quando o drag sai da Ã¡rea
  const onDragLeave = useCallback((event) => {
    event.preventDefault();
    setIsDragOver(false);
  }, []);

  // FunÃ§Ã£o para exportar fluxo
  const handleExport = () => {
    try {
      const flowData = {
        id: flowId,
        name: flowName,
        nodes,
        edges,
        viewport: reactFlowInstance?.getViewport(),
        exportedAt: new Date().toISOString()
      };

      const dataStr = JSON.stringify(flowData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `flowbuilder_${flowName.replace(/\s+/g, '_')}_${flowId}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success('Fluxo exportado com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar fluxo:', error);
      toast.error('Erro ao exportar fluxo');
    }
  };

  // FunÃ§Ã£o para importar fluxo
  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const flowData = JSON.parse(e.target.result);
        
        if (flowData.nodes && flowData.edges) {
          setNodes((flowData.nodes).map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast })));
          setEdges(flowData.edges);
          setFlowName(flowData.name || 'Fluxo Importado');
          
          if (flowData.viewport && reactFlowInstance) {
            reactFlowInstance.setViewport(flowData.viewport);
          }
          
          toast.success('Fluxo importado com sucesso!');
        } else {
          toast.error('Arquivo de fluxo inválido');
        }
      } catch (error) {
        console.error('Erro ao importar fluxo:', error);
        toast.error('Erro ao importar fluxo');
      }
    };
    
    reader.readAsText(file);
    event.target.value = ''; // Reset input
  };

  // FunÃ§Ã£o para executar fluxo (teste)
  const handleRun = () => {
    if (!flowId) {
      toast.error('ID do fluxo não encontrado');
      return;
    }
    setTestModalOpen(true);
  };

  // FunÃ§Ã£o para lidar com duplo clique em node
  const onNodeDoubleClick = useCallback((event, node) => {
    event.stopPropagation();
    setSelectedNode(node);
    setSelectedNodeType(node.type);
    setModalOpen(true);
  }, []);

  // FunÃ§Ã£o para salvar configuraÃ§Ãµes do node
  const handleNodeConfigSave = useCallback((nodeData) => {
    console.log('ðŸ”§ [FlowBuilderConfig] handleNodeConfigSave called with:', nodeData);
    console.log('ðŸ”§ [FlowBuilderConfig] selectedNode:', selectedNode);
    console.log('ðŸ”§ [FlowBuilderConfig] selectedNode.type:', selectedNode?.type);
    console.log('ðŸ”§ [FlowBuilderConfig] nodeData type:', typeof nodeData);
    console.log('ðŸ”§ [FlowBuilderConfig] nodeData keys:', Object.keys(nodeData || {}));
    
    if (selectedNode?.type === 'agendamento') {
      console.log('ðŸ“… [FlowBuilderConfig] Processing AGENDAMENTO node data:');
      console.log('ðŸ“… [FlowBuilderConfig] nodeData.apiUrl:', nodeData.apiUrl);
      console.log('ðŸ“… [FlowBuilderConfig] nodeData.apiToken:', nodeData.apiToken);
      console.log('ðŸ“… [FlowBuilderConfig] nodeData.operation:', nodeData.operation);
      console.log('ðŸ“… [FlowBuilderConfig] nodeData.parameters:', nodeData.parameters);
      console.log('ðŸ“… [FlowBuilderConfig] nodeData.setters:', nodeData.setters);
    }
    
    if (selectedNode?.type === 'end') {
      console.log('🛑 [FlowBuilderConfig] Processing END node data:');
      console.log('🛑 [FlowBuilderConfig] nodeData.action:', nodeData.action);
      console.log('🛑 [FlowBuilderConfig] nodeData:', nodeData);
    }
    
    if (selectedNode?.type === 'menu') {
      console.log('ðŸ” [FlowBuilderConfig] Processing MENU node data:');
      console.log('ðŸ” [FlowBuilderConfig] nodeData.data.message:', nodeData.data?.message);
      console.log('ðŸ” [FlowBuilderConfig] nodeData.data.arrayOption:', nodeData.data?.arrayOption);
      console.log('ðŸ” [FlowBuilderConfig] nodeData.data.customErrorMessage:', nodeData.data?.customErrorMessage);
      console.log('ðŸ” [FlowBuilderConfig] nodeData.data.showOptionsOnError:', nodeData.data?.showOptionsOnError);
    }
    
    if (selectedNode) {
      console.log('ðŸ”§ [FlowBuilderConfig] Updating node with ID:', selectedNode.id);
      console.log('ðŸ”§ [FlowBuilderConfig] Current node data:', selectedNode.data);
      console.log('ðŸ”§ [FlowBuilderConfig] New node data to merge:', nodeData);
      
      setNodes((nds) => {
        const updatedNodes = nds.map((node) => {
          if (node.id === selectedNode.id) {
            // Para singleBlock, preservar a estrutura elements + seq
            let updatedData;
            if (nodeData.elements && nodeData.seq) {
              // Dados do FlowBuilderSingleBlockModal - preservar estrutura
              updatedData = {
                ...node.data,
                elements: nodeData.elements,
                seq: nodeData.seq,
                content: nodeData.content,
                message: nodeData.message
              };
            } else {
              // Outros tipos de node - mesclar normalmente
              // Se nodeData tem uma propriedade 'data', usar ela; senÃ£o usar nodeData diretamente
              const dataToMerge = nodeData.data ? nodeData.data : nodeData;
              console.log('ðŸ”€ [FlowBuilderConfig] Data to merge:', dataToMerge);
              
              if (selectedNode?.type === 'agendamento') {
                console.log('ðŸ“… [FlowBuilderConfig] Before merge - node.data:', node.data);
                console.log('ðŸ“… [FlowBuilderConfig] Before merge - dataToMerge:', dataToMerge);
              }
              
              updatedData = { ...node.data, ...dataToMerge };
              console.log('ðŸ"€ [FlowBuilderConfig] Updated data after merge:', updatedData);
              
              // Log específico para ticket node
              if (selectedNode?.type === 'ticket') {
                console.log('🎫 [FlowBuilderConfig] TICKET node - dataToMerge:', dataToMerge);
              }
              
              if (selectedNode?.type === 'agendamento') {
                console.log('ðŸ"… [FlowBuilderConfig] After merge - updatedData:', updatedData);
                console.log('ðŸ"… [FlowBuilderConfig] After merge - updatedData.apiUrl:', updatedData.apiUrl);
                console.log('ðŸ"… [FlowBuilderConfig] After merge - updatedData.operation:', updatedData.operation);
              }
              
              if (selectedNode?.type === 'end') {
                console.log('🛑 [FlowBuilderConfig] After merge - updatedData:', updatedData);
                console.log('🛑 [FlowBuilderConfig] After merge - updatedData.action:', updatedData.action);
              }
              
              // Atualizar timestamp para forçar re-render de handles dinâmicos (classifier, menu, etc)
              if (selectedNode?.type === 'classifier' || selectedNode?.type === 'menu' || selectedNode?.type === 'dynamicMenu') {
                updatedData._updateTimestamp = Date.now();
                console.log(`🔄 [FlowBuilderConfig] Updated _updateTimestamp for ${selectedNode.type}:`, updatedData._updateTimestamp);
              }
            }
            
            const updatedNode = { ...node, data: updatedData };
            console.log('ðŸ"„ [FlowBuilderConfig] Updated node:', updatedNode);
            
            if (selectedNode?.type === 'menu') {
              console.log('ðŸ” [FlowBuilderConfig] Final MENU node data:');
              console.log('ðŸ” [FlowBuilderConfig] updatedNode.data.message:', updatedNode.data?.message);
              console.log('ðŸ” [FlowBuilderConfig] updatedNode.data.arrayOption:', updatedNode.data?.arrayOption);
              console.log('ðŸ” [FlowBuilderConfig] updatedNode.data.customErrorMessage:', updatedNode.data?.customErrorMessage);
              console.log('ðŸ” [FlowBuilderConfig] updatedNode.data.showOptionsOnError:', updatedNode.data?.showOptionsOnError);
            }
            
            console.log('ðŸ”„ [FlowBuilderConfig] Updated node data.config:', updatedNode.data.config);
            console.log('ðŸ”„ [FlowBuilderConfig] Updated node data.tagIds:', updatedNode.data.tagIds);
            console.log('ðŸ”„ [FlowBuilderConfig] Updated node data.method:', updatedNode.data.method);
            return updatedNode;
          }
          return node;
        });
        
        // Salvar automaticamente apÃ³s atualizar o node
        setTimeout(() => {
          debouncedAutoSave(updatedNodes, edges);
        }, 1000); // Aumentar timeout para garantir que o estado seja atualizado
        
        return updatedNodes.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast }));
      });
    }
    setModalOpen(false);
    setSelectedNode(null);
    setSelectedNodeType(null);
  }, [selectedNode, setNodes, debouncedAutoSave, edges]);

  // FunÃ§Ã£o para criar novo node (quando nÃ£o estÃ¡ editando)
  const handleNodeCreate = useCallback((nodeData) => {
    // Esta funÃ§Ã£o seria usada para criar novos nodes, mas no contexto atual
    // estamos sempre editando nodes existentes
    console.log('Creating new node with data:', nodeData);
    setModalOpen(false);
    setSelectedNode(null);
    setSelectedNodeType(null);
  }, []);

  // Objeto com funÃ§Ãµes para diferentes tipos de modal
  const modalAddFunctions = {
    singleBlock: handleNodeConfigSave,
    menu: handleNodeConfigSave,
    dynamicMenu: handleNodeConfigSave,
    http: handleNodeConfigSave,
    if: handleNodeConfigSave,
    input: handleNodeConfigSave,
    interval: handleNodeConfigSave,
    messageBuffer: handleNodeConfigSave,
    setVariable: handleNodeConfigSave,
    randomizer: handleNodeConfigSave,
    sql: handleNodeConfigSave,
    ticket: handleNodeConfigSave,
    callFlow: handleNodeConfigSave,
    flow: handleNodeConfigSave, // Alias para compatibilidade
    tag: handleNodeConfigSave,
    lane: handleNodeConfigSave,
    schedule: handleNodeConfigSave,
    iaAgent: handleNodeConfigSave,
    classifier: handleNodeConfigSave,
    asaas: handleNodeConfigSave,
    agendamento: handleNodeConfigSave,
    carteira: handleNodeConfigSave
  };

  // FunÃ§Ã£o para fechar modal
  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedNode(null);
    setSelectedNodeType(null);
  }, []);

  // FunÃ§Ã£o para navegar para um nÃ³ especÃ­fico
  const focusNode = useCallback((nodeId) => {
    if (!reactFlowInstance) return;

    const node = nodes.find(n => n.id === nodeId);
    if (node) {
      reactFlowInstance.setCenter(node.position.x, node.position.y, { zoom: 1.2, duration: 800 });
      toast.success(`Focalizando no nó: ${node.data.label}`);
    }
  }, [reactFlowInstance, nodes]);



  return (
    <div className={classes.root}>
      {/* Barra superior */}
      <AppBar position="static" className={classes.appBar}>
        <Toolbar className={classes.toolbar}>
          <Typography variant="h6" className={classes.title}>
            FlowBuilder - {flowName}
          </Typography>
          
          <div className={classes.actionButtons}>
            <Tooltip title="Salvar Fluxo">
              <Button
                variant="contained"
                className={classes.saveButton}
                startIcon={<Save />}
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? 'Salvando...' : 'Salvar'}
              </Button>
            </Tooltip>
            
            <Tooltip title="Testar Fluxo">
              <Button
                variant="contained"
                className={classes.runButton}
                startIcon={<PlayArrow />}
                onClick={handleRun}
              >
                Testar
              </Button>
            </Tooltip>

            {/* BotÃ£o de VariÃ¡veis */}
            <FlowBuilderVariablesButton 
              flowId={flowId}
              variables={variables}
              setVariables={setVariables}
              disabled={false}
            />

            <Tooltip title={isAddPanelOpen ? "Fechar Painel de Nodes" : "Abrir Painel de Nodes"}>
              <IconButton 
                id="flowbuilder-toggle-add-panel-btn"
                color="inherit" 
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setIsAddPanelOpen(prev => !prev);
                }}
                style={{ 
                  backgroundColor: isAddPanelOpen ? 'rgba(255,255,255,0.2)' : 'transparent',
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }}
              >
                <Add style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }} />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Exportar Fluxo">
              <IconButton 
                color="inherit" 
                onClick={handleExport}
                style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }}
              >
                <GetApp style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }} />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Importar Fluxo">
              <IconButton 
                color="inherit" 
                onClick={() => setImportModalOpen(true)}
                style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }}
              >
                <Publish style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }} />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Zoom In">
              <IconButton 
                color="inherit" 
                onClick={() => handleZoom('in')}
                style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }}
              >
                <ZoomIn style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }} />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Zoom Out">
              <IconButton 
                color="inherit" 
                onClick={() => handleZoom('out')}
                style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }}
              >
                <ZoomOut style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                }} />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Centralizar VisualizaÃ§Ã£o (F)">
                <IconButton 
                  color="inherit" 
                  onClick={handleFitView}
                  style={{ 
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                  }}
                >
                  <CenterFocusStrong style={{ 
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                  }} />
                </IconButton>
              </Tooltip>

              <Tooltip title="Ajuda - Atalhos (H)">
                <IconButton 
                  color="inherit" 
                  onClick={() => setShowHelpPanel(!showHelpPanel)}
                  style={{ 
                    backgroundColor: showHelpPanel ? 'rgba(255,255,255,0.2)' : 'transparent',
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                  }}
                >
                  <Help style={{ 
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                  }} />
                </IconButton>
              </Tooltip>
          </div>
        </Toolbar>
      </AppBar>

      {/* Container do React Flow */}
      <div className={classes.flowContainer}>
        <div
          className={classes.reactFlow}
          ref={reactFlowWrapper}
          style={{ 
            width: '100%', 
            height: '100%',
            border: isDragOver 
              ? `2px dashed ${darkMode ? '#90caf9' : '#2196f3'}` 
              : '2px solid transparent',
            backgroundColor: isDragOver 
              ? darkMode 
                ? 'rgba(144, 202, 249, 0.1)' 
                : 'rgba(33, 150, 243, 0.05)' 
              : darkMode 
                ? '#1e1e1e' 
                : '#fafafa',
            transition: 'all 0.2s ease'
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onNodeDoubleClick={onNodeDoubleClick}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            attributionPosition="bottom-left"
            minZoom={0.1}
            maxZoom={2}
            defaultZoom={1}
            zoomOnScroll={true}
            zoomOnPinch={true}
            panOnScroll={false}
            panOnScrollMode="free"
            zoomOnDoubleClick={true}
            preventScrolling={true}
            nodesDraggable={true}
            nodesConnectable={true}
            elementsSelectable={true}
            selectNodesOnDrag={false}
            multiSelectionKeyCode="Control"
          >
            <Controls 
              style={{
                backgroundColor: darkMode 
                  ? 'rgba(30, 30, 30, 0.9)' 
                  : 'rgba(255, 255, 255, 0.9)',
                border: darkMode 
                  ? '1px solid rgba(255, 255, 255, 0.1)' 
                  : '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: '8px',
                backdropFilter: 'blur(10px)',
              }}
            />
            <MiniMap 
              nodeColor={(node) => NodeColors[node.type?.toUpperCase()] || NodeColors.DEFAULT}
              nodeStrokeWidth={3}
              zoomable
              pannable
              style={{
                backgroundColor: darkMode 
                  ? 'rgba(30, 30, 30, 0.9)' 
                  : 'rgba(255, 255, 255, 0.9)',
                border: darkMode 
                  ? '1px solid rgba(255, 255, 255, 0.1)' 
                  : '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: '8px',
                backdropFilter: 'blur(10px)',
              }}
            />
            <Background 
              variant="dots" 
              gap={20} 
              size={1} 
              color={darkMode ? '#424242' : '#e0e0e0'}
            />
            
            {/* Panel com informaÃ§Ãµes e controles */}
            <Panel position="top-right">
              <Paper 
                elevation={darkMode ? 8 : 2}
                style={{ 
                  padding: 12, 
                  backgroundColor: darkMode 
                    ? 'rgba(30, 30, 30, 0.98)' 
                    : 'rgba(255, 255, 255, 0.95)', 
                  minWidth: 200,
                  border: darkMode 
                    ? '1px solid rgba(255, 255, 255, 0.12)' 
                    : '1px solid rgba(0, 0, 0, 0.08)',
                  borderRadius: '12px',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <Typography variant="subtitle2" style={{ 
                  fontWeight: 600, 
                  marginBottom: 8,
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                }}>
                  Informações do Fluxo
                </Typography>
                <Typography variant="caption" display="block" style={{
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit',
                }}>
                  Nós: {nodes.length}
                </Typography>
                <Typography variant="caption" display="block" style={{
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit',
                }}>
                  Conexões: {edges.length}
                </Typography>
                <Typography variant="caption" display="block" style={{
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit',
                }}>
                  Selecionados: {nodes.filter(n => n.selected).length}
                </Typography>
                <Typography variant="caption" display="block" style={{ 
                  marginBottom: 8,
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit',
                }}>
                  Zoom: {reactFlowInstance ? Math.round(reactFlowInstance.getZoom() * 100) : 100}%
                </Typography>
                
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <Tooltip title="Selecionar Todos (Ctrl+A)">
                    <IconButton 
                      size="small" 
                      onClick={selectAllNodes}
                      style={{ 
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }}
                    >
                      <Settings style={{ 
                        fontSize: 16,
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Deselecionar (Esc)">
                    <IconButton 
                      size="small" 
                      onClick={deselectAllNodes}
                      style={{ 
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }}
                    >
                      <Stop style={{ 
                        fontSize: 16,
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Reset Zoom (Ctrl+0)">
                    <IconButton 
                      size="small" 
                      onClick={handleResetZoom}
                      style={{ 
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }}
                    >
                      <CenterFocusStrong style={{ 
                        fontSize: 16,
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }} />
                    </IconButton>
                  </Tooltip>
                </div>
              </Paper>
            </Panel>

            {/* Painel de Ajuda */}
            {showHelpPanel && (
              <Panel position="bottom-left">
                <Paper 
                  elevation={darkMode ? 8 : 2}
                  style={{ 
                    padding: 16, 
                    backgroundColor: darkMode 
                      ? 'rgba(30, 30, 30, 0.98)' 
                      : 'rgba(255, 255, 255, 0.95)', 
                    maxWidth: 400,
                    maxHeight: 300,
                    overflow: 'auto',
                    border: darkMode 
                      ? '1px solid rgba(255, 255, 255, 0.12)' 
                      : '1px solid rgba(0, 0, 0, 0.08)',
                    borderRadius: '12px',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Typography 
                      variant="subtitle2" 
                      style={{ 
                        fontWeight: 600,
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit'
                      }}
                    >
                      Atalhos de Teclado
                    </Typography>
                    <IconButton 
                      size="small" 
                      onClick={() => setShowHelpPanel(false)}
                      style={{ 
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }}
                    >
                      <Close style={{ 
                        fontSize: 16,
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.54)'
                      }} />
                    </IconButton>
                  </div>
                  
                  <div style={{ 
                    display: 'grid', 
                    gap: 8, 
                    fontSize: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'inherit'
                  }}>
                    <div>
                      <strong style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit' }}>Navegação:</strong>
                    </div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>F</code> - Ajustar visualização</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>0</code> - Reset zoom (100%)</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>+/=</code> - Zoom in</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>-</code> - Zoom out</div>
                    
                    <div style={{ marginTop: 8 }}>
                      <strong style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit' }}>Seleção:</strong>
                    </div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Ctrl+A</code> - Selecionar todos</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Esc</code> - Deselecionar</div>
                    
                    <div style={{ marginTop: 8 }}>
                      <strong style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit' }}>Edição:</strong>
                    </div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Ctrl+C</code> - Copiar</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Ctrl+V</code> - Colar</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Ctrl+D</code> - Duplicar</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Delete</code> - Excluir</div>
                    
                    <div style={{ marginTop: 8 }}>
                      <strong style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit' }}>Geral:</strong>
                    </div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>Ctrl+S</code> - Salvar fluxo</div>
                    <div>• <code style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'monospace'
                    }}>H</code> - Mostrar/ocultar ajuda</div>
                  </div>
                </Paper>
              </Panel>
            )}
          </ReactFlow>
        </div>

        {/* Painel de adiÃ§Ã£o de nodes */}
        <FlowBuilderNodesAddPanel
          open={isAddPanelOpen}
          setOpen={setIsAddPanelOpen}
          actions={actions}
          iconColor={null}
        />
      </div>

      {/* Modal de configuraÃ§Ã£o de nodes */}
      <FlowBuilderNodeModals
        currentModal={modalOpen ? selectedNodeType : null}
        setCurrentModal={(modal) => {
          if (modal) {
            setModalOpen(true);
          } else {
            setModalOpen(false);
          }
        }}
        openType={modalOpen ? 'edit' : null}
        modalAdd={modalAddFunctions}
        dataNode={selectedNode}
        setOpenType={(type) => {
          if (type) {
            setModalOpen(true);
          } else {
            setModalOpen(false);
          }
        }}
        updateNode={handleNodeConfigSave}
        variables={variables}
        setVariables={setVariables}
        currentFlowId={flowId}
      />

      {/* Modal de importaÃ§Ã£o de fluxos */}
      <FlowBuildImportFlowModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={async (importConfig) => {
          try {
            const { mode, flowData, preserveIds, resolveConflicts } = importConfig;
            
            // flowData já vem processado do modal, então não precisa buscar novamente
            let flowToImport = flowData;
            
            // Se por algum motivo flowData não tiver nodes, tentar buscar novamente
            if (flowData && flowData.id && (!flowData.nodes || flowData.nodes.length === 0)) {
              console.warn('FlowData sem nodes, buscando novamente...');
              const response = await api.get(`/flowbuilder/flow/${flowData.id}`);
              const fullFlowData = response.data; // response.data já é o objeto do fluxo
              
              flowToImport = {
                id: fullFlowData.id,
                name: fullFlowData.name,
                nodes: fullFlowData.flow?.nodes || [],
                edges: (fullFlowData.flow?.connections || []).map(conn => ({
                  id: conn.id,
                  source: conn.source,
                  target: conn.target,
                  sourceHandle: conn.sourceHandle,
                  targetHandle: conn.targetHandle,
                  type: 'custom',
                  animated: true
                })),
                variables: fullFlowData.variables || {}
              };
            }

            if (!flowToImport || !flowToImport.nodes) {
              toast.error('Dados do fluxo inválidos');
              return;
            }

            // Processar importação baseado no modo
            if (mode === 'replace') {
              // Substituir completamente
              const fixedNodes = flowToImport.nodes.map(n => fixNodeEncoding(n));
              setNodes(fixedNodes.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast })));
              setEdges(flowToImport.edges || []);
              setVariables(flowToImport.variables || {});
              if (flowToImport.name) {
                setFlowName(flowToImport.name);
              }
            } else if (mode === 'merge') {
              // Mesclar com o fluxo atual
              const existingNodeIds = new Set(nodes.map(n => n.id));
              const existingEdgeIds = new Set(edges.map(e => e.id));
              
              // Adicionar novos nodes (renomear IDs se necessário)
              const nodeIdMap = {}; // Mapear ID antigo -> ID novo
              const nodesToAdd = [];
              const nodesToUpdate = [];
              
              flowToImport.nodes.forEach(node => {
                let newNodeId = node.id;
                const originalId = node.id;
                
                if (existingNodeIds.has(newNodeId)) {
                  if (resolveConflicts === 'skip') {
                    return; // Pular este node
                  } else if (resolveConflicts === 'overwrite') {
                    // Sobrescrever node existente
                    nodeIdMap[originalId] = newNodeId;
                    nodesToUpdate.push({
                      ...node,
                      id: newNodeId,
                      position: {
                        x: node.position.x + 200,
                        y: node.position.y + 200
                      }
                    });
                  } else {
                    // Auto ou rename: renomear
                    newNodeId = `${node.id}_imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                    nodeIdMap[originalId] = newNodeId;
                    nodesToAdd.push({
                      ...node,
                      id: newNodeId,
                      position: {
                        x: node.position.x + 200,
                        y: node.position.y + 200
                      }
                    });
                  }
                } else {
                  // ID não existe, adicionar novo
                  nodeIdMap[originalId] = newNodeId;
                  nodesToAdd.push({
                    ...node,
                    id: newNodeId,
                    position: {
                      x: node.position.x + 200,
                      y: node.position.y + 200
                    }
                  });
                }
              });

              // Atualizar nodes existentes (overwrite)
              const updatedNodes = nodes.map(existingNode => {
                const nodeToUpdate = nodesToUpdate.find(n => n.id === existingNode.id);
                if (nodeToUpdate) {
                  const fixedNode = fixNodeEncoding({ ...existingNode, ...nodeToUpdate });
                  return addGlobalHandlers(fixedNode, { setNodes, setEdges, debouncedAutoSave, edges, toast });
                }
                return existingNode;
              });

              // Adicionar novos nodes
              const fixedNewNodes = nodesToAdd.map(n => fixNodeEncoding(n));
              const allNodes = [
                ...updatedNodes,
                ...fixedNewNodes.map(n => addGlobalHandlers(n, { setNodes, setEdges, debouncedAutoSave, edges, toast }))
              ];

              // Processar edges
              const newEdges = (flowToImport.edges || []).map(edge => {
                const newSource = nodeIdMap[edge.source] || edge.source;
                const newTarget = nodeIdMap[edge.target] || edge.target;
                
                if (existingEdgeIds.has(edge.id)) {
                  if (resolveConflicts === 'skip') {
                    return null;
                  }
                  return {
                    ...edge,
                    id: `edge-${newSource}-${newTarget}-${Date.now()}`,
                    source: newSource,
                    target: newTarget
                  };
                }
                
                return {
                  ...edge,
                  id: edge.id || `edge-${newSource}-${newTarget}-${Date.now()}`,
                  source: newSource,
                  target: newTarget
                };
              }).filter(Boolean);

              setNodes(allNodes);
              setEdges([...edges, ...newEdges]);
              
              // Mesclar variáveis
              setVariables(prev => ({ ...prev, ...(flowToImport.variables || {}) }));
            } else if (mode === 'copy') {
              // Criar novo fluxo (não faz sentido no contexto atual, mas implementado)
              toast.info('Modo "Criar Cópia" não aplicável no editor de fluxo');
              return;
            }

            toast.success('Fluxo importado com sucesso!');
            setImportModalOpen(false);
          } catch (error) {
            console.error('Erro ao importar fluxo:', error);
            toast.error('Erro ao importar fluxo: ' + (error.message || 'Erro desconhecido'));
          }
        }}
        currentFlow={{
          nodes,
          edges,
          variables,
          name: flowName
        }}
        flows={availableFlows}
      />

      {/* Modal de Teste */}
      <FlowBuilderTestModal
        open={testModalOpen}
        onClose={() => setTestModalOpen(false)}
        flowId={flowId}
        flowName={flowName}
        variables={variables}
      />
    </div>
  );
};

// Componente wrapper com ReactFlowProvider
const FlowBuilderConfig = () => {
  return (
    <ReactFlowProvider>
      <FlowBuilderConfigContent />
    </ReactFlowProvider>
  );
};

export default FlowBuilderConfig;