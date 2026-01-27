# 🔧 Setup TTS para Desenvolvimento (Windows)

## ⚠️ Problema com Piper no Windows

O Piper TTS requer DLLs do Visual C++ Redistributable que podem não estar disponíveis no Windows.

**Erro comum:**
```
ImportError: DLL load failed while importing onnxruntime_pybind11_state
```

## ✅ Soluções para DEV

### **Opção 1: Usar OpenAI (Recomendado para DEV)**

Mais rápido e não requer instalação:

1. Obtenha uma API Key da OpenAI: https://platform.openai.com/api-keys
2. Configure no sistema:
   - **Settings → TTS (Áudio)**
   - Provedor: **OpenAI**
   - API Key: `sk-...`
   - Voz: **alloy** ou **nova**
   - Formato: **MP3**
   - Salvar

3. Habilite no FlowBuilder:
   - Node "Agente IA" → Aba **TTS**
   - Ativar switch
   - Provedor: **Usar Configuração da Empresa**
   - Salvar

**Custo:** ~$15 por 1 milhão de caracteres (~$0.015/1K chars)

### **Opção 2: Usar Azure**

Se já tiver credenciais Azure:

1. Configure no sistema:
   - **Settings → TTS (Áudio)**
   - Provedor: **Azure**
   - API Key: sua chave Azure
   - Region: `brazilsouth` ou `eastus`
   - Voz: **pt-BR-FabioNeural**
   - Salvar

### **Opção 3: Instalar Piper no Windows (Avançado)**

Se quiser usar Piper localmente:

1. **Instalar Visual C++ Redistributable:**
   - Download: https://aka.ms/vs/17/release/vc_redist.x64.exe
   - Executar e instalar

2. **Instalar Piper:**
   ```powershell
   pip install piper-tts
   ```

3. **Baixar modelo:**
   ```powershell
   cd backend
   mkdir piper-models
   piper --download-dir piper-models --model pt_BR-faber-medium
   ```

4. **Configurar variável de ambiente:**
   ```powershell
   $env:PIPER_MODELS_DIR="C:\HelpchatsV2\helpchatsV2-production\helpchatsV2-production\backend\piper-models"
   ```

5. **Testar:**
   ```powershell
   echo "Olá, este é um teste" | piper --model pt_BR-faber-medium --output_file test.wav
   ```

## 🐳 Produção (Docker)

Em produção, o Piper funciona perfeitamente no Docker (Linux):

```bash
docker-compose build backend
docker-compose up -d backend
```

O Dockerfile já está configurado para instalar tudo automaticamente! ✅

## 🧪 Testar TTS

### Via Interface

1. Configure o provedor (OpenAI/Azure/Piper)
2. Crie um flow com node "Agente IA"
3. Habilite TTS no node
4. Envie uma mensagem de teste
5. Verifique se recebe áudio

### Via Logs

```bash
# Ver logs de TTS
npm run dev

# Procurar por:
[TTS] Iniciando geração de áudio TTS
[TTS] ✅ Áudio gerado com sucesso
[TTS] ✅ Áudio TTS enviado com sucesso
```

## 📊 Comparação de Providers

| Provider | Instalação | Custo | Qualidade | Velocidade |
|----------|------------|-------|-----------|------------|
| **Piper** | Complexa (Windows) | Grátis | Boa | Rápida |
| **OpenAI** | Nenhuma | ~$15/1M chars | Excelente | Média |
| **Azure** | Nenhuma | Variável | Alta | Média |

## 💡 Recomendação

- **DEV (Windows):** Use **OpenAI** ou **Azure**
- **PRODUÇÃO (Docker):** Use **Piper** (grátis e rápido)

## 🆘 Troubleshooting

### "Provider não está disponível"

**Solução:** Use OpenAI ou Azure em vez de Piper no Windows

### "API Key inválida"

**Verificar:**
- API Key está correta
- Conta tem créditos
- Key tem permissão para TTS

### "Áudio não é enviado"

**Verificar logs:**
```bash
npm run dev | grep -i "tts\|áudio"
```

**Verificar configuração:**
1. Settings → TTS está configurado?
2. Node → Aba TTS está habilitada?
3. Provider está disponível?

---

**Última atualização:** 25/01/2026
