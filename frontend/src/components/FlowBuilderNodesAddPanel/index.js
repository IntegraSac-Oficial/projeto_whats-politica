import React from 'react';
import { 
  Grid, 
  IconButton, 
  Paper, 
  Typography, 
  Tooltip,
  Box,
  Drawer
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Stack } from '@mui/material';
import { 
  AiOutlineAppstoreAdd,
  AiOutlineClose,
  AiOutlineMessage,
  AiOutlinePlayCircle,
  AiOutlineStop,
  AiOutlineMenu,
  AiOutlineForm,
  AiOutlineQuestionCircle,
  AiOutlineClockCircle,
  AiOutlineFunction,
  AiOutlineDatabase,
  AiOutlineApi,
  AiOutlineTag,
  AiOutlineUser,
  AiOutlineRobot,
  AiOutlineFilter,
  AiOutlineDollarCircle,
  AiOutlineSchedule,
  AiOutlineWallet,
  AiOutlineBranches,
  AiOutlineFileText,
  AiOutlineSound,
  AiOutlineVideoCamera,
  AiOutlineFileImage
} from 'react-icons/ai';
import { FaNotdef } from 'react-icons/fa6';
import { MdCategory } from 'react-icons/md';

const useStyles = makeStyles(theme => ({
  iconButton: {
    color: theme.palette.text.secondary,
    '&:hover': {
      color: theme.palette.primary.main,
    },
  },
  panelContainer: {
    height: '100vh',
    maxHeight: '100vh',
    paddingBottom: theme.spacing(2),
    boxShadow: 'rgba(0, 0, 0, 0.1) 0px 4px 12px',
    borderRadius: theme.spacing(1),
    overflowY: 'auto',
    '&::-webkit-scrollbar': {
      width: '6px',
    },
    '&::-webkit-scrollbar-track': {
      background: 'transparent',
    },
    '&::-webkit-scrollbar-thumb': {
      background: theme.palette.divider,
      borderRadius: theme.spacing(1),
    },
  },
  panelStack: {
    paddingInline: theme.spacing(2),
  },
  panelHeader: {
    alignItems: 'center',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    backgroundColor: theme.palette.background.paper,
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(1),
    paddingInline: theme.spacing(2),
    borderBottom: `1px solid ${theme.palette.divider}`,
    backdropFilter: 'blur(10px)',
  },
  panelTitle: {
    fontSize: 'clamp(16px, 2.2vw, 17px)',
    whiteSpace: 'nowrap',
    fontWeight: 600,
    color: theme.palette.text.primary,
    position: 'relative',
    paddingBottom: theme.spacing(0.5),
    letterSpacing: '0.5px',
    '&::after': {
      content: '""',
      position: 'absolute',
      bottom: 0,
      left: 0,
      width: '30%',
      height: '2px',
      background: `linear-gradient(90deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.light} 100%)`,
      borderRadius: theme.spacing(1),
      transform: 'scaleX(0)',
      transition: 'transform 0.3s ease',
    },
    '&:hover::after': {
      transform: 'scaleX(1)',
    },
  },
  panelSubtitle: {
    opacity: 0.7,
    fontSize: 'clamp(12px, 1.8vw, 14px)',
  },
  panelNode: {
    alignItems: 'center',
    gap: theme.spacing(1),
    paddingBlock: theme.spacing(1),
    paddingInline: theme.spacing(1.5),
    width: '100%',
    height: '50px',
    borderRadius: theme.spacing(1),
    boxShadow: 'rgba(0, 0, 0, 0.1) 0px 2px 8px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    transition: 'all 0.2s ease',
    position: 'relative',
    overflow: 'hidden',
    cursor: 'pointer',
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 0,
      transform: 'translateX(-100%)',
      width: '100%',
      height: '100%',
      borderRadius: theme.spacing(1),
      transition: 'transform 0.3s ease',
    },
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.05)',
      transform: 'translateY(-2px)',
      boxShadow: 'rgba(0, 0, 0, 0.15) 0px 4px 16px',
    },
    '&:active': {
      transform: 'translateY(0px)',
    },
  },
  nodeIcon: {
    fontSize: '20px',
    minWidth: '20px',
  },
  nodeText: {
    fontSize: '14px',
    fontWeight: 500,
    color: theme.palette.text.primary,
  },
  closeButton: {
    height: '32px',
    borderRadius: theme.spacing(1),
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
  },
  categoryTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: theme.palette.text.primary,
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1),
    paddingLeft: theme.spacing(1),
  },
  drawerPaper: {
    width: 300,
    backgroundColor: theme.palette.background.paper,
  },
}));

// Definição dos tipos de nodes por categoria
const BUBBLE_NODES = ['start', 'singleBlock', 'message'];
const ACTION_NODES = ['ticket', 'tag', 'lane', 'end'];
const INPUT_NODES = ['input', 'menu'];
const LOGIC_NODES = [
  'if',
  'randomizer',
  'interval',
  'setVariable',
  'classifier',
];
const INTEGRATION_NODES = ['sql', 'http', 'mcpClient', 'iaAgent', 'asaas'];
const MEDIA_NODES = ['audio', 'video', 'img'];
const ADVANCED_NODES = ['carteira', 'schedule'];

export default function FlowBuilderNodesAddPanel({
  open,
  setOpen,
  clickActions,
  actions,
  iconColor,
}) {
  const classes = useStyles();
  const theme = useTheme();

  return (
    <>
      {/* Botão para abrir o painel */}
      <Tooltip title="Adicionar Node" placement="right">
        <IconButton
          onClick={() => setOpen(true)}
          className={classes.iconButton}
          style={{
            display: open ? 'none' : 'flex',
            color: iconColor || theme.palette.text.secondary,
          }}
        >
          <AiOutlineAppstoreAdd size={24} />
          <Typography variant="caption" style={{ marginLeft: 8 }}>
            Adicionar Node
          </Typography>
        </IconButton>
      </Tooltip>

      {/* Drawer do painel */}
      <Drawer
        anchor="left"
        open={open}
        onClose={() => setOpen(false)}
        classes={{
          paper: classes.drawerPaper,
        }}
      >
        <Box className={classes.panelContainer}>
          {/* Header do painel */}
          <Box className={classes.panelHeader}>
            <Box display="flex" justifyContent="space-between" alignItems="center" width="100%">
              <Typography className={classes.panelTitle}>
                Adicionar Nodes
              </Typography>
              <IconButton
                onClick={() => setOpen(false)}
                className={classes.closeButton}
                size="small"
              >
                <AiOutlineClose />
              </IconButton>
            </Box>
            <Typography className={classes.panelSubtitle}>
              Arraste os nodes para o canvas
            </Typography>
          </Box>

          {/* Conteúdo do painel */}
          <Stack className={classes.panelStack} spacing={1}>
            {/* Balões */}
            <PanelSubtitle>Balões</PanelSubtitle>
            <PanelNodeSection 
              nodes={BUBBLE_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />

            {/* Ações */}
            <PanelSubtitle>Ações</PanelSubtitle>
            <PanelNodeSection 
              nodes={ACTION_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />

            {/* Entradas */}
            <PanelSubtitle>Entradas</PanelSubtitle>
            <PanelNodeSection 
              nodes={INPUT_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />

            {/* Lógica */}
            <PanelSubtitle>Lógica</PanelSubtitle>
            <PanelNodeSection 
              nodes={LOGIC_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />

            {/* Integrações */}
            <PanelSubtitle>Integrações</PanelSubtitle>
            <PanelNodeSection 
              nodes={INTEGRATION_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />

            {/* Mídia */}
            <PanelSubtitle>Mídia</PanelSubtitle>
            <PanelNodeSection 
              nodes={MEDIA_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />

            {/* Avançados */}
            <PanelSubtitle>Avançados</PanelSubtitle>
            <PanelNodeSection 
              nodes={ADVANCED_NODES} 
              actions={actions} 
              clickActions={clickActions} 
            />
          </Stack>
        </Box>
      </Drawer>
    </>
  );
}

function PanelNode({
  icon,
  name,
  onClick,
  type,
  onDragStart,
}) {
  const classes = useStyles();

  return (
    <Paper
      className={classes.panelNode}
      onClick={() => onClick && onClick(type)}
      onDragStart={(event) => {
        if (onDragStart) {
          onDragStart(event);
        } else {
          event.dataTransfer.setData('application/reactflow', type);
          event.dataTransfer.effectAllowed = 'move';
        }
      }}
      draggable
    >
      <Box className={classes.nodeIcon}>
        {icon}
      </Box>
      <Typography className={classes.nodeText}>
        {name}
      </Typography>
    </Paper>
  );
}

function PanelSubtitle({ children }) {
  const classes = useStyles();

  return (
    <Typography className={classes.categoryTitle}>
      {children}
    </Typography>
  );
}

function PanelNodeSection({ nodes, actions, clickActions }) {
  return (
    <Stack spacing={1}>
      {nodes.map(node => {
        const nodeAction = actions?.find(action => action.type === node);
        return (
          <PanelNode
            key={node}
            icon={getNodeIcon(node)}
            name={getNodeName(node)}
            onClick={() => clickActions && clickActions(node)}
            type={node}
            onDragStart={nodeAction?.onDragStart}
          />
        );
      })}
    </Stack>
  );
}

function getNodeName(type) {
  const nameMap = {
    start: 'Início',
    singleBlock: 'Mensagem',
    message: 'Texto',
    ticket: 'Ticket',
    tag: 'Tag',
    lane: 'Fila',
    end: 'Fim',
    input: 'Entrada',
    menu: 'Menu',
    if: 'Condição',
    randomizer: 'Aleatório',
    interval: 'Intervalo',
    setVariable: 'Variável',
    sql: 'SQL',
    http: 'HTTP',
    activeMessage: 'Mensagem Ativa',
    mcpClient: 'MCP Client',
    carteira: 'Carteira',
    schedule: 'Agendamento',
    iaAgent: 'IA Agent',
    classifier: 'Classificador',
    asaas: 'Asaas',
    audio: 'Áudio',
    video: 'Vídeo',
    img: 'Imagem',
  };
  return nameMap[type] || type;
}

function getNodeIcon(type) {
  // Cores por categoria
  const BUBBLE_COLOR = '#3B82F6'; // Azul
  const ACTION_COLOR = '#10B981'; // Verde
  const INPUT_COLOR = '#8B5CF6'; // Roxo
  const LOGIC_COLOR = '#F59E0B'; // Laranja
  const INTEGRATION_COLOR = '#06B6D4'; // Ciano
  const MEDIA_COLOR = '#EC4899'; // Rosa
  const ADVANCED_COLOR = '#6366F1'; // Índigo

  const iconMap = {
    // Balões - Azul
    start: <AiOutlinePlayCircle size={20} color={BUBBLE_COLOR} />,
    singleBlock: <AiOutlineMessage size={20} color={BUBBLE_COLOR} />,
    message: <AiOutlineFileText size={20} color={BUBBLE_COLOR} />,

    // Ações - Verde
    ticket: <AiOutlineUser size={20} color={ACTION_COLOR} />,
    tag: <AiOutlineTag size={20} color={ACTION_COLOR} />,
    lane: <AiOutlineUser size={20} color={ACTION_COLOR} />,
    end: <AiOutlineStop size={20} color={ACTION_COLOR} />,

    // Inputs - Roxo
    input: <AiOutlineForm size={20} color={INPUT_COLOR} />,
    menu: <AiOutlineMenu size={20} color={INPUT_COLOR} />,

    // Lógica - Laranja
    if: <AiOutlineQuestionCircle size={20} color={LOGIC_COLOR} />,
    randomizer: <AiOutlineBranches size={20} color={LOGIC_COLOR} />,
    interval: <AiOutlineClockCircle size={20} color={LOGIC_COLOR} />,
    setVariable: <AiOutlineFunction size={20} color={LOGIC_COLOR} />,
    schedule: <AiOutlineSchedule size={20} color={LOGIC_COLOR} />,
    classifier: <AiOutlineFilter size={20} color={LOGIC_COLOR} />,

    // Integrações - Ciano
    sql: <AiOutlineDatabase size={20} color={INTEGRATION_COLOR} />,
    http: <AiOutlineApi size={20} color={INTEGRATION_COLOR} />,
    mcpClient: <AiOutlineApi size={20} color={INTEGRATION_COLOR} />,
    iaAgent: <AiOutlineRobot size={20} color={INTEGRATION_COLOR} />,
    asaas: <AiOutlineDollarCircle size={20} color={INTEGRATION_COLOR} />,

    // Mídia - Rosa
    audio: <AiOutlineSound size={20} color={MEDIA_COLOR} />,
    video: <AiOutlineVideoCamera size={20} color={MEDIA_COLOR} />,
    img: <AiOutlineFileImage size={20} color={MEDIA_COLOR} />,

    // Avançados - Índigo
    carteira: <AiOutlineWallet size={20} color={ADVANCED_COLOR} />,
  };
  
  return iconMap[type] || <FaNotdef size={20} color="#757575" />;
}

function getNodeCategory(type) {
  if (BUBBLE_NODES.includes(type)) return 'bubble';
  if (ACTION_NODES.includes(type)) return 'action';
  if (INPUT_NODES.includes(type)) return 'input';
  if (LOGIC_NODES.includes(type)) return 'logic';
  if (INTEGRATION_NODES.includes(type)) return 'integration';
  if (MEDIA_NODES.includes(type)) return 'media';
  if (ADVANCED_NODES.includes(type)) return 'advanced';
  return '';
}