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
    isOpen: false,
    isMinimized: false,
    messages: [],
    lastMessageId: 0,
    pollInterval: null,
    connectionErrors: 0,
    maxConnectionErrors: 5,
    config: { ...DEFAULT_CONFIG }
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
          <form id="helpchats-message-form">
            <input 
              type="text" 
              id="helpchats-message-input" 
              placeholder="Digite sua mensagem..." 
              autocomplete="off"
            />
            <button type="submit" id="helpchats-send-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M2 21L23 12L2 3V10L17 12L2 14V21Z" fill="currentColor"/>
              </svg>
            </button>
          </form>
        </div>
      </div>
    `;
    widgetContainer.appendChild(chatModal);

    // Event listeners
    document.getElementById('helpchats-close-btn').addEventListener('click', closeWidget);
    document.getElementById('helpchats-minimize-btn').addEventListener('click', minimizeWidget);
    document.getElementById('helpchats-message-form').addEventListener('submit', handleSendMessage);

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
    
    const name = document.getElementById('helpchats-name-input').value;
    const email = document.getElementById('helpchats-email-input').value;
    const phone = document.getElementById('helpchats-phone-input').value;

    if (!name || !email) {
      alert('Por favor, preencha nome e email');
      return;
    }

    // Remover formulário
    const form = document.querySelector('.helpchats-contact-form');
    if (form) form.remove();

    // Enviar primeira mensagem
    const message = `Olá, meu nome é ${name} e meu email é ${email}.`;
    await sendMessage(message, name, email, phone);
  }

  // Enviar mensagem
  async function sendMessage(messageText, name = null, email = null, phone = null) {
    if (!messageText.trim()) return;

    try {
      const apiUrl = `${widgetState.config.apiUrl}/api/website/message`;
      const requestBody = {
        name: name || 'Visitante',
        email: email || 'visitante@exemplo.com',
        message: messageText,
        phone: phone || null,
        sessionId: getSessionId(),
        apiKey: widgetState.apiKey // Incluir também no body como fallback
      };

      console.log('📤 Enviando mensagem:', {
        url: apiUrl,
        apiKey: widgetState.apiKey ? 'Presente' : 'Ausente',
        body: { ...requestBody, apiKey: '***' }
      });

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': widgetState.apiKey
        },
        body: JSON.stringify(requestBody)
      });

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
      
      // Limpar input
      const input = document.getElementById('helpchats-message-input');
      if (input) input.value = '';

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
      const errorMessage = error.message || 'Erro desconhecido ao enviar mensagem';
      alert('Erro ao enviar mensagem: ' + errorMessage + '\n\nVerifique o console para mais detalhes.');
    }
  }

  // Processar envio de mensagem
  function handleSendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('helpchats-message-input');
    const message = input.value.trim();
    if (message) {
      sendMessage(message);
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
      
      // Resetar contador de erros se a requisição foi bem-sucedida
      widgetState.connectionErrors = 0;
      
      if (data.messages && data.messages.length > 0) {
        data.messages.forEach(msg => {
          if (msg.id > widgetState.lastMessageId) {
            // No widget, mensagens do cliente aparecem à direita (fromMe: true)
            // Mensagens do agente aparecem à esquerda (fromMe: false)
            // No backend: fromMe: false = mensagem do cliente, fromMe: true = mensagem do agente
            // No widget: fromMe: true = mensagem do cliente (direita), fromMe: false = mensagem do agente (esquerda)
            const isFromClient = msg.fromMe === false; // Mensagem do cliente no backend = aparece à direita no widget
            addMessageToUI(msg.body, isFromClient, msg.id, msg.createdAt);
            widgetState.lastMessageId = msg.id;
          }
        });
      }
    } catch (error) {
      widgetState.connectionErrors++;
      
      // Verificar se é erro de conexão
      const isConnectionError = error.message.includes('Failed to fetch') || 
                                error.message.includes('ERR_CONNECTION_REFUSED') ||
                                error.message.includes('NetworkError');
      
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
  function addMessageToUI(message, fromMe, messageId = null, timestamp = null) {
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
        } else {
          console.log('⏭️ Mensagem já existe no DOM:', message.substring(0, 30));
          return;
        }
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
    messageDiv.innerHTML = `
      <div class="helpchats-message-content">
        ${escapeHtml(message)}
      </div>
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

