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
  AiOutlineFileImage,
  AiOutlineShareAlt,
  AiOutlineAppstore
} from 'react-icons/ai';
import { FaNotdef } from 'react-icons/fa6';
import { MdCategory, MdGroup } from 'react-icons/md';

const useStyles = makeStyles(theme => ({
  iconButton: {
    color: theme.palette.text.secondary,
    borderRadius: 12,
    padding: '8px 16px',
    transition: 'all 0.2s ease',
    '&:hover': {
      color: theme.palette.primary.main,
      backgroundColor: 'rgba(33, 150, 243, 0.08)',
      transform: 'translateY(-1px)',
    },
  },
  panelContainer: {
    height: '100vh',
    maxHeight: '100vh',
    paddingBottom: theme.spacing(3),
    background: theme.palette.type === 'dark'
      ? 'linear-gradient(180deg, rgba(30, 30, 30, 0.95) 0%, rgba(20, 20, 20, 0.9) 100%)'
      : 'linear-gradient(180deg, rgba(250, 251, 252, 0.95) 0%, rgba(245, 247, 250, 0.9) 100%)',
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    overflowY: 'auto',
    scrollbarGutter: 'stable',
    '&::-webkit-scrollbar': {
      width: '0px',
      background: 'transparent',
    },
    '&:hover::-webkit-scrollbar': {
      width: '8px',
    },
    '&::-webkit-scrollbar-track': {
      background: 'transparent',
    },
    '&::-webkit-scrollbar-thumb': {
      background: 'transparent',
      borderRadius: '10px',
      transition: 'background 0.3s ease, width 0.3s ease',
    },
    '&:hover::-webkit-scrollbar-thumb': {
      background: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.2)' 
        : 'rgba(0, 0, 0, 0.2)',
      '&:hover': {
        background: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.3)' 
          : 'rgba(0, 0, 0, 0.3)',
      },
    },
    // Para Firefox
    scrollbarWidth: 'none',
    '&:hover': {
      scrollbarWidth: 'thin',
      scrollbarColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.2) transparent' 
        : 'rgba(0, 0, 0, 0.2) transparent',
    },
  },
  panelStack: {
    paddingInline: theme.spacing(2.5),
    paddingTop: theme.spacing(1),
    transition: 'padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  panelStackCollapsed: {
    paddingInline: theme.spacing(1),
  },
  panelHeader: {
    alignItems: 'center',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: theme.palette.type === 'dark'
      ? 'linear-gradient(180deg, rgba(30, 30, 30, 0.95) 0%, rgba(25, 25, 25, 0.85) 100%)'
      : 'linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.85) 100%)',
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    paddingTop: theme.spacing(3),
    paddingBottom: theme.spacing(2.5),
    paddingInline: theme.spacing(2.5),
    borderBottom: theme.palette.type === 'dark' 
      ? '1px solid rgba(255, 255, 255, 0.1)' 
      : '1px solid rgba(0, 0, 0, 0.06)',
    boxShadow: theme.palette.type === 'dark' 
      ? '0 1px 3px rgba(0, 0, 0, 0.3)' 
      : '0 1px 3px rgba(0, 0, 0, 0.04)',
    transition: 'padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  panelHeaderCollapsed: {
    paddingInline: theme.spacing(1.5),
    justifyContent: 'center',
  },
  panelTitle: {
    fontSize: '20px',
    fontWeight: 700,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.95)' : '#1a202c',
    letterSpacing: '-0.02em',
    background: theme.palette.type === 'dark'
      ? 'linear-gradient(135deg, #90caf9 0%, #ce93d8 100%)'
      : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    transition: 'opacity 0.2s ease, width 0.3s ease',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
  },
  panelTitleCollapsed: {
    opacity: 0,
    width: 0,
  },
  panelSubtitle: {
    fontSize: '13px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
    fontWeight: 500,
    marginTop: theme.spacing(0.5),
    letterSpacing: '-0.01em',
    transition: 'opacity 0.2s ease, width 0.3s ease',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
  },
  panelSubtitleCollapsed: {
    opacity: 0,
    width: 0,
    height: 0,
    marginTop: 0,
  },
  panelNode: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    padding: `${theme.spacing(1)} ${theme.spacing(1.5)}`,
    width: '100%',
    minHeight: '52px',
    borderRadius: '16px',
    background: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.8)' 
      : 'rgba(255, 255, 255, 0.8)',
    backdropFilter: 'blur(10px)',
    border: theme.palette.type === 'dark' 
      ? '1px solid rgba(255, 255, 255, 0.1)' 
      : '1px solid rgba(0, 0, 0, 0.06)',
    boxShadow: theme.palette.type === 'dark' 
      ? '0 1px 3px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)' 
      : '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.1)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative',
    overflow: 'hidden',
    cursor: 'grab',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    MozUserSelect: 'none',
    msUserSelect: 'none',
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: '0px',
      background: theme.palette.type === 'dark' 
        ? 'linear-gradient(180deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)' 
        : 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
      transition: 'width 0.3s ease',
      borderRadius: '16px 0 0 16px',
    },
    '&:hover': {
      background: theme.palette.type === 'dark' 
        ? 'rgba(40, 40, 40, 0.95)' 
        : 'rgba(255, 255, 255, 0.95)',
      transform: 'translateY(-2px) scale(1.01)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 8px 24px rgba(0, 0, 0, 0.4), 0 4px 8px rgba(0, 0, 0, 0.3)' 
        : '0 8px 24px rgba(0, 0, 0, 0.12), 0 4px 8px rgba(0, 0, 0, 0.08)',
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.15)' 
        : 'rgba(0, 0, 0, 0.1)',
      '&::before': {
        width: '3px',
      },
      '& $nodeIconContainer': {
        transform: 'scale(1.1) rotate(5deg)',
      },
    },
    '&:active': {
      cursor: 'grabbing',
      transform: 'translateY(0px) scale(0.98)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 2px 8px rgba(0, 0, 0, 0.4)' 
        : '0 2px 8px rgba(0, 0, 0, 0.1)',
    },
  },
  panelNodeCollapsed: {
    justifyContent: 'center',
    padding: theme.spacing(1),
    gap: 0,
    '& $nodeIconContainer': {
      margin: '0 auto',
    },
  },
  panelNodeExpanded: {
    paddingLeft: theme.spacing(2),
  },
  nodeIconContainer: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderRadius: '12px',
      padding: '1px',
      background: 'linear-gradient(135deg, rgba(255,255,255,0.3), rgba(255,255,255,0.1))',
      WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
      WebkitMaskComposite: 'xor',
      maskComposite: 'exclude',
    },
  },
  nodeIcon: {
    fontSize: '20px',
    zIndex: 1,
    position: 'relative',
  },
  nodeText: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    letterSpacing: '-0.01em',
    flex: 1,
    lineHeight: 1.3,
    transition: 'opacity 0.2s ease, width 0.3s ease',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
  },
  nodeTextCollapsed: {
    display: 'none',
  },
  nodeBadge: {
    fontSize: '10px',
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: '8px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    backdropFilter: 'blur(10px)',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.1)',
    transition: 'opacity 0.2s ease, width 0.3s ease',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
  },
  nodeBadgeCollapsed: {
    display: 'none',
  },
  closeButton: {
    width: '32px',
    height: '32px',
    borderRadius: '10px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.08)' 
      : 'rgba(0, 0, 0, 0.04)',
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(0, 0, 0, 0.08)',
      transform: 'rotate(90deg)',
    },
  },
  categoryTitle: {
    fontSize: '11px',
    fontWeight: 800,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(1.5),
    paddingLeft: theme.spacing(2),
    textTransform: 'uppercase',
    letterSpacing: '1.2px',
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    position: 'relative',
    transition: 'opacity 0.2s ease, width 0.3s ease, height 0.3s ease, margin 0.3s ease',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    '&::before': {
      content: '""',
      width: '4px',
      height: '4px',
      borderRadius: '50%',
      backgroundColor: 'currentColor',
      boxShadow: '0 0 0 2px rgba(0, 0, 0, 0.05)',
    },
  },
  categoryTitleCollapsed: {
    opacity: 0,
    width: 0,
    height: 0,
    marginTop: 0,
    marginBottom: 0,
    paddingLeft: 0,
  },
  drawerPaper: {
    width: 80,
    background: 'linear-gradient(180deg, rgba(250, 251, 252, 0.95) 0%, rgba(245, 247, 250, 0.9) 100%)',
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    boxShadow: '4px 0 24px rgba(0, 0, 0, 0.08)',
    borderTopRightRadius: '20px',
    borderBottomRightRadius: '20px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderLeft: 'none',
    transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    overflow: 'hidden',
  },
  drawerPaperExpanded: {
    width: 240,
  },
}));

// Definição dos tipos de nodes por categoria
const BUBBLE_NODES = ['start', 'singleBlock', 'input', 'menu', 'dynamicMenu', 'grupo'];
const ACTION_NODES = ['ticket', 'tag', 'lane', 'end'];
const INPUT_NODES = [];
const LOGIC_NODES = [
  'if',
  'randomizer',
  'interval',
  'setVariable',
];
const INTEGRATION_NODES = ['sql', 'http', 'agendamento', 'callFlow'];
const IA_NODES = ['messageBuffer', 'classifier', 'iaAgent'];
const ADVANCED_NODES = ['carteira', 'schedule'];

export default function FlowBuilderNodesAddPanel({
  open,
  setOpen,
  actions,
  iconColor,
}) {
  const classes = useStyles();
  const theme = useTheme();
  const [isHovered, setIsHovered] = React.useState(false);
  const drawerRef = React.useRef(null);

  // Fechar menu quando clicar fora (mas não durante drag)
  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      // Ignorar cliques no botão da toolbar que abre/fecha o painel
      const toggleButton = document.getElementById('flowbuilder-toggle-add-panel-btn');
      if (toggleButton && (toggleButton.contains(event.target) || toggleButton === event.target)) {
        return; // Não fechar se o clique foi no botão de toggle
      }
      
      // Verificar se o clique foi fora do drawer
      if (drawerRef.current && !drawerRef.current.contains(event.target)) {
        // Verificar se não é um evento de drag
        if (!event.defaultPrevented && event.detail === 1) {
          setOpen(false);
        }
      }
    };

    // Adicionar listener após um pequeno delay para evitar fechar imediatamente
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, setOpen]);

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
          paper: `${classes.drawerPaper} ${isHovered ? classes.drawerPaperExpanded : ''}`,
        }}
        ModalProps={{
          keepMounted: true,
          disableEnforceFocus: true,
          hideBackdrop: true,
          style: {
            pointerEvents: 'none'
          }
        }}
        PaperProps={{
          style: { pointerEvents: 'auto' },
          onMouseEnter: () => setIsHovered(true),
          onMouseLeave: () => setIsHovered(false),
        }}
      >
        <Box ref={drawerRef} className={classes.panelContainer}>
          {/* Header do painel */}
          <Box className={`${classes.panelHeader} ${!isHovered ? classes.panelHeaderCollapsed : ''}`}>
            <Box display="flex" justifyContent="space-between" alignItems="center" width="100%">
              <Typography className={`${classes.panelTitle} ${!isHovered ? classes.panelTitleCollapsed : ''}`}>
                Adicionar Nodes
              </Typography>
              {isHovered && (
                <IconButton
                  onClick={() => setOpen(false)}
                  className={classes.closeButton}
                  size="small"
                >
                  <AiOutlineClose />
                </IconButton>
              )}
            </Box>
            <Typography className={`${classes.panelSubtitle} ${!isHovered ? classes.panelSubtitleCollapsed : ''}`}>
              Arraste os nodes para o canvas
            </Typography>
          </Box>

          {/* Conteúdo do painel */}
          <Stack className={`${classes.panelStack} ${!isHovered ? classes.panelStackCollapsed : ''}`} spacing={1.5}>
            {/* Balões */}
            <PanelSubtitle isCollapsed={!isHovered}>Balões</PanelSubtitle>
            <PanelNodeSection 
              nodes={BUBBLE_NODES} 
              actions={actions}
              isCollapsed={!isHovered}
            />

            {/* Ações */}
            <PanelSubtitle isCollapsed={!isHovered}>Ações</PanelSubtitle>
            <PanelNodeSection 
              nodes={ACTION_NODES} 
              actions={actions}
              isCollapsed={!isHovered}
            />

            {/* Lógica */}
            <PanelSubtitle isCollapsed={!isHovered}>Lógica</PanelSubtitle>
            <PanelNodeSection 
              nodes={LOGIC_NODES} 
              actions={actions}
              isCollapsed={!isHovered}
            />

            {/* Integrações */}
            <PanelSubtitle isCollapsed={!isHovered}>Integrações</PanelSubtitle>
            <PanelNodeSection 
              nodes={INTEGRATION_NODES} 
              actions={actions}
              isCollapsed={!isHovered}
            />

            {/* IA */}
            <PanelSubtitle isCollapsed={!isHovered} color="#EC4899">IA</PanelSubtitle>
            <PanelNodeSection 
              nodes={IA_NODES} 
              actions={actions}
              isCollapsed={!isHovered}
            />

            {/* Avançados */}
            <PanelSubtitle isCollapsed={!isHovered}>Avançados</PanelSubtitle>
            <PanelNodeSection 
              nodes={ADVANCED_NODES} 
              actions={actions}
              isCollapsed={!isHovered}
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
  isCollapsed,
}) {
  const classes = useStyles();

  const handleDragStart = (event) => {
    event.dataTransfer.setData('application/reactflow', type);
    event.dataTransfer.effectAllowed = 'move';
    if (onDragStart) {
      onDragStart(event);
    }
  };

  return (
    <Paper
      className={`${classes.panelNode} ${isCollapsed ? classes.panelNodeCollapsed : classes.panelNodeExpanded}`}
      onDragStart={handleDragStart}
      draggable={true}
      elevation={0}
    >
      <Box 
        className={classes.nodeIconContainer}
        style={{
          background: `linear-gradient(135deg, ${color}15 0%, ${color}08 100%)`,
          border: `1px solid ${color}30`,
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
      </Box>
      <Typography className={`${classes.nodeText} ${isCollapsed ? classes.nodeTextCollapsed : ''}`}>
        {name}
      </Typography>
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
    ia: 'IA',
    media: 'MÍD',
    advanced: 'ADV',
  };
  return shortNames[category] || category.substring(0, 3).toUpperCase();
}

function PanelSubtitle({ children, isCollapsed, color }) {
  const classes = useStyles();

  return (
    <Typography 
      className={`${classes.categoryTitle} ${isCollapsed ? classes.categoryTitleCollapsed : ''}`}
      style={color ? { color } : {}}
    >
      {children}
    </Typography>
  );
}

function PanelNodeSection({ nodes, actions, isCollapsed }) {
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
            type={node}
            onDragStart={nodeAction?.onDragStart}
            category={category}
            color={color}
            isCollapsed={isCollapsed}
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
    ticket: 'Departamento',
    tag: 'Tag',
    lane: 'Kanbam',
    end: 'Finalizar',
    input: 'Entrada',
    menu: 'Menu',
    dynamicMenu: 'Menu Dinâmico',
    if: 'Condição',
    randomizer: 'Aleatório',
    interval: 'Intervalo',
    messageBuffer: 'Mensagem Buffer',
    setVariable: 'Variável',
    sql: 'SQL',
    http: 'HTTP',
    activeMessage: 'Mensagem Ativa',
    mcpClient: 'MCP Client',
    carteira: 'Carteira',
    schedule: 'Agendamento',
    agendamento: 'Agenda Api',
    grupo: 'Grupo WhatsApp',
    callFlow: 'Chamar Fluxo',
    iaAgent: 'IA Agent',
    classifier: 'IA Classificador',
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
    start: <AiOutlinePlayCircle size={20} />,
    singleBlock: <AiOutlineMessage size={20} />,
    message: <AiOutlineFileText size={20} />,

    // Ações
    ticket: <AiOutlineUser size={20} />,
    tag: <AiOutlineTag size={20} />,
    lane: <AiOutlineUser size={20} />,
    end: <AiOutlineStop size={20} />,

    // Inputs
    input: <AiOutlineForm size={20} />,
    menu: <AiOutlineMenu size={20} />,
    dynamicMenu: <MdCategory size={20} />,

    // Lógica
    if: <AiOutlineQuestionCircle size={20} />,
    randomizer: <AiOutlineBranches size={20} />,
    interval: <AiOutlineClockCircle size={20} />,
    messageBuffer: <AiOutlineAppstore size={20} />,
    setVariable: <AiOutlineFunction size={20} />,
    schedule: <AiOutlineSchedule size={20} />,
    classifier: <AiOutlineFilter size={20} />,

    // Integrações
    sql: <AiOutlineDatabase size={20} />,
    http: <AiOutlineApi size={20} />,
    mcpClient: <AiOutlineApi size={20} />,
    iaAgent: <AiOutlineRobot size={20} />,
    asaas: <AiOutlineDollarCircle size={20} />,
    agendamento: <AiOutlineSchedule size={20} />,
    grupo: <MdGroup size={20} />,
    callFlow: <AiOutlineShareAlt size={20} />,

    // Mídia
    audio: <AiOutlineSound size={20} />,
    video: <AiOutlineVideoCamera size={20} />,
    img: <AiOutlineFileImage size={20} />,

    // Avançados
    carteira: <AiOutlineWallet size={20} />,
  };
  
  return iconMap[type] || <FaNotdef size={20} />;
}

function getCategoryColor(category) {
  const colorMap = {
    bubble: '#10B981', // Verde
    action: '#EF4444', // Vermelho
    input: '#8B5CF6', // Roxo
    logic: '#F59E0B', // Laranja
    integration: '#06B6D4', // Ciano
    ia: '#EC4899', // Rosa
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
  if (IA_NODES.includes(type)) return 'ia';
  if (ADVANCED_NODES.includes(type)) return 'advanced';
  return '';
}