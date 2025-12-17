/**
 * Helpchats Widget - Widget de chat para websites
 * Versão: 1.0.0
 */

(function() {
  'use strict';

  // Configurações padrão
  const DEFAULT_CONFIG = {
    apiUrl: window.location.origin,
    position: 'bottom-right',
    primaryColor: '#1976d2',
    textColor: '#ffffff',
    pollInterval: 3000, // 3 segundos
    sessionKey: 'helpchats_session'
  };

  // Estado do widget
  let widgetState = {
    apiKey: null,
    companyId: null,
    sessionId: null,
    ticketId: null,
    contactName: null, // Nome do contato salvo
    contactEmail: null, // Email do contato salvo
    contactPhone: null, // Telefone do contato salvo
    selectedFiles: [], // Arquivos selecionados para envio
    isOpen: false,
    isMinimized: false,
    messages: [],
    lastMessageId: 0,
    pollInterval: null,
    connectionErrors: 0,
    maxConnectionErrors: 5,
    config: { ...DEFAULT_CONFIG },
    // Estados de gravação de áudio
    isRecording: false,
    mediaRecorder: null,
    audioChunks: [],
    recordingStartTime: null,
    recordingTimer: null
  };

  // Gerar Session ID único
  function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // Obter Session ID do localStorage ou criar novo
  function getSessionId() {
    if (!widgetState.sessionId) {
      const stored = localStorage.getItem(widgetState.config.sessionKey);
      if (stored) {
        widgetState.sessionId = stored;
      } else {
        widgetState.sessionId = generateSessionId();
        localStorage.setItem(widgetState.config.sessionKey, widgetState.sessionId);
      }
    }
    return widgetState.sessionId;
  }

  // Inicializar widget
  function initWidget() {
    // Obter configurações do script tag
    const scriptTag = document.querySelector('script[data-api-key]');
    if (!scriptTag) {
      console.error('❌ Helpchats Widget: data-api-key não encontrado');
      return;
    }

    widgetState.apiKey = scriptTag.getAttribute('data-api-key');
    widgetState.config.apiUrl = scriptTag.getAttribute('data-api-url') || window.location.origin;

    console.log('🔧 Widget inicializado:', {
      apiKey: widgetState.apiKey ? 'Presente (' + widgetState.apiKey.substring(0, 10) + '...)' : 'Ausente',
      apiUrl: widgetState.config.apiUrl
    });

    if (!widgetState.apiKey) {
      console.error('❌ API Key não encontrada! Verifique o atributo data-api-key no script.');
      return;
    }

    // Tentar carregar informações do contato do localStorage
    const storedName = localStorage.getItem('helpchats_contact_name');
    const storedEmail = localStorage.getItem('helpchats_contact_email');
    const storedPhone = localStorage.getItem('helpchats_contact_phone');
    if (storedName) {
      widgetState.contactName = storedName;
    }
    if (storedEmail) {
      widgetState.contactEmail = storedEmail;
    }
    if (storedPhone) {
      widgetState.contactPhone = storedPhone;
    }

    // Criar elementos do widget
    createWidgetElements();
    
    // Carregar CSS
    loadCSS();

    // Iniciar polling
    startPolling();
  }

  // Carregar CSS
  function loadCSS() {
    if (document.getElementById('helpchats-widget-css')) return;

    const link = document.createElement('link');
    link.id = 'helpchats-widget-css';
    link.rel = 'stylesheet';
    // CSS sempre vem do mesmo origin do script (frontend), não do backend
    const scriptTag = document.querySelector('script[data-api-key]');
    const widgetScriptUrl = scriptTag ? scriptTag.src : '';
    const widgetOrigin = widgetScriptUrl ? new URL(widgetScriptUrl).origin : window.location.origin;
    link.href = widgetOrigin + '/widget/widget.css';
    document.head.appendChild(link);
  }

  // Criar elementos do widget
  function createWidgetElements() {
    // Container principal
    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'helpchats-widget-container';
    widgetContainer.className = 'helpchats-widget-container';
    document.body.appendChild(widgetContainer);

    // Botão flutuante
    const button = document.createElement('div');
    button.id = 'helpchats-widget-button';
    button.className = 'helpchats-widget-button';
    button.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 2H4C2.9 2 2 2.9 2 4V22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2Z" fill="currentColor"/>
      </svg>
    `;
    button.addEventListener('click', toggleWidget);
    widgetContainer.appendChild(button);

    // Modal de chat
    const chatModal = document.createElement('div');
    chatModal.id = 'helpchats-widget-modal';
    chatModal.className = 'helpchats-widget-modal';
    chatModal.innerHTML = `
      <div class="helpchats-widget-header">
        <div class="helpchats-widget-header-content">
          <h3>Fale conosco</h3>
          <span class="helpchats-widget-status">Online</span>
        </div>
        <button class="helpchats-widget-minimize" id="helpchats-minimize-btn">−</button>
        <button class="helpchats-widget-close" id="helpchats-close-btn">×</button>
      </div>
      <div class="helpchats-widget-body" id="helpchats-widget-body">
        <div class="helpchats-widget-messages" id="helpchats-messages"></div>
        <div class="helpchats-widget-input-container">
          <input type="file" id="helpchats-file-input" multiple accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" style="display: none;" />
          <form id="helpchats-message-form">
            <button type="button" id="helpchats-attach-btn" title="Anexar arquivo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
              </svg>
            </button>
            <input 
              type="text" 
              id="helpchats-message-input" 
              placeholder="Digite sua mensagem..." 
              autocomplete="off"
            />
            <button type="button" id="helpchats-record-btn" title="Gravar áudio">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
            </button>
            <button type="submit" id="helpchats-send-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M2 21L23 12L2 3V10L17 12L2 14V21Z" fill="currentColor"/>
              </svg>
            </button>
          </form>
          <div id="helpchats-recording-indicator" style="display: none;">
            <div class="helpchats-recording-dot"></div>
            <span id="helpchats-recording-time">0:00</span>
            <div class="helpchats-recording-actions">
              <button type="button" id="helpchats-send-recording" title="Enviar áudio">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/>
                </svg>
              </button>
              <button type="button" id="helpchats-cancel-recording" title="Cancelar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
              </button>
            </div>
          </div>
          <div id="helpchats-file-preview" style="display: none;"></div>
        </div>
      </div>
    `;
    widgetContainer.appendChild(chatModal);

    // Event listeners
    document.getElementById('helpchats-close-btn').addEventListener('click', closeWidget);
    document.getElementById('helpchats-minimize-btn').addEventListener('click', minimizeWidget);
    document.getElementById('helpchats-message-form').addEventListener('submit', handleSendMessage);
    document.getElementById('helpchats-attach-btn').addEventListener('click', () => {
      document.getElementById('helpchats-file-input').click();
    });
    document.getElementById('helpchats-file-input').addEventListener('change', handleFileSelect);
    document.getElementById('helpchats-record-btn').addEventListener('click', toggleRecording);
    document.getElementById('helpchats-send-recording').addEventListener('click', stopRecording);
    document.getElementById('helpchats-cancel-recording').addEventListener('click', cancelRecording);

    // Primeira mensagem (formulário de contato)
    showContactForm();
  }

  // Mostrar formulário de contato (primeira vez)
  function showContactForm() {
    const messagesContainer = document.getElementById('helpchats-messages');
    if (messagesContainer.querySelector('.helpchats-contact-form')) return;

    const form = document.createElement('div');
    form.className = 'helpchats-contact-form';
    form.innerHTML = `
      <div class="helpchats-welcome-message">
        <p>Olá! 👋</p>
        <p>Para começarmos, precisamos de algumas informações:</p>
      </div>
      <form id="helpchats-contact-form">
        <input 
          type="text" 
          id="helpchats-name-input" 
          placeholder="Seu nome *" 
          required
        />
        <input 
          type="email" 
          id="helpchats-email-input" 
          placeholder="Seu email *" 
          required
        />
        <input 
          type="tel" 
          id="helpchats-phone-input" 
          placeholder="Telefone (opcional)"
        />
        <button type="submit">Iniciar conversa</button>
      </form>
    `;
    messagesContainer.appendChild(form);

    document.getElementById('helpchats-contact-form').addEventListener('submit', handleContactSubmit);
  }

  // Processar formulário de contato
  async function handleContactSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('helpchats-name-input').value.trim();
    const email = document.getElementById('helpchats-email-input').value.trim();
    const phone = document.getElementById('helpchats-phone-input').value.trim() || null;

    if (!name || !email) {
      alert('Por favor, preencha nome e email');
      return;
    }

    // Salvar informações do contato no estado e localStorage
    widgetState.contactName = name;
    widgetState.contactEmail = email;
    widgetState.contactPhone = phone;
    localStorage.setItem('helpchats_contact_name', name);
    localStorage.setItem('helpchats_contact_email', email);
    if (phone) {
      localStorage.setItem('helpchats_contact_phone', phone);
    }

    // Remover formulário
    const form = document.querySelector('.helpchats-contact-form');
    if (form) form.remove();

    // Enviar primeira mensagem
    const message = `Olá, meu nome é ${name} e meu email é ${email}.`;
    await sendMessage(message, name, email, phone);
  }

  // Processar seleção de arquivos
  function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    widgetState.selectedFiles = files;
    showFilePreview(files);
  }

  // Alternar gravação de áudio
  async function toggleRecording() {
    if (!widgetState.isRecording) {
      await startRecording();
    }
    // Se já está gravando, não faz nada (usuário usa os botões de enviar/cancelar)
  }

  // Iniciar gravação de áudio
  async function startRecording() {
    try {
      // Solicitar permissão para usar o microfone
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Criar MediaRecorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      widgetState.mediaRecorder = new MediaRecorder(stream, { mimeType });
      widgetState.audioChunks = [];
      
      // Coletar chunks de áudio
      widgetState.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          widgetState.audioChunks.push(event.data);
        }
      };
      
      // Quando a gravação parar
      widgetState.mediaRecorder.onstop = () => {
        // Parar todas as tracks de mídia
        stream.getTracks().forEach(track => track.stop());
        
        // Verificar se não foi cancelado
        if (widgetState.isRecording === 'sending') {
          const audioBlob = new Blob(widgetState.audioChunks, { type: mimeType });
          const audioFile = new File(
            [audioBlob], 
            `audio_${Date.now()}.${mimeType.split('/')[1]}`, 
            { type: mimeType }
          );
          
          // Enviar áudio automaticamente
          sendMessage('', null, null, null, [audioFile]);
        }
        
        // Limpar estado
        widgetState.audioChunks = [];
        widgetState.mediaRecorder = null;
        widgetState.isRecording = false;
      };
      
      // Iniciar gravação
      widgetState.mediaRecorder.start();
      widgetState.isRecording = true;
      widgetState.recordingStartTime = Date.now();
      
      // Mostrar indicador de gravação
      updateRecordingUI();
      
      // Iniciar timer
      widgetState.recordingTimer = setInterval(updateRecordingTime, 1000);
      
      console.log('🎤 Gravação de áudio iniciada');
    } catch (error) {
      console.error('❌ Erro ao acessar microfone:', error);
      alert('Não foi possível acessar o microfone. Verifique as permissões do navegador.');
    }
  }

  // Parar gravação de áudio (e enviar)
  function stopRecording() {
    if (!widgetState.mediaRecorder || !widgetState.isRecording) return;
    
    // Marcar como "enviando" para o onstop processar
    widgetState.isRecording = 'sending';
    widgetState.mediaRecorder.stop();
    
    // Limpar timer
    if (widgetState.recordingTimer) {
      clearInterval(widgetState.recordingTimer);
      widgetState.recordingTimer = null;
    }
    
    // Atualizar UI
    updateRecordingUI();
    
    console.log('⏹️ Gravação de áudio finalizada e enviando');
  }

  // Cancelar gravação de áudio
  function cancelRecording() {
    if (!widgetState.mediaRecorder || !widgetState.isRecording) return;
    
    // Marcar como cancelado (não como 'sending')
    widgetState.isRecording = false;
    
    // Parar mediaRecorder (o onstop vai verificar se foi cancelado)
    if (widgetState.mediaRecorder.state !== 'inactive') {
      widgetState.mediaRecorder.stop();
    }
    
    // Parar stream
    if (widgetState.mediaRecorder.stream) {
      widgetState.mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
    
    // Limpar timer
    if (widgetState.recordingTimer) {
      clearInterval(widgetState.recordingTimer);
      widgetState.recordingTimer = null;
    }
    
    // Atualizar UI
    updateRecordingUI();
    
    console.log('❌ Gravação de áudio cancelada (áudio descartado)');
  }

  // Atualizar UI de gravação
  function updateRecordingUI() {
    const recordBtn = document.getElementById('helpchats-record-btn');
    const sendBtn = document.getElementById('helpchats-send-btn');
    const messageInput = document.getElementById('helpchats-message-input');
    const attachBtn = document.getElementById('helpchats-attach-btn');
    const recordingIndicator = document.getElementById('helpchats-recording-indicator');
    const form = document.getElementById('helpchats-message-form');
    
    if (widgetState.isRecording) {
      // Modo gravação
      recordBtn.classList.add('recording');
      recordBtn.title = 'Parar gravação';
      sendBtn.style.display = 'none';
      messageInput.style.display = 'none';
      attachBtn.style.display = 'none';
      form.style.display = 'none';
      recordingIndicator.style.display = 'flex';
    } else {
      // Modo normal
      recordBtn.classList.remove('recording');
      recordBtn.title = 'Gravar áudio';
      sendBtn.style.display = 'flex';
      messageInput.style.display = 'block';
      attachBtn.style.display = 'flex';
      form.style.display = 'flex';
      recordingIndicator.style.display = 'none';
    }
  }

  // Atualizar tempo de gravação
  function updateRecordingTime() {
    if (!widgetState.isRecording || !widgetState.recordingStartTime) return;
    
    const elapsed = Math.floor((Date.now() - widgetState.recordingStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    
    const timeDisplay = document.getElementById('helpchats-recording-time');
    if (timeDisplay) {
      timeDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  // Mostrar preview dos arquivos selecionados
  function showFilePreview(files) {
    const preview = document.getElementById('helpchats-file-preview');
    if (!preview) return;

    preview.innerHTML = '';
    preview.style.display = 'block';

    files.forEach((file, index) => {
      const fileItem = document.createElement('div');
      fileItem.className = 'helpchats-file-item';
      fileItem.innerHTML = `
        <span class="helpchats-file-name">${file.name}</span>
        <button type="button" class="helpchats-file-remove" data-index="${index}">×</button>
      `;
      preview.appendChild(fileItem);
    });

    // Event listeners para remover arquivos
    preview.querySelectorAll('.helpchats-file-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.getAttribute('data-index'));
        widgetState.selectedFiles.splice(index, 1);
        if (widgetState.selectedFiles.length === 0) {
          preview.style.display = 'none';
          document.getElementById('helpchats-file-input').value = '';
        } else {
          showFilePreview(widgetState.selectedFiles);
        }
      });
    });
  }

  // Enviar mensagem (com ou sem mídias)
  async function sendMessage(messageText, name = null, email = null, phone = null, files = null) {
    // Validar: precisa ter mensagem OU arquivos
    if ((!messageText || !messageText.trim()) && (!files || files.length === 0) && (!widgetState.selectedFiles || widgetState.selectedFiles.length === 0)) {
      return;
    }

    // Se não foram fornecidos, tentar recuperar do estado ou localStorage
    if (!name || !email) {
      // Tentar do estado primeiro
      name = name || widgetState.contactName;
      email = email || widgetState.contactEmail;
      phone = phone || widgetState.contactPhone;
      
      // Se ainda não tiver, tentar do localStorage
      if (!name) {
        name = localStorage.getItem('helpchats_contact_name');
      }
      if (!email) {
        email = localStorage.getItem('helpchats_contact_email');
      }
      if (!phone) {
        phone = localStorage.getItem('helpchats_contact_phone');
      }
    }

    // Se ainda não tiver nome/email, usar valores padrão (mas isso não deveria acontecer)
    const finalName = name || 'Visitante';
    const finalEmail = email || 'visitante@exemplo.com';
    const finalPhone = phone || null;

    try {
      const apiUrl = `${widgetState.config.apiUrl}/api/website/message`;
      const filesToSend = files || widgetState.selectedFiles || [];
      const hasFiles = filesToSend.length > 0;

      let response;
      
      if (hasFiles) {
        // Enviar com FormData (multipart/form-data)
        const formData = new FormData();
        formData.append('name', finalName);
        formData.append('email', finalEmail);
        if (messageText && messageText.trim()) {
          formData.append('message', messageText);
        }
        if (finalPhone) {
          formData.append('phone', finalPhone);
        }
        formData.append('sessionId', getSessionId());
        formData.append('apiKey', widgetState.apiKey);

        // Adicionar arquivos
        filesToSend.forEach(file => {
          formData.append('media', file);
        });

        console.log('📤 Enviando mensagem com mídia:', {
          url: apiUrl,
          apiKey: widgetState.apiKey ? 'Presente' : 'Ausente',
          fileCount: filesToSend.length
        });

        response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'X-API-Key': widgetState.apiKey
            // Não definir Content-Type - o browser define automaticamente com boundary para FormData
          },
          body: formData
        });
      } else {
        // Enviar como JSON (texto apenas)
        const requestBody = {
          name: finalName,
          email: finalEmail,
          message: messageText,
          phone: finalPhone,
          sessionId: getSessionId(),
          apiKey: widgetState.apiKey
        };

        console.log('📤 Enviando mensagem:', {
          url: apiUrl,
          apiKey: widgetState.apiKey ? 'Presente' : 'Ausente',
          body: { ...requestBody, apiKey: '***' }
        });

        response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': widgetState.apiKey
          },
          body: JSON.stringify(requestBody)
        });
      }

      console.log('📥 Resposta recebida:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erro desconhecido' }));
        console.error('❌ Erro na resposta:', errorData);
        throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Mensagem enviada com sucesso:', data);

      // Se recebeu ticketId, salvar
      if (data.ticketId) {
        widgetState.ticketId = data.ticketId;
        localStorage.setItem('helpchats_ticket_id', data.ticketId);
      }

      // NÃO adicionar mensagem imediatamente - aguardar confirmação do backend
      // Isso evita duplicação. A mensagem será adicionada quando o polling buscar
      
      // Limpar input e arquivos selecionados
      const input = document.getElementById('helpchats-message-input');
      if (input) input.value = '';
      
      // Limpar arquivos selecionados
      widgetState.selectedFiles = [];
      const fileInput = document.getElementById('helpchats-file-input');
      if (fileInput) fileInput.value = '';
      const preview = document.getElementById('helpchats-file-preview');
      if (preview) {
        preview.innerHTML = '';
        preview.style.display = 'none';
      }

      // Iniciar polling se ainda não estiver ativo
      if (!widgetState.pollInterval) {
        startPolling();
      }
      
      // Buscar mensagens imediatamente para mostrar a mensagem enviada
      setTimeout(() => {
        fetchMessages();
      }, 300);
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error);
      let errorMessage = error.message || 'Erro desconhecido ao enviar mensagem';
      
      // Mensagem mais amigável para erro de conexão
      if (errorMessage.includes('Failed to fetch') || errorMessage.includes('ERR_CONNECTION_REFUSED')) {
        errorMessage = `Backend não está disponível. Verifique se o servidor está rodando em ${widgetState.config.apiUrl}`;
      }
      
      alert('Erro ao enviar mensagem: ' + errorMessage + '\n\nVerifique o console para mais detalhes.');
    }
  }

  // Processar envio de mensagem
  function handleSendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('helpchats-message-input');
    const message = input.value.trim();
    const files = widgetState.selectedFiles.length > 0 ? widgetState.selectedFiles : null;
    
    if (message || files) {
      sendMessage(message, null, null, null, files);
    }
  }

  // Buscar mensagens (polling)
  async function fetchMessages() {
    if (!widgetState.ticketId) {
      // Tentar recuperar ticketId do localStorage
      const stored = localStorage.getItem('helpchats_ticket_id');
      if (stored) {
        widgetState.ticketId = stored;
      } else {
        return;
      }
    }

    try {
      const url = `${widgetState.config.apiUrl}/api/website/messages/${widgetState.ticketId}?apiKey=${widgetState.apiKey}&lastMessageId=${widgetState.lastMessageId}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Debug: log da resposta
      console.log('📥 Mensagens recebidas do backend:', {
        messageCount: data.messages?.length || 0,
        lastMessageId: widgetState.lastMessageId,
        ticketId: widgetState.ticketId,
        messages: data.messages?.map(m => ({
          id: m.id,
          fromMe: m.fromMe,
          hasMedia: !!(m.mediaUrl || m.mediaType),
          body: m.body?.substring(0, 50)
        }))
      });
      
      // Resetar contador de erros se a requisição foi bem-sucedida
      widgetState.connectionErrors = 0;
      
      if (data.messages && data.messages.length > 0) {
        // Ordenar mensagens por ID para garantir ordem correta
        const sortedMessages = [...data.messages].sort((a, b) => a.id - b.id);
        
        let maxMessageId = widgetState.lastMessageId;
        
        sortedMessages.forEach(msg => {
          if (msg.id > widgetState.lastMessageId) {
            // No widget, mensagens do cliente aparecem à direita (fromMe: true)
            // Mensagens do agente aparecem à esquerda (fromMe: false)
            // No backend: fromMe: false = mensagem do cliente, fromMe: true = mensagem do agente
            // No widget: fromMe: true = mensagem do cliente (direita), fromMe: false = mensagem do agente (esquerda)
            const isFromClient = msg.fromMe === false; // Mensagem do cliente no backend = aparece à direita no widget
            
            // Debug: log para verificar mídias
            if (msg.mediaUrl || msg.mediaType) {
              console.log('📎 Mensagem com mídia recebida:', {
                id: msg.id,
                fromMe: msg.fromMe,
                isFromClient: isFromClient,
                mediaUrl: msg.mediaUrl,
                mediaType: msg.mediaType,
                body: msg.body
              });
            }
            
            // Adicionar mensagem à UI
            addMessageToUI(msg.body, isFromClient, msg.id, msg.createdAt, msg.mediaUrl, msg.mediaType, msg.dataJson);
            
            // Atualizar maxMessageId para garantir que todas as mensagens sejam processadas
            if (msg.id > maxMessageId) {
              maxMessageId = msg.id;
            }
          }
        });
        
        // Atualizar lastMessageId apenas após processar todas as mensagens
        if (maxMessageId > widgetState.lastMessageId) {
          widgetState.lastMessageId = maxMessageId;
          console.log('✅ lastMessageId atualizado para:', maxMessageId);
        }
      }
    } catch (error) {
      widgetState.connectionErrors++;
      
      // Verificar se é erro de conexão
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                                error.message?.includes('ERR_CONNECTION_REFUSED') ||
                                error.message?.includes('NetworkError');
      
      if (isConnectionError) {
        console.warn(`⚠️ Backend não disponível (erro ${widgetState.connectionErrors}/${widgetState.maxConnectionErrors}):`, error.message);
        
        // Se excedeu o limite de erros, parar polling temporariamente
        if (widgetState.connectionErrors >= widgetState.maxConnectionErrors) {
          console.warn('⏸️ Polling pausado devido a erros de conexão. Tentando reconectar em 30 segundos...');
          stopPolling();
          
          // Tentar reconectar após 30 segundos
          setTimeout(() => {
            widgetState.connectionErrors = 0;
            if (widgetState.ticketId) {
              startPolling();
            }
          }, 30000);
        }
      } else {
        console.error('❌ Erro ao buscar mensagens:', error);
      }
    }
  }

  // Iniciar polling
  function startPolling() {
    if (widgetState.pollInterval) return;

    // Buscar imediatamente
    fetchMessages();

    // Configurar intervalo
    widgetState.pollInterval = setInterval(() => {
      fetchMessages();
    }, widgetState.config.pollInterval);
  }

  // Parar polling
  function stopPolling() {
    if (widgetState.pollInterval) {
      clearInterval(widgetState.pollInterval);
      widgetState.pollInterval = null;
    }
  }

  // Adicionar mensagem à UI
  function addMessageToUI(message, fromMe, messageId = null, timestamp = null, mediaUrl = null, mediaType = null, dataJson = null) {
    const messagesContainer = document.getElementById('helpchats-messages');
    if (!messagesContainer) return;

    // Verificar se já existe no DOM primeiro (mais rápido e confiável)
    const allMessageElements = messagesContainer.querySelectorAll('[data-message-id]');
    for (let element of allMessageElements) {
      const elementId = element.getAttribute('data-message-id');
      const elementContent = element.querySelector('.helpchats-message-content')?.textContent?.trim();
      const elementFromMe = element.classList.contains('helpchats-message-sent');
      
      // Se tiver ID real, verificar por ID
      if (messageId && messageId > 0 && String(elementId) === String(messageId)) {
        console.log('⏭️ Mensagem já existe no DOM (ID:', messageId + ')');
        return;
      }
      
      // Verificar por conteúdo e direção (para evitar duplicação)
      // IMPORTANTE: Só considerar duplicado se tiver o mesmo ID ou se for mensagem temporária
      // Não bloquear mensagens com mesmo conteúdo mas IDs diferentes (múltiplas mensagens iguais são válidas)
      if (elementContent === message.trim() && elementFromMe === fromMe) {
        // Se for mensagem temporária, pode substituir pela real
        if (messageId && messageId > 0 && elementId && elementId.toString().startsWith('temp_')) {
          console.log('🔄 Substituindo mensagem temporária pela real no DOM');
          element.remove();
          // Remover do estado também
          const tempIndex = widgetState.messages.findIndex(msg => 
            String(msg.id) === String(elementId)
          );
          if (tempIndex !== -1) {
            widgetState.messages.splice(tempIndex, 1);
          }
          break; // Sair do loop e continuar para adicionar a mensagem real
        } else if (messageId && messageId > 0 && elementId && String(elementId) === String(messageId)) {
          // Se for a mesma mensagem (mesmo ID), não adicionar novamente
          console.log('⏭️ Mensagem já existe no DOM (mesmo ID):', messageId);
          return;
        }
        // Se o conteúdo for igual mas o ID for diferente, permitir (múltiplas mensagens iguais são válidas)
      }
    }

    // Verificar no estado também
    if (messageId && messageId > 0) {
      const existingMsg = widgetState.messages.find(msg => msg.id === messageId);
      if (existingMsg) {
        console.log('⏭️ Mensagem já existe no estado (ID:', messageId + ')');
        return;
      }
      
      // Se for mensagem real, remover mensagem temporária com mesmo conteúdo do estado
      const tempMsgIndex = widgetState.messages.findIndex(msg => 
        msg.id < 0 && msg.message === message && msg.fromMe === fromMe
      );
      if (tempMsgIndex !== -1) {
        widgetState.messages.splice(tempMsgIndex, 1);
        console.log('🔄 Removendo mensagem temporária do estado');
      }
    } else {
      // Para mensagens temporárias, verificar duplicação no estado
      const alreadyAdded = widgetState.messages.some(msg => 
        msg.message === message && msg.fromMe === fromMe && 
        Math.abs((msg.timestamp?.getTime() || 0) - Date.now()) < 3000
      );
      
      if (alreadyAdded) {
        console.log('⏭️ Mensagem temporária já adicionada ao estado, pulando');
        return;
      }
    }

    const messageDate = timestamp ? new Date(timestamp) : new Date();
    const messageDiv = document.createElement('div');
    const finalMessageId = messageId || `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    messageDiv.className = `helpchats-message ${fromMe ? 'helpchats-message-sent' : 'helpchats-message-received'}`;
    messageDiv.setAttribute('data-message-id', finalMessageId);
    
    // Construir conteúdo da mensagem (texto + mídia se houver)
    let contentHtml = '';
    
    if (mediaUrl) {
      let fileInfo = null;
      try {
        fileInfo = dataJson ? (typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson) : null;
      } catch (e) {
        console.warn('Erro ao parsear dataJson:', e);
      }
      const fileName = fileInfo?.filename || 'Arquivo';
      const mimeType = fileInfo?.mimetype || '';
      
      if (mediaType === 'image') {
        // Exibir imagem
        contentHtml += `<div class="helpchats-message-media helpchats-message-image">
          <img src="${mediaUrl}" alt="${escapeHtml(fileName)}" onclick="window.open('${mediaUrl}', '_blank')" style="max-width: 100%; max-height: 300px; border-radius: 8px; cursor: pointer;" />
        </div>`;
      } else if (mediaType === 'video') {
        // Exibir vídeo
        contentHtml += `<div class="helpchats-message-media helpchats-message-video">
          <video controls style="max-width: 100%; max-height: 300px; border-radius: 8px;">
            <source src="${mediaUrl}" type="${mimeType}">
            Seu navegador não suporta vídeo.
          </video>
        </div>`;
      } else if (mediaType === 'audio') {
        // Exibir áudio com player customizado
        contentHtml += `<div class="helpchats-message-media helpchats-message-audio">
          <div class="helpchats-audio-container">
            <div class="helpchats-audio-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z"/>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
              </svg>
            </div>
            <audio controls class="helpchats-audio-player">
              <source src="${mediaUrl}" type="${mimeType}">
              Seu navegador não suporta áudio.
            </audio>
            <div class="helpchats-audio-info">
              <span class="helpchats-audio-filename">${escapeHtml(fileName)}</span>
            </div>
          </div>
        </div>`;
      } else {
        // Exibir link para download de documento
        contentHtml += `<div class="helpchats-message-media helpchats-message-document">
          <a href="${mediaUrl}" download="${escapeHtml(fileName)}" target="_blank" style="display: flex; align-items: center; gap: 8px; padding: 8px; background: rgba(0,0,0,0.05); border-radius: 8px; text-decoration: none; color: inherit;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
            <span>${escapeHtml(fileName)}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </a>
        </div>`;
      }
    }
    
    // Adicionar texto da mensagem se houver
    if (message && message.trim()) {
      contentHtml += `<div class="helpchats-message-content">${escapeHtml(message)}</div>`;
    }
    
    messageDiv.innerHTML = `
      ${contentHtml}
      <div class="helpchats-message-time">${formatTime(messageDate)}</div>
    `;

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    // Adicionar ao estado
    widgetState.messages.push({ 
      id: messageId || finalMessageId,
      message, 
      fromMe, 
      timestamp: messageDate 
    });
    
    console.log('✅ Mensagem adicionada:', { 
      id: messageId || finalMessageId, 
      message: message.substring(0, 30), 
      fromMe,
      isTemp: !messageId || messageId < 0
    });
  }

  // Escapar HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Formatar hora
  function formatTime(date) {
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  // Abrir widget
  function openWidget() {
    const modal = document.getElementById('helpchats-widget-modal');
    const button = document.getElementById('helpchats-widget-button');
    
    if (modal && button) {
      modal.classList.add('helpchats-widget-open');
      button.style.display = 'none';
      widgetState.isOpen = true;
      widgetState.isMinimized = false;
    }
  }

  // Fechar widget
  function closeWidget() {
    const modal = document.getElementById('helpchats-widget-modal');
    const button = document.getElementById('helpchats-widget-button');
    
    if (modal && button) {
      modal.classList.remove('helpchats-widget-open');
      button.style.display = 'flex';
      widgetState.isOpen = false;
      stopPolling();
    }
  }

  // Minimizar widget
  function minimizeWidget() {
    const modal = document.getElementById('helpchats-widget-modal');
    const button = document.getElementById('helpchats-widget-button');
    
    if (modal && button) {
      modal.classList.remove('helpchats-widget-open');
      button.style.display = 'flex';
      widgetState.isOpen = false;
      widgetState.isMinimized = true;
    }
  }

  // Toggle widget
  function toggleWidget() {
    if (widgetState.isOpen) {
      minimizeWidget();
    } else {
      openWidget();
    }
  }

  // Inicializar quando DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidget);
  } else {
    initWidget();
  }

})();

