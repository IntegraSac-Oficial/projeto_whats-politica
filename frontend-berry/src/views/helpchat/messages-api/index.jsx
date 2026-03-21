import React, { useState, useCallback } from 'react';

// material-ui
import { useTheme, useColorScheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { getBackendUrl, ThemeMode } from 'config';

// third-party
import axios from 'axios';
import { enqueueSnackbar } from 'notistack';

// icons
import {
  IconSend,
  IconCopy,
  IconCheck,
  IconBook2,
  IconInfoCircle,
  IconUpload
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const BACKEND_URL = getBackendUrl();
const ENDPOINT = `${BACKEND_URL}/api/messages/send`;

const TAB_LABELS = [
  'Visão Geral',
  'Mensagem de Texto',
  'Mensagem com Mídia',
  'Imagem via URL',
  'Verificar Número',
  'Status/Stories',
  'Sticker',
  'Localização',
  'Enquete',
  'Reação',
  'Digitando',
  'Leitura',
  'Tickets',
  'Tags'
];

// ==============================|| CODE BLOCK ||============================== //

function CodeBlock({ code, onCopy }) {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === ThemeMode.DARK;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Simple syntax coloring for cURL / JS code blocks
  const colorize = (text) => {
    const colors = {
      keyword: isDark ? '#bb9af7' : '#a626a4',   // curl, const, await, etc.
      string: isDark ? '#9ece6a' : '#50a14f',     // 'strings' and "strings"
      flag: isDark ? '#7aa2f7' : '#4078f2',        // -X, -H, -F, -d
      url: isDark ? '#e0af68' : '#c18401',         // URLs
      comment: isDark ? '#565f89' : '#a0a1a7',     // // comments
      number: isDark ? '#ff9e64' : '#986801',       // numbers
      base: isDark ? '#9aa5ce' : '#383a42'
    };

    return text.split('\n').map((line, i) => {
      let colored = line;

      // Comments
      if (colored.trimStart().startsWith('//')) {
        return <div key={i}><span style={{ color: colors.comment }}>{colored}</span></div>;
      }

      const parts = [];
      let remaining = colored;
      let key = 0;

      // Process the line character by character for proper tokenization
      const addPart = (text, color) => {
        if (text) parts.push(<span key={key++} style={{ color }}>{text}</span>);
      };

      // Regex-based tokenization
      const tokenRegex = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\b(?:curl|const|let|var|await|async|require|try|catch|console|new|import|export|from|function|return|true|false|null|undefined)\b)|(-[XHFd]\b|--\w[\w-]*)|(\bhttps?:\/\/[^\s'"]+)|(\b\d+\.?\d*\b)/g;

      let lastIndex = 0;
      let match;
      while ((match = tokenRegex.exec(remaining)) !== null) {
        // Add text before match
        if (match.index > lastIndex) {
          addPart(remaining.slice(lastIndex, match.index), colors.base);
        }

        if (match[1]) addPart(match[0], colors.comment);
        else if (match[2]) addPart(match[0], colors.string);
        else if (match[3]) addPart(match[0], colors.keyword);
        else if (match[4]) addPart(match[0], colors.flag);
        else if (match[5]) addPart(match[0], colors.url);
        else if (match[6]) addPart(match[0], colors.number);
        else addPart(match[0], colors.base);

        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < remaining.length) {
        addPart(remaining.slice(lastIndex), colors.base);
      }

      return <div key={i} style={{ minHeight: '1.4em' }}>{parts.length > 0 ? parts : colored}</div>;
    });
  };

  return (
    <Box sx={{ position: 'relative', my: 2 }}>
      <Tooltip title={copied ? 'Copiado!' : 'Copiar código'}>
        <IconButton
          size="small"
          onClick={handleCopy}
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 2,
            color: isDark ? 'grey.400' : 'grey.600',
            bgcolor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
            '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }
          }}
        >
          {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
        </IconButton>
      </Tooltip>
      <Box
        component="pre"
        sx={{
          background: isDark ? '#0d1117' : '#f6f8fa',
          color: isDark ? '#c0caf5' : '#383a42',
          p: 2.5,
          pt: 5,
          borderRadius: 2,
          overflow: 'auto',
          fontSize: '0.82rem',
          fontFamily: '"JetBrains Mono", "Fira Code", "Roboto Mono", "Consolas", monospace',
          lineHeight: 1.7,
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
          whiteSpace: 'pre',
          m: 0,
          '&::-webkit-scrollbar': { height: 6 },
          '&::-webkit-scrollbar-thumb': {
            bgcolor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)',
            borderRadius: 3
          }
        }}
      >
        <code>{colorize(code)}</code>
      </Box>
    </Box>
  );
}

// ==============================|| ENDPOINT BOX ||============================== //

function EndpointBox({ url, method = 'POST', onCopy }) {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === ThemeMode.DARK;
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 1.5,
        borderRadius: 2,
        bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
        border: `1px solid ${theme.palette.divider}`,
        mb: 2
      }}
    >
      <Chip label={method} color="success" size="small" sx={{ fontWeight: 700 }} />
      <Typography variant="body2" sx={{ fontFamily: 'monospace', flex: 1, wordBreak: 'break-all' }}>
        {url}
      </Typography>
      <Tooltip title="Copiar">
        <IconButton size="small" onClick={() => onCopy(url)}>
          <IconCopy size={16} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

// ==============================|| PARAM TABLE ||============================== //

function ParamTable({ params }) {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700 }}>Parâmetro</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Tipo</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Obrigatório</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Descrição</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {params.map((p) => (
            <TableRow key={p.name}>
              <TableCell><code>{p.name}</code></TableCell>
              <TableCell>{p.type}</TableCell>
              <TableCell>{p.required ? 'Sim' : 'Não'}</TableCell>
              <TableCell>{p.desc}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// ==============================|| MAIN COMPONENT ||============================== //

const HelpChatMessagesAPI = () => {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);

  // Form states
  const [textForm, setTextForm] = useState({ token: '', number: '', body: '', userId: '', queueId: '' });
  const [mediaForm, setMediaForm] = useState({ token: '', number: '', body: '', userId: '', queueId: '' });

  const copyToClipboard = useCallback((text) => {
    navigator.clipboard.writeText(text);
    enqueueSnackbar('Copiado para a área de transferência', { variant: 'success' });
  }, []);

  const handleSendText = async () => {
    if (!textForm.token || !textForm.number || !textForm.body) {
      enqueueSnackbar('Preencha os campos obrigatórios', { variant: 'warning' });
      return;
    }
    setLoading(true);
    try {
      await axios.post(ENDPOINT, {
        number: textForm.number,
        body: textForm.body,
        userId: textForm.userId,
        queueId: textForm.queueId
      }, {
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${textForm.token}` }
      });
      enqueueSnackbar('Mensagem enviada com sucesso', { variant: 'success' });
      setTextForm({ token: '', number: '', body: '', userId: '', queueId: '' });
    } catch (err) {
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao enviar mensagem', { variant: 'error' });
    }
    setLoading(false);
  };

  const handleSendMedia = async () => {
    if (!mediaForm.token || !mediaForm.number || !file) {
      enqueueSnackbar('Preencha os campos obrigatórios e selecione um arquivo', { variant: 'warning' });
      return;
    }
    setLoading(true);
    try {
      const data = new FormData();
      data.append('number', mediaForm.number);
      data.append('body', mediaForm.body || file.name);
      data.append('userId', mediaForm.userId);
      data.append('queueId', mediaForm.queueId);
      data.append('medias', file);
      await axios.post(ENDPOINT, data, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${mediaForm.token}` }
      });
      enqueueSnackbar('Mídia enviada com sucesso', { variant: 'success' });
      setMediaForm({ token: '', number: '', body: '', userId: '', queueId: '' });
      setFile(null);
    } catch (err) {
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao enviar mídia', { variant: 'error' });
    }
    setLoading(false);
  };

  const handleOpenSwagger = () => {
    window.open(`${BACKEND_URL}/docs`, '_blank', 'noopener,noreferrer');
  };

  // ==============================|| TAB CONTENT ||============================== //

  const renderOverview = () => (
    <Box>
      <Alert severity="info" icon={<IconInfoCircle size={20} />} sx={{ mb: 3, borderRadius: 2 }}>
        Antes de enviar mensagens, cadastre um token na conexão desejada. Acesse <strong>Conexões</strong>, edite a conexão e insira o token.
      </Alert>

      <Typography variant="h5" color="primary" gutterBottom>Métodos Disponíveis</Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { title: 'Mensagem de Texto', desc: 'Envie mensagens de texto simples.', ct: 'application/json' },
          { title: 'Mensagem com Mídia', desc: 'Envie imagens, documentos, áudios e vídeos.', ct: 'multipart/form-data' },
          { title: 'Imagem via URL', desc: 'Envie imagens diretamente por URL.', ct: 'application/json' },
          { title: 'Verificar Número', desc: 'Verifique se um número existe no WhatsApp.', ct: 'application/json' },
          { title: 'Status/Stories', desc: 'Envie status/stories no WhatsApp.', ct: 'application/json' },
          { title: 'Sticker', desc: 'Envie stickers via URL ou Base64.', ct: 'application/json' },
          { title: 'Localização', desc: 'Envie localização geográfica.', ct: 'application/json' },
          { title: 'Enquete', desc: 'Envie enquetes interativas.', ct: 'application/json' },
          { title: 'Reação', desc: 'Reaja a mensagens com emojis.', ct: 'application/json' },
          { title: 'Digitando', desc: 'Envie status "digitando" ou "gravando áudio".', ct: 'application/json' },
          { title: 'Leitura', desc: 'Marque mensagens como lidas (✓✓ azul).', ct: 'application/json' },
          { title: 'Tickets', desc: 'Gerencie tickets via API.', ct: 'application/json' },
          { title: 'Tags', desc: 'Gerencie tags de contatos.', ct: 'application/json' }
        ].map((item, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>{item.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{item.desc}</Typography>
              <Stack direction="row" spacing={0.5}>
                <Chip label="POST" color="success" size="small" sx={{ fontWeight: 700 }} />
                <Chip label={item.ct} size="small" variant="outlined" />
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Divider sx={{ my: 3 }} />

      <Typography variant="h5" color="primary" gutterBottom>Formato do Número</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>
        O número não deve ter máscara ou caracteres especiais. Formato: <strong>DDI + DDD + NÚMERO</strong>
      </Typography>

      <TableContainer component={Paper} variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Componente</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Descrição</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Exemplo</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow><TableCell>Código do País</TableCell><TableCell>DDI</TableCell><TableCell>55 (Brasil)</TableCell></TableRow>
            <TableRow><TableCell>DDD</TableCell><TableCell>Código de área</TableCell><TableCell>85</TableCell></TableRow>
            <TableRow><TableCell>Número</TableCell><TableCell>Número do telefone</TableCell><TableCell>99999999</TableCell></TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      <EndpointBox url={ENDPOINT} onCopy={copyToClipboard} />
    </Box>
  );

  const renderTextMessage = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Mensagem de Texto</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie mensagens de texto simples para seus contatos.</Typography>

      <EndpointBox url={ENDPOINT} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário (DDI+DDD+NÚMERO)' },
        { name: 'body', type: 'string', required: true, desc: 'Conteúdo da mensagem' },
        { name: 'userId', type: 'string', required: false, desc: 'ID do usuário/atendente' },
        { name: 'queueId', type: 'string', required: false, desc: 'ID do departamento' },
        { name: 'sendSignature', type: 'boolean', required: false, desc: 'Assinar mensagem com nome do usuário' },
        { name: 'closeTicket', type: 'boolean', required: false, desc: 'Encerrar ticket após envio' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${ENDPOINT}' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "body": "Olá! Como posso ajudar?",
    "userId": "",
    "queueId": "",
    "sendSignature": false,
    "closeTicket": false
  }'`}
      />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo JavaScript</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`const axios = require('axios');

const response = await axios.post(
  '${ENDPOINT}',
  {
    number: '558599999999',
    body: 'Sua mensagem aqui',
    userId: '',
    queueId: '',
    sendSignature: false,
    closeTicket: false
  },
  {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer SEU_TOKEN_AQUI'
    }
  }
);`}
      />

      <Divider sx={{ my: 3 }} />
      <Typography variant="h6" gutterBottom>Teste de Envio</Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="Token" size="small" fullWidth required value={textForm.token}
            onChange={(e) => setTextForm({ ...textForm, token: e.target.value })} helperText="Token cadastrado na conexão" />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="Número" size="small" fullWidth required value={textForm.number}
            onChange={(e) => setTextForm({ ...textForm, number: e.target.value })} helperText="Ex: 558599999999" />
        </Grid>
        <Grid size={12}>
          <TextField label="Mensagem" size="small" fullWidth required multiline rows={3} value={textForm.body}
            onChange={(e) => setTextForm({ ...textForm, body: e.target.value })} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="User ID (opcional)" size="small" fullWidth value={textForm.userId}
            onChange={(e) => setTextForm({ ...textForm, userId: e.target.value })} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="Queue ID (opcional)" size="small" fullWidth value={textForm.queueId}
            onChange={(e) => setTextForm({ ...textForm, queueId: e.target.value })} />
        </Grid>
        <Grid size={12}>
          <Button variant="contained" startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <IconSend size={18} />}
            onClick={handleSendText} disabled={loading}>
            Enviar Mensagem
          </Button>
        </Grid>
      </Grid>
    </Box>
  );

  const renderMediaMessage = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Mensagem com Mídia</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie imagens, documentos, áudios e vídeos.</Typography>

      <EndpointBox url={ENDPOINT} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário' },
        { name: 'medias', type: 'file', required: true, desc: 'Arquivo de mídia' },
        { name: 'body', type: 'string', required: false, desc: 'Legenda da mídia' },
        { name: 'userId', type: 'string', required: false, desc: 'ID do usuário' },
        { name: 'queueId', type: 'string', required: false, desc: 'ID do departamento' },
        { name: 'sendSignature', type: 'boolean', required: false, desc: 'Assinar mensagem' },
        { name: 'closeTicket', type: 'boolean', required: false, desc: 'Encerrar ticket após envio' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${ENDPOINT}' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -F 'number=558599999999' \\
  -F 'body=Legenda da mídia' \\
  -F 'medias=@/caminho/do/arquivo.jpg' \\
  -F 'userId=' \\
  -F 'queueId='`}
      />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo JavaScript</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const formData = new FormData();
formData.append('number', '558599999999');
formData.append('body', 'Legenda da mídia');
formData.append('medias', fs.createReadStream('./arquivo.jpg'));

const response = await axios.post(
  '${ENDPOINT}',
  formData,
  {
    headers: {
      'Content-Type': 'multipart/form-data',
      'Authorization': 'Bearer SEU_TOKEN_AQUI'
    }
  }
);`}
      />

      <Divider sx={{ my: 3 }} />
      <Typography variant="h6" gutterBottom>Teste de Envio</Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="Token" size="small" fullWidth required value={mediaForm.token}
            onChange={(e) => setMediaForm({ ...mediaForm, token: e.target.value })} helperText="Token cadastrado na conexão" />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="Número" size="small" fullWidth required value={mediaForm.number}
            onChange={(e) => setMediaForm({ ...mediaForm, number: e.target.value })} helperText="Ex: 558599999999" />
        </Grid>
        <Grid size={12}>
          <TextField label="Legenda (opcional)" size="small" fullWidth value={mediaForm.body}
            onChange={(e) => setMediaForm({ ...mediaForm, body: e.target.value })} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="User ID (opcional)" size="small" fullWidth value={mediaForm.userId}
            onChange={(e) => setMediaForm({ ...mediaForm, userId: e.target.value })} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField label="Queue ID (opcional)" size="small" fullWidth value={mediaForm.queueId}
            onChange={(e) => setMediaForm({ ...mediaForm, queueId: e.target.value })} />
        </Grid>
        <Grid size={12}>
          <input type="file" id="media-upload" style={{ display: 'none' }} onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <Stack direction="row" spacing={2} alignItems="center">
            <Button variant="outlined" startIcon={<IconUpload size={18} />}
              onClick={() => document.getElementById('media-upload').click()}>
              Escolher Arquivo
            </Button>
            {file && <Typography variant="body2" color="text.secondary">{file.name}</Typography>}
          </Stack>
        </Grid>
        <Grid size={12}>
          <Button variant="contained" startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <IconSend size={18} />}
            onClick={handleSendMedia} disabled={loading}>
            Enviar Mídia
          </Button>
        </Grid>
      </Grid>
    </Box>
  );

  const renderImageUrl = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Imagem via URL</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie imagens diretamente por URL, sem upload de arquivo.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/linkImage`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário' },
        { name: 'url', type: 'string', required: true, desc: 'URL da imagem (acessível publicamente)' },
        { name: 'caption', type: 'string', required: false, desc: 'Legenda da imagem' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/linkImage' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "url": "https://exemplo.com/imagem.jpg",
    "caption": "Confira esta imagem!"
  }'`}
      />
    </Box>
  );

  const renderCheckNumber = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Verificar Número</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Verifica se um número está registrado no WhatsApp.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/checkNumber`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número a ser verificado' }
      ]} />

      <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
        Disponível apenas para conexões Baileys.
      </Alert>

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/checkNumber' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999"
  }'`}
      />
    </Box>
  );

  const renderStatus = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Status/Stories</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie status/stories no WhatsApp com texto ou mídia.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/status`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número da conexão' },
        { name: 'body', type: 'string', required: false, desc: 'Texto do status' },
        { name: 'backgroundColor', type: 'string', required: false, desc: 'Cor de fundo (hex, ex: #FF5733)' },
        { name: 'font', type: 'integer', required: false, desc: 'Tipo de fonte (1-5)' },
        { name: 'mediaUrl', type: 'string', required: false, desc: 'URL da mídia para status' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/status' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "body": "Meu status de hoje!",
    "backgroundColor": "#FF5733",
    "font": 1
  }'`}
      />
    </Box>
  );

  const renderSticker = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Sticker</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie stickers via URL ou Base64. Formato recomendado: WebP.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/sticker`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário' },
        { name: 'stickerUrl', type: 'string', required: false, desc: 'URL do sticker (WebP)' },
        { name: 'stickerBase64', type: 'string', required: false, desc: 'Sticker em Base64' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/sticker' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "stickerUrl": "https://exemplo.com/sticker.webp"
  }'`}
      />
    </Box>
  );

  const renderLocation = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Localização</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie localização geográfica com coordenadas.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/location`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário' },
        { name: 'latitude', type: 'number', required: true, desc: 'Latitude' },
        { name: 'longitude', type: 'number', required: true, desc: 'Longitude' },
        { name: 'name', type: 'string', required: false, desc: 'Nome do local' },
        { name: 'address', type: 'string', required: false, desc: 'Endereço' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/location' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "latitude": -3.7172,
    "longitude": -38.5433,
    "name": "Minha Localização",
    "address": "Rua Exemplo, 123 - Fortaleza, CE"
  }'`}
      />
    </Box>
  );

  const renderPoll = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Enquete</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie enquetes interativas com múltiplas opções (2 a 12 opções).</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/poll`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário' },
        { name: 'name', type: 'string', required: true, desc: 'Pergunta da enquete' },
        { name: 'options', type: 'array', required: true, desc: 'Opções de resposta (2-12)' },
        { name: 'selectableCount', type: 'integer', required: false, desc: 'Quantas opções podem ser selecionadas' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/poll' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "name": "Qual sua cor favorita?",
    "options": ["Vermelho", "Azul", "Verde", "Amarelo"],
    "selectableCount": 1
  }'`}
      />
    </Box>
  );

  const renderReaction = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Reação</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Reaja a mensagens com emojis. Envie string vazia para remover.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/reaction`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário' },
        { name: 'messageId', type: 'string', required: true, desc: 'ID da mensagem a ser reagida' },
        { name: 'emoji', type: 'string', required: true, desc: 'Emoji da reação (vazio para remover)' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/reaction' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "messageId": "false_5585999999999@s.whatsapp.net_ABCD123456789",
    "emoji": "👍"
  }'`}
      />
    </Box>
  );

  const renderTyping = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Digitando</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Envie status &quot;digitando&quot; ou &quot;gravando áudio&quot; para um contato. Pausa automaticamente após a duração.</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/typing`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do destinatário (DDI+DDD+NÚMERO)' },
        { name: 'duration', type: 'integer', required: false, desc: 'Duração em ms (mín: 500, máx: 25000, padrão: 3000)' },
        { name: 'presence', type: 'string', required: false, desc: '"composing" (digitando) ou "recording" (gravando áudio). Padrão: "composing"' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL — Digitando</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/typing' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "duration": 3000,
    "presence": "composing"
  }'`}
      />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL — Gravando Áudio</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/typing' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999",
    "duration": 5000,
    "presence": "recording"
  }'`}
      />
    </Box>
  );

  const renderRead = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Confirmação de Leitura</Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>Marca todas as mensagens não lidas de um contato como lidas no WhatsApp (✓✓ azul).</Typography>

      <EndpointBox url={`${BACKEND_URL}/api/messages/send/read`} onCopy={copyToClipboard} />

      <ParamTable params={[
        { name: 'number', type: 'string', required: true, desc: 'Número do contato (DDI+DDD+NÚMERO)' }
      ]} />

      <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>Exemplo cURL</Typography>
      <CodeBlock
        onCopy={copyToClipboard}
        code={`curl -X POST '${BACKEND_URL}/api/messages/send/read' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "number": "558599999999"
  }'`}
      />
    </Box>
  );

  const renderTickets = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Gerenciamento de Tickets</Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>Alterar Fila do Ticket</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Transfere um ticket para outro departamento.
            </Typography>
            <EndpointBox url={`${BACKEND_URL}/api/tickets/changeQueue`} onCopy={copyToClipboard} />
            <ParamTable params={[
              { name: 'contactNumber', type: 'string', required: true, desc: 'Número do contato' },
              { name: 'queueId', type: 'integer', required: true, desc: 'ID do departamento' },
              { name: 'userId', type: 'integer', required: false, desc: 'ID do usuário (0 = sem usuário)' },
              { name: 'reason', type: 'string', required: false, desc: 'Motivo da transferência' }
            ]} />
            <CodeBlock
              onCopy={copyToClipboard}
              code={`curl -X POST '${BACKEND_URL}/api/tickets/changeQueue' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "contactNumber": "558599999999",
    "queueId": 1,
    "userId": 0,
    "reason": "Transferência solicitada"
  }'`}
            />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>Adicionar Tag Kanban</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Adiciona uma tag kanban (lane) a um ticket. Substitui a tag anterior.
            </Typography>
            <EndpointBox url={`${BACKEND_URL}/api/tickets/addKanban`} onCopy={copyToClipboard} />
            <ParamTable params={[
              { name: 'contactNumber', type: 'string', required: true, desc: 'Número do contato' },
              { name: 'tagId', type: 'integer', required: true, desc: 'ID da tag kanban' },
              { name: 'reason', type: 'string', required: false, desc: 'Motivo' }
            ]} />
            <CodeBlock
              onCopy={copyToClipboard}
              code={`curl -X POST '${BACKEND_URL}/api/tickets/addKanban' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "contactNumber": "558599999999",
    "tagId": 1,
    "reason": "Cliente qualificado"
  }'`}
            />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );

  const renderTags = () => (
    <Box>
      <Typography variant="h5" color="primary" gutterBottom>Gerenciamento de Tags</Typography>

      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, mb: 2 }}>
        <Typography variant="h6" gutterBottom>Adicionar Tag ao Contato</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Adiciona uma tag de contato. Permite múltiplas tags por contato.
        </Typography>
        <EndpointBox url={`${BACKEND_URL}/api/contacts/addTag`} onCopy={copyToClipboard} />
        <ParamTable params={[
          { name: 'contactNumber', type: 'string', required: true, desc: 'Número do contato' },
          { name: 'tagId', type: 'integer', required: true, desc: 'ID da tag de contato (não kanban)' },
          { name: 'reason', type: 'string', required: false, desc: 'Motivo (máx. 500 caracteres)' }
        ]} />
        <CodeBlock
          onCopy={copyToClipboard}
          code={`curl -X POST '${BACKEND_URL}/api/contacts/addTag' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer SEU_TOKEN_AQUI' \\
  -d '{
    "contactNumber": "558599999999",
    "tagId": 1,
    "reason": "Tag adicionada via API"
  }'`}
        />
      </Paper>

      <Alert severity="info" sx={{ borderRadius: 2 }}>
        <strong>Diferença:</strong> Tags de Contato (múltiplas por contato) vs Tags de Kanban (uma por ticket).
      </Alert>
    </Box>
  );

  const tabContent = [
    renderOverview,
    renderTextMessage,
    renderMediaMessage,
    renderImageUrl,
    renderCheckNumber,
    renderStatus,
    renderSticker,
    renderLocation,
    renderPoll,
    renderReaction,
    renderTyping,
    renderRead,
    renderTickets,
    renderTags
  ];

  // ==============================|| RENDER ||============================== //

  return (
    <MainCard
      title="API de Mensagens"
      secondary={
        <Button variant="contained" startIcon={<IconBook2 size={18} />} onClick={handleOpenSwagger} size="small">
          Documentação Swagger
        </Button>
      }
    >
      <Alert severity="info" icon={<IconInfoCircle size={20} />} sx={{ mb: 3, borderRadius: 2 }}>
        Cadastre um token na conexão desejada antes de enviar mensagens. Acesse <strong>Conexões</strong> → Editar → Token.
      </Alert>

      <Tabs
        value={tabValue}
        onChange={(_, v) => setTabValue(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minWidth: 'auto', px: 1.5 }
        }}
      >
        {TAB_LABELS.map((label) => (
          <Tab key={label} label={label} />
        ))}
      </Tabs>

      {tabContent[tabValue]?.()}
    </MainCard>
  );
};

export default HelpChatMessagesAPI;
