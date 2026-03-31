# 🧪 Teste de Centralização na Cidade

## O Que Foi Corrigido

### Problema Anterior
- Mapa centralizava no **estado** (SP) em vez da **cidade** (Ribeirão Preto)
- Zoom muito aberto mostrando o estado inteiro
- Não geocodificava a cidade corretamente

### Solução Implementada
- ✅ Prioridade 1: Sempre tenta geocodificar a cidade primeiro
- ✅ Usa `map.setView()` + `map.flyTo()` para garantir centralização
- ✅ Zoom 13 (nível municipal) para cidades
- ✅ Logs detalhados no console para debug
- ✅ Notificação de sucesso ao centralizar

## Como Testar

### Passo 1: Limpar Cache do Navegador

```
1. Pressione Ctrl + Shift + Delete
2. Selecione "Cache" e "Cookies"
3. Clique em "Limpar dados"
```

Ou abra em modo anônimo: `Ctrl + Shift + N`

### Passo 2: Configurar Área de Atuação

```
1. Acesse: /helpchat/mapa-config

2. Preencha:
   - Cargo Político: Vereador (ou Prefeito)
   - Estado: SP
   - Cidade: Ribeirão Preto

3. Clique: "Salvar Configurações"
```

### Passo 3: Verificar Centralização

Você será redirecionado para `/helpchat/mapa-interativo`

**Resultado Esperado:**
- ✅ Mapa centraliza em Ribeirão Preto
- ✅ Zoom 13 (cidade completa visível)
- ✅ Notificação: "Mapa centralizado em Ribeirão Preto, SP"
- ✅ Indicador: "📍 Área: Ribeirão Preto, SP"

### Passo 4: Verificar Logs no Console

Abra o console do navegador (F12) e procure por:

```javascript
🗺️ Carregando configuração de área de operação...
📍 Configuração recebida: {
  politicalRole: "vereador",
  operationState: "SP",
  operationCity: "Ribeirão Preto"
}
🏛️ Cargo municipal? SIM (vereador)
🎯 Tentando centralizar na cidade: Ribeirão Preto, SP
🔍 Buscando coordenadas para: "Ribeirão Preto, SP, Brazil"
📡 Resposta Nominatim: [{...}]
✅ SUCESSO! Cidade encontrada:
   📍 Coordenadas: (-21.1704, -47.8103)
   🔍 Zoom: 13 (nível municipal)
   📌 Display name: Ribeirão Preto, ...
✨ Mapa centralizado com sucesso!
```

## Comparação Visual

### ANTES (Errado)
```
┌─────────────────────────────────────┐
│                                     │
│         ESTADO DE SÃO PAULO         │
│                                     │
│    [Ribeirão Preto é um ponto]     │
│                                     │
│         Zoom: 7 (muito aberto)      │
│                                     │
└─────────────────────────────────────┘
```

### AGORA (Correto)
```
┌─────────────────────────────────────┐
│                                     │
│      RIBEIRÃO PRETO                 │
│                                     │
│   [Bairros visíveis]                │
│   [Ruas principais]                 │
│   [Contatos espalhados]             │
│                                     │
│   Zoom: 13 (nível municipal)        │
│                                     │
└─────────────────────────────────────┘
```

## Níveis de Zoom

| Zoom | Visualização |
|------|--------------|
| 5 | Brasil inteiro |
| 7 | Estado completo |
| 10 | Região metropolitana |
| **13** | **Cidade completa (CORRETO)** ✅ |
| 15 | Bairros detalhados |
| 18 | Ruas individuais |

## Testes Adicionais

### Teste 1: Outras Cidades

```
Cidade: São Paulo, SP
Resultado esperado: (-23.5505, -46.6333), Zoom 13

Cidade: Campinas, SP
Resultado esperado: (-22.9099, -47.0626), Zoom 13

Cidade: Santos, SP
Resultado esperado: (-23.9608, -46.3335), Zoom 13
```

### Teste 2: Outros Estados

```
Cidade: Rio de Janeiro, RJ
Resultado esperado: (-22.9068, -43.1729), Zoom 13

Cidade: Belo Horizonte, MG
Resultado esperado: (-19.9167, -43.9345), Zoom 13

Cidade: Curitiba, PR
Resultado esperado: (-25.4284, -49.2733), Zoom 13
```

### Teste 3: Cargo Estadual (Fallback)

```
Cargo: Deputado Estadual
Estado: SP
Cidade: (não preencher)

Resultado esperado:
- Centraliza no estado: (-23.55, -46.63)
- Zoom: 7 (nível estadual)
- Notificação: "Mapa centralizado no estado de SP"
```

## Troubleshooting

### Problema: Ainda centraliza no estado

**Solução:**
1. Limpe o cache do navegador (Ctrl + Shift + Delete)
2. Recarregue a página (Ctrl + F5)
3. Verifique os logs no console (F12)
4. Procure por erros em vermelho

### Problema: Cidade não encontrada

**Logs esperados:**
```
⚠️ Nenhum resultado encontrado para: Nome da Cidade
   Tentando fallback para o estado...
```

**Solução:**
- Verifique se o nome da cidade está correto
- Tente com acentuação: "Ribeirão Preto" (não "Ribeirao Preto")
- Verifique se o estado está correto

### Problema: Erro de rede

**Logs esperados:**
```
❌ Erro ao geocodificar cidade: Failed to fetch
   Detalhes: Network request failed
   Tentando fallback para o estado...
```

**Solução:**
- Verifique sua conexão com internet
- A API Nominatim pode estar temporariamente indisponível
- Aguarde alguns minutos e tente novamente

## Verificação de Sucesso

✅ **Teste passou se:**
1. Mapa centraliza na cidade (não no estado)
2. Zoom é 13 (cidade completa visível)
3. Notificação aparece: "Mapa centralizado em [Cidade], [Estado]"
4. Indicador mostra: "📍 Área: [Cidade], [Estado]"
5. Logs no console mostram: "✅ SUCESSO! Cidade encontrada"

❌ **Teste falhou se:**
1. Mapa mostra o estado inteiro (zoom 7)
2. Cidade aparece como um ponto pequeno
3. Notificação diz: "Mapa centralizado no estado"
4. Logs mostram: "⚠️ Nenhum resultado encontrado"

## Código Relevante

**Arquivo:** `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`

**Linhas:** ~295-415

**Função chave:**
```javascript
// PRIORIDADE 1: Se tiver cidade configurada, centralizar na cidade
if (data.operationCity && data.operationState) {
  // Geocodifica a cidade
  const cityQuery = `${data.operationCity}, ${data.operationState}, Brazil`;
  const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`);
  const results = await response.json();
  
  if (results && results.length > 0) {
    const lat = parseFloat(results[0].lat);
    const lon = parseFloat(results[0].lon);
    
    // Centralizar com zoom 13
    map.setView([lat, lon], 13);
    map.flyTo([lat, lon], 13, { duration: 1.5 });
    
    return; // IMPORTANTE: Não executar fallback
  }
}
```

## Próximos Passos

Após confirmar que funciona:
1. ✅ Teste com outras cidades
2. ✅ Teste com outros estados
3. ✅ Documente qualquer problema encontrado
4. ✅ Compartilhe feedback

## Suporte

Se ainda não funcionar:
1. Tire um print do console (F12)
2. Tire um print do mapa
3. Informe qual cidade/estado configurou
4. Compartilhe os logs

---

**Resultado esperado:** Mapa centralizado perfeitamente em Ribeirão Preto com zoom 13! 🎯🗺️
