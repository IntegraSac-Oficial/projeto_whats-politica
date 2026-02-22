import PropTypes from 'prop-types';
import { useState, useEffect, useCallback, useMemo, memo, useRef } from 'react';
import { getBackendUrl } from 'config';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import FormControlLabel from '@mui/material/FormControlLabel';
import CardActions from '@mui/material/CardActions';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TablePagination from '@mui/material/TablePagination';
import TableSortLabel from '@mui/material/TableSortLabel';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Chip from '@mui/material/Chip';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';
import Popover from '@mui/material/Popover';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import AnimateButton from 'ui-component/extended/AnimateButton';
import api from 'services/api';
import useAuth from 'hooks/useAuth';

// assets
import SettingsTwoToneIcon from '@mui/icons-material/SettingsTwoTone';
import CalendarMonthTwoToneIcon from '@mui/icons-material/CalendarMonthTwoTone';
import BusinessTwoToneIcon from '@mui/icons-material/BusinessTwoTone';
import MonetizationOnTwoToneIcon from '@mui/icons-material/MonetizationOnTwoTone';
import HelpTwoToneIcon from '@mui/icons-material/HelpTwoTone';
import PaletteTwoToneIcon from '@mui/icons-material/PaletteTwoTone';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/AddTwoTone';
import CheckIcon from '@mui/icons-material/Check';
import WebTwoToneIcon from '@mui/icons-material/WebTwoTone';
import ViewCarouselTwoToneIcon from '@mui/icons-material/ViewCarouselTwoTone';
import ArticleTwoToneIcon from '@mui/icons-material/ArticleTwoTone';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatAlignLeftIcon from '@mui/icons-material/FormatAlignLeft';
import FormatAlignCenterIcon from '@mui/icons-material/FormatAlignCenter';
import FormatAlignRightIcon from '@mui/icons-material/FormatAlignRight';
import FormatColorTextIcon from '@mui/icons-material/FormatColorText';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import ImageIcon from '@mui/icons-material/Image';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { IconBrandWhatsapp, IconBrandFacebook, IconBrandInstagram, IconSpeakerphone, IconCalendarEvent, IconMessageCircle, IconApi, IconLayoutKanban, IconShoppingCart, IconChartBar, IconPlugConnected, IconMicrophone, IconPencil } from '@tabler/icons-react';

const titleSX = {
  fontWeight: 600,
  display: 'flex',
  alignItems: 'center',
  '& > svg': { mr: 1 }
};


// ==============================|| TAB PANEL ||============================== //

function TabPanel({ children, value, index, ...other }) {
  return (
    <div role="tabpanel" hidden={value !== index} id={`settings-tabpanel-${index}`} aria-labelledby={`settings-tab-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

TabPanel.propTypes = { children: PropTypes.any, value: PropTypes.number, index: PropTypes.number };

function a11yProps(index) {
  return { id: `settings-tab-${index}`, 'aria-controls': `settings-tabpanel-${index}` };
}

// ==============================|| SETTINGS - OPTIONS TAB ||============================== //

const OptionsTab = ({ settings, onChange, isSuper, onTestTTS, testingTTS }) => (
  <SubCard title="Configurações de Atendimento">
    <Stack sx={{ gap: 3 }}>
      {/* Super Admin Only */}
      {isSuper && (
        <>
          <Stack>
            <Typography variant="subtitle1">👤 Administração</Typography>
            <FormControlLabel
              control={<Switch checked={settings.userCreation === 'enabled'} onChange={(e) => onChange('userCreation', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
              label="Criação de Company/Usuário - Permite criar novas empresas pela página de registro"
            />
          </Stack>
          <Divider />
        </>
      )}

      {/* Avaliações e Saudações */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        ⭐ Avaliações e Saudações
      </Typography>
      <Stack>
        <FormControlLabel
          control={<Switch checked={settings.userRating === 'enabled'} onChange={(e) => onChange('userRating', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Avaliações - Habilita avaliação pelo cliente ao finalizar o atendimento"
        />
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.sendGreetingAccepted === 'enabled'} onChange={(e) => onChange('sendGreetingAccepted', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Enviar saudação ao aceitar o ticket"
          />
          {settings.sendGreetingAccepted === 'enabled' && (
            <TextField
              fullWidth
              label="Mensagem de saudação ao aceitar"
              multiline
              rows={2}
              value={settings.greetingAcceptedMessage || ''}
              onChange={(e) => onChange('greetingAcceptedMessage', e.target.value)}
              sx={{ mt: 1, ml: 4 }}
              size="small"
            />
          )}
        </Box>
        <FormControlLabel
          control={<Switch checked={settings.sendGreetingMessageOneQueues === 'enabled'} onChange={(e) => onChange('sendGreetingMessageOneQueues', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Enviar saudação quando houver somente 1 fila"
        />
      </Stack>

      <Divider />

      {/* Distribuição e Transferência */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        🔀 Distribuição e Transferência
      </Typography>
      <Stack>
        <FormControlLabel
          control={<Switch checked={settings.userRandom === 'enabled'} onChange={(e) => onChange('userRandom', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Escolher atendente aleatório - Distribui os atendimentos aleatoriamente"
        />
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.sendMsgTransfTicket === 'enabled'} onChange={(e) => onChange('sendMsgTransfTicket', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Enviar mensagem transferência de setor/atendente"
          />
          {settings.sendMsgTransfTicket === 'enabled' && (
            <TextField
              fullWidth
              label="Mensagem de transferência"
              multiline
              rows={2}
              value={settings.transferMessage || ''}
              onChange={(e) => onChange('transferMessage', e.target.value)}
              sx={{ mt: 1, ml: 4 }}
              size="small"
            />
          )}
        </Box>
        <FormControlLabel
          control={<Switch checked={settings.closeTicketOnTransfer === true} onChange={(e) => onChange('closeTicketOnTransfer', e.target.checked)} color="primary" />}
          label="Fechar ticket ao transferir para outra fila"
        />
      </Stack>

      <Divider />

      {/* Chamadas e Áudio */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        📞 Chamadas e Áudio
      </Typography>
      <Stack>
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.acceptCallWhatsapp === 'enabled'} onChange={(e) => onChange('acceptCallWhatsapp', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Informar que não aceita ligação no WhatsApp"
          />
          {settings.acceptCallWhatsapp === 'enabled' && (
            <TextField
              fullWidth
              label="Mensagem ao receber chamada"
              multiline
              rows={2}
              value={settings.AcceptCallWhatsappMessage || ''}
              onChange={(e) => onChange('AcceptCallWhatsappMessage', e.target.value)}
              sx={{ mt: 1, ml: 4 }}
              size="small"
            />
          )}
        </Box>
        <FormControlLabel
          control={<Switch checked={settings.acceptAudioMessageContact === 'enabled'} onChange={(e) => onChange('acceptAudioMessageContact', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Aceita receber áudio de todos contatos"
        />
      </Stack>

      <Divider />

      {/* Assinatura e Mensagens */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        ✏️ Assinatura e Mensagens
      </Typography>
      <Stack>
        <FormControlLabel
          control={<Switch checked={settings.sendSignMessage === 'enabled'} onChange={(e) => onChange('sendSignMessage', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Permite atendente escolher ENVIAR Assinatura"
        />
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.sendQueuePosition === 'enabled'} onChange={(e) => onChange('sendQueuePosition', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Enviar mensagem com a posição da fila"
          />
          {settings.sendQueuePosition === 'enabled' && (
            <TextField
              fullWidth
              label="Mensagem de posição na fila"
              multiline
              rows={2}
              value={settings.sendQueuePositionMessage || ''}
              onChange={(e) => onChange('sendQueuePositionMessage', e.target.value)}
              helperText="Use {{position}} para a posição"
              sx={{ mt: 1, ml: 4 }}
              size="small"
            />
          )}
        </Box>
        <FormControlLabel
          control={<Switch checked={settings.sendFarewellWaitingTicket === 'enabled'} onChange={(e) => onChange('sendFarewellWaitingTicket', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Enviar mensagem de despedida no Aguardando"
        />
      </Stack>

      <Divider />

      {/* LGPD e Segurança */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        🔒 LGPD e Segurança
      </Typography>
      <Stack>
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.enableLGPD === 'enabled'} onChange={(e) => onChange('enableLGPD', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Habilitar tratamento LGPD"
          />
          {settings.enableLGPD === 'enabled' && (
            <Stack sx={{ ml: 4, mt: 1, gap: 2 }}>
              <FormControlLabel
                control={<Switch checked={settings.lgpdHideNumber === 'enabled'} onChange={(e) => onChange('lgpdHideNumber', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
                label="Ocultar número do contato"
              />
              <FormControlLabel
                control={<Switch checked={settings.lgpdConsent === 'enabled'} onChange={(e) => onChange('lgpdConsent', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
                label="Solicitar consentimento do contato"
              />
              <FormControlLabel
                control={<Switch checked={settings.lgpdDeleteMessage === 'enabled'} onChange={(e) => onChange('lgpdDeleteMessage', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
                label="Permitir exclusão de mensagens"
              />
              <TextField
                fullWidth
                label="Mensagem LGPD"
                multiline
                rows={2}
                value={settings.lgpdMessage || ''}
                onChange={(e) => onChange('lgpdMessage', e.target.value)}
                size="small"
                helperText="Mensagem enviada ao solicitar consentimento"
              />
              <TextField
                fullWidth
                label="Link da Política de Privacidade"
                value={settings.lgpdLink || ''}
                onChange={(e) => onChange('lgpdLink', e.target.value)}
                size="small"
              />
            </Stack>
          )}
        </Box>
        <FormControlLabel
          control={<Switch checked={settings.requiredTag === 'enabled'} onChange={(e) => onChange('requiredTag', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
          label="Tag obrigatória para fechar ticket"
        />
      </Stack>

      <Divider />

      {/* Inteligência Artificial */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        🤖 Inteligência Artificial
      </Typography>
      <Stack>
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.useTextCorrector === 'enabled'} onChange={(e) => onChange('useTextCorrector', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Correção de Texto via IA - Corrige erros gramaticais automaticamente"
          />
          {settings.useTextCorrector === 'enabled' && (
            <Stack sx={{ ml: 4, mt: 1, gap: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Modelo de IA</InputLabel>
                <Select
                  value={settings.textCorrectorModel || 'groq'}
                  label="Modelo de IA"
                  onChange={(e) => onChange('textCorrectorModel', e.target.value)}
                >
                  <MenuItem value="groq">Groq (Llama)</MenuItem>
                  <MenuItem value="openai">OpenAI (GPT)</MenuItem>
                  <MenuItem value="gemini">Google Gemini</MenuItem>
                  <MenuItem value="gemini-2.5-flash-lite">Gemini 2.5 Flash Lite</MenuItem>
                  <MenuItem value="gemini-2.0-flash">Gemini 2.0 Flash</MenuItem>
                  <MenuItem value="gemini-1.5-pro">Gemini 1.5 Pro</MenuItem>
                </Select>
              </FormControl>
              {settings.textCorrectorModel === 'openai' && (
                <TextField
                  fullWidth
                  label="API Key OpenAI"
                  type="password"
                  value={settings.textCorrectorOpenAiApiKey || ''}
                  onChange={(e) => onChange('textCorrectorOpenAiApiKey', e.target.value)}
                  size="small"
                />
              )}
              {settings.textCorrectorModel === 'groq' && (
                <TextField
                  fullWidth
                  label="API Key Groq"
                  type="password"
                  value={settings.textCorrectorGroqApiKey || ''}
                  onChange={(e) => onChange('textCorrectorGroqApiKey', e.target.value)}
                  size="small"
                />
              )}
              {(settings.textCorrectorModel === 'gemini' || settings.textCorrectorModel?.startsWith('gemini-')) && (
                <TextField
                  fullWidth
                  label="API Key Gemini"
                  type="password"
                  value={settings.textCorrectorGeminiApiKey || ''}
                  onChange={(e) => onChange('textCorrectorGeminiApiKey', e.target.value)}
                  size="small"
                />
              )}
            </Stack>
          )}
        </Box>
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.useAiTranscriber === 'enabled'} onChange={(e) => onChange('useAiTranscriber', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
            label="Transcrição automática de áudio via IA"
          />
          {settings.useAiTranscriber === 'enabled' && (
            <Stack sx={{ ml: 4, mt: 1, gap: 2 }}>
              <Typography variant="subtitle2" color="text.secondary">Tickets Normais</Typography>
              <FormControl fullWidth size="small">
                <InputLabel>Modelo para Tickets Normais</InputLabel>
                <Select
                  value={settings.aiTranscriptionModelOnNormalTickets || 'groq'}
                  label="Modelo para Tickets Normais"
                  onChange={(e) => onChange('aiTranscriptionModelOnNormalTickets', e.target.value)}
                >
                  <MenuItem value="groq">Groq (Whisper)</MenuItem>
                  <MenuItem value="openai">OpenAI (Whisper)</MenuItem>
                  <MenuItem value="gemini">Google Gemini</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>Execução em Tickets Normais</InputLabel>
                <Select
                  value={settings.aiTranscriptionExecutionMethodOnNormalTickets || 'manual'}
                  label="Execução em Tickets Normais"
                  onChange={(e) => onChange('aiTranscriptionExecutionMethodOnNormalTickets', e.target.value)}
                >
                  <MenuItem value="manual">Manual - Clique para transcrever</MenuItem>
                  <MenuItem value="auto">Automático - Transcreve automaticamente</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>Modo Privado (Tickets Normais)</InputLabel>
                <Select
                  value={settings.aiTranscriptionPrivateModeOnNormalTickets || 'disabled'}
                  label="Modo Privado (Tickets Normais)"
                  onChange={(e) => onChange('aiTranscriptionPrivateModeOnNormalTickets', e.target.value)}
                >
                  <MenuItem value="disabled">Desabilitado - Transcrição visível para todos</MenuItem>
                  <MenuItem value="enabled">Habilitado - Transcrição apenas para atendente</MenuItem>
                </Select>
              </FormControl>

              <Divider sx={{ my: 1 }} />
              <Typography variant="subtitle2" color="text.secondary">Tickets de Grupo</Typography>
              <FormControl fullWidth size="small">
                <InputLabel>Modelo para Grupos</InputLabel>
                <Select
                  value={settings.aiTranscriptionModelOnGroupTickets || 'groq'}
                  label="Modelo para Grupos"
                  onChange={(e) => onChange('aiTranscriptionModelOnGroupTickets', e.target.value)}
                >
                  <MenuItem value="groq">Groq (Whisper)</MenuItem>
                  <MenuItem value="openai">OpenAI (Whisper)</MenuItem>
                  <MenuItem value="gemini">Google Gemini</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>Execução em Grupos</InputLabel>
                <Select
                  value={settings.aiTranscriptionExecutionMethodOnGroupTickets || 'manual'}
                  label="Execução em Grupos"
                  onChange={(e) => onChange('aiTranscriptionExecutionMethodOnGroupTickets', e.target.value)}
                >
                  <MenuItem value="manual">Manual - Clique para transcrever</MenuItem>
                  <MenuItem value="auto">Automático - Transcreve automaticamente</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>Modo Privado (Grupos)</InputLabel>
                <Select
                  value={settings.aiTranscriptionPrivateModeOnGroupTickets || 'disabled'}
                  label="Modo Privado (Grupos)"
                  onChange={(e) => onChange('aiTranscriptionPrivateModeOnGroupTickets', e.target.value)}
                >
                  <MenuItem value="disabled">Desabilitado - Transcrição visível para todos</MenuItem>
                  <MenuItem value="enabled">Habilitado - Transcrição apenas para atendente</MenuItem>
                </Select>
              </FormControl>

              <Divider sx={{ my: 1 }} />
              <Typography variant="subtitle2" color="text.secondary">Chaves de API</Typography>
              <TextField
                fullWidth
                label="API Key OpenAI (Whisper)"
                type="password"
                value={settings.aiTranscriberOpenAiApiKey || ''}
                onChange={(e) => onChange('aiTranscriberOpenAiApiKey', e.target.value)}
                size="small"
              />
              <TextField
                fullWidth
                label="API Key Groq"
                type="password"
                value={settings.aiTranscriberGroqApiKey || ''}
                onChange={(e) => onChange('aiTranscriberGroqApiKey', e.target.value)}
                size="small"
              />
              <TextField
                fullWidth
                label="API Key Gemini"
                type="password"
                value={settings.aiTranscriberGeminiApiKey || ''}
                onChange={(e) => onChange('aiTranscriberGeminiApiKey', e.target.value)}
                size="small"
              />
            </Stack>
          )}
        </Box>
      </Stack>

      <Divider />

      {/* Notificações */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        🔔 Notificações
      </Typography>
      <Stack>
        <FormControlLabel
          control={<Switch checked={settings.showNotificationPending === true} onChange={(e) => onChange('showNotificationPending', e.target.checked)} color="primary" />}
          label="Mostrar notificação para tickets pendentes"
        />
      </Stack>

      <Divider />

      {/* Agendamento de Expediente */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        📅 Agendamento de Expediente
      </Typography>
      <FormControl fullWidth sx={{ mt: 1 }}>
        <InputLabel>Gerenciamento de Horários</InputLabel>
        <Select
          value={settings.scheduleType || 'disabled'}
          label="Gerenciamento de Horários"
          onChange={(e) => onChange('scheduleType', e.target.value)}
        >
          <MenuItem value="disabled">Desabilitado - Sem regras de expediente. Atendimento 24/7</MenuItem>
          <MenuItem value="queue">Gerenciamento por Fila - Define horários por fila/setor</MenuItem>
          <MenuItem value="company">Gerenciamento por Empresa - Define horários globais por empresa</MenuItem>
          <MenuItem value="connection">Gerenciamento por Conexão - Define horários por conexão/WhatsApp</MenuItem>
        </Select>
      </FormControl>

      <Divider />

      {/* Text-to-Speech (TTS) */}
      <Typography variant="h5" component="span" sx={{ ...titleSX, textTransform: 'uppercase' }}>
        🔊 Text-to-Speech (TTS)
      </Typography>
      <Stack>
        <Box>
          <FormControlLabel
            control={<Switch checked={settings.ttsProvider && settings.ttsProvider !== 'disabled'} onChange={(e) => onChange('ttsProvider', e.target.checked ? 'piper' : 'disabled')} color="primary" />}
            label="Habilitar conversão de texto em áudio"
          />
          {settings.ttsProvider && settings.ttsProvider !== 'disabled' && (
            <Stack sx={{ ml: 4, mt: 1, gap: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Provedor TTS</InputLabel>
                <Select
                  value={settings.ttsProvider || 'piper'}
                  label="Provedor TTS"
                  onChange={(e) => onChange('ttsProvider', e.target.value)}
                >
                  <MenuItem value="piper">Piper (Local - Gratuito)</MenuItem>
                  <MenuItem value="openai">OpenAI (API - Qualidade Alta)</MenuItem>
                  <MenuItem value="azure">Azure (API - Qualidade Alta)</MenuItem>
                </Select>
              </FormControl>
              <Typography variant="caption" color="text.secondary">
                Piper: TTS local, gratuito, boa qualidade | OpenAI: API, qualidade excelente (~$15/1M caracteres) | Azure: API, qualidade alta
              </Typography>

              <FormControl fullWidth size="small">
                <InputLabel>Voz Padrão</InputLabel>
                <Select
                  value={settings.ttsConfig?.voice || ''}
                  label="Voz Padrão"
                  onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, voice: e.target.value })}
                >
                  {settings.ttsProvider === 'piper' && [
                    <MenuItem key="faber" value="pt_BR-faber-medium">Faber (PT-BR) - Masculina</MenuItem>,
                    <MenuItem key="dii" value="pt_BR-dii-medium">Dii (PT-BR) - Feminina</MenuItem>
                  ]}
                  {settings.ttsProvider === 'openai' && [
                    <MenuItem key="alloy" value="alloy">Alloy - Neutra</MenuItem>,
                    <MenuItem key="echo" value="echo">Echo - Masculina</MenuItem>,
                    <MenuItem key="fable" value="fable">Fable - Neutra</MenuItem>,
                    <MenuItem key="onyx" value="onyx">Onyx - Masculina</MenuItem>,
                    <MenuItem key="nova" value="nova">Nova - Feminina</MenuItem>,
                    <MenuItem key="shimmer" value="shimmer">Shimmer - Feminina</MenuItem>
                  ]}
                  {settings.ttsProvider === 'azure' && [
                    <MenuItem key="fabio" value="pt-BR-FabioNeural">Fabio (PT-BR) - Masculina</MenuItem>,
                    <MenuItem key="francisca" value="pt-BR-FranciscaNeural">Francisca (PT-BR) - Feminina</MenuItem>,
                    <MenuItem key="antonio" value="pt-BR-AntonioNeural">Antonio (PT-BR) - Masculina</MenuItem>
                  ]}
                </Select>
              </FormControl>

              <FormControl fullWidth size="small">
                <InputLabel>Formato de Áudio</InputLabel>
                <Select
                  value={settings.ttsConfig?.format || 'mp3'}
                  label="Formato de Áudio"
                  onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, format: e.target.value })}
                >
                  <MenuItem value="mp3">MP3 (Recomendado)</MenuItem>
                  <MenuItem value="wav">WAV</MenuItem>
                  <MenuItem value="ogg">OGG</MenuItem>
                </Select>
              </FormControl>

              {settings.ttsProvider === 'openai' && (
                <TextField
                  fullWidth
                  label="API Key OpenAI"
                  type="password"
                  value={settings.ttsConfig?.apiKey || ''}
                  onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, apiKey: e.target.value })}
                  size="small"
                  helperText="Deixe vazio para usar a chave do ambiente"
                />
              )}

              {settings.ttsProvider === 'azure' && (
                <>
                  <TextField
                    fullWidth
                    label="API Key Azure"
                    type="password"
                    value={settings.ttsConfig?.apiKey || ''}
                    onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, apiKey: e.target.value })}
                    size="small"
                  />
                  <TextField
                    fullWidth
                    label="Região Azure"
                    value={settings.ttsConfig?.azureRegion || ''}
                    onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, azureRegion: e.target.value })}
                    size="small"
                    placeholder="brazilsouth"
                    helperText="Ex: brazilsouth, eastus"
                  />
                </>
              )}

              {settings.ttsProvider === 'piper' && (
                <>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="subtitle2" color="text.secondary">Controles Avançados (Piper)</Typography>
                  <Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Velocidade: {(settings.ttsConfig?.speed || 1.0).toFixed(2)}x
                    </Typography>
                    <Box sx={{ px: 1 }}>
                      <input
                        type="range"
                        min="0.75"
                        max="1.5"
                        step="0.05"
                        value={settings.ttsConfig?.speed || 1.0}
                        onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, speed: parseFloat(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </Box>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Expressividade: {((settings.ttsConfig?.expressiveness || 0.667) * 100).toFixed(0)}%
                    </Typography>
                    <Box sx={{ px: 1 }}>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={settings.ttsConfig?.expressiveness || 0.667}
                        onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, expressiveness: parseFloat(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </Box>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Pausa entre Frases: {(settings.ttsConfig?.sentenceSilence || 0).toFixed(1)}s
                    </Typography>
                    <Box sx={{ px: 1 }}>
                      <input
                        type="range"
                        min="0"
                        max="2"
                        step="0.1"
                        value={settings.ttsConfig?.sentenceSilence || 0}
                        onChange={(e) => onChange('ttsConfig', { ...settings.ttsConfig, sentenceSilence: parseFloat(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </Box>
                  </Box>
                </>
              )}

              <Divider sx={{ my: 1 }} />
              <Button
                variant="outlined"
                color="primary"
                onClick={onTestTTS}
                disabled={testingTTS}
                size="small"
              >
                {testingTTS ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
                {testingTTS ? 'Testando...' : 'Testar Configuração'}
              </Button>
            </Stack>
          )}
        </Box>
      </Stack>
    </Stack>
  </SubCard>
);


// ==============================|| SETTINGS - SCHEDULES TAB ||============================== //

const SchedulesTab = () => (
  <SubCard title="Horários da Empresa">
    <Typography variant="body2" color="text.secondary">
      Configure os horários de funcionamento da empresa aqui.
    </Typography>
  </SubCard>
);

// ==============================|| SETTINGS - COMPANIES TAB ||============================== //

const companiesHeadCells = [
  { id: 'id', numeric: true, label: 'ID', align: 'center' },
  { id: 'name', numeric: false, label: 'Nome', align: 'left' },
  { id: 'email', numeric: false, label: 'Email', align: 'left' },
  { id: 'plan', numeric: false, label: 'Plano', align: 'left' },
  { id: 'status', numeric: false, label: 'Status', align: 'center' },
  { id: 'dueDate', numeric: false, label: 'Vencimento', align: 'center' }
];

const CompaniesTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {companiesHeadCells.map((headCell) => (
          <TableCell key={headCell.id} align={headCell.align} sortDirection={orderBy === headCell.id ? order : false}>
            <TableSortLabel active={orderBy === headCell.id} direction={orderBy === headCell.id ? order : 'asc'} onClick={createSortHandler(headCell.id)}>
              {headCell.label}
              {orderBy === headCell.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};

const CompaniesTab = () => {
  const [companies, setCompanies] = useState([]);
  const [filteredCompanies, setFilteredCompanies] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('id');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', document: '', planId: '', status: true, dueDate: '', recurrence: '', password: ''
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [companiesRes, plansRes] = await Promise.all([
        api.get('/companies/'),
        api.get('/plans/')
      ]);
      const companiesData = companiesRes.data.companies || companiesRes.data || [];
      setCompanies(companiesData);
      setFilteredCompanies(companiesData);
      const plansData = plansRes.data.plans || plansRes.data.records || plansRes.data;
      setPlans(Array.isArray(plansData) ? plansData : []);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSearch = (event) => {
    const value = event?.target.value || '';
    setSearch(value);
    if (value) {
      const filtered = companies.filter((company) => 
        company.name?.toLowerCase().includes(value.toLowerCase()) ||
        company.email?.toLowerCase().includes(value.toLowerCase()) ||
        company.plan?.name?.toLowerCase().includes(value.toLowerCase()) ||
        String(company.id).includes(value)
      );
      setFilteredCompanies(filtered);
    } else {
      setFilteredCompanies(companies);
    }
    setPage(0);
  };

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => { setRowsPerPage(parseInt(event.target.value, 10)); setPage(0); };

  const handleOpenModal = (company = null) => {
    if (company) {
      setFormData({
        id: company.id, name: company.name || '', email: company.email || '', phone: company.phone || '',
        document: company.document || '', planId: company.planId || '', status: company.status !== false,
        dueDate: company.dueDate ? company.dueDate.split('T')[0] : '', recurrence: company.recurrence || '', password: ''
      });
      setSelectedCompany(company);
    } else {
      setFormData({ name: '', email: '', phone: '', document: '', planId: '', status: true, dueDate: '', recurrence: '', password: '' });
      setSelectedCompany(null);
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      if (selectedCompany) {
        await api.put(`/companies/${selectedCompany.id}`, formData);
      } else {
        await api.post('/companies/', formData);
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Error saving company:', err);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/companies/${selectedCompany.id}`);
      setDeleteModalOpen(false);
      setSelectedCompany(null);
      fetchData();
    } catch (err) {
      console.error('Error deleting company:', err);
    }
  };

  const getRowStyle = (company) => {
    if (company.dueDate) {
      const now = new Date();
      const dueDate = new Date(company.dueDate);
      const diff = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
      if (diff >= 1 && diff <= 5) return { backgroundColor: 'rgba(255, 193, 7, 0.12)' };
      if (diff <= 0) return { backgroundColor: 'rgba(244, 67, 54, 0.16)' };
    }
    return {};
  };

  const formatDate = (date) => date ? new Date(date).toLocaleDateString('pt-BR') : '-';

  // Calcula o progresso do tempo restante do plano
  const getPlanProgress = (company) => {
    if (!company.dueDate) return null;
    
    const now = new Date();
    const dueDate = new Date(company.dueDate);
    const daysRemaining = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
    
    // Determina o período total baseado na recorrência
    const recurrenceDays = {
      'MENSAL': 30,
      'BIMESTRAL': 60,
      'TRIMESTRAL': 90,
      'SEMESTRAL': 180,
      'ANUAL': 365
    };
    const totalDays = recurrenceDays[company.recurrence] || 30;
    
    // Calcula o percentual (100% = início, 0% = vencido)
    const progress = Math.max(0, Math.min(100, (daysRemaining / totalDays) * 100));
    
    // Determina a cor baseada no progresso
    let color = 'success'; // verde > 50%
    if (progress <= 20) color = 'error'; // vermelho <= 20%
    else if (progress <= 50) color = 'warning'; // amarelo 20-50%
    
    return { progress, daysRemaining, color };
  };

  // Comparador customizado para ordenação de empresas
  const companiesComparator = (a, b, orderBy) => {
    let aVal, bVal;
    if (orderBy === 'plan') {
      aVal = a.plan?.name || '';
      bVal = b.plan?.name || '';
    } else if (orderBy === 'status') {
      aVal = a.status !== false ? 1 : 0;
      bVal = b.status !== false ? 1 : 0;
    } else {
      aVal = a[orderBy] || '';
      bVal = b[orderBy] || '';
    }
    if (bVal < aVal) return -1;
    if (bVal > aVal) return 1;
    return 0;
  };

  const getCompaniesComparator = (order, orderBy) =>
    order === 'desc' ? (a, b) => companiesComparator(a, b, orderBy) : (a, b) => -companiesComparator(a, b, orderBy);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <MainCard content={false} title={`Gerenciamento de Empresas (${filteredCompanies.length})`} secondary={
      <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => handleOpenModal()}>Nova Empresa</Button>
    }>
      <CardContent>
        <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Grid item xs={12} sm={6}>
            <TextField
              onChange={handleSearch}
              placeholder="Buscar empresa..."
              value={search}
              size="small"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>
        </Grid>
      </CardContent>

      <TableContainer>
        <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
          <CompaniesTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
          <TableBody>
            {stableSort(filteredCompanies, getCompaniesComparator(order, orderBy))
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((company) => (
                <TableRow hover key={company.id} sx={getRowStyle(company)}>
                  <TableCell align="center">
                    <Typography variant="h5">#{company.id}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="h5">{company.name || '-'}</Typography>
                    {company.phone && <Typography variant="caption" color="text.secondary">{company.phone}</Typography>}
                  </TableCell>
                  <TableCell>{company.email || '-'}</TableCell>
                  <TableCell>
                    {company.plan?.name ? (
                      <Chip label={company.plan.name} size="small" variant="outlined" color="primary" />
                    ) : '-'}
                  </TableCell>
                  <TableCell align="center">
                    {company.status !== false ? (
                      <Chip label="Ativo" size="small" color="success" />
                    ) : (
                      <Chip label="Inativo" size="small" color="error" />
                    )}
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: 160 }}>
                    {(() => {
                      const planProgress = getPlanProgress(company);
                      if (!planProgress) return <Typography variant="body2" color="text.secondary">-</Typography>;
                      
                      const { progress, daysRemaining, color } = planProgress;
                      return (
                        <Tooltip title={`Vence em ${formatDate(company.dueDate)} (${company.recurrence || 'Mensal'})`}>
                          <Box sx={{ width: '100%' }}>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                {daysRemaining > 0 ? `${daysRemaining} dias` : 'Vencido'}
                              </Typography>
                              <Typography variant="caption" fontWeight={600} color={`${color}.main`}>
                                {Math.round(progress)}%
                              </Typography>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              value={progress}
                              color={color}
                              sx={{ 
                                height: 8, 
                                borderRadius: 4,
                                bgcolor: 'divider',
                                '& .MuiLinearProgress-bar': { borderRadius: 4 }
                              }}
                            />
                          </Box>
                        </Tooltip>
                      );
                    })()}
                  </TableCell>
                  <TableCell align="center" sx={{ pr: 3 }}>
                    <Tooltip title="Editar">
                      <IconButton color="primary" size="large" onClick={() => handleOpenModal(company)}>
                        <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                      </IconButton>
                    </Tooltip>
                    {String(company.id) !== '1' && (
                      <Tooltip title="Excluir">
                        <IconButton color="error" size="large" onClick={() => { setSelectedCompany(company); setDeleteModalOpen(true); }}>
                          <DeleteTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredCompanies.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        labelRowsPerPage="Linhas por página:"
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
      />

      {/* Modal de Edição/Criação */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{selectedCompany ? 'Editar Empresa' : 'Nova Empresa'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth label="Nome" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} size="small" />
              <TextField fullWidth label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} size="small" disabled={String(selectedCompany?.id) === '1'} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth label="Telefone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} size="small" />
              <TextField fullWidth label="Documento" value={formData.document} onChange={(e) => setFormData({ ...formData, document: e.target.value })} size="small" />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Plano</InputLabel>
                <Select value={formData.planId} label="Plano" onChange={(e) => setFormData({ ...formData, planId: e.target.value })}>
                  {plans.map((plan) => <MenuItem key={plan.id} value={plan.id}>{plan.name}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={formData.status} label="Status" onChange={(e) => setFormData({ ...formData, status: e.target.value })} disabled={String(selectedCompany?.id) === '1'}>
                  <MenuItem value={true}>Ativo</MenuItem>
                  <MenuItem value={false}>Inativo</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth label="Data de Vencimento" type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} size="small" slotProps={{ inputLabel: { shrink: true } }} />
              <FormControl fullWidth size="small">
                <InputLabel>Recorrência</InputLabel>
                <Select value={formData.recurrence} label="Recorrência" onChange={(e) => setFormData({ ...formData, recurrence: e.target.value })}>
                  <MenuItem value="MENSAL">Mensal</MenuItem>
                  <MenuItem value="BIMESTRAL">Bimestral</MenuItem>
                  <MenuItem value="TRIMESTRAL">Trimestral</MenuItem>
                  <MenuItem value="SEMESTRAL">Semestral</MenuItem>
                  <MenuItem value="ANUAL">Anual</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <TextField fullWidth label="Senha" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} size="small" helperText="Deixe vazio para manter a senha atual" disabled={String(selectedCompany?.id) === '1'} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Salvar</Button>
        </DialogActions>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Deseja realmente excluir a empresa "{selectedCompany?.name}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
};

// ==============================|| SETTINGS - PLANS TAB ||============================== //

// Table sort helpers
function descendingComparator(a, b, orderBy) {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
}

const getComparator = (order, orderBy) =>
  order === 'desc' ? (a, b) => descendingComparator(a, b, orderBy) : (a, b) => -descendingComparator(a, b, orderBy);

function stableSort(array, comparator) {
  const stabilizedThis = array.map((el, index) => [el, index]);
  stabilizedThis.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) return order;
    return a[1] - b[1];
  });
  return stabilizedThis.map((el) => el[0]);
}

const plansHeadCells = [
  { id: 'id', numeric: true, label: 'ID', align: 'center' },
  { id: 'name', numeric: false, label: 'Nome', align: 'left' },
  { id: 'users', numeric: true, label: 'Usuários', align: 'center' },
  { id: 'connections', numeric: true, label: 'Conexões', align: 'center' },
  { id: 'queues', numeric: true, label: 'Filas', align: 'center' },
  { id: 'amount', numeric: true, label: 'Valor', align: 'right' },
  { id: 'isPublic', numeric: false, label: 'Status', align: 'center' }
];

const PlansTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {plansHeadCells.map((headCell) => (
          <TableCell key={headCell.id} align={headCell.align} sortDirection={orderBy === headCell.id ? order : false}>
            <TableSortLabel active={orderBy === headCell.id} direction={orderBy === headCell.id ? order : 'asc'} onClick={createSortHandler(headCell.id)}>
              {headCell.label}
              {orderBy === headCell.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};

const PlansTab = () => {
  const [plans, setPlans] = useState([]);
  const [filteredPlans, setFilteredPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('id');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    name: '', users: 0, connections: 0, queues: 0, amount: '', diskQuota: 0, isPublic: true,
    useWhatsapp: true, useFacebook: true, useInstagram: true, useCampaigns: true, useSchedules: true,
    useInternalChat: true, useExternalApi: true, useKanban: true, useSales: true, usePipeline: true,
    useIntegrations: true, useAiTranscriber: false, useTextCorrector: false
  });

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/plans/');
      const plansData = data.plans || data.records || data;
      const plansArray = Array.isArray(plansData) ? plansData : [];
      setPlans(plansArray);
      setFilteredPlans(plansArray);
    } catch (err) {
      console.error('Error fetching plans:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPlans(); }, [fetchPlans]);

  const handleSearch = (event) => {
    const value = event?.target.value || '';
    setSearch(value);
    if (value) {
      const filtered = plans.filter((plan) => 
        plan.name?.toLowerCase().includes(value.toLowerCase()) ||
        String(plan.id).includes(value) ||
        String(plan.amount).includes(value)
      );
      setFilteredPlans(filtered);
    } else {
      setFilteredPlans(plans);
    }
    setPage(0);
  };

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => { setRowsPerPage(parseInt(event.target.value, 10)); setPage(0); };

  const handleOpenModal = (plan = null) => {
    if (plan) {
      setFormData({
        id: plan.id, name: plan.name || '', users: plan.users || 0, connections: plan.connections || 0,
        queues: plan.queues || 0, amount: plan.amount || '', diskQuota: plan.diskQuota || 0, isPublic: plan.isPublic !== false,
        useWhatsapp: plan.useWhatsapp !== false, useFacebook: plan.useFacebook !== false, useInstagram: plan.useInstagram !== false,
        useCampaigns: plan.useCampaigns !== false, useSchedules: plan.useSchedules !== false, useInternalChat: plan.useInternalChat !== false,
        useExternalApi: plan.useExternalApi !== false, useKanban: plan.useKanban !== false, useSales: plan.useSales !== false,
        usePipeline: plan.usePipeline !== false, useIntegrations: plan.useIntegrations !== false,
        useAiTranscriber: plan.useAiTranscriber === true, useTextCorrector: plan.useTextCorrector === true
      });
      setSelectedPlan(plan);
    } else {
      setFormData({
        name: '', users: 0, connections: 0, queues: 0, amount: '', diskQuota: 0, isPublic: true,
        useWhatsapp: true, useFacebook: true, useInstagram: true, useCampaigns: true, useSchedules: true,
        useInternalChat: true, useExternalApi: true, useKanban: true, useSales: true, usePipeline: true,
        useIntegrations: true, useAiTranscriber: false, useTextCorrector: false
      });
      setSelectedPlan(null);
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      if (selectedPlan) {
        await api.put(`/plans/${selectedPlan.id}`, formData);
      } else {
        await api.post('/plans/', formData);
      }
      setModalOpen(false);
      fetchPlans();
    } catch (err) {
      console.error('Error saving plan:', err);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/plans/${selectedPlan.id}`);
      setDeleteModalOpen(false);
      setSelectedPlan(null);
      fetchPlans();
    } catch (err) {
      console.error('Error deleting plan:', err);
    }
  };

  const formatCurrency = (value) => {
    if (!value) return 'R$ 0,00';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  const countFeatures = (plan) => {
    const features = ['useWhatsapp', 'useFacebook', 'useInstagram', 'useCampaigns', 'useSchedules', 'useInternalChat', 'useExternalApi', 'useKanban', 'useSales', 'usePipeline', 'useIntegrations', 'useAiTranscriber', 'useTextCorrector'];
    return features.filter(f => plan[f] === true || plan[f] !== false).length;
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <MainCard content={false} title={`Gerenciamento de Planos (${filteredPlans.length})`} secondary={
      <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => handleOpenModal()}>Novo Plano</Button>
    }>
      <CardContent>
        <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Grid item xs={12} sm={6}>
            <TextField
              onChange={handleSearch}
              placeholder="Buscar plano..."
              value={search}
              size="small"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Grid>
        </Grid>
      </CardContent>

      <TableContainer>
        <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
          <PlansTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
          <TableBody>
            {stableSort(filteredPlans, getComparator(order, orderBy))
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((plan) => (
                <TableRow hover key={plan.id}>
                  <TableCell align="center">
                    <Typography variant="h5">#{plan.id}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="h5">{plan.name || '-'}</Typography>
                    <Typography variant="caption" color="text.secondary">{countFeatures(plan)} recursos ativos</Typography>
                  </TableCell>
                  <TableCell align="center">{plan.users || 0}</TableCell>
                  <TableCell align="center">{plan.connections || 0}</TableCell>
                  <TableCell align="center">{plan.queues || 0}</TableCell>
                  <TableCell align="right">
                    <Typography variant="h5">{formatCurrency(plan.amount)}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    {plan.isPublic !== false ? (
                      <Chip label="Público" size="small" color="success" />
                    ) : (
                      <Chip label="Privado" size="small" color="default" />
                    )}
                  </TableCell>
                  <TableCell align="center" sx={{ pr: 3 }}>
                    <Tooltip title="Editar">
                      <IconButton color="primary" size="large" onClick={() => handleOpenModal(plan)}>
                        <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Excluir">
                      <IconButton color="error" size="large" onClick={() => { setSelectedPlan(plan); setDeleteModalOpen(true); }}>
                        <DeleteTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredPlans.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        labelRowsPerPage="Linhas por página:"
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
      />

      {/* Modal de Edição/Criação */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{selectedPlan ? 'Editar Plano' : 'Novo Plano'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth label="Nome" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} size="small" />
              <TextField fullWidth label="Valor" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} size="small" />
              <FormControlLabel
                control={<Switch checked={formData.isPublic} onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })} color="primary" />}
                label="Público"
                sx={{ minWidth: 120 }}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth label="Usuários" type="number" value={formData.users} onChange={(e) => setFormData({ ...formData, users: parseInt(e.target.value) || 0 })} size="small" />
              <TextField fullWidth label="Conexões" type="number" value={formData.connections} onChange={(e) => setFormData({ ...formData, connections: parseInt(e.target.value) || 0 })} size="small" />
              <TextField fullWidth label="Filas" type="number" value={formData.queues} onChange={(e) => setFormData({ ...formData, queues: parseInt(e.target.value) || 0 })} size="small" />
              <TextField fullWidth label="Quota Disco (MB)" type="number" value={formData.diskQuota} onChange={(e) => setFormData({ ...formData, diskQuota: parseInt(e.target.value) || 0 })} size="small" helperText="0 = Ilimitado" />
            </Stack>
            <Divider />
            <Typography variant="subtitle2">Recursos do Plano</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }, gap: 1 }}>
              <FormControlLabel control={<Switch checked={formData.useWhatsapp} onChange={(e) => setFormData({ ...formData, useWhatsapp: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconBrandWhatsapp size={18} color="#25D366" /> WhatsApp</Box>} />
              <FormControlLabel control={<Switch checked={formData.useFacebook} onChange={(e) => setFormData({ ...formData, useFacebook: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconBrandFacebook size={18} color="#1877F2" /> Facebook</Box>} />
              <FormControlLabel control={<Switch checked={formData.useInstagram} onChange={(e) => setFormData({ ...formData, useInstagram: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconBrandInstagram size={18} color="#E4405F" /> Instagram</Box>} />
              <FormControlLabel control={<Switch checked={formData.useCampaigns} onChange={(e) => setFormData({ ...formData, useCampaigns: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconSpeakerphone size={18} color="#FF9800" /> Campanhas</Box>} />
              <FormControlLabel control={<Switch checked={formData.useSchedules} onChange={(e) => setFormData({ ...formData, useSchedules: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconCalendarEvent size={18} color="#2196F3" /> Agendamentos</Box>} />
              <FormControlLabel control={<Switch checked={formData.useInternalChat} onChange={(e) => setFormData({ ...formData, useInternalChat: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconMessageCircle size={18} color="#9C27B0" /> Chat Interno</Box>} />
              <FormControlLabel control={<Switch checked={formData.useExternalApi} onChange={(e) => setFormData({ ...formData, useExternalApi: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconApi size={18} color="#607D8B" /> API Externa</Box>} />
              <FormControlLabel control={<Switch checked={formData.useKanban} onChange={(e) => setFormData({ ...formData, useKanban: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconLayoutKanban size={18} color="#00BCD4" /> Kanban</Box>} />
              <FormControlLabel control={<Switch checked={formData.useSales} onChange={(e) => setFormData({ ...formData, useSales: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconShoppingCart size={18} color="#4CAF50" /> Vendas</Box>} />
              <FormControlLabel control={<Switch checked={formData.usePipeline} onChange={(e) => setFormData({ ...formData, usePipeline: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconChartBar size={18} color="#3F51B5" /> Pipeline</Box>} />
              <FormControlLabel control={<Switch checked={formData.useIntegrations} onChange={(e) => setFormData({ ...formData, useIntegrations: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconPlugConnected size={18} color="#795548" /> Integrações</Box>} />
              <FormControlLabel control={<Switch checked={formData.useAiTranscriber} onChange={(e) => setFormData({ ...formData, useAiTranscriber: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconMicrophone size={18} color="#F44336" /> Transcrição IA</Box>} />
              <FormControlLabel control={<Switch checked={formData.useTextCorrector} onChange={(e) => setFormData({ ...formData, useTextCorrector: e.target.checked })} color="primary" size="small" />} label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><IconPencil size={18} color="#673AB7" /> Correção IA</Box>} />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Salvar</Button>
        </DialogActions>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Deseja realmente excluir o plano "{selectedPlan?.name}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
};

// ==============================|| SETTINGS - HELPS TAB ||============================== //

const helpsHeadCells = [
  { id: 'id', numeric: true, label: 'ID', align: 'center' },
  { id: 'title', numeric: false, label: 'Título', align: 'left' },
  { id: 'helpType', numeric: false, label: 'Tipo', align: 'center' },
  { id: 'pageKey', numeric: false, label: 'Página', align: 'center' },
  { id: 'status', numeric: false, label: 'Status', align: 'center' }
];

const HelpsTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {helpsHeadCells.map((headCell) => (
          <TableCell key={headCell.id} align={headCell.align} sortDirection={orderBy === headCell.id ? order : false}>
            <TableSortLabel active={orderBy === headCell.id} direction={orderBy === headCell.id ? order : 'asc'} onClick={createSortHandler(headCell.id)}>
              {headCell.label}
              {orderBy === headCell.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};

// Componente de controles de formatação simplificado - Otimizado com memo
const FormatControls = memo(({ format = {}, onFormatChange, label }) => (
  <Box sx={{ mb: 1 }}>
    <Typography variant="caption" sx={{ fontWeight: 600, textTransform: 'uppercase', color: 'text.secondary', mb: 0.5, display: 'block' }}>
      {label}
    </Typography>
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <ToggleButtonGroup
        size="small"
        value={format.textAlign || 'left'}
        exclusive
        onChange={(e, val) => val && onFormatChange('textAlign', val)}
      >
        <ToggleButton value="left"><FormatAlignLeftIcon fontSize="small" /></ToggleButton>
        <ToggleButton value="center"><FormatAlignCenterIcon fontSize="small" /></ToggleButton>
        <ToggleButton value="right"><FormatAlignRightIcon fontSize="small" /></ToggleButton>
      </ToggleButtonGroup>
      <ToggleButtonGroup
        size="small"
        value={[format.bold ? 'bold' : null, format.italic ? 'italic' : null].filter(Boolean)}
        onChange={(e, vals) => {
          onFormatChange('bold', vals.includes('bold'));
          onFormatChange('italic', vals.includes('italic'));
        }}
      >
        <ToggleButton value="bold"><FormatBoldIcon fontSize="small" /></ToggleButton>
        <ToggleButton value="italic"><FormatItalicIcon fontSize="small" /></ToggleButton>
      </ToggleButtonGroup>
      <Select
        size="small"
        value={format.fontSize || 'normal'}
        onChange={(e) => onFormatChange('fontSize', e.target.value)}
        sx={{ minWidth: 90, height: 32 }}
      >
        <MenuItem value="small">Pequeno</MenuItem>
        <MenuItem value="normal">Normal</MenuItem>
        <MenuItem value="large">Grande</MenuItem>
      </Select>
      <Select
        size="small"
        value={format.textColor || 'default'}
        onChange={(e) => onFormatChange('textColor', e.target.value)}
        sx={{ minWidth: 90, height: 32 }}
      >
        <MenuItem value="default">Padrão</MenuItem>
        <MenuItem value="primary">Primária</MenuItem>
        <MenuItem value="secondary">Secundária</MenuItem>
      </Select>
    </Stack>
  </Box>
));

// Função para aplicar estilos de formatação
const getTextStyles = (format = {}, theme) => {
  const styles = {};
  switch (format.fontSize) {
    case 'small': styles.fontSize = '0.875rem'; break;
    case 'large': styles.fontSize = '1.125rem'; break;
    default: styles.fontSize = '1rem';
  }
  styles.fontWeight = format.bold ? 'bold' : 'normal';
  styles.fontStyle = format.italic ? 'italic' : 'normal';
  styles.textAlign = format.textAlign || 'left';
  switch (format.textColor) {
    case 'primary': styles.color = theme.palette.primary.main; break;
    case 'secondary': styles.color = theme.palette.secondary.main; break;
    case 'success': styles.color = theme.palette.success.main; break;
    case 'warning': styles.color = theme.palette.warning.main; break;
    case 'error': styles.color = theme.palette.error.main; break;
    default: styles.color = theme.palette.text.primary;
  }
  return styles;
};

// Parser de Markdown simples - converte texto em elementos React
const parseMarkdown = (text) => {
  if (!text) return null;
  
  // Divide o texto em linhas para processar headers
  const lines = text.split('\n');
  const elements = [];
  
  lines.forEach((line, lineIndex) => {
    // Headers
    if (line.startsWith('### ')) {
      elements.push(<Typography key={lineIndex} variant="subtitle2" sx={{ fontWeight: 600, mt: lineIndex > 0 ? 1 : 0 }}>{line.slice(4)}</Typography>);
      return;
    }
    if (line.startsWith('## ')) {
      elements.push(<Typography key={lineIndex} variant="subtitle1" sx={{ fontWeight: 600, mt: lineIndex > 0 ? 1 : 0 }}>{line.slice(3)}</Typography>);
      return;
    }
    if (line.startsWith('# ')) {
      elements.push(<Typography key={lineIndex} variant="h6" sx={{ fontWeight: 700, mt: lineIndex > 0 ? 1 : 0 }}>{line.slice(2)}</Typography>);
      return;
    }
    
    // Processa negrito e itálico inline
    const parts = [];
    let remaining = line;
    let partIndex = 0;
    
    // Regex para **negrito**, *itálico*, e ***negrito itálico***
    const regex = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*)/g;
    let lastIndex = 0;
    let match;
    
    while ((match = regex.exec(remaining)) !== null) {
      // Texto antes do match
      if (match.index > lastIndex) {
        parts.push(<span key={`${lineIndex}-${partIndex++}`}>{remaining.slice(lastIndex, match.index)}</span>);
      }
      
      // Negrito e itálico
      if (match[2]) {
        parts.push(<strong key={`${lineIndex}-${partIndex++}`}><em>{match[2]}</em></strong>);
      }
      // Negrito
      else if (match[3]) {
        parts.push(<strong key={`${lineIndex}-${partIndex++}`}>{match[3]}</strong>);
      }
      // Itálico
      else if (match[4]) {
        parts.push(<em key={`${lineIndex}-${partIndex++}`}>{match[4]}</em>);
      }
      
      lastIndex = regex.lastIndex;
    }
    
    // Texto restante
    if (lastIndex < remaining.length) {
      parts.push(<span key={`${lineIndex}-${partIndex++}`}>{remaining.slice(lastIndex)}</span>);
    }
    
    if (parts.length > 0) {
      elements.push(
        <Typography key={lineIndex} variant="body2" component="p" sx={{ mb: 0.5 }}>
          {parts}
        </Typography>
      );
    } else if (line === '') {
      elements.push(<Box key={lineIndex} sx={{ height: 8 }} />);
    }
  });
  
  return elements;
};

// Componente de Preview simplificado com suporte a Markdown e formatação
const HelpPreview = memo(({ contentBlocks = [] }) => {
  const sortedBlocks = useMemo(() => 
    [...contentBlocks].sort((a, b) => a.order - b.order), 
    [contentBlocks]
  );

  if (sortedBlocks.length === 0) {
    return (
      <SubCard title="Preview" contentSX={{ textAlign: 'center', py: 4 }}>
        <VisibilityIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">
          Adicione blocos de conteúdo para visualizar o preview
        </Typography>
        <Typography variant="caption" color="text.disabled" sx={{ mt: 1, display: 'block' }}>
          Dica: Use **negrito**, *itálico*, # título
        </Typography>
      </SubCard>
    );
  }
  
  return (
    <SubCard 
      title={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <VisibilityIcon sx={{ fontSize: 18 }} />
          <Typography variant="h5">Preview</Typography>
        </Stack>
      }
      contentSX={{ maxHeight: 450, overflow: 'auto' }}
    >
      {sortedBlocks.map((block, index) => {
        // Formatação individual por campo
        const titleFmt = block.data.titleFormat || {};
        const contentFmt = block.data.contentFormat || {};
        const descFmt = block.data.descriptionFormat || {};
        
        const titleStyles = {
          mb: 0.5,
          fontWeight: titleFmt.bold ? 700 : 500,
          fontStyle: titleFmt.italic ? 'italic' : 'normal',
          textAlign: titleFmt.textAlign || 'left',
          color: titleFmt.textColor && titleFmt.textColor !== 'default' ? `${titleFmt.textColor}.main` : 'primary.main'
        };
        const contentStyles = {
          textAlign: contentFmt.textAlign || 'left',
          fontWeight: contentFmt.bold ? 700 : 400,
          fontStyle: contentFmt.italic ? 'italic' : 'normal',
          color: contentFmt.textColor && contentFmt.textColor !== 'default' ? `${contentFmt.textColor}.main` : 'text.primary'
        };
        const descStyles = {
          mt: 0.5,
          display: 'block',
          textAlign: descFmt.textAlign || 'left',
          fontWeight: descFmt.bold ? 700 : 400,
          fontStyle: descFmt.italic ? 'italic' : 'normal',
          color: descFmt.textColor && descFmt.textColor !== 'default' ? `${descFmt.textColor}.main` : 'text.secondary'
        };
        
        return (
        <Box key={block.id} sx={{ mb: index < sortedBlocks.length - 1 ? 2 : 0 }}>
          {block.type === 'text' && (
            <Box>
              {block.data.title && (
                <Typography variant="subtitle1" sx={titleStyles}>
                  {block.data.title}
                </Typography>
              )}
              {block.data.content && (
                <Box sx={{ '& p': { mb: 0.5, ...contentStyles }, '& p:last-child': { mb: 0 } }}>
                  {parseMarkdown(block.data.content)}
                </Box>
              )}
              {block.data.description && (
                <Typography variant="caption" sx={descStyles}>
                  {block.data.description}
                </Typography>
              )}
            </Box>
          )}
          {block.type === 'image' && (
            <Box sx={{ textAlign: titleFmt.textAlign || 'left' }}>
              {block.data.title && (
                <Typography variant="subtitle1" sx={titleStyles}>
                  {block.data.title}
                </Typography>
              )}
              {block.data.url ? (
                <Box 
                  component="img" 
                  src={block.data.url} 
                  alt={block.data.title} 
                  sx={{ width: '100%', maxHeight: 180, objectFit: 'contain', borderRadius: 2, border: 1, borderColor: 'divider' }} 
                />
              ) : (
                <Box sx={{ p: 3, textAlign: 'center', border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 2, bgcolor: 'action.hover' }}>
                  <ImageIcon sx={{ fontSize: 32, color: 'text.disabled' }} />
                  <Typography variant="caption" color="text.secondary" display="block">URL não fornecida</Typography>
                </Box>
              )}
              {block.data.description && (
                <Typography variant="caption" sx={descStyles}>
                  {block.data.description}
                </Typography>
              )}
            </Box>
          )}
          {block.type === 'video' && (
            <Box sx={{ textAlign: titleFmt.textAlign || 'left' }}>
              {block.data.title && (
                <Typography variant="subtitle1" sx={titleStyles}>
                  {block.data.title}
                </Typography>
              )}
              {block.data.videoId ? (
                <Box 
                  component="img" 
                  src={`https://img.youtube.com/vi/${block.data.videoId}/mqdefault.jpg`} 
                  alt={block.data.title} 
                  sx={{ width: '100%', borderRadius: 2, border: 1, borderColor: 'divider' }} 
                />
              ) : (
                <Box sx={{ p: 3, textAlign: 'center', border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 2, bgcolor: 'action.hover' }}>
                  <VideoLibraryIcon sx={{ fontSize: 32, color: 'text.disabled' }} />
                  <Typography variant="caption" color="text.secondary" display="block">ID do vídeo não fornecido</Typography>
                </Box>
              )}
              {block.data.description && (
                <Typography variant="caption" sx={descStyles}>
                  {block.data.description}
                </Typography>
              )}
            </Box>
          )}
          {index < sortedBlocks.length - 1 && <Divider sx={{ my: 2 }} />}
        </Box>
      );
      })}
    </SubCard>
  );
});

// Arrays de ciclo para formatação
const ALIGN_CYCLE = ['left', 'center', 'right'];
const COLOR_CYCLE = ['default', 'primary', 'secondary', 'success', 'warning', 'error'];
const ALIGN_ICONS = { left: FormatAlignLeftIcon, center: FormatAlignCenterIcon, right: FormatAlignRightIcon };

// Botões de formatação compactos dentro do InputAdornment (sem Tooltip para evitar reflow)
const FormatAdornment = memo(({ format = {}, onFormatChange }) => {
  const theme = useTheme();
  const align = format.textAlign || 'left';
  const color = format.textColor || 'default';
  const AlignIcon = ALIGN_ICONS[align];
  
  const getColorValue = (c) => {
    if (c === 'default') return theme.palette.text.secondary;
    if (c === 'primary') return theme.palette.primary.main;
    if (c === 'secondary') return theme.palette.secondary.main;
    if (c === 'success') return theme.palette.success.main;
    if (c === 'warning') return theme.palette.warning.main;
    if (c === 'error') return theme.palette.error.main;
    return theme.palette.text.secondary;
  };
  
  const cycleAlign = useCallback(() => {
    const idx = ALIGN_CYCLE.indexOf(align);
    onFormatChange('textAlign', ALIGN_CYCLE[(idx + 1) % ALIGN_CYCLE.length]);
  }, [align, onFormatChange]);
  
  const cycleColor = useCallback(() => {
    const idx = COLOR_CYCLE.indexOf(color);
    onFormatChange('textColor', COLOR_CYCLE[(idx + 1) % COLOR_CYCLE.length]);
  }, [color, onFormatChange]);
  
  const toggleBold = useCallback(() => onFormatChange('bold', !format.bold), [format.bold, onFormatChange]);
  const toggleItalic = useCallback(() => onFormatChange('italic', !format.italic), [format.italic, onFormatChange]);

  const btnSx = { p: 0.3, minWidth: 0 };
  const iconSx = { fontSize: 14 };

  return (
    <InputAdornment position="end">
      <Box sx={{ display: 'flex', gap: 0.25, borderLeft: 1, borderColor: 'divider', pl: 0.5, ml: 0.5 }}>
        <IconButton size="small" onClick={cycleAlign} sx={btnSx} title={align === 'left' ? 'Esquerda' : align === 'center' ? 'Centro' : 'Direita'}>
          <AlignIcon sx={iconSx} />
        </IconButton>
        <IconButton size="small" onClick={cycleColor} sx={btnSx} title={color === 'default' ? 'Cor padrão' : color}>
          <FormatColorTextIcon sx={{ ...iconSx, color: getColorValue(color) }} />
        </IconButton>
        <IconButton size="small" onClick={toggleBold} sx={{ ...btnSx, bgcolor: format.bold ? 'action.selected' : 'transparent', borderRadius: 0.5 }} title="Negrito">
          <FormatBoldIcon sx={iconSx} />
        </IconButton>
        <IconButton size="small" onClick={toggleItalic} sx={{ ...btnSx, bgcolor: format.italic ? 'action.selected' : 'transparent', borderRadius: 0.5 }} title="Itálico">
          <FormatItalicIcon sx={iconSx} />
        </IconButton>
      </Box>
    </InputAdornment>
  );
});

// Componente de bloco de conteúdo com formatação por campo
const ContentBlockEditor = memo(({ block, index, totalBlocks, onUpdate, onMove, onRemove }) => {
  const [localData, setLocalData] = useState(block.data);
  const debounceRef = useRef(null);

  useEffect(() => {
    setLocalData(block.data);
  }, [block.id]);

  const handleChange = useCallback((field, value) => {
    setLocalData(prev => ({ ...prev, [field]: value }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onUpdate(block.id, field, value);
    }, 300);
  }, [block.id, onUpdate]);

  const createFormatHandler = useCallback((formatField) => (prop, value) => {
    const currentFormat = localData[formatField] || {};
    const newFormat = { ...currentFormat, [prop]: value };
    setLocalData(prev => ({ ...prev, [formatField]: newFormat }));
    onUpdate(block.id, formatField, newFormat);
  }, [block.id, onUpdate, localData]);

  const titleFormatHandler = useMemo(() => createFormatHandler('titleFormat'), [createFormatHandler]);
  const contentFormatHandler = useMemo(() => createFormatHandler('contentFormat'), [createFormatHandler]);
  const descFormatHandler = useMemo(() => createFormatHandler('descriptionFormat'), [createFormatHandler]);

  return (
    <Box sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: 'center' }}>
        <Chip label={`${index + 1}. ${block.type}`} size="small" color={block.type === 'text' ? 'primary' : block.type === 'image' ? 'secondary' : 'warning'} />
        <Box sx={{ flex: 1 }} />
        <IconButton size="small" onClick={() => onMove(block.id, 'up')} disabled={index === 0}><ArrowUpwardIcon fontSize="small" /></IconButton>
        <IconButton size="small" onClick={() => onMove(block.id, 'down')} disabled={index === totalBlocks - 1}><ArrowDownwardIcon fontSize="small" /></IconButton>
        <IconButton size="small" color="error" onClick={() => onRemove(block.id)}><DeleteTwoToneIcon fontSize="small" /></IconButton>
      </Stack>

      {/* Título */}
      <TextField 
        fullWidth 
        label="Título" 
        value={localData.title || ''} 
        onChange={(e) => handleChange('title', e.target.value)} 
        size="small"
        sx={{ mb: 1.5 }}
        InputProps={{ endAdornment: <FormatAdornment format={localData.titleFormat} onFormatChange={titleFormatHandler} /> }}
      />

      {/* Conteúdo (só texto) */}
      {block.type === 'text' && (
        <TextField 
          fullWidth 
          label="Conteúdo" 
          value={localData.content || ''} 
          onChange={(e) => handleChange('content', e.target.value)} 
          size="small" 
          multiline 
          rows={3}
          sx={{ mb: 1.5 }}
          helperText="Use **negrito**, *itálico*, # título"
          InputProps={{ endAdornment: <FormatAdornment format={localData.contentFormat} onFormatChange={contentFormatHandler} /> }}
        />
      )}

      {/* URL (só imagem) */}
      {block.type === 'image' && (
        <TextField fullWidth label="URL da Imagem" value={localData.url || ''} onChange={(e) => handleChange('url', e.target.value)} size="small" sx={{ mb: 1.5 }} />
      )}

      {/* Video ID (só vídeo) */}
      {block.type === 'video' && (
        <TextField fullWidth label="ID do YouTube" value={localData.videoId || ''} onChange={(e) => handleChange('videoId', e.target.value)} size="small" sx={{ mb: 1.5 }} />
      )}

      {/* Descrição */}
      <TextField 
        fullWidth 
        label="Descrição" 
        value={localData.description || ''} 
        onChange={(e) => handleChange('description', e.target.value)} 
        size="small"
        InputProps={{ endAdornment: <FormatAdornment format={localData.descriptionFormat} onFormatChange={descFormatHandler} /> }}
      />
    </Box>
  );
});

// Componente de Modal separado para evitar re-renders da tabela
const HelpModal = memo(({ open, onClose, help, onSave, theme }) => {
  const [modalTab, setModalTab] = useState(0);
  const [formData, setFormData] = useState({
    title: '', description: '', helpType: 'article', pageKey: '', tags: '',
    imageUrl: '', video: '', link: '', textContent: '', contentBlocks: []
  });
  const [previewBlocks, setPreviewBlocks] = useState([]);
  const previewDebounceRef = useRef(null);

  // Atualiza formData quando help muda
  useEffect(() => {
    if (help) {
      const data = {
        id: help.id,
        title: help.title || '',
        description: help.description || '',
        helpType: help.helpType === 'contextual' ? 'contextual' : 'article', // Backend usa 'general', frontend usa 'article'
        pageKey: help.pageKey || '',
        tags: help.tags || '',
        imageUrl: help.imageUrl || '',
        video: help.video || '',
        link: help.link || '',
        textContent: help.textContent || '',
        contentBlocks: help.contentBlocks || []
      };
      setFormData(data);
      setPreviewBlocks(data.contentBlocks);
    } else {
      setFormData({
        title: '', description: '', helpType: 'article', pageKey: '', tags: '',
        imageUrl: '', video: '', link: '', textContent: '', contentBlocks: []
      });
      setPreviewBlocks([]);
    }
    setModalTab(0);
  }, [help, open]);

  // Debounce para atualizar preview
  const updatePreview = useCallback((blocks) => {
    if (previewDebounceRef.current) clearTimeout(previewDebounceRef.current);
    previewDebounceRef.current = setTimeout(() => {
      setPreviewBlocks([...blocks]);
    }, 500);
  }, []);

  const handleFieldChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const addContentBlock = useCallback((type) => {
    const newBlock = {
      id: `block-${Date.now()}`,
      type,
      order: formData.contentBlocks.length,
      data: { 
        title: '', 
        content: '', 
        url: '', 
        videoId: '', 
        description: ''
      }
    };
    setFormData(prev => {
      const newBlocks = [...prev.contentBlocks, newBlock];
      updatePreview(newBlocks);
      return { ...prev, contentBlocks: newBlocks };
    });
  }, [formData.contentBlocks.length, updatePreview]);

  const updateContentBlock = useCallback((blockId, field, value) => {
    setFormData(prev => {
      const newBlocks = prev.contentBlocks.map(block => 
        block.id === blockId ? { ...block, data: { ...block.data, [field]: value } } : block
      );
      updatePreview(newBlocks);
      return { ...prev, contentBlocks: newBlocks };
    });
  }, [updatePreview]);

  const removeContentBlock = useCallback((blockId) => {
    setFormData(prev => {
      const newBlocks = prev.contentBlocks.filter(block => block.id !== blockId);
      updatePreview(newBlocks);
      return { ...prev, contentBlocks: newBlocks };
    });
  }, [updatePreview]);

  const moveContentBlock = useCallback((blockId, direction) => {
    setFormData(prev => {
      const blocks = [...prev.contentBlocks];
      const index = blocks.findIndex(b => b.id === blockId);
      if ((direction === 'up' && index > 0) || (direction === 'down' && index < blocks.length - 1)) {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        [blocks[index], blocks[newIndex]] = [blocks[newIndex], blocks[index]];
        updatePreview(blocks);
        return { ...prev, contentBlocks: blocks };
      }
      return prev;
    });
  }, [updatePreview]);

  const handleSave = () => {
    // Mapeia os dados para o formato esperado pelo backend
    const payload = {
      id: formData.id,
      title: formData.title,
      description: formData.description,
      helpType: formData.helpType === 'article' ? 'general' : 'contextual', // Backend usa 'general' em vez de 'article'
      pageKey: formData.pageKey,
      tags: formData.tags,
      imageUrl: formData.imageUrl,
      video: formData.video,
      link: formData.link,
      textContent: formData.textContent,
      contentBlocks: formData.contentBlocks
    };
    onSave(payload);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{help ? 'Editar Artigo de Ajuda' : 'Novo Artigo de Ajuda'}</DialogTitle>
      <DialogContent>
        <Tabs value={modalTab} onChange={(e, v) => setModalTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tab label="Informações" />
          <Tab label="Mídia" />
          <Tab label="Conteúdo" />
        </Tabs>

        {modalTab === 0 && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField fullWidth label="Título" value={formData.title} onChange={(e) => handleFieldChange('title', e.target.value)} size="small" />
            <TextField fullWidth label="Descrição" value={formData.description} onChange={(e) => handleFieldChange('description', e.target.value)} size="small" multiline rows={2} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Tipo</InputLabel>
                <Select value={formData.helpType} label="Tipo" onChange={(e) => handleFieldChange('helpType', e.target.value)}>
                  <MenuItem value="article">Artigo</MenuItem>
                  <MenuItem value="contextual">Contextual</MenuItem>
                </Select>
              </FormControl>
              {formData.helpType === 'contextual' && (
                <FormControl fullWidth size="small">
                  <InputLabel>Página</InputLabel>
                  <Select value={formData.pageKey} label="Página" onChange={(e) => handleFieldChange('pageKey', e.target.value)}>
                    {PAGE_OPTIONS.map(opt => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                  </Select>
                </FormControl>
              )}
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={formData.status} label="Status" onChange={(e) => handleFieldChange('status', e.target.value)}>
                  <MenuItem value={true}>Publicado</MenuItem>
                  <MenuItem value={false}>Rascunho</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <TextField fullWidth label="Tags" value={formData.tags} onChange={(e) => handleFieldChange('tags', e.target.value)} size="small" helperText="Separe as tags por vírgula" />
          </Stack>
        )}

        {modalTab === 1 && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField fullWidth label="URL da Imagem de Capa" value={formData.imageUrl} onChange={(e) => handleFieldChange('imageUrl', e.target.value)} size="small" />
            {formData.imageUrl && <Box component="img" src={formData.imageUrl} alt="Preview" sx={{ maxHeight: 200, objectFit: 'cover', borderRadius: 2 }} />}
            <TextField fullWidth label="ID do Vídeo YouTube" value={formData.video} onChange={(e) => handleFieldChange('video', e.target.value)} size="small" />
            <TextField fullWidth label="Link Externo" value={formData.link} onChange={(e) => handleFieldChange('link', e.target.value)} size="small" />
          </Stack>
        )}

        {modalTab === 2 && (
          <Box sx={{ display: 'flex', gap: 2, mt: 1, flexWrap: 'nowrap', minHeight: 400 }}>
            <Box sx={{ width: '58%', minWidth: 300, maxHeight: 400, overflow: 'auto' }}>
              <Stack spacing={2}>
                <TextField fullWidth label="Conteúdo Simples" value={formData.textContent} onChange={(e) => handleFieldChange('textContent', e.target.value)} size="small" multiline rows={2} />
                <Divider />
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="subtitle2">Blocos ({formData.contentBlocks.length})</Typography>
                  <Stack direction="row" spacing={0.5}>
                    <Button size="small" variant="outlined" onClick={() => addContentBlock('text')}>+ Texto</Button>
                    <Button size="small" variant="outlined" onClick={() => addContentBlock('image')}>+ Imagem</Button>
                    <Button size="small" variant="outlined" onClick={() => addContentBlock('video')}>+ Vídeo</Button>
                  </Stack>
                </Stack>
                {formData.contentBlocks.map((block, index) => (
                  <ContentBlockEditor
                    key={block.id}
                    block={block}
                    index={index}
                    totalBlocks={formData.contentBlocks.length}
                    onUpdate={updateContentBlock}
                    onMove={moveContentBlock}
                    onRemove={removeContentBlock}
                  />
                ))}
              </Stack>
            </Box>
            <Box sx={{ width: '40%', minWidth: 250, position: 'sticky', top: 0, alignSelf: 'flex-start', maxHeight: 400, overflow: 'auto' }}>
              <HelpPreview contentBlocks={previewBlocks} />
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave}>Salvar</Button>
      </DialogActions>
    </Dialog>
  );
});

// Páginas disponíveis para ajuda contextual
const PAGE_OPTIONS = [
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'tickets', label: 'Tickets' },
  { value: 'connections', label: 'Conexões' },
  { value: 'contacts', label: 'Contatos' },
  { value: 'queues', label: 'Filas' },
  { value: 'users', label: 'Usuários' },
  { value: 'tags', label: 'Tags' },
  { value: 'schedules', label: 'Agendamentos' },
  { value: 'campaigns', label: 'Campanhas' },
  { value: 'kanban', label: 'Kanban' },
  { value: 'pipeline', label: 'Pipeline' },
  { value: 'integrations', label: 'Integrações' },
  { value: 'settings', label: 'Configurações' },
  { value: 'reports', label: 'Relatórios' }
];

const HelpsTab = () => {
  const theme = useTheme();
  const [helps, setHelps] = useState([]);
  const [filteredHelps, setFilteredHelps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedHelp, setSelectedHelp] = useState(null);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('id');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchHelps = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/helps');
      const helpsData = data.records || data || [];
      setHelps(Array.isArray(helpsData) ? helpsData : []);
      setFilteredHelps(Array.isArray(helpsData) ? helpsData : []);
    } catch (err) {
      console.error('Error fetching helps:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHelps(); }, [fetchHelps]);

  const handleSearch = useCallback((event) => {
    const value = event?.target.value || '';
    setSearch(value);
    setFilteredHelps(prev => {
      if (value) {
        return helps.filter((help) => 
          help.title?.toLowerCase().includes(value.toLowerCase()) ||
          help.description?.toLowerCase().includes(value.toLowerCase()) ||
          help.tags?.toLowerCase().includes(value.toLowerCase()) ||
          String(help.id).includes(value)
        );
      }
      return helps;
    });
    setPage(0);
  }, [helps]);

  const handleRequestSort = useCallback((event, property) => {
    setOrder(prev => orderBy === property && prev === 'asc' ? 'desc' : 'asc');
    setOrderBy(property);
  }, [orderBy]);

  const handleChangePage = useCallback((event, newPage) => setPage(newPage), []);
  const handleChangeRowsPerPage = useCallback((event) => { setRowsPerPage(parseInt(event.target.value, 10)); setPage(0); }, []);

  const handleOpenModal = useCallback((help = null) => {
    setSelectedHelp(help);
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setSelectedHelp(null);
  }, []);

  const handleSave = useCallback(async (formData) => {
    try {
      if (formData.id) {
        await api.put(`/helps/${formData.id}`, formData);
      } else {
        await api.post('/helps', formData);
      }
      setModalOpen(false);
      setSelectedHelp(null);
      fetchHelps();
    } catch (err) {
      console.error('Error saving help:', err);
    }
  }, [fetchHelps]);

  const handleDelete = useCallback(async () => {
    try {
      await api.delete(`/helps/${selectedHelp.id}`);
      setDeleteModalOpen(false);
      setSelectedHelp(null);
      fetchHelps();
    } catch (err) {
      console.error('Error deleting help:', err);
    }
  }, [selectedHelp, fetchHelps]);

  const getPageLabel = useCallback((pageKey) => PAGE_OPTIONS.find(p => p.value === pageKey)?.label || pageKey || '-', []);

  // Memoizar dados ordenados para evitar recálculos
  const sortedHelps = useMemo(() => 
    stableSort(filteredHelps, getComparator(order, orderBy)).slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredHelps, order, orderBy, page, rowsPerPage]
  );

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <MainCard content={false} title={`Gerenciamento de Ajuda (${filteredHelps.length})`} secondary={
      <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => handleOpenModal()}>Novo Artigo</Button>
    }>
      <CardContent>
        <TextField
          onChange={handleSearch}
          placeholder="Buscar artigo..."
          value={search}
          size="small"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              )
            }
          }}
        />
      </CardContent>

      <TableContainer>
        <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
          <HelpsTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
          <TableBody>
            {sortedHelps.map((help) => (
              <TableRow hover key={help.id}>
                <TableCell align="center">
                  <Typography variant="h5">#{help.id}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="h5">{help.title || '-'}</Typography>
                  {help.description && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {help.description}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="center">
                  {help.helpType === 'contextual' ? (
                    <Chip label="Contextual" size="small" color="secondary" />
                  ) : (
                    <Chip label="Artigo" size="small" color="primary" />
                  )}
                </TableCell>
                <TableCell align="center">
                  {help.helpType === 'contextual' && help.pageKey ? (
                    <Chip label={getPageLabel(help.pageKey)} size="small" variant="outlined" />
                  ) : '-'}
                </TableCell>
                <TableCell align="center">
                  {help.status !== false ? (
                    <Chip label="Publicado" size="small" color="success" />
                  ) : (
                    <Chip label="Rascunho" size="small" color="default" />
                  )}
                </TableCell>
                <TableCell align="center" sx={{ pr: 3 }}>
                  <Tooltip title="Editar">
                    <IconButton color="primary" size="large" onClick={() => handleOpenModal(help)}>
                      <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Excluir">
                    <IconButton color="error" size="large" onClick={() => { setSelectedHelp(help); setDeleteModalOpen(true); }}>
                      <DeleteTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredHelps.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        labelRowsPerPage="Linhas por página:"
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
      />

      {/* Modal de Edição/Criação - Componente separado para evitar re-renders */}
      <HelpModal 
        open={modalOpen} 
        onClose={handleCloseModal} 
        help={selectedHelp} 
        onSave={handleSave} 
        theme={theme} 
      />

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Deseja realmente excluir o artigo "{selectedHelp?.title}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
};


// ==============================|| SETTINGS - WHITELABEL TAB ||============================== //

const BACKEND_URL = getBackendUrl();

const PRESET_COLORS = [
  { id: 'blue', value: '#2196f3' },
  { id: 'purple', value: '#673ab7' },
  { id: 'green', value: '#4caf50' },
  { id: 'orange', value: '#ff9800' },
  { id: 'red', value: '#f44336' },
  { id: 'teal', value: '#009688' },
  { id: 'indigo', value: '#3f51b5' },
  { id: 'pink', value: '#e91e63' },
];

const WhitelabelTab = () => {
  const theme = useTheme();
  const [wlTab, setWlTab] = useState(0);
  const [wlLoading, setWlLoading] = useState(true);
  const [wlSaving, setWlSaving] = useState(false);
  const [uploading, setUploading] = useState({});
  const [wlSnackbar, setWlSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [wlSettings, setWlSettings] = useState({
    appName: '', appLogoLight: '', appLogoDark: '', appLogoFavicon: '',
    primaryColorLight: '', primaryColorDark: '',
    landingHeroTitle: '', landingHeroSubtitle: '', landingHeroDescription: '', landingCtaText: '', landingHeroImage: '',
    landingShowFeatures: 'true', landingFeaturesTitle: '', landingFeatureImage1: '', landingFeatureImage2: '', landingFeatureImage3: '',
    landingShowPlans: 'true', landingPlansTitle: '', landingPlansSubtitle: '',
    landingFooterShow: 'true', landingFooterDescription: '', landingFooterCopyright: '', landingFooterIcon: '',
    landingFooterSocialTwitter: '', landingFooterSocialLinkedin: '', landingFooterSocialInstagram: '', landingFooterSocialFacebook: '',
    landingColorBackground: '', landingColorPrimary: '', landingColorTextPrimary: '', landingColorTextSecondary: '', landingColorBorder: ''
  });

  const showWlMessage = useCallback((message, severity = 'success') => setWlSnackbar({ open: true, message, severity }), []);

  const fetchWlSettings = useCallback(async () => {
    setWlLoading(true);
    try {
      const { data } = await api.get('/settings');
      if (Array.isArray(data)) {
        const mapped = {};
        data.forEach(s => { if (s.key && s.key in wlSettings) mapped[s.key] = s.value || ''; });
        setWlSettings(prev => ({ ...prev, ...mapped }));
      }
    } catch (err) {
      console.error('Error fetching whitelabel settings:', err);
    } finally {
      setWlLoading(false);
    }
  }, []);

  useEffect(() => { fetchWlSettings(); }, [fetchWlSettings]);

  const handleWlChange = useCallback((key, value) => setWlSettings(prev => ({ ...prev, [key]: value })), []);

  const handleWlSave = useCallback(async () => {
    setWlSaving(true);
    try {
      for (const [key, value] of Object.entries(wlSettings)) {
        await api.put(`/settings/${key}`, { value: String(value ?? '') });
      }
      showWlMessage('Configurações salvas com sucesso!');
    } catch (err) {
      console.error('Error saving whitelabel settings:', err);
      showWlMessage('Erro ao salvar configurações', 'error');
    } finally {
      setWlSaving(false);
    }
  }, [wlSettings, showWlMessage]);

  const handleUploadLogo = useCallback(async (file, mode) => {
    const key = `appLogo${mode}`;
    setUploading(prev => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', mode);
      const { data } = await api.post('/settings-whitelabel/logo', formData);
      if (data) {
        setWlSettings(prev => ({ ...prev, [key]: data }));
        showWlMessage('Logo enviado!');
      }
    } catch (err) {
      showWlMessage('Erro ao enviar logo', 'error');
    } finally {
      setUploading(prev => ({ ...prev, [key]: false }));
    }
  }, [showWlMessage]);

  const handleUploadLandingImage = useCallback(async (file, imageType) => {
    const keyMap = { Hero: 'landingHeroImage', Feature1: 'landingFeatureImage1', Feature2: 'landingFeatureImage2', Feature3: 'landingFeatureImage3' };
    const key = keyMap[imageType];
    setUploading(prev => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('imageType', imageType);
      const { data } = await api.post('/settings-whitelabel/landing-image', formData);
      if (data) {
        setWlSettings(prev => ({ ...prev, [key]: data }));
        showWlMessage('Imagem enviada!');
      }
    } catch (err) {
      showWlMessage('Erro ao enviar imagem', 'error');
    } finally {
      setUploading(prev => ({ ...prev, [key]: false }));
    }
  }, [showWlMessage]);

  const handleDeleteImage = useCallback(async (key) => {
    setWlSettings(prev => ({ ...prev, [key]: '' }));
    try { await api.put(`/settings/${key}`, { value: '' }); } catch (err) { console.error(err); }
  }, []);

  // Image Upload Component
  const WlImageUpload = ({ value, onUpload, onDelete, label, width = 100, height = 100, isUploading }) => {
    const inputRef = useRef(null);
    // O arquivo pode estar na raiz do public ou em company{id}/
    // Tenta primeiro na raiz, se não funcionar o browser vai mostrar erro
    const imageUrl = value ? (value.startsWith('http') ? value : `${BACKEND_URL}/public/${value}`) : null;
    return (
      <Stack spacing={0.5} sx={{ alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Box
          sx={{ width, height, border: '2px dashed', borderColor: 'divider', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', bgcolor: 'action.hover', position: 'relative', overflow: 'hidden', '&:hover .overlay': { opacity: 1 } }}
          onClick={() => !isUploading && inputRef.current?.click()}
        >
          {isUploading ? <CircularProgress size={24} /> : imageUrl ? (
            <>
              <Box 
                component="img" 
                src={imageUrl} 
                alt={label} 
                sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={(e) => {
                  // Se falhar, tenta com company1/
                  const target = e.target;
                  if (!target.src.includes('company')) {
                    target.src = `${BACKEND_URL}/public/company1/${value}`;
                  }
                }}
              />
              <Box className="overlay" sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s' }}>
                <ImageIcon sx={{ color: 'white' }} />
              </Box>
            </>
          ) : <ImageIcon sx={{ color: 'text.disabled' }} />}
          <input ref={inputRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} style={{ display: 'none' }} />
        </Box>
        {value && !isUploading && <IconButton size="small" color="error" onClick={onDelete}><DeleteTwoToneIcon fontSize="small" /></IconButton>}
      </Stack>
    );
  };

  // Color Picker Component
  const WlColorPicker = ({ value, onChange, label }) => {
    const isPreset = PRESET_COLORS.some(c => c.value === value);
    return (
      <Stack spacing={0.5}>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
          {PRESET_COLORS.map((color) => (
            <Box
              key={color.id}
              sx={{ width: 28, height: 28, bgcolor: color.value, borderRadius: '50%', cursor: 'pointer', border: value === color.value ? '2px solid' : '2px solid transparent', borderColor: value === color.value ? 'primary.main' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', '&:hover': { transform: 'scale(1.1)' } }}
              onClick={() => onChange(color.value)}
            >
              {value === color.value && <CheckIcon sx={{ fontSize: 14, color: 'white' }} />}
            </Box>
          ))}
          <Box sx={{ position: 'relative', width: 28, height: 28, borderRadius: '50%', bgcolor: !isPreset && value ? value : 'grey.400', overflow: 'hidden', cursor: 'pointer' }}>
            <input type="color" value={value || '#2196f3'} onChange={(e) => onChange(e.target.value)} style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
          </Box>
          {value && <IconButton size="small" onClick={() => onChange('')}><DeleteTwoToneIcon fontSize="small" /></IconButton>}
        </Stack>
      </Stack>
    );
  };

  if (wlLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <Stack spacing={2}>
      <Tabs value={wlTab} onChange={(e, v) => setWlTab(v)} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Identidade" icon={<ImageIcon />} iconPosition="start" sx={{ minHeight: 48 }} />
        <Tab label="Hero" icon={<WebTwoToneIcon />} iconPosition="start" sx={{ minHeight: 48 }} />
        <Tab label="Seções" icon={<ViewCarouselTwoToneIcon />} iconPosition="start" sx={{ minHeight: 48 }} />
        <Tab label="Footer" icon={<ArticleTwoToneIcon />} iconPosition="start" sx={{ minHeight: 48 }} />
        <Tab label="Cores" icon={<PaletteTwoToneIcon />} iconPosition="start" sx={{ minHeight: 48 }} />
      </Tabs>

      {/* Tab 0: Identidade */}
      {wlTab === 0 && (
        <Stack spacing={2}>
          <SubCard title="Informações Básicas">
            <TextField fullWidth label="Nome da Aplicação" value={wlSettings.appName} onChange={(e) => handleWlChange('appName', e.target.value)} size="small" helperText="Nome exibido no título e cabeçalho" />
          </SubCard>
          <SubCard title="Logos">
            <Grid container spacing={2} justifyContent="center">
              <Grid item><WlImageUpload label="Logo Claro" value={wlSettings.appLogoLight} onUpload={(f) => handleUploadLogo(f, 'Light')} onDelete={() => handleDeleteImage('appLogoLight')} isUploading={uploading.appLogoLight} /></Grid>
              <Grid item><WlImageUpload label="Logo Escuro" value={wlSettings.appLogoDark} onUpload={(f) => handleUploadLogo(f, 'Dark')} onDelete={() => handleDeleteImage('appLogoDark')} isUploading={uploading.appLogoDark} /></Grid>
              <Grid item><WlImageUpload label="Favicon" value={wlSettings.appLogoFavicon} onUpload={(f) => handleUploadLogo(f, 'Favicon')} onDelete={() => handleDeleteImage('appLogoFavicon')} width={64} height={64} isUploading={uploading.appLogoFavicon} /></Grid>
            </Grid>
          </SubCard>
          <SubCard title="Cores do Tema">
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}><WlColorPicker label="Cor Primária (Modo Claro)" value={wlSettings.primaryColorLight} onChange={(v) => handleWlChange('primaryColorLight', v)} /></Grid>
              <Grid item xs={12} sm={6}><WlColorPicker label="Cor Primária (Modo Escuro)" value={wlSettings.primaryColorDark} onChange={(v) => handleWlChange('primaryColorDark', v)} /></Grid>
            </Grid>
          </SubCard>
        </Stack>
      )}

      {/* Tab 1: Hero */}
      {wlTab === 1 && (
        <SubCard title="Seção Hero da Landing Page">
          <Grid container spacing={2}>
            <Grid item xs={12} md={7}>
              <Stack spacing={2}>
                <TextField fullWidth label="Título Principal" value={wlSettings.landingHeroTitle} onChange={(e) => handleWlChange('landingHeroTitle', e.target.value)} size="small" />
                <TextField fullWidth label="Subtítulo" value={wlSettings.landingHeroSubtitle} onChange={(e) => handleWlChange('landingHeroSubtitle', e.target.value)} size="small" />
                <TextField fullWidth label="Descrição" value={wlSettings.landingHeroDescription} onChange={(e) => handleWlChange('landingHeroDescription', e.target.value)} size="small" multiline rows={2} />
                <TextField fullWidth label="Texto do Botão CTA" value={wlSettings.landingCtaText} onChange={(e) => handleWlChange('landingCtaText', e.target.value)} size="small" />
              </Stack>
            </Grid>
            <Grid item xs={12} md={5} sx={{ display: 'flex', justifyContent: 'center' }}>
              <WlImageUpload label="Imagem do Hero" value={wlSettings.landingHeroImage} onUpload={(f) => handleUploadLandingImage(f, 'Hero')} onDelete={() => handleDeleteImage('landingHeroImage')} width={200} height={120} isUploading={uploading.landingHeroImage} />
            </Grid>
          </Grid>
        </SubCard>
      )}

      {/* Tab 2: Seções */}
      {wlTab === 2 && (
        <Stack spacing={2}>
          <SubCard title="Seção de Features">
            <Stack spacing={2}>
              <FormControlLabel control={<Switch checked={wlSettings.landingShowFeatures === 'true'} onChange={(e) => handleWlChange('landingShowFeatures', e.target.checked ? 'true' : 'false')} />} label="Exibir seção de Features" />
              {wlSettings.landingShowFeatures === 'true' && (
                <>
                  <TextField fullWidth label="Título da Seção" value={wlSettings.landingFeaturesTitle} onChange={(e) => handleWlChange('landingFeaturesTitle', e.target.value)} size="small" />
                  <Grid container spacing={2} justifyContent="center">
                    <Grid item><WlImageUpload label="Feature 1" value={wlSettings.landingFeatureImage1} onUpload={(f) => handleUploadLandingImage(f, 'Feature1')} onDelete={() => handleDeleteImage('landingFeatureImage1')} isUploading={uploading.landingFeatureImage1} /></Grid>
                    <Grid item><WlImageUpload label="Feature 2" value={wlSettings.landingFeatureImage2} onUpload={(f) => handleUploadLandingImage(f, 'Feature2')} onDelete={() => handleDeleteImage('landingFeatureImage2')} isUploading={uploading.landingFeatureImage2} /></Grid>
                    <Grid item><WlImageUpload label="Feature 3" value={wlSettings.landingFeatureImage3} onUpload={(f) => handleUploadLandingImage(f, 'Feature3')} onDelete={() => handleDeleteImage('landingFeatureImage3')} isUploading={uploading.landingFeatureImage3} /></Grid>
                  </Grid>
                </>
              )}
            </Stack>
          </SubCard>
          <SubCard title="Seção de Planos">
            <Stack spacing={2}>
              <FormControlLabel control={<Switch checked={wlSettings.landingShowPlans === 'true'} onChange={(e) => handleWlChange('landingShowPlans', e.target.checked ? 'true' : 'false')} />} label="Exibir seção de Planos" />
              {wlSettings.landingShowPlans === 'true' && (
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}><TextField fullWidth label="Título da Seção" value={wlSettings.landingPlansTitle} onChange={(e) => handleWlChange('landingPlansTitle', e.target.value)} size="small" /></Grid>
                  <Grid item xs={12} md={6}><TextField fullWidth label="Subtítulo" value={wlSettings.landingPlansSubtitle} onChange={(e) => handleWlChange('landingPlansSubtitle', e.target.value)} size="small" /></Grid>
                </Grid>
              )}
            </Stack>
          </SubCard>
        </Stack>
      )}

      {/* Tab 3: Footer */}
      {wlTab === 3 && (
        <SubCard title="Footer da Landing Page">
          <Stack spacing={2}>
            <FormControlLabel control={<Switch checked={wlSettings.landingFooterShow === 'true'} onChange={(e) => handleWlChange('landingFooterShow', e.target.checked ? 'true' : 'false')} />} label="Exibir Footer" />
            {wlSettings.landingFooterShow === 'true' && (
              <>
                <TextField fullWidth label="Descrição do Footer" value={wlSettings.landingFooterDescription} onChange={(e) => handleWlChange('landingFooterDescription', e.target.value)} size="small" multiline rows={2} />
                <TextField fullWidth label="Copyright" value={wlSettings.landingFooterCopyright} onChange={(e) => handleWlChange('landingFooterCopyright', e.target.value)} size="small" />
                <Divider />
                <Typography variant="subtitle2">Redes Sociais</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Twitter/X" value={wlSettings.landingFooterSocialTwitter} onChange={(e) => handleWlChange('landingFooterSocialTwitter', e.target.value)} size="small" /></Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="LinkedIn" value={wlSettings.landingFooterSocialLinkedin} onChange={(e) => handleWlChange('landingFooterSocialLinkedin', e.target.value)} size="small" /></Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Instagram" value={wlSettings.landingFooterSocialInstagram} onChange={(e) => handleWlChange('landingFooterSocialInstagram', e.target.value)} size="small" /></Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Facebook" value={wlSettings.landingFooterSocialFacebook} onChange={(e) => handleWlChange('landingFooterSocialFacebook', e.target.value)} size="small" /></Grid>
                </Grid>
              </>
            )}
          </Stack>
        </SubCard>
      )}

      {/* Tab 4: Cores */}
      {wlTab === 4 && (
        <SubCard title="Cores da Landing Page">
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Personalize as cores da landing page. Deixe em branco para usar as cores padrão.</Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={4}><WlColorPicker label="Cor de Fundo" value={wlSettings.landingColorBackground} onChange={(v) => handleWlChange('landingColorBackground', v)} /></Grid>
            <Grid item xs={12} sm={6} md={4}><WlColorPicker label="Cor Primária" value={wlSettings.landingColorPrimary} onChange={(v) => handleWlChange('landingColorPrimary', v)} /></Grid>
            <Grid item xs={12} sm={6} md={4}><WlColorPicker label="Texto Primário" value={wlSettings.landingColorTextPrimary} onChange={(v) => handleWlChange('landingColorTextPrimary', v)} /></Grid>
            <Grid item xs={12} sm={6} md={4}><WlColorPicker label="Texto Secundário" value={wlSettings.landingColorTextSecondary} onChange={(v) => handleWlChange('landingColorTextSecondary', v)} /></Grid>
            <Grid item xs={12} sm={6} md={4}><WlColorPicker label="Cor das Bordas" value={wlSettings.landingColorBorder} onChange={(v) => handleWlChange('landingColorBorder', v)} /></Grid>
          </Grid>
        </SubCard>
      )}

      <Divider />
      <CardActions sx={{ justifyContent: 'flex-end', p: 0 }}>
        <AnimateButton>
          <Button variant="contained" onClick={handleWlSave} disabled={wlSaving}>
            {wlSaving ? <CircularProgress size={20} color="inherit" /> : 'Salvar Configurações'}
          </Button>
        </AnimateButton>
      </CardActions>

      <Snackbar open={wlSnackbar.open} autoHideDuration={3000} onClose={() => setWlSnackbar(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={wlSnackbar.severity} onClose={() => setWlSnackbar(prev => ({ ...prev, open: false }))}>{wlSnackbar.message}</Alert>
      </Snackbar>
    </Stack>
  );
};

// ==============================|| HELPCHAT SETTINGS ||============================== //

export default function HelpChatSettings() {
  const theme = useTheme();
  const { user } = useAuth();
  
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingTTS, setTestingTTS] = useState(false);
  const [settings, setSettings] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const isSuper = user?.super === true;
  const schedulesEnabled = settings.scheduleType === 'company';

  const tabs = [
    { label: 'Opções', icon: <SettingsTwoToneIcon sx={{ fontSize: '1.3rem' }} />, show: true },
    { label: 'Horários', icon: <CalendarMonthTwoToneIcon sx={{ fontSize: '1.3rem' }} />, show: schedulesEnabled },
    { label: 'Empresas', icon: <BusinessTwoToneIcon sx={{ fontSize: '1.3rem' }} />, show: isSuper },
    { label: 'Planos', icon: <MonetizationOnTwoToneIcon sx={{ fontSize: '1.3rem' }} />, show: isSuper },
    { label: 'Ajuda', icon: <HelpTwoToneIcon sx={{ fontSize: '1.3rem' }} />, show: isSuper },
    { label: 'Whitelabel', icon: <PaletteTwoToneIcon sx={{ fontSize: '1.3rem' }} />, show: isSuper }
  ].filter(tab => tab.show);

  const fetchSettings = useCallback(async () => {
    if (!user?.companyId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/companySettings/${user.companyId}`);
      setSettings(data || {});
    } catch (err) {
      console.error('Error fetching settings:', err);
      setSnackbar({ open: true, message: 'Erro ao carregar configurações', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.companyId]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Backend espera salvar uma configuração por vez: { column, data }
      const settingsToSave = Object.entries(settings).filter(([key]) => 
        !['id', 'companyId', 'createdAt', 'updatedAt'].includes(key)
      );
      
      for (const [column, data] of settingsToSave) {
        // Converte objetos para JSON string
        const value = typeof data === 'object' ? JSON.stringify(data) : String(data ?? '');
        await api.put('/companySettings/', { column, data: value });
      }
      
      setSnackbar({ open: true, message: 'Configurações salvas com sucesso!', severity: 'success' });
    } catch (err) {
      console.error('Error saving settings:', err);
      setSnackbar({ open: true, message: 'Erro ao salvar configurações', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestTTS = async () => {
    setTestingTTS(true);
    try {
      setSnackbar({ open: true, message: 'Gerando áudio de teste...', severity: 'info' });
      const response = await api.post(`/companies/${user.companyId}/test-tts`, {
        provider: settings.ttsProvider,
        config: settings.ttsConfig
      });
      
      if (response.data.success && response.data.audio) {
        const audio = new Audio(response.data.audio);
        audio.play();
        setSnackbar({ open: true, message: `Áudio gerado com sucesso! (${(response.data.size / 1024).toFixed(1)} KB)`, severity: 'success' });
      } else {
        setSnackbar({ open: true, message: 'Erro ao gerar áudio de teste', severity: 'error' });
      }
    } catch (err) {
      console.error('Error testing TTS:', err);
      setSnackbar({ open: true, message: 'Erro ao testar TTS', severity: 'error' });
    } finally {
      setTestingTTS(false);
    }
  };

  if (loading) {
    return (
      <MainCard title="Configurações">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      </MainCard>
    );
  }

  const getTabContent = (index) => {
    const tabKey = tabs[index]?.label;
    switch (tabKey) {
      case 'Opções': return <OptionsTab settings={settings} onChange={handleChange} isSuper={isSuper} onTestTTS={handleTestTTS} testingTTS={testingTTS} />;
      case 'Horários': return <SchedulesTab />;
      case 'Empresas': return <CompaniesTab />;
      case 'Planos': return <PlansTab />;
      case 'Ajuda': return <HelpsTab />;
      case 'Whitelabel': return <WhitelabelTab />;
      default: return null;
    }
  };

  return (
    <MainCard title="Configurações">
      <Tabs
        value={tabValue}
        indicatorColor="primary"
        textColor="primary"
        onChange={handleTabChange}
        variant="scrollable"
        slotProps={{ indicator: { sx: { bottom: 2 } } }}
        sx={{
          mb: 3,
          '& .MuiTab-root': {
            minHeight: 'auto',
            minWidth: 10,
            py: 1.5,
            px: 1,
            mr: 2.25,
            color: 'grey.900',
            ...theme.applyStyles('dark', { color: 'grey.600' })
          },
          '& .Mui-selected': { color: 'primary.main' },
          '& .MuiTab-root > svg': { marginBottom: '0px !important', mr: 1.25 }
        }}
      >
        {tabs.map((tab, index) => (
          <Tab key={index} icon={tab.icon} label={tab.label} iconPosition="start" {...a11yProps(index)} />
        ))}
      </Tabs>

      {tabs.map((_, index) => (
        <TabPanel key={index} value={tabValue} index={index}>
          {getTabContent(index)}
        </TabPanel>
      ))}

      <Divider sx={{ mt: 3 }} />
      <CardActions sx={{ p: 0, pt: 3 }}>
        <Stack direction="row" sx={{ justifyContent: 'flex-end', width: 1, gap: 2 }}>
          <Button sx={{ color: 'error.main' }} onClick={fetchSettings} disabled={saving}>Cancelar</Button>
          <AnimateButton>
            <Button variant="contained" onClick={handleSave} disabled={saving}>
              {saving ? <CircularProgress size={20} color="inherit" /> : 'Salvar'}
            </Button>
          </AnimateButton>
        </Stack>
      </CardActions>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </MainCard>
  );
}
