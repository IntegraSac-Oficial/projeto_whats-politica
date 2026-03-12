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
    recordingTimer: null,
    // Estados de notificação
    unreadCount: 0,
    originalTitle: document.title,
    titleBlinkInterval: null,
    notificationSound: true, // Som ativado por padrão
    audioContext: null, // AudioContext global
    audioInitialized: false, // Flag se áudio foi inicializado
    // Estados de reações
    reactions: {} // { messageId: "emoji" }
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

    // Carregar contador de não lidas do localStorage
    const savedUnread = localStorage.getItem(widgetState.config.sessionKey + '_unread');
    if (savedUnread) {
      widgetState.unreadCount = parseInt(savedUnread) || 0;
      if (widgetState.unreadCount > 0) {
        updateBadge();
      }
    }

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
        <div class="helpchats-widget-header-buttons">
          <button class="helpchats-widget-minimize" id="helpchats-minimize-btn">−</button>
          <button class="helpchats-widget-close" id="helpchats-close-btn">×</button>
        </div>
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

    // Modal de confirmação de encerramento
    const closeConfirmationModal = document.createElement('div');
    closeConfirmationModal.id = 'helpchats-close-confirmation';
    closeConfirmationModal.className = 'helpchats-close-confirmation';
    closeConfirmationModal.innerHTML = `
      <div class="helpchats-close-confirmation-overlay" id="helpchats-close-overlay"></div>
      <div class="helpchats-close-confirmation-dialog">
        <div class="helpchats-close-confirmation-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h3>Encerrar atendimento?</h3>
        <p>Tem certeza que deseja encerrar o atendimento? O histórico da conversa será apagado.</p>
        <div class="helpchats-close-confirmation-actions">
          <button id="helpchats-cancel-close" class="helpchats-btn-secondary">Cancelar</button>
          <button id="helpchats-confirm-close" class="helpchats-btn-danger">Sim, encerrar</button>
        </div>
      </div>
    `;
    widgetContainer.appendChild(closeConfirmationModal);

    // Popup de seleção de emojis (reações)
    const reactionPicker = document.createElement('div');
    reactionPicker.id = 'helpchats-reaction-picker';
    reactionPicker.className = 'helpchats-reaction-picker';
    reactionPicker.innerHTML = `
      <div class="helpchats-reaction-emoji" data-emoji="👍">👍</div>
      <div class="helpchats-reaction-emoji" data-emoji="❤️">❤️</div>
      <div class="helpchats-reaction-emoji" data-emoji="😂">😂</div>
      <div class="helpchats-reaction-emoji" data-emoji="😮">😮</div>
      <div class="helpchats-reaction-emoji" data-emoji="😢">😢</div>
      <div class="helpchats-reaction-emoji" data-emoji="🙏">🙏</div>
    `;
    reactionPicker.style.display = 'none';
    widgetContainer.appendChild(reactionPicker);

    // Event listeners
    document.getElementById('helpchats-close-btn').addEventListener('click', showCloseConfirmation);
    document.getElementById('helpchats-minimize-btn').addEventListener('click', minimizeWidget);
    document.getElementById('helpchats-message-form').addEventListener('submit', handleSendMessage);
    document.getElementById('helpchats-attach-btn').addEventListener('click', () => {
      initAudioContext(); // Inicializar áudio no primeiro clique
      document.getElementById('helpchats-file-input').click();
    });
    document.getElementById('helpchats-file-input').addEventListener('change', handleFileSelect);
    document.getElementById('helpchats-record-btn').addEventListener('click', toggleRecording);
    document.getElementById('helpchats-send-recording').addEventListener('click', stopRecording);
    document.getElementById('helpchats-cancel-recording').addEventListener('click', cancelRecording);
    
    // Event listeners do modal de confirmação de encerramento
    document.getElementById('helpchats-cancel-close').addEventListener('click', hideCloseConfirmation);
    document.getElementById('helpchats-confirm-close').addEventListener('click', endAttendance);
    document.getElementById('helpchats-close-overlay').addEventListener('click', hideCloseConfirmation);
    
    // Inicializar AudioContext no primeiro clique no widget
    widgetContainer.addEventListener('click', initAudioContext, { once: true });

    // Primeira mensagem (formulário de contato)
    showContactForm();

    // Setup de event listeners para reações
    setupReactionListeners();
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
    let message = `Olá, meu nome é ${name} e meu email é ${email}.`;
    if (phone && phone.trim() !== "") {
      message += ` Meu telefone é ${phone}.`;
    }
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
        
        // Limpar timer se ainda estiver ativo
        if (widgetState.recordingTimer) {
          clearInterval(widgetState.recordingTimer);
          widgetState.recordingTimer = null;
        }
        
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
        widgetState.recordingStartTime = null;
        
        // Atualizar UI para esconder os botões de gravação
        updateRecordingUI();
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

    // LIMPAR INPUT IMEDIATAMENTE para melhor UX
    const input = document.getElementById('helpchats-message-input');
    const messageToSend = messageText?.trim() || '';
    if (input) {
      input.value = '';
      input.focus(); // Forçar atualização visual
    }
    
    // Limpar arquivos selecionados imediatamente
    const filesToSend = files || [...(widgetState.selectedFiles || [])];
    widgetState.selectedFiles = [];
    const fileInput = document.getElementById('helpchats-file-input');
    if (fileInput) fileInput.value = '';
    const preview = document.getElementById('helpchats-file-preview');
    if (preview) {
      preview.innerHTML = '';
      preview.style.display = 'none';
    }

    // Mostrar mensagem temporária imediatamente (feedback visual)
    if (messageToSend) {
      addMessageToUI(messageToSend, true, 'temp_' + Date.now(), new Date().toISOString());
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
      const hasFiles = filesToSend.length > 0;

      let response;
      
      if (hasFiles) {
        // Enviar com FormData (multipart/form-data)
        const formData = new FormData();
        formData.append('name', finalName);
        formData.append('email', finalEmail);
        if (messageToSend) {
          formData.append('message', messageToSend);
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
          message: messageToSend,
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

      // Remover mensagem temporária (a real virá do polling)
      const tempMsg = document.querySelector('[data-temp="true"]');
      if (tempMsg) tempMsg.remove();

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
      // Limpar input ANTES de chamar sendMessage
      input.value = '';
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
          // Verificar se a mensagem já existe no DOM
          const existingMessageElement = document.querySelector(`[data-message-id="${msg.id}"]`);
          
          if (existingMessageElement) {
            // Mensagem já existe - atualizar apenas a reação se mudou
            const currentReaction = widgetState.reactions[msg.id];
            const newReaction = msg.reaction || null;
            
            if (currentReaction !== newReaction) {
              console.log('🔄 Atualizando reação em mensagem existente:', {
                messageId: msg.id,
                oldReaction: currentReaction,
                newReaction: newReaction
              });
              
              // Atualizar estado
              if (newReaction) {
                widgetState.reactions[msg.id] = newReaction;
              } else {
                delete widgetState.reactions[msg.id];
              }
              
              // Atualizar UI
              updateMessageReaction(msg.id, newReaction);
            }
          } else if (msg.id > widgetState.lastMessageId) {
            // Nova mensagem - adicionar à UI
            // No widget, mensagens do cliente aparecem à direita (fromMe: true)
            // Mensagens do agente aparecem à esquerda (fromMe: false)
            // No backend: fromMe: false = mensagem do cliente, fromMe: true = mensagem do agente
            // No widget: fromMe: true = mensagem do cliente (direita), fromMe: false = mensagem do agente (esquerda)
            const isFromClient = msg.fromMe === false; // Mensagem do cliente no backend = aparece à direita no widget
            
            // Atualizar reações no estado
            if (msg.reaction) {
              widgetState.reactions[msg.id] = msg.reaction;
            }
            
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
            
            // Adicionar mensagem à UI (incluindo reação se houver)
            addMessageToUI(msg.body, isFromClient, msg.id, msg.createdAt, msg.mediaUrl, msg.mediaType, msg.dataJson, msg.reaction || null);
            
            // Se for mensagem do agente, verificar se deve notificar
            // Verificar se já foi lida (comparar com lastRead do localStorage)
            const lastRead = parseInt(localStorage.getItem(widgetState.config.sessionKey + '_lastRead')) || 0;
            const shouldNotify = !isFromClient && msg.id > lastRead;
            const isWidgetVisible = widgetState.isOpen && !widgetState.isMinimized && document.hasFocus();
            
            if (shouldNotify && !isWidgetVisible) {
              console.log('🔔 Notificando mensagem:', { 
                msgId: msg.id, 
                lastRead, 
                isOpen: widgetState.isOpen, 
                isMinimized: widgetState.isMinimized,
                hasFocus: document.hasFocus()
              });
              notifyNewMessage();
            }
            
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
  function addMessageToUI(message, fromMe, messageId = null, timestamp = null, mediaUrl = null, mediaType = null, dataJson = null, reaction = null) {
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
    
    // Exibir reações existentes (se houver)
    // Priorizar reação recebida do backend, depois buscar do estado
    const existingReaction = reaction || widgetState.reactions[finalMessageId];
    
    // Atualizar estado com reação do backend
    if (reaction && messageId) {
      widgetState.reactions[messageId] = reaction;
    } else if (reaction === null && messageId) {
      // Se reaction for null, remover do estado
      delete widgetState.reactions[messageId];
    }
    
    // Adicionar texto da mensagem se houver
    let messageContentHtml = '';
    if (message && message.trim()) {
      messageContentHtml = `<div class="helpchats-message-content">${formatText(message)}</div>`;
    }
    
    // Botão de reação (apenas para mensagens recebidas do agente)
    let reactionButtonHtml = '';
    if (!fromMe) {
      reactionButtonHtml = `
        <button class="helpchats-reaction-btn" data-message-id="${finalMessageId}" title="Reagir">
          😊
        </button>
      `;
    }
    
    // Balão de reação separado (faz interseção com o balão da mensagem)
    let reactionBubbleHtml = '';
    if (existingReaction) {
      reactionBubbleHtml = `<div class="helpchats-reaction-bubble ${fromMe ? 'helpchats-reaction-bubble-sent' : 'helpchats-reaction-bubble-received'}">
        <span class="helpchats-reaction-emoji">${existingReaction}</span>
      </div>`;
    }
    
    messageDiv.innerHTML = `
      ${contentHtml}
      ${messageContentHtml}
      <div class="helpchats-message-footer">
        <div class="helpchats-message-time">${formatTime(messageDate)}</div>
        ${reactionButtonHtml}
      </div>
      ${reactionBubbleHtml}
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

  // Formatar texto (negrito com *texto*)
  function formatText(text) {
    if (!text) return '';
    
    // Primeiro escapar HTML para segurança
    let formatted = escapeHtml(text);
    
    // Aplicar formatação de negrito (*texto* -> <strong>texto</strong>)
    // Regex: busca por *texto* (texto entre asteriscos, sem espaços ao redor dos asteriscos)
    formatted = formatted.replace(/\*([^\*\n]+?)\*/g, '<strong>$1</strong>');
    
    return formatted;
  }

  // Formatar hora
  function formatTime(date) {
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  // ========== NOTIFICAÇÕES ==========

  // Notificar nova mensagem
  function notifyNewMessage() {
    console.log('🔔 ============ NOTIFICAÇÃO ACIONADA ============');
    
    // Incrementar contador
    widgetState.unreadCount++;
    console.log('📊 Contador atualizado:', widgetState.unreadCount);
    
    // Atualizar badge
    console.log('🏷️ Atualizando badge...');
    updateBadge();
    
    // Piscar título
    console.log('📄 Iniciando piscar título...');
    startTitleBlink();
    
    // Tocar som
    console.log('🔊 Iniciando som...');
    playNotificationSound();
    
    console.log('🔔 ========== NOTIFICAÇÃO COMPLETA ==========');
  }

  // Atualizar badge no botão
  function updateBadge() {
    // Usar setTimeout para garantir que o botão existe no DOM
    setTimeout(() => {
      const button = document.querySelector('.helpchats-widget-button');
      if (!button) {
        console.warn('⚠️ Botão do widget não encontrado para atualizar badge');
        return;
      }
      
      let badge = button.querySelector('.helpchats-badge');
      
      if (widgetState.unreadCount > 0) {
        if (!badge) {
          badge = document.createElement('div');
          badge.className = 'helpchats-badge';
          button.appendChild(badge);
        }
        badge.textContent = widgetState.unreadCount > 99 ? '99+' : widgetState.unreadCount;
        badge.style.display = 'flex';
        
        // Animação de pulso no botão
        button.classList.add('has-notification');
      } else {
        if (badge) {
          badge.style.display = 'none';
        }
        button.classList.remove('has-notification');
      }
      
      // Salvar no localStorage
      localStorage.setItem(widgetState.config.sessionKey + '_unread', widgetState.unreadCount);
    }, 100);
  }

  // Piscar título da página
  function startTitleBlink() {
    // Se já está piscando, não iniciar novamente
    if (widgetState.titleBlinkInterval) return;
    
    let isOriginal = true;
    widgetState.titleBlinkInterval = setInterval(() => {
      if (document.hasFocus() && widgetState.isOpen && !widgetState.isMinimized) {
        // Se usuário voltou para a aba e abriu o widget, parar de piscar
        stopTitleBlink();
        return;
      }
      
      document.title = isOriginal 
        ? `(${widgetState.unreadCount}) Nova mensagem!` 
        : widgetState.originalTitle;
      isOriginal = !isOriginal;
    }, 1000);
  }

  // Parar de piscar título
  function stopTitleBlink() {
    if (widgetState.titleBlinkInterval) {
      clearInterval(widgetState.titleBlinkInterval);
      widgetState.titleBlinkInterval = null;
      document.title = widgetState.originalTitle;
    }
  }

  // Inicializar AudioContext (chamado no primeiro clique do usuário)
  function initAudioContext() {
    if (widgetState.audioInitialized) return;
    
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        widgetState.audioContext = new AudioContextClass();
        widgetState.audioInitialized = true;
        console.log('✅ AudioContext inicializado após interação do usuário');
      }
    } catch (error) {
      console.warn('⚠️ Erro ao inicializar AudioContext:', error);
    }
  }

  // Tocar som de notificação
  function playNotificationSound() {
    if (!widgetState.notificationSound) {
      console.log('🔇 Som de notificação desabilitado');
      return;
    }
    
    console.log('🔊 Tentando tocar som de notificação...');
    
    // Inicializar AudioContext se ainda não foi
    if (!widgetState.audioInitialized) {
      initAudioContext();
    }
    
    try {
      // Usar AudioContext global se disponível
      let context = widgetState.audioContext;
      
      // Se não tiver contexto, tentar criar um novo (mas pode falhar em alguns browsers)
      if (!context) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
          console.warn('⚠️ Web Audio API não suportada');
          return;
        }
        context = new AudioContextClass();
      }
      
      // Resumir contexto se estiver suspenso
      if (context.state === 'suspended') {
        context.resume().then(() => {
          console.log('🔓 AudioContext resumido');
          playBeep(context);
        }).catch(err => {
          console.warn('⚠️ Não foi possível resumir AudioContext:', err.message);
        });
      } else {
        playBeep(context);
      }
      
    } catch (error) {
      console.warn('⚠️ Não foi possível tocar som:', error.message);
    }
  }
  
  // Tocar beep usando AudioContext
  function playBeep(context) {
    try {
      const oscillator = context.createOscillator();
      const gainNode = context.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(context.destination);
      
      // Configurar som
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      // Volume com fade out
      gainNode.gain.setValueAtTime(0.3, context.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.15);
      
      // Tocar
      oscillator.start(context.currentTime);
      oscillator.stop(context.currentTime + 0.15);
      
      console.log('✅ Som tocado com sucesso!');
      
      // Limpar
      oscillator.onended = () => {
        oscillator.disconnect();
        gainNode.disconnect();
      };
    } catch (error) {
      console.error('❌ Erro ao tocar beep:', error);
    }
  }

  // Limpar notificações
  function clearNotifications() {
    console.log('✨ Limpando notificações');
    widgetState.unreadCount = 0;
    updateBadge();
    stopTitleBlink();
    
    // Salvar lastMessageId para não contar mensagens antigas como não lidas
    if (widgetState.lastMessageId > 0) {
      localStorage.setItem(widgetState.config.sessionKey + '_lastRead', widgetState.lastMessageId);
    }
  }

  // ========== REAÇÕES ==========

  // Mostrar popup de reações
  function showReactionPicker(messageId, buttonElement) {
    const picker = document.getElementById('helpchats-reaction-picker');
    if (!picker) return;

    // Armazenar o messageId atual
    picker.setAttribute('data-current-message-id', messageId);

    // Posicionar popup próximo ao botão
    const buttonRect = buttonElement.getBoundingClientRect();
    const pickerRect = picker.getBoundingClientRect();
    
    // Posicionar acima e à esquerda do botão
    picker.style.position = 'fixed';
    picker.style.bottom = `${window.innerHeight - buttonRect.top + 5}px`;
    picker.style.left = `${buttonRect.left - pickerRect.width / 2 + buttonRect.width / 2}px`;
    picker.style.display = 'flex';

    console.log('😊 Mostrando seletor de reações para mensagem:', messageId);
  }

  // Esconder popup de reações
  function hideReactionPicker() {
    const picker = document.getElementById('helpchats-reaction-picker');
    if (!picker) return;
    picker.style.display = 'none';
    picker.removeAttribute('data-current-message-id');
  }

  // Enviar reação ao backend
  async function sendReaction(messageId, emoji) {
    try {
      const url = `${widgetState.config.apiUrl}/api/website/messages/${messageId}/reaction`;
      
      // Verificar se é a mesma reação (toggle - remover)
      const currentReaction = widgetState.reactions[messageId];
      const reaction = currentReaction === emoji ? '' : emoji;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': widgetState.apiKey
        },
        body: JSON.stringify({
          reaction: reaction,
          sessionId: getSessionId()
        })
      });

      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('👍 Reação enviada com sucesso:', data);

      // Atualizar estado local
      if (reaction) {
        widgetState.reactions[messageId] = reaction;
      } else {
        delete widgetState.reactions[messageId];
      }

      // Atualizar UI
      updateMessageReaction(messageId, reaction);

      // Esconder picker
      hideReactionPicker();
    } catch (error) {
      console.error('❌ Erro ao enviar reação:', error);
      alert('Erro ao enviar reação. Tente novamente.');
    }
  }

  // Atualizar exibição de reação na mensagem
  function updateMessageReaction(messageId, emoji) {
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
    if (!messageElement) return;

    // Remover balão de reação existente
    const existingReactionBubble = messageElement.querySelector('.helpchats-reaction-bubble');
    if (existingReactionBubble) {
      existingReactionBubble.remove();
    }

    // Adicionar novo balão de reação se houver
    if (emoji) {
      const isFromClient = messageElement.classList.contains('helpchats-message-sent');
      const reactionBubble = document.createElement('div');
      reactionBubble.className = `helpchats-reaction-bubble ${isFromClient ? 'helpchats-reaction-bubble-sent' : 'helpchats-reaction-bubble-received'}`;
      reactionBubble.innerHTML = `<span class="helpchats-reaction-emoji">${emoji}</span>`;
      messageElement.appendChild(reactionBubble);
    }
  }

  // Adicionar event listener ao container de mensagens (delegação de eventos)
  function setupReactionListeners() {
    const messagesContainer = document.getElementById('helpchats-messages');
    if (!messagesContainer) return;

    // Delegação de eventos para botões de reação
    messagesContainer.addEventListener('click', (e) => {
      const reactionBtn = e.target.closest('.helpchats-reaction-btn');
      if (reactionBtn) {
        const messageId = reactionBtn.getAttribute('data-message-id');
        showReactionPicker(messageId, reactionBtn);
      }
    });

    // Event listener para seleção de emoji
    const picker = document.getElementById('helpchats-reaction-picker');
    if (picker) {
      picker.addEventListener('click', (e) => {
        const emojiElement = e.target.closest('.helpchats-reaction-emoji');
        if (emojiElement) {
          const emoji = emojiElement.getAttribute('data-emoji');
          const messageId = picker.getAttribute('data-current-message-id');
          if (messageId && emoji) {
            sendReaction(messageId, emoji);
          }
        }
      });
    }

    // Fechar picker ao clicar fora
    document.addEventListener('click', (e) => {
      const picker = document.getElementById('helpchats-reaction-picker');
      if (!picker) return;
      
      const isClickInside = picker.contains(e.target) || e.target.closest('.helpchats-reaction-btn');
      if (!isClickInside && picker.style.display === 'flex') {
        hideReactionPicker();
      }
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
      
      console.log('✅ Widget aberto - limpando notificações');
      
      // Limpar notificações ao abrir
      clearNotifications();
    }
  }

  // Mostrar modal de confirmação de encerramento
  function showCloseConfirmation() {
    const confirmationModal = document.getElementById('helpchats-close-confirmation');
    if (confirmationModal) {
      confirmationModal.classList.add('helpchats-close-confirmation-visible');
      console.log('⚠️ Modal de confirmação de encerramento exibido');
    }
  }

  // Esconder modal de confirmação de encerramento
  function hideCloseConfirmation() {
    const confirmationModal = document.getElementById('helpchats-close-confirmation');
    if (confirmationModal) {
      confirmationModal.classList.remove('helpchats-close-confirmation-visible');
      console.log('✅ Modal de confirmação de encerramento escondido');
    }
  }

  // Encerrar atendimento (envia mensagem, limpa histórico, fecha widget)
  function endAttendance() {
    console.log('🛑 Encerrando atendimento...');
    
    // 1. PARAR POLLING IMEDIATAMENTE
    stopPolling();
    
    // 2. Esconder modal de confirmação
    hideCloseConfirmation();
    
    // 3. Guardar dados antes de limpar (para enviar mensagem)
    const clientName = widgetState.contactName || localStorage.getItem('helpchats_contact_name') || 'Cliente';
    const savedTicketId = widgetState.ticketId;
    const savedSessionId = widgetState.sessionId || localStorage.getItem(widgetState.config.sessionKey);
    
    // 4. Limpar todo o localStorage relacionado ao widget
    localStorage.removeItem(widgetState.config.sessionKey);
    localStorage.removeItem('helpchats_ticket_id');
    localStorage.removeItem('helpchats_contact_name');
    localStorage.removeItem('helpchats_contact_email');
    localStorage.removeItem('helpchats_contact_phone');
    localStorage.removeItem(widgetState.config.sessionKey + '_unread');
    localStorage.removeItem(widgetState.config.sessionKey + '_lastRead');
    
    // 5. Limpar estado do widget
    widgetState.sessionId = null;
    widgetState.ticketId = null;
    widgetState.contactName = null;
    widgetState.contactEmail = null;
    widgetState.contactPhone = null;
    widgetState.messages = [];
    widgetState.lastMessageId = 0;
    widgetState.unreadCount = 0;
    
    // 6. Fechar widget e limpar UI
    const modal = document.getElementById('helpchats-widget-modal');
    const button = document.getElementById('helpchats-widget-button');
    if (modal && button) {
      modal.classList.remove('helpchats-widget-open');
      button.style.display = 'flex';
      widgetState.isOpen = false;
    }
    
    // Limpar badge
    updateBadge();
    
    // Limpar mensagens e mostrar formulário
    const messagesContainer = document.getElementById('helpchats-messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }
    showContactForm();
    
    // 7. Enviar mensagem de encerramento em background (usando dados salvos)
    if (savedTicketId) {
      const endMessage = `*${clientName} encerrou a conversa*`;
      fetch(`${widgetState.config.apiUrl}/api/website/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': widgetState.apiKey
        },
        body: JSON.stringify({
          name: clientName,
          email: 'encerramento@sistema.local',
          message: endMessage,
          sessionId: savedSessionId,
          apiKey: widgetState.apiKey
        })
      }).catch(err => console.error('Erro ao enviar encerramento:', err));
    }
    
    console.log('✅ Atendimento encerrado');
  }

  // Fechar widget (sem confirmação - apenas fecha)
  function closeWidget() {
    const modal = document.getElementById('helpchats-widget-modal');
    const button = document.getElementById('helpchats-widget-button');
    
    if (modal && button) {
      modal.classList.remove('helpchats-widget-open');
      button.style.display = 'flex';
      widgetState.isOpen = false;
      stopPolling();
      
      // Limpar container de mensagens e mostrar formulário novamente
      const messagesContainer = document.getElementById('helpchats-messages');
      if (messagesContainer) {
        messagesContainer.innerHTML = '';
      }
      
      // Mostrar formulário de contato novamente
      showContactForm();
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
      
      console.log('➖ Widget minimizado - notificações ativadas');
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

