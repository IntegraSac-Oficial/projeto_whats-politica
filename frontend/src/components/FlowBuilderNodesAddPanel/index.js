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
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    paddingBlock: theme.spacing(1.5),
    paddingInline: theme.spacing(2),
    width: '100%',
    minHeight: '56px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative',
    overflow: 'hidden',
    cursor: 'grab',
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 0,
      width: '4px',
      height: '100%',
      transition: 'all 0.3s ease',
    },
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
      transform: 'translateX(4px) translateY(-2px)',
      boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
      borderColor: theme.palette.primary.main,
      '&::before': {
        width: '6px',
      },
    },
    '&:active': {
      cursor: 'grabbing',
      transform: 'translateX(2px) translateY(0px)',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
  },
  nodeIcon: {
    fontSize: '24px',
    minWidth: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.3s ease',
  },
  nodeText: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.text.primary,
    letterSpacing: '0.3px',
    flex: 1,
  },
  nodeBadge: {
    fontSize: '10px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '8px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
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
    fontSize: '12px',
    fontWeight: 700,
    color: theme.palette.text.secondary,
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1),
    paddingLeft: theme.spacing(1),
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    '&::before': {
      content: '""',
      width: '3px',
      height: '14px',
      backgroundColor: theme.palette.primary.main,
      borderRadius: '2px',
    },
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
  category,
  color,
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
      elevation={0}
      style={{
        borderLeftColor: color || '#757575',
        borderLeftWidth: '4px',
        borderLeftStyle: 'solid',
      }}
    >
      <Box 
        className={classes.nodeIcon}
        style={{
          color: color || '#757575',
        }}
      >
        {icon}
      </Box>
      <Typography className={classes.nodeText}>
        {name}
      </Typography>
      {category && (
        <Box
          className={classes.nodeBadge}
          style={{
            backgroundColor: `${color}15`,
            color: color,
          }}
        >
          {getCategoryShortName(category)}
        </Box>
      )}
    </Paper>
  );
}

function getCategoryShortName(category) {
  const shortNames = {
    bubble: 'MSG',
    action: 'AÇÃ',
    input: 'IN',
    logic: 'LOG',
    integration: 'API',
    media: 'MÍD',
    advanced: 'ADV',
  };
  return shortNames[category] || category.substring(0, 3).toUpperCase();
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
        const category = getNodeCategory(node);
        const color = getCategoryColor(category);
        return (
          <PanelNode
            key={node}
            icon={getNodeIcon(node, color)}
            name={getNodeName(node)}
            onClick={() => clickActions && clickActions(node)}
            type={node}
            onDragStart={nodeAction?.onDragStart}
            category={category}
            color={color}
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

function getNodeIcon(type, color = '#757575') {
  const iconMap = {
    // Balões
    start: <AiOutlinePlayCircle size={22} />,
    singleBlock: <AiOutlineMessage size={22} />,
    message: <AiOutlineFileText size={22} />,

    // Ações
    ticket: <AiOutlineUser size={22} />,
    tag: <AiOutlineTag size={22} />,
    lane: <AiOutlineUser size={22} />,
    end: <AiOutlineStop size={22} />,

    // Inputs
    input: <AiOutlineForm size={22} />,
    menu: <AiOutlineMenu size={22} />,

    // Lógica
    if: <AiOutlineQuestionCircle size={22} />,
    randomizer: <AiOutlineBranches size={22} />,
    interval: <AiOutlineClockCircle size={22} />,
    setVariable: <AiOutlineFunction size={22} />,
    schedule: <AiOutlineSchedule size={22} />,
    classifier: <AiOutlineFilter size={22} />,

    // Integrações
    sql: <AiOutlineDatabase size={22} />,
    http: <AiOutlineApi size={22} />,
    mcpClient: <AiOutlineApi size={22} />,
    iaAgent: <AiOutlineRobot size={22} />,
    asaas: <AiOutlineDollarCircle size={22} />,

    // Mídia
    audio: <AiOutlineSound size={22} />,
    video: <AiOutlineVideoCamera size={22} />,
    img: <AiOutlineFileImage size={22} />,

    // Avançados
    carteira: <AiOutlineWallet size={22} />,
  };
  
  return iconMap[type] || <FaNotdef size={22} />;
}

function getCategoryColor(category) {
  const colorMap = {
    bubble: '#3B82F6', // Azul
    action: '#10B981', // Verde
    input: '#8B5CF6', // Roxo
    logic: '#F59E0B', // Laranja
    integration: '#06B6D4', // Ciano
    media: '#EC4899', // Rosa
    advanced: '#6366F1', // Índigo
  };
  return colorMap[category] || '#757575';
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