import { useState, useCallback, useRef, useEffect, useMemo, forwardRef, useImperativeHandle } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { enqueueSnackbar } from 'notistack';

// material-ui
import { useTheme, useColorScheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListItemButton from '@mui/material/ListItemButton';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Collapse from '@mui/material/Collapse';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import CircularProgress from '@mui/material/CircularProgress';
import Skeleton from '@mui/material/Skeleton';
import Autocomplete from '@mui/material/Autocomplete';
import Menu from '@mui/material/Menu';
import Paper from '@mui/material/Paper';
import InputAdornment from '@mui/material/InputAdornment';
import Popover from '@mui/material/Popover';
import Tooltip from '@mui/material/Tooltip';

// react-flow
import ReactFlow, {
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Background,
  useReactFlow,
  Panel,
  MarkerType,
  Handle,
  Position,
  BaseEdge,
  getSmoothStepPath,
  EdgeLabelRenderer
} from 'reactflow';
import 'reactflow/dist/style.css';
import './flowbuilder.css';

// tabler icons
import {
  IconDeviceFloppy,
  IconPlayerPlay,
  IconPlus,
  IconMinus,
  IconArrowLeft,
  IconZoomIn,
  IconZoomOut,
  IconFocusCentered,
  IconTrash,
  IconCopy,
  IconCopyPlus,
  IconDownload,
  IconUpload,
  IconSettings,
  IconVariable,
  IconChevronDown,
  IconChevronRight,
  IconChevronLeft,
  IconPlayerStop,
  IconMessage,
  IconPhoto,
  IconMicrophone,
  IconVideo,
  IconFile,
  IconMenu2,
  IconBrandHipchat,
  IconApi,
  IconGitBranch,
  IconForms,
  IconUsers,
  IconTag,
  IconClock,
  IconDatabase,
  IconTicket,
  IconPhone,
  IconCalendar,
  IconUserCircle,
  IconWallet,
  IconRobot,
  IconCategory,
  IconArrowsShuffle,
  IconX,
  IconEdit,
  IconGripVertical,
  IconCircleCheck,
  IconCircleX,
  IconLayoutSidebar,
  IconLayoutSidebarRight,
  IconSend,
  IconDice,
  IconList,
  IconFilter,
  IconSortAscending
} from '@tabler/icons-react';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';
import { getContrastText } from 'utils/colorUtils';

// node forms
import InputNodeForm from './nodes/InputNodeForm';
import IntervalNodeForm from './nodes/IntervalNodeForm';
import TagNodeForm from './nodes/TagNodeForm';
import TicketNodeForm from './nodes/TicketNodeForm';
import LaneNodeForm from './nodes/LaneNodeForm';
import MessageBufferNodeForm from './nodes/MessageBufferNodeForm';
import ClassifierNodeForm from './nodes/ClassifierNodeForm';
import IfNodeForm from './nodes/IfNodeForm';
import CallFlowNodeForm from './nodes/CallFlowNodeForm';
import RandomizerNodeForm from './nodes/RandomizerNodeForm';
import SetVariableNodeForm from './nodes/SetVariableNodeForm';
import WalletNodeForm from './nodes/WalletNodeForm';
import ScheduleNodeForm from './nodes/ScheduleNodeForm';
import IAAgentNodeForm from './nodes/IAAgentNodeForm';
import HTTPNodeForm from './nodes/HTTPNodeForm';
import MessageNodeForm from './nodes/MessageNodeForm';
import MenuNodeForm from './nodes/MenuNodeForm';
import DynamicMenuNodeForm from './nodes/DynamicMenuNodeForm';
import EndNodeForm from './nodes/EndNodeForm';
import AgendamentoApiNodeForm from './nodes/AgendamentoApiNodeForm';
import GrupoNodeForm from './nodes/GrupoNodeForm';
import SqlNodeForm from './nodes/SqlNodeForm';

// constants
import { SYSTEM_VARIABLES, AI_PROVIDERS, AI_MODELS, AUDIO_PROVIDERS, AUDIO_MODELS, IF_OPERATORS, DEFAULT_CLASSIFIER_PROMPT } from './nodes/constants';

// Agendamento API operations
const AGENDAMENTO_OPERATIONS = [
  { value: 'listar_agendamentos', label: 'Listar Agendamentos', method: 'GET' },
  { value: 'criar_agendamento', label: 'Criar Agendamento', method: 'POST' },
  { value: 'verificar_disponibilidade', label: 'Verificar Disponibilidade', method: 'GET' },
  { value: 'listar_servicos', label: 'Listar Serviços', method: 'GET' },
  { value: 'listar_profissionais', label: 'Listar Profissionais', method: 'GET' },
  { value: 'cancelar_agendamento', label: 'Cancelar Agendamento', method: 'DELETE' },
  { value: 'listar_clientes', label: 'Listar Clientes', method: 'GET' },
  { value: 'criar_cliente', label: 'Criar Cliente', method: 'POST' },
  { value: 'gerar_link_pagamento', label: 'Gerar Link Pagamento', method: 'POST' }
];

// Grupo WhatsApp operations
const GRUPO_OPERATIONS = [
  { value: 'criar_grupo', label: 'Criar Grupo', method: 'POST' },
  { value: 'listar_grupos', label: 'Listar Grupos', method: 'GET' },
  { value: 'obter_grupo', label: 'Obter Grupo', method: 'GET' },
  { value: 'obter_membros', label: 'Obter Membros', method: 'GET' },
  { value: 'adicionar_membros', label: 'Adicionar Membros', method: 'PUT' },
  { value: 'remover_membros', label: 'Remover Membros', method: 'PUT' },
  { value: 'promover_admin', label: 'Promover Admin', method: 'PUT' },
  { value: 'rebaixar_admin', label: 'Rebaixar Admin', method: 'PUT' },
  { value: 'atualizar_nome', label: 'Atualizar Nome', method: 'PUT' },
  { value: 'atualizar_descricao', label: 'Atualizar Descrição', method: 'PUT' },
  { value: 'obter_codigo_convite', label: 'Obter Código Convite', method: 'GET' },
  { value: 'revogar_codigo_convite', label: 'Revogar Código Convite', method: 'POST' },
  { value: 'sair_grupo', label: 'Sair do Grupo', method: 'DELETE' }
];

// lodash
import { debounce } from 'lodash-es';

// ==============================|| NODE TYPES CONFIG ||============================== //

const NODE_CATEGORIES = [
  {
    id: 'basic',
    label: 'Básicos',
    icon: IconMessage,
    color: '#2196F3',
    nodes: [
      { type: 'start', label: 'Início', icon: IconPlayerPlay, color: '#4CAF50' },
      { type: 'end', label: 'Fim', icon: IconPlayerStop, color: '#f44336' },
      { type: 'singleBlock', label: 'Mensagem', icon: IconMessage, color: '#2196F3' },
      { type: 'menu', label: 'Menu', icon: IconMenu2, color: '#9C27B0' },
      { type: 'dynamicMenu', label: 'Menu Dinâmico', icon: IconBrandHipchat, color: '#673AB7' }
    ]
  },
  {
    id: 'logic',
    label: 'Lógica',
    icon: IconGitBranch,
    color: '#FF9800',
    nodes: [
      { type: 'if', label: 'Se/Senão', icon: IconGitBranch, color: '#F97316' },
      { type: 'setVariable', label: 'Variável', icon: IconVariable, color: '#795548' },
      { type: 'randomizer', label: 'Randomizador', icon: IconArrowsShuffle, color: '#607D8B' }
    ]
  },
  {
    id: 'input',
    label: 'Entrada',
    icon: IconForms,
    color: '#00BCD4',
    nodes: [
      { type: 'input', label: 'Entrada', icon: IconForms, color: '#00BCD4' },
      { type: 'interval', label: 'Intervalo', icon: IconClock, color: '#009688' },
      { type: 'messageBuffer', label: 'Buffer', icon: IconDatabase, color: '#3F51B5' }
    ]
  },
  {
    id: 'actions',
    label: 'Ações',
    icon: IconTicket,
    color: '#E91E63',
    nodes: [
      { type: 'ticket', label: 'Departamento', icon: IconTicket, color: '#E91E63' },
      { type: 'lane', label: 'Kanban', icon: IconCategory, color: '#8BC34A' },
      { type: 'tag', label: 'Tag', icon: IconTag, color: '#CDDC39' },
      { type: 'callFlow', label: 'Chamar Fluxo', icon: IconPhone, color: '#FFC107' }
    ]
  },
  {
    id: 'integrations',
    label: 'Integrações',
    icon: IconApi,
    color: '#9C27B0',
    nodes: [
      { type: 'http', label: 'HTTP', icon: IconApi, color: '#9C27B0' },
      { type: 'sql', label: 'SQL', icon: IconDatabase, color: '#00BCD4' },
      { type: 'agendamento', label: 'Agendamento API', icon: IconCalendar, color: '#06B6D4' },
      { type: 'grupo', label: 'Grupos WhatsApp', icon: IconUsers, color: '#10B981' }
    ]
  },
  {
    id: 'advanced',
    label: 'Avançado',
    icon: IconRobot,
    color: '#EC4899',
    nodes: [
      { type: 'iaAgent', label: 'Agente IA', icon: IconRobot, color: '#EC4899' },
      { type: 'classifier', label: 'Classificador', icon: IconCategory, color: '#8B5CF6' },
      { type: 'schedule', label: 'Agendamento', icon: IconCalendar, color: '#F59E0B' },
      { type: 'carteira', label: 'Carteira', icon: IconWallet, color: '#10B981' }
    ]
  }
];

// Flatten all nodes for easy lookup
const ALL_NODES = NODE_CATEGORIES.flatMap(cat => cat.nodes);

// ==============================|| CUSTOM NODE COMPONENT ||============================== //

const CustomNode = ({ id, data, selected }) => {
  const theme = useTheme();
  const nodeConfig = ALL_NODES.find(n => n.type === data.nodeType) || { color: '#666', icon: IconMessage };
  const NodeIcon = nodeConfig.icon;
  
  // Determine handles based on node type
  const isStartNode = data.nodeType === 'start';
  const isEndNode = data.nodeType === 'end';
  const isTagNode = data.nodeType === 'tag';
  const isTicketNode = data.nodeType === 'ticket';
  const isLaneNode = data.nodeType === 'lane';
  const isCallFlowNode = data.nodeType === 'callFlow';
  const isInputNode = data.nodeType === 'input';
  
  // Get tags for tag node
  const nodeTags = data.tags || [];
  const tagAction = data.method || data.action || 'add';
  
  // Get ticket info (Departamento)
  const ticketQueue = data.queue;
  const ticketUser = data.user;
  
  // Get lane info (Kanban)
  const nodeLane = data.lane;
  const isDefaultLane = data.laneId === 'default';
  
  // Get callFlow info
  const callFlowName = data.flowName || data.flow?.name;
  
  // Get input info
  const inputVariable = data.variableName || data.saveToVariable;
  
  return (
    <>
      {/* Action buttons - floating above node, visible on hover */}
      {!isStartNode && (
        <Stack
          className="node-actions"
          direction="row"
          spacing={0.25}
          sx={{
            position: 'absolute',
            top: -36,
            right: 0,
            opacity: 0,
            transition: 'opacity 0.2s ease',
            zIndex: 10,
            bgcolor: 'background.paper',
            borderRadius: 1,
            boxShadow: theme.shadows[3],
            p: 0.25
          }}
        >
          <Tooltip title="Duplicar (Ctrl+D)" placement="top">
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); data.onDuplicate?.(id); }}
              sx={{ width: 26, height: 26 }}
            >
              <IconCopyPlus size={14} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Excluir (Del)" placement="top">
            <IconButton
              size="small"
              color="error"
              onClick={(e) => { e.stopPropagation(); data.onDelete?.(id); }}
              sx={{ width: 26, height: 26 }}
            >
              <IconTrash size={14} />
            </IconButton>
          </Tooltip>
        </Stack>
      )}

      {/* Input Handle - not for start nodes */}
      {!isStartNode && (
        <Handle
          type="target"
          position={Position.Top}
          style={{
            background: nodeConfig.color,
            width: 12,
            height: 12,
            border: `2px solid ${theme.palette.background.paper}`
          }}
        />
      )}
      
      <Card
        sx={{
          minWidth: 180,
          maxWidth: 280,
          border: selected ? `2px solid ${theme.palette.primary.main}` : `1px solid ${theme.palette.divider}`,
          borderRadius: 2,
          boxShadow: selected ? theme.shadows[8] : theme.shadows[2],
          bgcolor: 'background.paper',
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: theme.shadows[6]
          }
        }}
      >
        <Box
          sx={{
            height: 4,
            bgcolor: nodeConfig.color,
            borderRadius: '8px 8px 0 0'
          }}
        />
        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 1,
                bgcolor: `${nodeConfig.color}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <NodeIcon size={18} color={nodeConfig.color} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle2" noWrap fontWeight={600}>
                {data.label}
              </Typography>
              {data.description && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  {data.description}
                </Typography>
              )}
              {isTagNode && !data.description && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  {tagAction === 'add' ? 'Adicionar' : 'Remover'}
                </Typography>
              )}
              {isTicketNode && !data.description && ticketQueue && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  → {ticketQueue.name}
                </Typography>
              )}
              {isLaneNode && !data.description && (nodeLane || isDefaultLane) && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  → {isDefaultLane ? 'Em aberto' : nodeLane?.name}
                </Typography>
              )}
              {isCallFlowNode && !data.description && callFlowName && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  → {callFlowName}
                </Typography>
              )}
            </Box>
          </Stack>
          
          {/* Tag Node Preview */}
          {isTagNode && nodeTags.length > 0 && (
            <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {nodeTags.slice(0, 4).map((tag) => (
                <Chip
                  key={tag.id}
                  label={tag.name}
                  size="small"
                  style={{
                    backgroundColor: tag.color,
                    color: getContrastText(tag.color)
                  }}
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    fontWeight: 500,
                    '& .MuiChip-label': {
                      px: 0.75
                    }
                  }}
                />
              ))}
              {nodeTags.length > 4 && (
                <Chip
                  label={`+${nodeTags.length - 4}`}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    bgcolor: theme.palette.grey[500],
                    color: '#fff',
                    '& .MuiChip-label': {
                      px: 0.75
                    }
                  }}
                />
              )}
            </Box>
          )}
          
          {/* Ticket Node Preview - Queue & User */}
          {isTicketNode && ticketQueue && (
            <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              <Chip
                label={ticketQueue.name}
                size="small"
                icon={<IconUsers size={12} />}
                style={{
                  backgroundColor: ticketQueue.color,
                  color: '#fff'
                }}
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  '& .MuiChip-icon': {
                    color: '#fff'
                  }
                }}
              />
              {ticketUser && (
                <Chip
                  label={ticketUser.name}
                  size="small"
                  icon={<IconUserCircle size={12} />}
                  sx={{
                    height: 22,
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    bgcolor: theme.palette.grey[600],
                    color: '#fff',
                    '& .MuiChip-icon': {
                      color: '#fff'
                    }
                  }}
                />
              )}
            </Box>
          )}
          
          {/* Lane Node Preview */}
          {isLaneNode && (nodeLane || isDefaultLane) && (
            <Box sx={{ mt: 1 }}>
              <Chip
                label={isDefaultLane ? 'Em aberto (Padrão)' : nodeLane?.name}
                size="small"
                icon={<IconCategory size={12} />}
                style={nodeLane?.color ? {
                  backgroundColor: nodeLane.color,
                  color: '#fff'
                } : undefined}
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  ...(!nodeLane?.color && {
                    bgcolor: theme.palette.grey[600],
                    color: '#fff'
                  }),
                  '& .MuiChip-icon': {
                    color: '#fff'
                  }
                }}
              />
            </Box>
          )}
          
          {/* CallFlow Node Preview */}
          {isCallFlowNode && callFlowName && (
            <Box sx={{ mt: 1 }}>
              <Chip
                label={callFlowName}
                size="small"
                icon={<IconGitBranch size={12} />}
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  bgcolor: theme.palette.primary.main,
                  color: '#fff',
                  '& .MuiChip-icon': {
                    color: '#fff'
                  }
                }}
              />
            </Box>
          )}
          
          {/* Input Node Preview */}
          {isInputNode && (
            <Box sx={{ mt: 1 }}>
              {/* Mensagem truncada */}
              {(data.userMessage || data.message) && (
                <Typography 
                  variant="caption" 
                  color="text.secondary" 
                  sx={{ 
                    display: 'block',
                    fontSize: '0.65rem',
                    fontStyle: 'italic',
                    mb: 0.5,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  "{(data.userMessage || data.message).substring(0, 40)}{(data.userMessage || data.message).length > 40 ? '...' : ''}"
                </Typography>
              )}
              {/* Variável de destino */}
              {inputVariable && (
                <Chip
                  label={`Salvar em: {{${inputVariable}}}`}
                  size="small"
                  icon={<IconVariable size={12} />}
                  sx={{
                    height: 22,
                    fontSize: '0.65rem',
                    fontWeight: 500,
                    bgcolor: '#00BCD4',
                    color: '#fff',
                    '& .MuiChip-icon': {
                      color: '#fff'
                    }
                  }}
                />
              )}
            </Box>
          )}

          {/* SetVariable Node Preview */}
          {data.nodeType === 'setVariable' && data.variableName && (
            <Box sx={{ mt: 1 }}>
              <Chip
                label={`{{${data.variableName}}} = ${((data.value || data.variableValue || '')).substring(0, 15)}${((data.value || data.variableValue || '')).length > 15 ? '...' : ''}`}
                size="small"
                icon={<IconVariable size={12} />}
                sx={{
                  height: 22,
                  fontSize: '0.65rem',
                  fontWeight: 500,
                  bgcolor: '#795548',
                  color: '#fff',
                  '& .MuiChip-icon': { color: '#fff' }
                }}
              />
            </Box>
          )}

          {/* Interval Node Preview */}
          {data.nodeType === 'interval' && (
            <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              <Chip
                label={
                  data.intervalType === 'random' 
                    ? `${data.randomMin || 1}-${data.randomMax || 10} ${
                        data.timeUnit === 'seconds' ? 's' : 
                        data.timeUnit === 'hours' ? 'h' : 
                        data.timeUnit === 'days' ? 'd' : 'min'
                      }`
                    : data.intervalType === 'business_hours'
                    ? `${data.businessHoursStart || '09:00'} - ${data.businessHoursEnd || '18:00'}`
                    : data.intervalType === 'variable'
                    ? `{{${data.variableName || '?'}}}`
                    : `${data.fixedTime || 5} ${
                        data.timeUnit === 'seconds' ? 's' : 
                        data.timeUnit === 'hours' ? 'h' : 
                        data.timeUnit === 'days' ? 'd' : 'min'
                      }`
                }
                size="small"
                icon={
                  data.intervalType === 'business_hours' ? <IconCalendar size={12} /> :
                  data.intervalType === 'variable' ? <IconVariable size={12} /> :
                  <IconClock size={12} />
                }
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  bgcolor: '#FF9800',
                  color: '#fff',
                  '& .MuiChip-icon': {
                    color: '#fff'
                  }
                }}
              />
              {data.enableMaxExecutions && (
                <Chip
                  label={`Loop: ${data.maxExecutions || 10}x`}
                  size="small"
                  icon={<IconArrowsShuffle size={12} />}
                  sx={{
                    height: 22,
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    bgcolor: theme.palette.warning.dark,
                    color: '#fff',
                    '& .MuiChip-icon': {
                      color: '#fff'
                    }
                  }}
                />
              )}
            </Box>
          )}

          {/* Message Buffer Node Preview */}
          {data.nodeType === 'messageBuffer' && (
            <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              <Chip
                label={`${data.timeout || 3}s`}
                size="small"
                icon={<IconClock size={12} />}
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  bgcolor: '#EC4899',
                  color: '#fff',
                  '& .MuiChip-icon': {
                    color: '#fff'
                  }
                }}
              />
              <Chip
                label={`{{${data.outputVariable || 'buffer'}}}`}
                size="small"
                icon={<IconVariable size={12} />}
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  bgcolor: '#9C27B0',
                  color: '#fff',
                  '& .MuiChip-icon': {
                    color: '#fff'
                  }
                }}
              />
            </Box>
          )}

          {/* Classifier Node Preview */}
          {data.nodeType === 'classifier' && (
            <Box sx={{ mt: 1 }}>
              {/* Provider & Model */}
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
                <Chip
                  label={data.provider?.toUpperCase() || 'OPENAI'}
                  size="small"
                  icon={<IconRobot size={10} />}
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: '#8B5CF6',
                    color: '#fff',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
                {data.modelName && (
                  <Chip
                    label={data.modelName.split('-').slice(-2).join('-')}
                    size="small"
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 500,
                      bgcolor: theme.palette.grey[600],
                      color: '#fff',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
              </Stack>
              {/* Categories Preview - Show ALL */}
              {data.outputs && data.outputs.length > 0 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.25, mt: 0.5 }}>
                  {data.outputs.map((output, idx) => (
                    <Chip
                      key={output.id || idx}
                      label={(output.label || output.value).length > 8 
                        ? (output.label || output.value).substring(0, 8) + '…' 
                        : (output.label || output.value)}
                      size="small"
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(139, 92, 246, 0.3)' : 'rgba(139, 92, 246, 0.15)',
                        color: '#8B5CF6',
                        border: '1px solid rgba(139, 92, 246, 0.4)',
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  ))}
                </Box>
              )}
            </Box>
          )}

          {/* If Node Preview */}
          {data.nodeType === 'if' && (
            <Box sx={{ mt: 1 }}>
              {/* Conditions count */}
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Chip
                  label={`${(data.conditions || []).length} condição(ões)`}
                  size="small"
                  icon={<IconGitBranch size={10} />}
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: '#F97316',
                    color: '#fff',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
              </Stack>
              {/* First condition preview */}
              {data.conditions && data.conditions[0] && data.conditions[0].variable && (
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    mt: 0.5,
                    fontSize: '0.6rem',
                    color: 'text.secondary',
                    fontFamily: 'monospace',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {data.conditions[0].variable} {IF_OPERATORS.find(o => o.value === data.conditions[0].operator)?.label || '='} {data.conditions[0].value || '...'}
                </Typography>
              )}
              {/* Output labels */}
              <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
                {(data.conditions || [{ id: 'default' }]).map((cond, idx) => (
                  <Chip
                    key={cond.id || idx}
                    label={`Cond ${idx + 1}`}
                    size="small"
                    sx={{
                      height: 14,
                      fontSize: '0.5rem',
                      fontWeight: 600,
                      bgcolor: 'rgba(34, 197, 94, 0.2)',
                      color: '#22C55E',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                ))}
                <Chip
                  label="Senão"
                  size="small"
                  sx={{
                    height: 14,
                    fontSize: '0.5rem',
                    fontWeight: 600,
                    bgcolor: 'rgba(239, 68, 68, 0.2)',
                    color: '#EF4444',
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
              </Stack>
            </Box>
          )}

          {/* Randomizer Node Preview */}
          {data.nodeType === 'randomizer' && (
            <Box sx={{ mt: 1 }}>
              {/* Outputs count */}
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.5 }}>
                <Chip
                  label={`${(data.outputs || []).length} saídas`}
                  size="small"
                  icon={<IconDice size={10} />}
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: '#607D8B',
                    color: '#fff',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
              </Stack>
              {/* Outputs preview with percentages */}
              {data.outputs && data.outputs.length > 0 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.25 }}>
                  {data.outputs.map((output, idx) => {
                    const totalWeight = (data.outputs || []).reduce((sum, o) => sum + (o.weight || 0), 0);
                    const percentage = totalWeight > 0 ? ((output.weight / totalWeight) * 100).toFixed(0) : 0;
                    const colors = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
                    return (
                      <Chip
                        key={output.id || idx}
                        label={`${output.label?.substring(0, 6) || String.fromCharCode(65 + idx)} ${percentage}%`}
                        size="small"
                        sx={{
                          height: 16,
                          fontSize: '0.5rem',
                          fontWeight: 500,
                          bgcolor: `${colors[idx % colors.length]}20`,
                          color: colors[idx % colors.length],
                          border: `1px solid ${colors[idx % colors.length]}40`,
                          '& .MuiChip-label': { px: 0.5 }
                        }}
                      />
                    );
                  })}
                </Box>
              )}
            </Box>
          )}

          {/* Wallet Node Preview */}
          {data.nodeType === 'carteira' && (
            <Box sx={{ mt: 1 }}>
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.5 }}>
                <Chip
                  label={`${(data.userIds || []).length} usuários`}
                  size="small"
                  icon={<IconWallet size={10} />}
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: '#10B981',
                    color: '#fff',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
              </Stack>
              {/* Users preview */}
              {data.userNames && data.userNames.length > 0 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.25 }}>
                  {data.userNames.slice(0, 3).map((name, idx) => {
                    const colors = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
                    return (
                      <Chip
                        key={idx}
                        label={name?.substring(0, 8) || `User ${idx + 1}`}
                        size="small"
                        sx={{
                          height: 16,
                          fontSize: '0.5rem',
                          fontWeight: 500,
                          bgcolor: `${colors[idx % colors.length]}20`,
                          color: colors[idx % colors.length],
                          border: `1px solid ${colors[idx % colors.length]}40`,
                          '& .MuiChip-label': { px: 0.5 }
                        }}
                      />
                    );
                  })}
                  {data.userNames.length > 3 && (
                    <Chip
                      label={`+${data.userNames.length - 3}`}
                      size="small"
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(156, 163, 175, 0.2)',
                        color: '#9CA3AF',
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                </Box>
              )}
            </Box>
          )}

          {/* Schedule Node Preview */}
          {data.nodeType === 'schedule' && (
            <Box sx={{ mt: 1 }}>
              <Chip
                label={
                  data.scheduleType === 'weekly' && data.daysOfWeek?.length > 0
                    ? `${data.daysOfWeek.map(d => ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d]).join(', ')} ${data.scheduleAt || '12:00'}`
                    : data.scheduleType === 'monthly'
                    ? `Dia ${data.dayOfMonth || 1} às ${data.scheduleAt || '12:00'}`
                    : `A cada ${data.days || 1}d às ${data.scheduleAt || '12:00'}`
                }
                size="small"
                icon={<IconClock size={10} />}
                sx={{
                  height: 18,
                  fontSize: '0.55rem',
                  fontWeight: 500,
                  bgcolor: 'rgba(245, 158, 11, 0.15)',
                  color: '#F59E0B',
                  '& .MuiChip-icon': { color: '#F59E0B', fontSize: 10 },
                  '& .MuiChip-label': { px: 0.5 }
                }}
              />
            </Box>
          )}

          {/* HTTP Node Preview */}
          {data.nodeType === 'http' && (
            <Box sx={{ mt: 1 }}>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {/* HTTP Method */}
                <Chip
                  label={data.method || 'GET'}
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: data.method === 'GET' ? 'rgba(16, 185, 129, 0.15)' :
                             data.method === 'POST' ? 'rgba(59, 130, 246, 0.15)' :
                             data.method === 'PUT' ? 'rgba(245, 158, 11, 0.15)' :
                             data.method === 'DELETE' ? 'rgba(239, 68, 68, 0.15)' :
                             'rgba(139, 92, 246, 0.15)',
                    color: data.method === 'GET' ? '#10B981' :
                           data.method === 'POST' ? '#3B82F6' :
                           data.method === 'PUT' ? '#F59E0B' :
                           data.method === 'DELETE' ? '#EF4444' :
                           '#8B5CF6',
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
                {/* URL truncated */}
                {data.url && (
                  <Chip
                    label={data.url.length > 25 ? data.url.substring(0, 25) + '...' : data.url}
                    size="small"
                    icon={<IconApi size={10} />}
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 500,
                      bgcolor: theme.palette.grey[600],
                      color: '#fff',
                      '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
              </Stack>
            </Box>
          )}

          {/* Agendamento API Node Preview */}
          {data.nodeType === 'agendamento' && (
            <Box sx={{ mt: 1 }}>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {data.operation && (
                  <>
                    <Chip
                      label={AGENDAMENTO_OPERATIONS.find(op => op.value === data.operation)?.method || 'GET'}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.55rem',
                        fontWeight: 600,
                        bgcolor: data.operation?.includes('criar') || data.operation?.includes('gerar') ? 'rgba(59, 130, 246, 0.15)' :
                                 data.operation?.includes('cancelar') || data.operation?.includes('excluir') ? 'rgba(239, 68, 68, 0.15)' :
                                 'rgba(16, 185, 129, 0.15)',
                        color: data.operation?.includes('criar') || data.operation?.includes('gerar') ? '#3B82F6' :
                               data.operation?.includes('cancelar') || data.operation?.includes('excluir') ? '#EF4444' :
                               '#10B981',
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                    <Chip
                      label={AGENDAMENTO_OPERATIONS.find(op => op.value === data.operation)?.label || data.operation}
                      size="small"
                      icon={<IconCalendar size={10} />}
                      sx={{
                        height: 18,
                        fontSize: '0.55rem',
                        fontWeight: 500,
                        bgcolor: '#06B6D4',
                        color: '#fff',
                        '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  </>
                )}
              </Stack>
            </Box>
          )}

          {/* Grupo WhatsApp Node Preview */}
          {data.nodeType === 'grupo' && (
            <Box sx={{ mt: 1 }}>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {data.operation && (
                  <>
                    <Chip
                      label={GRUPO_OPERATIONS.find(op => op.value === data.operation)?.method || 'GET'}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.55rem',
                        fontWeight: 600,
                        bgcolor: data.operation?.includes('criar') || data.operation?.includes('adicionar') ? 'rgba(59, 130, 246, 0.15)' :
                                 data.operation?.includes('remover') || data.operation?.includes('sair') || data.operation?.includes('revogar') ? 'rgba(239, 68, 68, 0.15)' :
                                 data.operation?.includes('promover') || data.operation?.includes('rebaixar') || data.operation?.includes('atualizar') ? 'rgba(255, 152, 0, 0.15)' :
                                 'rgba(16, 185, 129, 0.15)',
                        color: data.operation?.includes('criar') || data.operation?.includes('adicionar') ? '#3B82F6' :
                               data.operation?.includes('remover') || data.operation?.includes('sair') || data.operation?.includes('revogar') ? '#EF4444' :
                               data.operation?.includes('promover') || data.operation?.includes('rebaixar') || data.operation?.includes('atualizar') ? '#FF9800' :
                               '#10B981',
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                    <Chip
                      label={GRUPO_OPERATIONS.find(op => op.value === data.operation)?.label || data.operation}
                      size="small"
                      icon={<IconUsers size={10} />}
                      sx={{
                        height: 18,
                        fontSize: '0.55rem',
                        fontWeight: 500,
                        bgcolor: '#10B981',
                        color: '#fff',
                        '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  </>
                )}
              </Stack>
            </Box>
          )}

          {/* IA Agent Node Preview */}
          {data.nodeType === 'iaAgent' && (
            <Box sx={{ mt: 1 }}>
              {/* Provider & Model */}
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
                <Chip
                  label={data.provider?.toUpperCase() || 'OPENAI'}
                  size="small"
                  icon={<IconRobot size={10} />}
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: '#EC4899',
                    color: '#fff',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
                {data.modelName && (
                  <Chip
                    label={data.modelName.split('-').slice(-2).join('-')}
                    size="small"
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 500,
                      bgcolor: theme.palette.grey[600],
                      color: '#fff',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
              </Stack>
              {/* Features indicators */}
              <Stack direction="row" spacing={0.25} flexWrap="wrap" useFlexGap>
                {data.enableMemory && (
                  <Chip
                    label="Memória"
                    size="small"
                    sx={{
                      height: 14,
                      fontSize: '0.5rem',
                      fontWeight: 500,
                      bgcolor: 'rgba(236, 72, 153, 0.15)',
                      color: '#EC4899',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
                {data.autonomousConfig?.enabled && (
                  <Chip
                    label="Autônomo"
                    size="small"
                    sx={{
                      height: 14,
                      fontSize: '0.5rem',
                      fontWeight: 500,
                      bgcolor: 'rgba(139, 92, 246, 0.15)',
                      color: '#8B5CF6',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
                {data.audioConfig?.enabled && (
                  <Chip
                    label="STT"
                    size="small"
                    sx={{
                      height: 14,
                      fontSize: '0.5rem',
                      fontWeight: 500,
                      bgcolor: 'rgba(59, 130, 246, 0.15)',
                      color: '#3B82F6',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
                {data.ttsConfig?.enabled && (
                  <Chip
                    label="TTS"
                    size="small"
                    sx={{
                      height: 14,
                      fontSize: '0.5rem',
                      fontWeight: 500,
                      bgcolor: 'rgba(34, 197, 94, 0.15)',
                      color: '#22C55E',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
              </Stack>
              {/* Autonomous mode outputs preview */}
              {data.autonomousConfig?.enabled && (
                <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
                  <Chip
                    label="Loop Autônomo"
                    size="small"
                    sx={{
                      height: 14,
                      fontSize: '0.5rem',
                      fontWeight: 600,
                      bgcolor: 'rgba(236, 72, 153, 0.2)',
                      color: '#EC4899',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                </Stack>
              )}
            </Box>
          )}

          {/* Message Node Preview */}
          {data.nodeType === 'singleBlock' && (
            <Box sx={{ mt: 1 }}>
              {/* Elements count and types */}
              {data.elements && data.elements.length > 0 && (
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  <Chip
                    label={`${data.elements.length} elemento${data.elements.length > 1 ? 's' : ''}`}
                    size="small"
                    icon={<IconMessage size={10} />}
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 600,
                      bgcolor: '#2196F3',
                      color: '#fff',
                      '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                  {/* Show element type icons */}
                  {data.elements.filter(el => el.type === 'text').length > 0 && (
                    <Chip
                      label={`${data.elements.filter(el => el.type === 'text').length} texto`}
                      size="small"
                      icon={<IconMessage size={10} />}
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(33, 150, 243, 0.15)',
                        color: '#2196F3',
                        '& .MuiChip-icon': { color: '#2196F3', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                  {data.elements.filter(el => el.type === 'image').length > 0 && (
                    <Chip
                      label={`${data.elements.filter(el => el.type === 'image').length} img`}
                      size="small"
                      icon={<IconPhoto size={10} />}
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(76, 175, 80, 0.15)',
                        color: '#4CAF50',
                        '& .MuiChip-icon': { color: '#4CAF50', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                  {data.elements.filter(el => el.type === 'audio').length > 0 && (
                    <Chip
                      label={`${data.elements.filter(el => el.type === 'audio').length} áudio`}
                      size="small"
                      icon={<IconMicrophone size={10} />}
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(156, 39, 176, 0.15)',
                        color: '#9C27B0',
                        '& .MuiChip-icon': { color: '#9C27B0', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                  {data.elements.filter(el => el.type === 'video').length > 0 && (
                    <Chip
                      label={`${data.elements.filter(el => el.type === 'video').length} vídeo`}
                      size="small"
                      icon={<IconVideo size={10} />}
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(244, 67, 54, 0.15)',
                        color: '#F44336',
                        '& .MuiChip-icon': { color: '#F44336', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                  {data.elements.filter(el => el.type === 'file').length > 0 && (
                    <Chip
                      label={`${data.elements.filter(el => el.type === 'file').length} arquivo`}
                      size="small"
                      icon={<IconFile size={10} />}
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(255, 152, 0, 0.15)',
                        color: '#FF9800',
                        '& .MuiChip-icon': { color: '#FF9800', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                  {data.elements.filter(el => el.type === 'interval').length > 0 && (
                    <Chip
                      label={`${data.elements.filter(el => el.type === 'interval').length} intervalo`}
                      size="small"
                      icon={<IconClock size={10} />}
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(96, 125, 139, 0.15)',
                        color: '#607D8B',
                        '& .MuiChip-icon': { color: '#607D8B', fontSize: 10 },
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                </Stack>
              )}
            </Box>
          )}

          {/* Menu Node Preview */}
          {data.nodeType === 'menu' && (() => {
            const menuOpts = data.arrayOption || data.options || [];
            return (
              <Box sx={{ mt: 1 }}>
                {/* Options count */}
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.5 }}>
                  <Chip
                    label={`${menuOpts.length} opções`}
                    size="small"
                    icon={<IconList size={10} />}
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 600,
                      bgcolor: '#00BCD4',
                      color: '#fff',
                      '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                  <Chip
                    label={data.identifierType === 'emojis' ? 'Emojis' : 'Números'}
                    size="small"
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 500,
                      bgcolor: theme.palette.grey[600],
                      color: '#fff',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                </Stack>
                {/* Options preview */}
                {menuOpts.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.25 }}>
                    {menuOpts.slice(0, 4).map((option, idx) => {
                      const identifier = option.identifier || (data.identifierType === 'emojis' 
                        ? ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'][idx] || `${idx + 1}️⃣`
                        : `${idx + 1}`);
                      const optText = option.value || option.text || '';
                      return (
                        <Chip
                          key={option.number || option.id || idx}
                          label={`${identifier} ${optText.substring(0, 8)}${optText.length > 8 ? '...' : ''}`}
                          size="small"
                          sx={{
                            height: 16,
                            fontSize: '0.5rem',
                            fontWeight: 500,
                            bgcolor: 'rgba(0, 188, 212, 0.15)',
                            color: '#00BCD4',
                            border: '1px solid rgba(0, 188, 212, 0.4)',
                            '& .MuiChip-label': { px: 0.5 }
                          }}
                        />
                      );
                    })}
                    {menuOpts.length > 4 && (
                      <Chip
                        label={`+${menuOpts.length - 4}`}
                        size="small"
                        sx={{
                          height: 16,
                          fontSize: '0.5rem',
                          fontWeight: 500,
                          bgcolor: 'rgba(156, 163, 175, 0.2)',
                          color: '#9CA3AF',
                          '& .MuiChip-label': { px: 0.5 }
                        }}
                      />
                    )}
                  </Box>
                )}
              </Box>
            );
          })()}

          {/* Dynamic Menu Node Preview */}
          {data.nodeType === 'dynamicMenu' && (
            <Box sx={{ mt: 1 }}>
              <Stack spacing={0.5}>
                <Chip
                  label={`Fonte: {{${data.sourceVariable || 'items'}}}`}
                  size="small"
                  icon={<IconVariable size={10} />}
                  sx={{
                    height: 18,
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    bgcolor: '#673AB7',
                    color: '#fff',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 10 },
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  <Chip
                    label={data.identifierType === 'emojis' ? 'Emojis' : 'Números'}
                    size="small"
                    sx={{
                      height: 16,
                      fontSize: '0.5rem',
                      fontWeight: 500,
                      bgcolor: 'rgba(103, 58, 183, 0.15)',
                      color: '#673AB7',
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                  {data.labelField && (
                    <Chip
                      label={`Label: ${data.labelField}`}
                      size="small"
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(103, 58, 183, 0.15)',
                        color: '#673AB7',
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                  {data.saveToVariable && (
                    <Chip
                      label={`→ {{${data.saveToVariable}}}`}
                      size="small"
                      sx={{
                        height: 16,
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        bgcolor: 'rgba(0, 188, 212, 0.15)',
                        color: '#00BCD4',
                        '& .MuiChip-label': { px: 0.5 }
                      }}
                    />
                  )}
                </Stack>
              </Stack>
            </Box>
          )}

          {/* End Node Preview */}
          {data.nodeType === 'end' && (
            <Box sx={{ mt: 1 }}>
              <Stack spacing={0.5}>
                {(data.action || (data.closeTicket ? 'close_ticket' : 'stop_flow')) && (
                  <Chip
                    label={
                      (data.action || (data.closeTicket ? 'close_ticket' : 'stop_flow')) === 'close_ticket' ? 'Finalizar conversa' :
                      (data.action || '') === 'stop_flow' ? 'Parar fluxo' :
                      (data.action || '') === 'stop_flow_and_close' ? 'Parar fluxo e finalizar' :
                      'Finalizar conversa'
                    }
                    size="small"
                    icon={<IconCircleCheck size={10} />}
                    sx={{
                      height: 18,
                      fontSize: '0.55rem',
                      fontWeight: 600,
                      bgcolor: 'rgba(34, 197, 94, 0.15)',
                      color: '#22C55E',
                      '& .MuiChip-icon': { 
                        color: '#22C55E',
                        fontSize: 10 
                      },
                      '& .MuiChip-label': { px: 0.5 }
                    }}
                  />
                )}
                {data.message && (
                  <Typography 
                    variant="caption" 
                    color="text.secondary" 
                    sx={{ 
                      fontSize: '0.6rem',
                      fontStyle: 'italic',
                      display: 'block',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    "{data.message.substring(0, 30)}{data.message.length > 30 ? '...' : ''}"
                  </Typography>
                )}
              </Stack>
            </Box>
          )}
        </CardContent>
      </Card>
      
      {/* Output Handles */}
      {!isEndNode && data.nodeType === 'if' ? (
        // Dynamic handles for if node - one per condition + "Senão"
        (() => {
          const conditions = data.conditions || [];
          // Total handles = conditions + 1 (senão)
          const totalHandles = Math.max(conditions.length, 1) + 1;
          const handles = [];
          
          // One handle per condition
          for (let i = 0; i < Math.max(conditions.length, 1); i++) {
            const spacing = 100 / (totalHandles + 1);
            const leftPosition = `${spacing * (i + 1)}%`;
            handles.push(
              <Box
                key={`output-${i}`}
                sx={{
                  position: 'absolute',
                  bottom: 0,
                  left: leftPosition,
                  transform: 'translate(-50%, 50%)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  zIndex: 5,
                  '&:hover .handle-label': {
                    opacity: 1,
                    transform: 'translateY(0)'
                  }
                }}
              >
                <Handle
                  type="source"
                  position={Position.Bottom}
                  id={`output-${i}`}
                  style={{
                    position: 'relative',
                    background: '#22C55E',
                    width: 12,
                    height: 12,
                    border: `2px solid ${theme.palette.background.paper}`,
                    cursor: 'pointer'
                  }}
                />
                <Box
                  className="handle-label"
                  sx={{
                    position: 'absolute',
                    top: '100%',
                    mt: 0.5,
                    px: 1,
                    py: 0.25,
                    bgcolor: 'rgba(34, 197, 94, 0.9)',
                    borderRadius: 1,
                    opacity: 0,
                    transform: 'translateY(-4px)',
                    transition: 'all 0.2s ease',
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                    zIndex: 100
                  }}
                >
                  <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#fff' }}>
                    {`Condição ${i + 1}`}
                  </Typography>
                </Box>
              </Box>
            );
          }
          
          // "Senão" handle (last one)
          const senaoIndex = Math.max(conditions.length, 1);
          const senaoSpacing = 100 / (totalHandles + 1);
          const senaoLeft = `${senaoSpacing * (senaoIndex + 1)}%`;
          handles.push(
            <Box
              key={`output-${senaoIndex}`}
              sx={{
                position: 'absolute',
                bottom: 0,
                left: senaoLeft,
                transform: 'translate(-50%, 50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 5,
                '&:hover .handle-label': {
                  opacity: 1,
                  transform: 'translateY(0)'
                }
              }}
            >
              <Handle
                type="source"
                position={Position.Bottom}
                id={`output-${senaoIndex}`}
                style={{
                  position: 'relative',
                  background: '#EF4444',
                  width: 12,
                  height: 12,
                  border: `2px solid ${theme.palette.background.paper}`,
                  cursor: 'pointer'
                }}
              />
              <Box
                className="handle-label"
                sx={{
                  position: 'absolute',
                  top: '100%',
                  mt: 0.5,
                  px: 1,
                  py: 0.25,
                  bgcolor: 'rgba(239, 68, 68, 0.9)',
                  borderRadius: 1,
                  opacity: 0,
                  transform: 'translateY(-4px)',
                  transition: 'all 0.2s ease',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                  zIndex: 100
                }}
              >
                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#fff' }}>
                  Senão
                </Typography>
              </Box>
            </Box>
          );
          
          return handles;
        })()
      ) : !isEndNode && data.nodeType === 'classifier' && data.outputs && data.outputs.length > 0 ? (
        // Multiple handles for classifier node - one per category
        data.outputs.map((output, index) => {
          const totalOutputs = data.outputs.length;
          const spacing = 100 / (totalOutputs + 1);
          const leftPosition = `${spacing * (index + 1)}%`;
          const label = output.label || output.value;
          return (
            <Box
              key={output.id || index}
              sx={{
                position: 'absolute',
                bottom: 0,
                left: leftPosition,
                transform: 'translate(-50%, 50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 5,
                '&:hover .handle-label': {
                  opacity: 1,
                  transform: 'translateY(0)'
                }
              }}
            >
              <Handle
                type="source"
                position={Position.Bottom}
                id={output.value || `output-${index}`}
                style={{
                  position: 'relative',
                  background: '#8B5CF6',
                  width: 12,
                  height: 12,
                  border: `2px solid ${theme.palette.background.paper}`,
                  cursor: 'pointer'
                }}
              />
              {/* Label on hover */}
              <Box
                className="handle-label"
                sx={{
                  position: 'absolute',
                  top: '100%',
                  mt: 0.5,
                  px: 1,
                  py: 0.25,
                  bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 1,
                  opacity: 0,
                  transform: 'translateY(-4px)',
                  transition: 'all 0.2s ease',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                  zIndex: 100
                }}
              >
                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 500 }}>
                  {label}
                </Typography>
              </Box>
            </Box>
          );
        })
      ) : !isEndNode && data.nodeType === 'randomizer' && data.outputs && data.outputs.length > 0 ? (
        // Multiple handles for randomizer node - one per output
        data.outputs.map((output, index) => {
          const totalOutputs = data.outputs.length;
          const spacing = 100 / (totalOutputs + 1);
          const leftPosition = `${spacing * (index + 1)}%`;
          const label = output.label || `Saída ${String.fromCharCode(65 + index)}`;
          const colors = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
          const handleColor = colors[index % colors.length];
          return (
            <Box
              key={output.id || index}
              sx={{
                position: 'absolute',
                bottom: 0,
                left: leftPosition,
                transform: 'translate(-50%, 50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 5,
                '&:hover .handle-label': {
                  opacity: 1,
                  transform: 'translateY(0)'
                }
              }}
            >
              <Handle
                type="source"
                position={Position.Bottom}
                id={`a${index + 1}`}
                style={{
                  position: 'relative',
                  background: handleColor,
                  width: 12,
                  height: 12,
                  border: `2px solid ${theme.palette.background.paper}`,
                  cursor: 'pointer'
                }}
              />
              {/* Label on hover */}
              <Box
                className="handle-label"
                sx={{
                  position: 'absolute',
                  top: '100%',
                  mt: 0.5,
                  px: 1,
                  py: 0.25,
                  bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 1,
                  opacity: 0,
                  transform: 'translateY(-4px)',
                  transition: 'all 0.2s ease',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                  zIndex: 100
                }}
              >
                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 500 }}>
                  {label}
                </Typography>
              </Box>
            </Box>
          );
        })
      ) : !isEndNode && data.nodeType === 'iaAgent' && data.autonomousConfig?.enabled ? (
        // Autonomous mode: Loop indicator + Side fallback handle
        <>
          {/* Loop indicator at bottom center */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              transform: 'translate(-50%, 50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              zIndex: 5
            }}
          >
            <Box
              sx={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                bgcolor: '#EC4899',
                border: `2px solid ${theme.palette.background.paper}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'spin 2s linear infinite',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' }
                }
              }}
            >
              <IconArrowsShuffle size={10} color="#fff" />
            </Box>
            <Typography
              variant="caption"
              sx={{
                position: 'absolute',
                top: '100%',
                mt: 0.5,
                fontSize: '0.6rem',
                fontWeight: 600,
                color: '#EC4899',
                whiteSpace: 'nowrap',
                textAlign: 'center'
              }}
            >
              Modo Autônomo
            </Typography>
          </Box>

          {/* Fallback handle on the right side */}
          {data.autonomousConfig?.enableFallback !== false && (
            <Box
              sx={{
                position: 'absolute',
                right: 0,
                top: '50%',
                transform: 'translate(50%, -50%)',
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                zIndex: 5
              }}
            >
              <Handle
                type="source"
                position={Position.Right}
                id="fallback"
                style={{
                  position: 'relative',
                  background: '#EF4444',
                  width: 12,
                  height: 12,
                  border: `2px solid ${theme.palette.background.paper}`,
                  cursor: 'pointer'
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  position: 'absolute',
                  left: '100%',
                  ml: 1,
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  color: '#EF4444',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none'
                }}
              >
                Fallback
              </Typography>
            </Box>
          )}
        </>
      ) : !isEndNode && data.nodeType === 'menu' && (() => { const menuOpts = data.arrayOption || data.options || []; return menuOpts.length > 0; })() ? (
        // Multiple handles for menu node - one per option
        (() => {
          const menuOpts = data.arrayOption || data.options || [];
          return menuOpts.map((option, index) => {
            const totalOutputs = menuOpts.length;
            const spacing = 100 / (totalOutputs + 1);
            const leftPosition = `${spacing * (index + 1)}%`;
            const number = option.number || (index + 1);
            const identifier = option.identifier || (data.identifierType === 'emojis' 
              ? ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'][index] || `${index + 1}️⃣`
              : `${index + 1}`);
            const optText = option.value || option.text || '(vazio)';
            const label = `${identifier} ${optText}`;
            return (
              <Box
                key={option.number || option.id || index}
                sx={{
                  position: 'absolute',
                  bottom: 0,
                  left: leftPosition,
                  transform: 'translate(-50%, 50%)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  zIndex: 5,
                  '&:hover .handle-label': {
                    opacity: 1,
                    transform: 'translateY(0)'
                  }
                }}
              >
                <Handle
                  type="source"
                  position={Position.Bottom}
                  id={`a${number}`}
                  style={{
                    position: 'relative',
                    background: '#00BCD4',
                    width: 12,
                    height: 12,
                    border: `2px solid ${theme.palette.background.paper}`,
                    cursor: 'pointer'
                  }}
                />
                <Box
                  className="handle-label"
                  sx={{
                    position: 'absolute',
                    top: '100%',
                    mt: 0.5,
                    px: 1,
                    py: 0.25,
                    bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 1,
                    opacity: 0,
                    transform: 'translateY(-4px)',
                    transition: 'all 0.2s ease',
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                    zIndex: 100
                  }}
                >
                  <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 500 }}>
                    {label}
                  </Typography>
                </Box>
              </Box>
            );
          });
        })()
      ) : !isEndNode && data.nodeType === 'dynamicMenu' ? (
        // Single handle for dynamic menu (options are generated at runtime)
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            left: '50%',
            transform: 'translate(-50%, 50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            zIndex: 5,
            '&:hover .handle-label': {
              opacity: 1,
              transform: 'translateY(0)'
            }
          }}
        >
          <Handle
            type="source"
            position={Position.Bottom}
            id="dynamic"
            style={{
              position: 'relative',
              background: '#673AB7',
              width: 12,
              height: 12,
              border: `2px solid ${theme.palette.background.paper}`,
              cursor: 'pointer'
            }}
          />
          <Box
            className="handle-label"
            sx={{
              position: 'absolute',
              top: '100%',
              mt: 0.5,
              px: 1,
              py: 0.25,
              bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: 1,
              opacity: 0,
              transform: 'translateY(-4px)',
              transition: 'all 0.2s ease',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 100
            }}
          >
            <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 500 }}>
              Opções Dinâmicas
            </Typography>
          </Box>
        </Box>
      ) : !isEndNode && data.nodeType === 'carteira' && data.userIds && data.userIds.length > 0 ? (
        // Multiple handles for carteira node - one per user + fallback
        [...(data.userIds || []).map((userId, index) => ({
          id: `user_${index}`,
          label: data.userNames?.[index] || `Usuário ${index + 1}`,
          type: 'user'
        })), { id: 'fallback', label: 'Outros', type: 'fallback' }].map((output, index, arr) => {
          const totalOutputs = arr.length;
          const spacing = 100 / (totalOutputs + 1);
          const leftPosition = `${spacing * (index + 1)}%`;
          const colors = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
          const handleColor = output.type === 'fallback' ? '#9CA3AF' : colors[index % colors.length];
          return (
            <Box
              key={output.id}
              sx={{
                position: 'absolute',
                bottom: 0,
                left: leftPosition,
                transform: 'translate(-50%, 50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 5,
                '&:hover .handle-label': {
                  opacity: 1,
                  transform: 'translateY(0)'
                }
              }}
            >
              <Handle
                type="source"
                position={Position.Bottom}
                id={output.id}
                style={{
                  position: 'relative',
                  background: handleColor,
                  width: 12,
                  height: 12,
                  border: `2px solid ${theme.palette.background.paper}`,
                  cursor: 'pointer'
                }}
              />
              <Box
                className="handle-label"
                sx={{
                  position: 'absolute',
                  top: '100%',
                  mt: 0.5,
                  px: 1,
                  py: 0.25,
                  bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 1,
                  opacity: 0,
                  transform: 'translateY(-4px)',
                  transition: 'all 0.2s ease',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                  zIndex: 100
                }}
              >
                <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 500 }}>
                  {output.label}
                </Typography>
              </Box>
            </Box>
          );
        })
      ) : !isEndNode && (
        // Single handle for other nodes
        <Handle
          type="source"
          position={Position.Bottom}
          style={{
            background: nodeConfig.color,
            width: 12,
            height: 12,
            border: `2px solid ${theme.palette.background.paper}`
          }}
        />
      )}
    </>
  );
};

// ==============================|| NODE TYPES ||============================== //

const nodeTypes = {
  custom: CustomNode
};

// ==============================|| EDGE STYLES ||============================== //

const defaultEdgeOptions = {
  type: 'deletable',
  animated: true,
  style: { strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed }
};

// ==============================|| CUSTOM EDGE WITH DELETE BUTTON ||============================== //

const DeletableEdge = ({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style, markerEnd, selected }) => {
  const [edgePath, labelX, labelY] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
      {selected && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
              zIndex: 10
            }}
          >
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                // Dispatch a custom event to delete this edge
                document.dispatchEvent(new CustomEvent('deleteEdge', { detail: { edgeId: id } }));
              }}
              sx={{
                width: 22,
                height: 22,
                bgcolor: 'error.main',
                color: '#fff',
                '&:hover': { bgcolor: 'error.dark' },
                boxShadow: 2
              }}
            >
              <IconX size={12} />
            </IconButton>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

const edgeTypes = {
  deletable: DeletableEdge
};

// ==============================|| NODES PANEL ||============================== //

const NodesPanel = ({ onDragStart }) => {
  const theme = useTheme();
  const [expandedCategories, setExpandedCategories] = useState(['basic']);

  const toggleCategory = (categoryId) => {
    setExpandedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  return (
    <Box sx={{ p: 1.5 }}>
      <List disablePadding>
        {NODE_CATEGORIES.map((category) => {
          const CategoryIcon = category.icon;
          const isExpanded = expandedCategories.includes(category.id);
          
          return (
            <Box key={category.id} sx={{ mb: 1 }}>
              <ListItemButton
                onClick={() => toggleCategory(category.id)}
                sx={{
                  borderRadius: 1,
                  bgcolor: isExpanded ? `${category.color}10` : 'transparent',
                  '&:hover': { bgcolor: `${category.color}15` }
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <CategoryIcon size={20} color={category.color} />
                </ListItemIcon>
                <ListItemText
                  primary={category.label}
                  primaryTypographyProps={{ fontWeight: 500, fontSize: '0.875rem' }}
                />
                {isExpanded ? <IconChevronDown size={18} /> : <IconChevronRight size={18} />}
              </ListItemButton>
              
              <Collapse in={isExpanded}>
                <List disablePadding sx={{ pl: 2, pt: 0.5 }}>
                  {category.nodes.map((node) => {
                    const NodeIcon = node.icon;
                    return (
                      <ListItem
                        key={node.type}
                        disablePadding
                        sx={{ mb: 0.5 }}
                        draggable
                        onDragStart={(e) => onDragStart(e, node)}
                      >
                        <ListItemButton
                          sx={{
                            borderRadius: 1,
                            border: `1px solid ${theme.palette.divider}`,
                            cursor: 'grab',
                            '&:hover': {
                              bgcolor: `${node.color}10`,
                              borderColor: node.color
                            },
                            '&:active': { cursor: 'grabbing' }
                          }}
                        >
                          <ListItemIcon sx={{ minWidth: 32 }}>
                            <NodeIcon size={18} color={node.color} />
                          </ListItemIcon>
                          <ListItemText
                            primary={node.label}
                            primaryTypographyProps={{ fontSize: '0.8rem' }}
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
              </Collapse>
            </Box>
          );
        })}
      </List>
    </Box>
  );
};

// ==============================|| FLOW CANVAS ||============================== //

const FlowCanvas = forwardRef(({ flow, onSave, onEditNode, onSavingChange }, ref) => {
  const theme = useTheme();
  const { mode } = useColorScheme();
  const reactFlowWrapper = useRef(null);
  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const { project, fitView, zoomIn, zoomOut, setCenter } = useReactFlow();
  
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [variables, setVariables] = useState({});

  // Notify parent of saving state changes
  const setIsSavingWithCallback = useCallback((val) => {
    setIsSaving(val);
    onSavingChange?.(val);
  }, [onSavingChange]);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testMessages, setTestMessages] = useState([]);
  const [testInput, setTestInput] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState(null);
  const [copiedNodes, setCopiedNodes] = useState([]);

  // Reactive background color based on theme
  const flowBackground = useMemo(() => {
    return mode === 'dark' ? '#111936' : '#ffffff';
  }, [mode]);

  // Reactive dots color based on theme
  const dotsColor = useMemo(() => {
    return mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
  }, [mode]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [testMessages]);

  // Load flow data
  useEffect(() => {
    if (flow) {
      loadFlowData();
    }
  }, [flow?.id]);

  const loadFlowData = async () => {
    try {
      const { data } = await api.get(`/flowbuilder/flow/${flow.id}`);
      if (data?.flow) {
        const loadedNodes = (data.flow.nodes || []).map(n => {
          // Preservar o tipo real do node em data.nodeType, usar 'custom' para React Flow
          const realType = n.data?.nodeType || n.type;
          return {
            ...n,
            type: 'custom',
            data: { ...n.data, nodeType: realType }
          };
        });
        
        const loadedEdges = (data.flow.connections || []).map(conn => ({
          id: conn.id,
          source: conn.source,
          target: conn.target,
          sourceHandle: conn.sourceHandle,
          targetHandle: conn.targetHandle,
          ...defaultEdgeOptions
        }));
        
        setNodes(loadedNodes.length > 0 ? loadedNodes : getInitialNodes());
        setEdges(loadedEdges);
        setVariables(data.variables || {});
        
        setTimeout(() => fitView({ padding: 0.2 }), 100);
      } else {
        setNodes(getInitialNodes());
        setEdges([]);
      }
    } catch (error) {
      console.error('Erro ao carregar fluxo:', error);
      setNodes(getInitialNodes());
      setEdges([]);
    }
  };

  const getInitialNodes = () => [
    {
      id: 'start-1',
      type: 'custom',
      position: { x: 250, y: 100 },
      data: { 
        label: 'Início',
        nodeType: 'start',
        description: 'Início do fluxo'
      }
    }
  ];

  // Auto-save with debounce
  const debouncedSave = useMemo(
    () => debounce(async (currentNodes, currentEdges) => {
      if (!flow?.id) return;
      
      try {
        // Restaurar o tipo real do node (data.nodeType) antes de enviar ao backend
        const nodesToSave = currentNodes.map(n => ({
          ...n,
          type: n.data?.nodeType || n.type,
        }));

        const connections = currentEdges.map(edge => ({
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle
        }));

        await api.post('/flowbuilder/flow', {
          flowBuilderId: flow.id,
          nodes: nodesToSave,
          connections,
          variables
        });
      } catch (error) {
        console.error('Erro ao salvar:', error);
      }
    }, 2000),
    [flow?.id, variables]
  );

  // Save on changes
  useEffect(() => {
    if (nodes.length > 0) {
      debouncedSave(nodes, edges);
    }
  }, [nodes, edges, debouncedSave]);

  // Manual save
  const handleSave = async () => {
    if (!flow?.id) return;
    
    setIsSavingWithCallback(true);
    try {
      // Restaurar o tipo real do node (data.nodeType) antes de enviar ao backend
      const nodesToSave = nodes.map(n => ({
        ...n,
        type: n.data?.nodeType || n.type,
      }));

      const connections = edges.map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle
      }));

      await api.post('/flowbuilder/flow', {
        flowBuilderId: flow.id,
        nodes: nodesToSave,
        connections,
        variables
      });
      
      console.log('Fluxo salvo com sucesso!');
      onSave?.();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      console.error('Erro ao salvar fluxo:', error);
    } finally {
      setIsSavingWithCallback(false);
    }
  };

  // Export flow to JSON file
  const handleExport = () => {
    if (!flow) return;
    
    const exportData = {
      name: flow.name,
      version: '1.0',
      exportedAt: new Date().toISOString(),
      nodes: nodes.map(n => ({
        id: n.id,
        type: n.data?.nodeType || n.type,
        position: n.position,
        data: n.data
      })),
      edges: edges.map(e => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle
      })),
      variables
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flowbuilder_${flow.name.replace(/\s+/g, '_')}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Import flow from JSON file
  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importData = JSON.parse(e.target.result);
        
        if (!importData.nodes || !Array.isArray(importData.nodes)) {
          console.error('Arquivo inválido: nodes não encontrados');
          return;
        }
        
        // Map nodes with custom type
        const importedNodes = importData.nodes.map(n => ({
          ...n,
          type: 'custom',
          data: { ...n.data, nodeType: n.data?.nodeType || n.type }
        }));
        
        // Map edges with default options
        const importedEdges = (importData.edges || []).map(e => ({
          ...e,
          ...defaultEdgeOptions
        }));
        
        setNodes(importedNodes);
        setEdges(importedEdges);
        if (importData.variables) {
          setVariables(importData.variables);
        }
        
        setTimeout(() => fitView({ padding: 0.2 }), 100);
        console.log('Fluxo importado com sucesso!');
      } catch (error) {
        console.error('Erro ao importar fluxo:', error);
      }
    };
    reader.readAsText(file);
    
    // Reset input
    event.target.value = '';
  };

  // Start test - find start node and execute
  const handleStartTest = () => {
    if (!flow) return;
    
    // Reset test state
    setTestMessages([]);
    setCurrentNodeId(null);
    setTestInput('');
    
    // Find start node
    const startNode = nodes.find(n => n.data.nodeType === 'start');
    if (!startNode) {
      setTestMessages([{ 
        id: Date.now(), 
        type: 'system', 
        text: 'Erro: Nó de início não encontrado no fluxo.' 
      }]);
      return;
    }
    
    // Execute start node
    executeNode(startNode.id);
  };

  // Execute a node in the flow
  const executeNode = (nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    
    setCurrentNodeId(nodeId);
    
    const { nodeType, label, message, options } = node.data;
    
    switch (nodeType) {
      case 'start':
        // Add welcome message if exists
        if (message) {
          setTestMessages(prev => [...prev, {
            id: Date.now(),
            type: 'bot',
            text: message,
            nodeLabel: label
          }]);
        }
        // Move to next node
        const nextFromStart = getNextNode(nodeId);
        if (nextFromStart) {
          setTimeout(() => executeNode(nextFromStart), 500);
        }
        break;
        
      case 'singleBlock':
        setTestMessages(prev => [...prev, {
          id: Date.now(),
          type: 'bot',
          text: message || label,
          nodeLabel: label
        }]);
        // Move to next node
        const nextFromMessage = getNextNode(nodeId);
        if (nextFromMessage) {
          setTimeout(() => executeNode(nextFromMessage), 800);
        }
        break;
        
      case 'menu':
        let menuText = message || 'Escolha uma opção:';
        if (options && options.length > 0) {
          menuText += '\n\n' + options.map((opt, i) => `${i + 1}. ${opt.text}`).join('\n');
        }
        setTestMessages(prev => [...prev, {
          id: Date.now(),
          type: 'bot',
          text: menuText,
          nodeLabel: label,
          isMenu: true,
          options: options || []
        }]);
        // Wait for user input
        break;
        
      case 'input':
        setTestMessages(prev => [...prev, {
          id: Date.now(),
          type: 'bot',
          text: message || 'Por favor, digite sua resposta:',
          nodeLabel: label,
          isInput: true
        }]);
        // Wait for user input
        break;
        
      case 'end':
        setTestMessages(prev => [...prev, {
          id: Date.now(),
          type: 'bot',
          text: message || 'Fluxo finalizado.',
          nodeLabel: label
        }, {
          id: Date.now() + 1,
          type: 'system',
          text: '--- Fim do fluxo ---'
        }]);
        setCurrentNodeId(null);
        break;
        
      default:
        // For other node types, just show info and move on
        setTestMessages(prev => [...prev, {
          id: Date.now(),
          type: 'system',
          text: `[${nodeType}] ${label}`
        }]);
        const nextDefault = getNextNode(nodeId);
        if (nextDefault) {
          setTimeout(() => executeNode(nextDefault), 500);
        }
        break;
    }
  };

  // Get next node from edges
  const getNextNode = (sourceId, handleId = null) => {
    const edge = edges.find(e => 
      e.source === sourceId && 
      (handleId === null || e.sourceHandle === handleId)
    );
    return edge?.target;
  };

  // Handle user input in test chat
  const handleTestSend = () => {
    if (!testInput.trim() || !currentNodeId) return;
    
    const currentNode = nodes.find(n => n.id === currentNodeId);
    if (!currentNode) return;
    
    // Add user message
    setTestMessages(prev => [...prev, {
      id: Date.now(),
      type: 'user',
      text: testInput
    }]);
    
    const userInput = testInput;
    setTestInput('');
    
    // Process based on current node type
    const { nodeType, options } = currentNode.data;
    
    if (nodeType === 'menu' && options) {
      // Check if input matches an option
      const optionIndex = parseInt(userInput) - 1;
      if (optionIndex >= 0 && optionIndex < options.length) {
        // Find edge for this option (by handle or just next)
        const nextNode = getNextNode(currentNodeId, `option-${optionIndex}`) || getNextNode(currentNodeId);
        if (nextNode) {
          setTimeout(() => executeNode(nextNode), 500);
        }
      } else {
        setTestMessages(prev => [...prev, {
          id: Date.now(),
          type: 'system',
          text: 'Opção inválida. Tente novamente.'
        }]);
      }
    } else if (nodeType === 'input') {
      // Move to next node after input
      const nextNode = getNextNode(currentNodeId);
      if (nextNode) {
        setTimeout(() => executeNode(nextNode), 500);
      }
    }
  };

  // Handle connections
  const onConnect = useCallback((params) => {
    setEdges((eds) => addEdge({ ...params, ...defaultEdgeOptions }, eds));
  }, [setEdges]);

  // Handle drag and drop
  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event) => {
    event.preventDefault();

    const nodeData = event.dataTransfer.getData('application/reactflow');
    if (!nodeData) return;

    const { type, label, color } = JSON.parse(nodeData);

    // Prevent adding a second start node
    if (type === 'start') {
      const hasStart = nodes.some(n => n.data.nodeType === 'start');
      if (hasStart) {
        enqueueSnackbar('Só pode existir um nó de início', { variant: 'warning' });
        return;
      }
    }

    const position = project({
      x: event.clientX - reactFlowWrapper.current.getBoundingClientRect().left,
      y: event.clientY - reactFlowWrapper.current.getBoundingClientRect().top
    });

    const newNode = {
      id: `${type}-${Date.now()}`,
      type: 'custom',
      position,
      data: {
        label,
        nodeType: type,
        description: ''
      }
    };

    setNodes((nds) => [...nds, newNode]);
  }, [project, setNodes, nodes]);

  // Handle node double click to edit
  const onNodeDoubleClick = useCallback((event, node) => {
    onEditNode?.(node);
  }, [onEditNode]);

  // Handle node delete
  const onNodesDelete = useCallback((deletedNodes) => {
    const hasStart = deletedNodes.some(n => n.data.nodeType === 'start');
    if (hasStart) {
      enqueueSnackbar('Não é possível excluir o nó de início', { variant: 'warning' });
      return;
    }
  }, []);

  // Delete a single node by id
  const deleteNode = useCallback((nodeId) => {
    setNodes((nds) => {
      const node = nds.find(n => n.id === nodeId);
      if (!node) return nds;
      if (node.data.nodeType === 'start') {
        enqueueSnackbar('Não é possível excluir o nó de início', { variant: 'warning' });
        return nds;
      }
      return nds.filter(n => n.id !== nodeId);
    });
    setEdges((eds) => eds.filter(e => e.source !== nodeId && e.target !== nodeId));
    enqueueSnackbar('Nó excluído', { variant: 'success', autoHideDuration: 2000 });
  }, [setNodes, setEdges]);

  // Duplicate a single node by id
  const duplicateNode = useCallback((nodeId) => {
    setNodes((nds) => {
      const original = nds.find(n => n.id === nodeId);
      if (!original) return nds;
      if (original.data.nodeType === 'start') {
        enqueueSnackbar('Não é possível duplicar o nó de início', { variant: 'warning' });
        return nds;
      }
      const newNode = {
        ...original,
        id: `${original.data.nodeType}-${Date.now()}`,
        position: { x: original.position.x + 50, y: original.position.y + 50 },
        selected: false,
        data: { ...original.data, label: `${original.data.label} (Cópia)` }
      };
      return [...nds, newNode];
    });
    enqueueSnackbar('Nó duplicado', { variant: 'success', autoHideDuration: 2000 });
  }, [setNodes]);

  // Delete selected nodes
  const deleteSelectedNodes = useCallback(() => {
    const selected = nodes.filter(n => n.selected);
    if (selected.length === 0) return;
    const hasStart = selected.some(n => n.data.nodeType === 'start');
    if (hasStart) {
      enqueueSnackbar('Não é possível excluir o nó de início', { variant: 'warning' });
    }
    const toDelete = selected.filter(n => n.data.nodeType !== 'start').map(n => n.id);
    if (toDelete.length === 0) return;
    setNodes((nds) => nds.filter(n => !toDelete.includes(n.id)));
    setEdges((eds) => eds.filter(e => !toDelete.includes(e.source) && !toDelete.includes(e.target)));
    enqueueSnackbar(`${toDelete.length} nó(s) excluído(s)`, { variant: 'success', autoHideDuration: 2000 });
  }, [nodes, setNodes, setEdges]);

  // Copy selected nodes
  const copySelectedNodes = useCallback(() => {
    const selected = nodes.filter(n => n.selected);
    if (selected.length === 0) {
      enqueueSnackbar('Selecione pelo menos um nó para copiar', { variant: 'warning' });
      return;
    }
    setCopiedNodes(selected);
    enqueueSnackbar(`${selected.length} nó(s) copiado(s)`, { variant: 'info', autoHideDuration: 2000 });
  }, [nodes]);

  // Paste copied nodes
  const pasteNodes = useCallback(() => {
    if (copiedNodes.length === 0) {
      enqueueSnackbar('Nenhum nó copiado', { variant: 'warning' });
      return;
    }
    const newNodes = copiedNodes.map((node) => {
      if (node.data.nodeType === 'start' && nodes.some(n => n.data.nodeType === 'start')) {
        return null;
      }
      return {
        ...node,
        id: `${node.data.nodeType}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        position: { x: node.position.x + 50, y: node.position.y + 50 },
        selected: false,
        data: { ...node.data, label: `${node.data.label} (Cópia)` }
      };
    }).filter(Boolean);
    if (newNodes.length > 0) {
      setNodes((nds) => [...nds, ...newNodes]);
      enqueueSnackbar(`${newNodes.length} nó(s) colado(s)`, { variant: 'success', autoHideDuration: 2000 });
    }
  }, [copiedNodes, nodes, setNodes]);

  // Inject action callbacks into node data
  const nodesWithActions = useMemo(() => {
    return nodes.map(n => ({
      ...n,
      data: { ...n.data, onDelete: deleteNode, onDuplicate: duplicateNode }
    }));
  }, [nodes, deleteNode, duplicateNode]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore when typing in inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.target.isContentEditable) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        // Delete selected nodes
        deleteSelectedNodes();
        // Delete selected edges
        const selectedEdges = edges.filter(e => e.selected);
        if (selectedEdges.length > 0) {
          const edgeIds = selectedEdges.map(e => e.id);
          setEdges((eds) => eds.filter(e => !edgeIds.includes(e.id)));
          enqueueSnackbar(`${selectedEdges.length} conexão(ões) excluída(s)`, { variant: 'success', autoHideDuration: 2000 });
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        e.preventDefault();
        copySelectedNodes();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        e.preventDefault();
        pasteNodes();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        const selected = nodes.filter(n => n.selected);
        if (selected.length === 1) {
          duplicateNode(selected[0].id);
        } else if (selected.length > 1) {
          copySelectedNodes();
          setTimeout(() => pasteNodes(), 50);
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deleteSelectedNodes, copySelectedNodes, pasteNodes, duplicateNode, nodes, edges, setEdges]);

  // Listen for edge delete events from custom edge component
  useEffect(() => {
    const handleDeleteEdge = (e) => {
      const { edgeId } = e.detail;
      setEdges((eds) => eds.filter(edge => edge.id !== edgeId));
      enqueueSnackbar('Conexão excluída', { variant: 'success', autoHideDuration: 2000 });
    };
    document.addEventListener('deleteEdge', handleDeleteEdge);
    return () => document.removeEventListener('deleteEdge', handleDeleteEdge);
  }, [setEdges]);

  // Center on start node
  const handleCenterStart = () => {
    const startNode = nodes.find(n => n.data.nodeType === 'start');
    if (startNode) {
      setCenter(startNode.position.x + 100, startNode.position.y + 50, { zoom: 1, duration: 500 });
    } else {
      fitView({ padding: 0.2, duration: 500 });
    }
  };

  // Expose internals to parent via ref
  useImperativeHandle(ref, () => ({
    variables,
    setVariables,
    updateNode: (nodeId, data) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...data } } : n
        )
      );
    },
    getNode: (nodeId) => nodes.find(n => n.id === nodeId),
    zoomIn,
    zoomOut,
    fitView,
    handleCenterStart,
    handleSave,
    handleExport,
    triggerImport: () => fileInputRef.current?.click(),
    openTestModal: () => setTestModalOpen(true)
  }), [variables, setVariables, setNodes, nodes, zoomIn, zoomOut, fitView, handleCenterStart, handleSave, handleExport]);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Hidden file input for import */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        accept=".json"
        onChange={handleImport}
      />
      
      {/* Toolbar */}
      {/* Canvas */}
      <Box 
        ref={reactFlowWrapper} 
        sx={{ flex: 1 }}
      >
        <ReactFlow
          key={`flow-${mode}`}
          nodes={nodesWithActions}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onNodeDoubleClick={onNodeDoubleClick}
          onNodesDelete={onNodesDelete}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          fitView
          snapToGrid
          snapGrid={[15, 15]}
          deleteKeyCode={null}
          multiSelectionKeyCode="Shift"
          proOptions={{ hideAttribution: true }}
          style={{ 
            background: flowBackground
          }}
        >
          <Background
            variant="dots"
            gap={20}
            size={1.5}
            color={dotsColor}
          />
        </ReactFlow>
      </Box>

      {/* Test Flow Chat Modal */}
      <Dialog 
        open={testModalOpen} 
        onClose={() => setTestModalOpen(false)} 
        maxWidth="sm" 
        fullWidth
        PaperProps={{
          sx: { height: '80vh', maxHeight: 600 }
        }}
      >
        <DialogTitle sx={{ borderBottom: `1px solid ${theme.palette.divider}`, pb: 1.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconPlayerPlay size={24} color={theme.palette.primary.main} />
              <Box>
                <Typography variant="h5" fontWeight={600}>
                  Testar Fluxo
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {flow?.name}
                </Typography>
              </Box>
            </Stack>
            <IconButton size="small" onClick={() => setTestModalOpen(false)}>
              <IconX size={20} />
            </IconButton>
          </Stack>
        </DialogTitle>
        
        <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column' }}>
          {/* Chat Messages */}
          <Box 
            sx={{ 
              flex: 1, 
              overflow: 'auto', 
              p: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50'
            }}
          >
            {testMessages.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <IconRobot size={48} color={theme.palette.text.secondary} style={{ opacity: 0.5 }} />
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  Clique em "Iniciar" para testar o fluxo
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {testMessages.map((msg) => (
                  <Box
                    key={msg.id}
                    sx={{
                      display: 'flex',
                      justifyContent: msg.type === 'user' ? 'flex-end' : 'flex-start'
                    }}
                  >
                    {msg.type === 'system' ? (
                      <Chip 
                        label={msg.text} 
                        size="small" 
                        sx={{ 
                          mx: 'auto',
                          bgcolor: 'transparent',
                          color: 'text.secondary',
                          fontSize: '0.75rem'
                        }} 
                      />
                    ) : (
                      <Card
                        sx={{
                          maxWidth: '80%',
                          bgcolor: msg.type === 'user' 
                            ? 'primary.main' 
                            : theme.palette.mode === 'dark' ? 'grey.800' : 'background.paper',
                          color: msg.type === 'user' ? 'primary.contrastText' : 'text.primary',
                          boxShadow: 1
                        }}
                      >
                        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                          {msg.nodeLabel && msg.type === 'bot' && (
                            <Typography 
                              variant="caption" 
                              sx={{ 
                                display: 'block', 
                                mb: 0.5, 
                                color: theme.palette.mode === 'dark' ? 'grey.400' : 'grey.600',
                                fontWeight: 500
                              }}
                            >
                              {msg.nodeLabel}
                            </Typography>
                          )}
                          <Typography 
                            variant="body2" 
                            sx={{ whiteSpace: 'pre-wrap' }}
                          >
                            {msg.text}
                          </Typography>
                        </CardContent>
                      </Card>
                    )}
                  </Box>
                ))}
                <div ref={chatEndRef} />
              </Stack>
            )}
          </Box>
          
          {/* Input Area */}
          <Box 
            sx={{ 
              p: 2, 
              borderTop: `1px solid ${theme.palette.divider}`,
              bgcolor: 'background.paper'
            }}
          >
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                size="small"
                placeholder={currentNodeId ? "Digite sua resposta..." : "Inicie o teste primeiro"}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                disabled={!currentNodeId}
                onKeyPress={(e) => e.key === 'Enter' && handleTestSend()}
              />
              {currentNodeId ? (
                <IconButton 
                  color="primary" 
                  onClick={handleTestSend}
                  disabled={!testInput.trim()}
                >
                  <IconSend size={20} />
                </IconButton>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleStartTest}
                  startIcon={<IconPlayerPlay size={18} />}
                >
                  Iniciar
                </Button>
              )}
            </Stack>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
});


// ==============================|| CONFIG DRAWER (inline, replaces NodeEditModal) ||============================== //

const ConfigDrawer = ({ node, onClose, onSave, variables, setVariables }) => {
  const theme = useTheme();
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (node) {
      setFormData({ ...node.data });
    }
  }, [node?.id]);

  const handleSave = () => {
    onSave(formData);
  };

  const nodeType = node?.data?.nodeType;
  const nodeConfig = ALL_NODES.find(n => n.type === nodeType) || { label: 'Nó', color: '#666', icon: IconMessage };
  const NodeIcon = nodeConfig.icon;

  const renderForm = () => {
    switch (nodeType) {
      case 'start':
        return (
          <Stack spacing={2}>
            <TextField
              fullWidth
              label="Nome do Nó"
              value={formData.label || ''}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Mensagem de Boas-vindas"
              value={formData.message || ''}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Digite a mensagem inicial do fluxo..."
            />
          </Stack>
        );
      case 'end':
        return <EndNodeForm formData={formData} setFormData={setFormData} />;
      case 'menu':
        return <MenuNodeForm formData={formData} setFormData={setFormData} variables={variables} />;
      case 'dynamicMenu':
        return <DynamicMenuNodeForm formData={formData} setFormData={setFormData} variables={variables} />;
      case 'condition':
        return <IfNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'setVariable':
        return <SetVariableNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'input':
        return <InputNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'singleBlock':
        return <MessageNodeForm formData={formData} setFormData={setFormData} variables={variables} />;
      case 'ticket':
        return <TicketNodeForm formData={formData} setFormData={setFormData} />;
      case 'lane':
        return <LaneNodeForm formData={formData} setFormData={setFormData} />;
      case 'callFlow':
        return <CallFlowNodeForm formData={formData} setFormData={setFormData} />;
      case 'tag':
        return <TagNodeForm formData={formData} setFormData={setFormData} />;
      case 'interval':
        return <IntervalNodeForm formData={formData} setFormData={setFormData} variables={variables} />;
      case 'messageBuffer':
        return <MessageBufferNodeForm formData={formData} setFormData={setFormData} />;
      case 'classifier':
        return <ClassifierNodeForm formData={formData} setFormData={setFormData} />;
      case 'if':
        return <IfNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'randomizer':
        return <RandomizerNodeForm formData={formData} setFormData={setFormData} />;
      case 'carteira':
        return <WalletNodeForm formData={formData} setFormData={setFormData} />;
      case 'schedule':
        return <ScheduleNodeForm formData={formData} setFormData={setFormData} />;
      case 'iaAgent':
        return <IAAgentNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'http':
        return <HTTPNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'sql':
        return <SqlNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'agendamento':
        return <AgendamentoApiNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      case 'grupo':
        return <GrupoNodeForm formData={formData} setFormData={setFormData} variables={variables} setVariables={setVariables} />;
      default:
        return (
          <Stack spacing={2}>
            <TextField
              fullWidth
              label="Nome do Nó"
              value={formData.label || ''}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Descrição"
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </Stack>
        );
    }
  };

  return (
    <Box
      sx={{
        width: 400,
        bgcolor: 'background.paper',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        boxShadow: '-2px 0 8px rgba(0,0,0,0.06)',
        zIndex: 1
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minHeight: 52
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1,
            bgcolor: `${nodeConfig.color}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <NodeIcon size={20} color={nodeConfig.color} />
        </Box>
        <Typography variant="subtitle1" fontWeight={600} sx={{ flex: 1 }} noWrap>
          Editar {nodeConfig.label}
        </Typography>
        <IconButton size="small" onClick={onClose}>
          <IconX size={20} />
        </IconButton>
      </Box>

      {/* Body */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        {renderForm()}
      </Box>

      {/* Footer */}
      <Box
        sx={{
          p: 1.5,
          display: 'flex',
          justifyContent: 'flex-end'
        }}
      >
        <Button variant="contained" onClick={handleSave}>
          Salvar
        </Button>
      </Box>
    </Box>
  );
};


// ==============================|| MAIN FLOWBUILDER COMPONENT ||============================== //

const FlowBuilderContent = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { id } = useParams();
  
  const [flow, setFlow] = useState(null);
  const [loadingFlow, setLoadingFlow] = useState(true);
  const [nodesPanelOpen, setNodesPanelOpen] = useState(true);
  const [editingNode, setEditingNode] = useState(null);
  const [configDrawerOpen, setConfigDrawerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Ref to access FlowCanvas internals (variables, setNodes, etc.)
  const canvasRef = useRef(null);

  // Load flow by ID from URL
  useEffect(() => {
    if (!id) {
      navigate('/helpchat/flowbuilder', { replace: true });
      return;
    }
    loadFlow();
  }, [id]);

  const loadFlow = async () => {
    try {
      setLoadingFlow(true);
      const { data } = await api.get('/flowbuilder');
      const allFlows = data.flows || data || [];
      const found = allFlows.find(f => f.id === parseInt(id));
      if (found) {
        setFlow(found);
      } else {
        navigate('/helpchat/flowbuilder', { replace: true });
      }
    } catch (error) {
      console.error('Erro ao carregar fluxo:', error);
      navigate('/helpchat/flowbuilder', { replace: true });
    } finally {
      setLoadingFlow(false);
    }
  };

  const onDragStart = (event, node) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify(node));
    event.dataTransfer.effectAllowed = 'move';
    // Create a small drag preview instead of the default ghost image
    const dragPreview = document.createElement('div');
    dragPreview.textContent = node.label;
    dragPreview.style.cssText = 'position:absolute;top:-1000px;padding:8px 16px;border-radius:8px;font-size:13px;font-weight:600;color:#fff;background:' + (node.color || '#666');
    document.body.appendChild(dragPreview);
    event.dataTransfer.setDragImage(dragPreview, 0, 0);
    requestAnimationFrame(() => document.body.removeChild(dragPreview));
  };

  // ConfigDrawer handlers
  const handleEditNode = useCallback((node) => {
    setEditingNode(node);
    setConfigDrawerOpen(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setConfigDrawerOpen(false);
    setEditingNode(null);
  }, []);

  const handleSaveNode = useCallback((formData) => {
    if (!editingNode || !canvasRef.current) return;
    canvasRef.current.updateNode(editingNode.id, formData);
    setConfigDrawerOpen(false);
    setEditingNode(null);
    enqueueSnackbar('Nó salvo com sucesso!', { variant: 'success', autoHideDuration: 2000 });
  }, [editingNode]);

  if (loadingFlow) {
    return (
      <Box sx={{ height: 'calc(100vh - 128px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ height: 'calc(100vh - 128px)', display: 'flex', flexDirection: 'column', borderRadius: 2, overflow: 'hidden' }}>
      {/* Unified Toolbar - spans full width */}
      <Box
        sx={{
          px: 1.5,
          py: 1,
          bgcolor: 'background.paper',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          minHeight: 48,
          flexShrink: 0,
          zIndex: 2,
          position: 'relative',
          boxShadow: '0 3px 6px -1px rgba(0,0,0,0.07)'
        }}
      >
        <IconButton size="small" onClick={() => setNodesPanelOpen(!nodesPanelOpen)} title={nodesPanelOpen ? 'Minimizar painel' : 'Expandir painel'}>
          {nodesPanelOpen ? <IconChevronLeft size={20} /> : <IconLayoutSidebar size={20} />}
        </IconButton>
        <IconButton size="small" onClick={() => navigate('/helpchat/flowbuilder')} title="Voltar para lista">
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography variant="h6" sx={{ flex: 1 }} fontWeight={600}>
          {flow?.name || 'Selecione um fluxo'}
        </Typography>

        {/* Zoom controls */}
        <Stack direction="row" spacing={0.25}>
          <IconButton size="small" onClick={() => canvasRef.current?.zoomIn()} title="Zoom In">
            <IconPlus size={18} />
          </IconButton>
          <IconButton size="small" onClick={() => canvasRef.current?.zoomOut()} title="Zoom Out">
            <IconMinus size={18} />
          </IconButton>
          <IconButton size="small" onClick={() => canvasRef.current?.fitView({ padding: 0.2 })} title="Ajustar">
            <IconFocusCentered size={18} />
          </IconButton>
        </Stack>

        {/* Import/Export */}
        <Stack direction="row" spacing={0.25}>
          <IconButton size="small" onClick={() => canvasRef.current?.triggerImport()} title="Importar fluxo" disabled={!flow}>
            <IconUpload size={18} />
          </IconButton>
          <IconButton size="small" onClick={() => canvasRef.current?.handleExport()} title="Exportar fluxo" disabled={!flow}>
            <IconDownload size={18} />
          </IconButton>
        </Stack>

        {/* Test */}
        <Button
          size="small"
          variant="outlined"
          startIcon={<IconPlayerPlay size={18} />}
          onClick={() => canvasRef.current?.openTestModal()}
          disabled={!flow}
          sx={{ textTransform: 'none' }}
        >
          Testar
        </Button>

        {/* Save */}
        <Button
          size="small"
          variant="contained"
          startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <IconDeviceFloppy size={18} />}
          onClick={() => canvasRef.current?.handleSave()}
          disabled={!flow || isSaving}
          sx={{ textTransform: 'none' }}
        >
          {isSaving ? 'Salvando...' : 'Salvar'}
        </Button>
      </Box>

      {/* Content area - sidebar + canvas */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left Sidebar - Nodes Panel */}
        <Box
          sx={{
            width: nodesPanelOpen ? 260 : 48,
            bgcolor: 'background.paper',
            flexShrink: 0,
            transition: 'width 0.3s ease',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 2,
            position: 'relative',
            boxShadow: '3px 0 6px -1px rgba(0,0,0,0.07)'
          }}
        >
          {nodesPanelOpen ? (
            <Box sx={{ 
              flex: 1, 
              overflow: 'auto',
              '&::-webkit-scrollbar': { width: 4 },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'transparent', borderRadius: 2 },
              '&:hover::-webkit-scrollbar-thumb': { bgcolor: 'divider' },
              scrollbarWidth: 'thin',
              scrollbarColor: 'transparent transparent',
              '&:hover': { scrollbarColor: 'auto' }
            }}>
              <NodesPanel onDragStart={onDragStart} />
            </Box>
          ) : (
            <Box sx={{ 
              flex: 1, 
              overflow: 'auto', 
              py: 0.5,
              '&::-webkit-scrollbar': { width: 3 },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'transparent', borderRadius: 2 },
              '&:hover::-webkit-scrollbar-thumb': { bgcolor: 'divider' },
              scrollbarWidth: 'thin',
              scrollbarColor: 'transparent transparent',
              '&:hover': { scrollbarColor: 'auto' }
            }}>
              {NODE_CATEGORIES.map((category) => (
                <Box key={category.id}>
                  {category.nodes.map((node) => {
                    const NodeIcon = node.icon;
                    return (
                      <Tooltip key={node.type} title={node.label} placement="right" arrow>
                        <Box
                          draggable
                          onDragStart={(e) => onDragStart(e, node)}
                          sx={{
                            width: 34,
                            height: 34,
                            ml: '10px',
                            mb: 0.5,
                            borderRadius: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'grab',
                            transition: 'all 0.15s ease',
                            '&:hover': {
                              bgcolor: `${node.color}15`,
                              transform: 'scale(1.1)'
                            },
                            '&:active': { cursor: 'grabbing' }
                          }}
                        >
                          <NodeIcon size={20} color={node.color} />
                        </Box>
                      </Tooltip>
                    );
                  })}
                </Box>
              ))}
            </Box>
          )}
        </Box>

        {/* Canvas */}
        <Box sx={{ flex: 1, position: 'relative' }}>
          <FlowCanvas
            ref={canvasRef}
            flow={flow}
            onSave={loadFlow}
            onEditNode={handleEditNode}
            onSavingChange={setIsSaving}
          />
        </Box>

        {/* Right Sidebar - Config Drawer (conditional) */}
        {configDrawerOpen && editingNode && (
          <ConfigDrawer
            node={editingNode}
            onClose={handleCloseDrawer}
            onSave={handleSaveNode}
            variables={canvasRef.current?.variables || {}}
            setVariables={canvasRef.current?.setVariables || (() => {})}
          />
        )}
      </Box>
    </Box>
  );
};

// ==============================|| HELPCHAT FLOWBUILDER ||============================== //

const HelpChatFlowBuilder = () => {
  return (
    <ReactFlowProvider>
      <FlowBuilderContent />
    </ReactFlowProvider>
  );
};

export default HelpChatFlowBuilder;
