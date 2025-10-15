import React from 'react';
import {
  RocketLaunch,
  Stop,
  Menu,
  TextSnippet,
  Message,
  Http,
  Psychology,
  Category,
  AccountTree,
  Help,
  Input,
  Schedule,
  Settings,
  Casino,
  Storage,
  ConfirmationNumber,
  CallMade,
  AccountBalance,
  Event,
  Cloud,
  Payment,
  AudioFile,
  VideoFile,
  Image,
  ChatBubble,
  Rule,
  LocalOffer
} from '@mui/icons-material';

// Função auxiliar para tornar elementos arrastáveis
const onDragStart = (event, nodeType) => {
  event.dataTransfer.setData('application/reactflow', nodeType);
  event.dataTransfer.effectAllowed = 'move';
};

// Configuração de todos os nodes disponíveis no FlowBuilder
export const actions = [
  // NODES BÁSICOS
  {
    icon: <RocketLaunch />,
    name: 'Início',
    type: 'start',
    category: 'basic',
    description: 'Ponto de entrada do fluxo',
    onDragStart: (event) => onDragStart(event, 'start'),
  },
  {
    icon: <Stop />,
    name: 'Fim',
    type: 'end',
    category: 'basic',
    description: 'Ponto de saída do fluxo',
    onDragStart: (event) => onDragStart(event, 'end'),
  },
  {
    icon: <Menu />,
    name: 'Menu',
    type: 'menu',
    category: 'basic',
    description: 'Menu de opções para o usuário',
    onDragStart: (event) => onDragStart(event, 'menu'),
  },
  {
    icon: <TextSnippet />,
    name: 'Bloco Único',
    type: 'singleBlock',
    category: 'basic',
    description: 'Bloco de conteúdo simples',
    onDragStart: (event) => onDragStart(event, 'singleBlock'),
  },

  // NODES DE COMUNICAÇÃO
  {
    icon: <Message />,
    name: 'Mensagem Ativa',
    type: 'activeMessage',
    category: 'communication',
    description: 'Envio de mensagem ativa',
    onDragStart: (event) => onDragStart(event, 'activeMessage'),
  },
  {
    icon: <ChatBubble />,
    name: 'Mensagem',
    type: 'message',
    category: 'communication',
    description: 'Envio de mensagem simples',
    onDragStart: (event) => onDragStart(event, 'message'),
  },

  // NODES TÉCNICOS
  {
    icon: <Http />,
    name: 'HTTP',
    type: 'http',
    category: 'technical',
    description: 'Requisição HTTP/API',
    onDragStart: (event) => onDragStart(event, 'http'),
  },
  {
    icon: <Storage />,
    name: 'SQL',
    type: 'sql',
    category: 'technical',
    description: 'Consulta ao banco de dados',
    onDragStart: (event) => onDragStart(event, 'sql'),
  },
  {
    icon: <Cloud />,
    name: 'MCP Client',
    type: 'mcpClient',
    category: 'technical',
    description: 'Cliente MCP',
    onDragStart: (event) => onDragStart(event, 'mcpClient'),
  },

  // NODES DE IA
  {
    icon: <Psychology />,
    name: 'Agente IA',
    type: 'iaAgent',
    category: 'ai',
    description: 'Agente de inteligência artificial',
    onDragStart: (event) => onDragStart(event, 'iaAgent'),
  },
  {
    icon: <Category />,
    name: 'Classificador',
    type: 'classifier',
    category: 'ai',
    description: 'Classificador de intenções',
    onDragStart: (event) => onDragStart(event, 'classifier'),
  },

  // NODES DE CONTROLE
  {
    icon: <AccountTree />,
    name: 'Fila',
    type: 'lane',
    category: 'control',
    description: 'Direcionamento para fila',
    onDragStart: (event) => onDragStart(event, 'lane'),
  },
  {
    icon: <Help />,
    name: 'Condição',
    type: 'if',
    category: 'control',
    description: 'Condição lógica (if/else)',
    onDragStart: (event) => onDragStart(event, 'if'),
  },
  {
    icon: <Rule />,
    name: 'Condição Avançada',
    type: 'condition',
    category: 'control',
    description: 'Condição com múltiplas regras',
    onDragStart: (event) => onDragStart(event, 'condition'),
  },
  {
    icon: <Casino />,
    name: 'Randomizador',
    type: 'randomizer',
    category: 'control',
    description: 'Seleção aleatória de caminhos',
    onDragStart: (event) => onDragStart(event, 'randomizer'),
  },
  {
    icon: <CallMade />,
    name: 'Chamar Fluxo',
    type: 'callFlow',
    category: 'control',
    description: 'Chama outro fluxo',
    onDragStart: (event) => onDragStart(event, 'callFlow'),
  },

  // NODES DE ENTRADA
  {
    icon: <Input />,
    name: 'Entrada',
    type: 'input',
    category: 'input',
    description: 'Captura entrada do usuário',
    onDragStart: (event) => onDragStart(event, 'input'),
  },

  // NODES DE TEMPO
  {
    icon: <Schedule />,
    name: 'Intervalo',
    type: 'interval',
    category: 'time',
    description: 'Aguarda um intervalo de tempo',
    onDragStart: (event) => onDragStart(event, 'interval'),
  },
  {
    icon: <Event />,
    name: 'Agendamento',
    type: 'schedule',
    category: 'time',
    description: 'Agendamento de ações',
    onDragStart: (event) => onDragStart(event, 'schedule'),
  },

  // NODES DE DADOS
  {
    icon: <Settings />,
    name: 'Definir Variável',
    type: 'setVariable',
    category: 'data',
    description: 'Define valor de variável',
    onDragStart: (event) => onDragStart(event, 'setVariable'),
  },
  {
    icon: <LocalOffer />,
    name: 'Tag',
    type: 'tag',
    category: 'data',
    description: 'Adiciona tag ao contato',
    onDragStart: (event) => onDragStart(event, 'tag'),
  },

  // NODES DE SISTEMA
  {
    icon: <ConfirmationNumber />,
    name: 'Ticket',
    type: 'ticket',
    category: 'system',
    description: 'Criação de ticket',
    onDragStart: (event) => onDragStart(event, 'ticket'),
  },
  {
    icon: <AccountBalance />,
    name: 'Carteira',
    type: 'carteira',
    category: 'system',
    description: 'Operações de carteira',
    onDragStart: (event) => onDragStart(event, 'carteira'),
  },
  {
    icon: <Payment />,
    name: 'Asaas',
    type: 'asaas',
    category: 'system',
    description: 'Integração com Asaas',
    onDragStart: (event) => onDragStart(event, 'asaas'),
  },

  // NODES DE MÍDIA
  {
    icon: <AudioFile />,
    name: 'Áudio',
    type: 'audio',
    category: 'media',
    description: 'Envio de arquivo de áudio',
    onDragStart: (event) => onDragStart(event, 'audio'),
  },
  {
    icon: <VideoFile />,
    name: 'Vídeo',
    type: 'video',
    category: 'media',
    description: 'Envio de arquivo de vídeo',
    onDragStart: (event) => onDragStart(event, 'video'),
  },
  {
    icon: <Image />,
    name: 'Imagem',
    type: 'img',
    category: 'media',
    description: 'Envio de imagem',
    onDragStart: (event) => onDragStart(event, 'img'),
  }
];

// Categorias para organização dos nodes
export const nodeCategories = {
  basic: {
    name: 'Básicos',
    color: '#4CAF50',
    description: 'Nodes fundamentais para qualquer fluxo'
  },
  communication: {
    name: 'Comunicação',
    color: '#2196F3',
    description: 'Envio de mensagens e comunicação'
  },
  technical: {
    name: 'Técnicos',
    color: '#9C27B0',
    description: 'Integrações e operações técnicas'
  },
  ai: {
    name: 'Inteligência Artificial',
    color: '#E91E63',
    description: 'Recursos de IA e machine learning'
  },
  control: {
    name: 'Controle de Fluxo',
    color: '#FF9800',
    description: 'Controle de direcionamento e lógica'
  },
  input: {
    name: 'Entrada',
    color: '#607D8B',
    description: 'Captura de dados do usuário'
  },
  time: {
    name: 'Tempo',
    color: '#795548',
    description: 'Operações relacionadas ao tempo'
  },
  data: {
    name: 'Dados',
    color: '#009688',
    description: 'Manipulação de dados e variáveis'
  },
  system: {
    name: 'Sistema',
    color: '#3F51B5',
    description: 'Integrações com sistemas externos'
  },
  media: {
    name: 'Mídia',
    color: '#FF5722',
    description: 'Envio de arquivos de mídia'
  }
};

export default actions;