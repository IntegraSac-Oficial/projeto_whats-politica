# 📍 Centralização Automática do Mapa

## Como Funciona

Quando você configura o cargo político e a área de atuação, o mapa interativo centraliza automaticamente na região configurada.

## Fluxo Completo

### 1. Configurar Área de Atuação

**Página:** `/helpchat/mapa-config`

1. Selecione o **Cargo Político**:
   - Vereador
   - Prefeito
   - Deputado Estadual
   - Deputado Federal
   - Senador

2. Selecione o **Estado**

3. Se for cargo municipal (Vereador ou Prefeito), selecione a **Cidade**

4. Clique em **"Salvar Configurações"**

### 2. Redirecionamento Automático

Após salvar, você é redirecionado automaticamente para:
- `/helpchat/mapa-interativo`

### 3. Centralização Inteligente

O mapa carrega e centraliza automaticamente seguindo esta lógica:

```
┌─────────────────────────────────────────────────────────┐
│ LÓGICA DE CENTRALIZAÇÃO                                 │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ 1. Cargo Municipal (Vereador/Prefeito) + Cidade?       │
│    ├─ SIM → Geocodifica cidade via Nominatim           │
│    │         Centraliza na cidade (zoom 13)             │
│    │         Exemplo: São Paulo, SP                     │
│    │                                                     │
│    └─ NÃO → Vai para passo 2                           │
│                                                          │
│ 2. Estado configurado?                                  │
│    ├─ SIM → Usa coordenadas pré-definidas do estado    │
│    │         Zoom 10 (municipal) ou 7 (estadual)        │
│    │         Exemplo: Centro de SP                      │
│    │                                                     │
│    └─ NÃO → Usa centro padrão do Brasil                │
│              Brasília (-15.78, -47.93)                  │
│              Zoom 5                                      │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## Exemplos Práticos

### Exemplo 1: Vereador de São Paulo

**Configuração:**
- Cargo: Vereador
- Estado: SP
- Cidade: São Paulo

**Resultado:**
```
🎯 Mapa centraliza em: São Paulo, SP
📍 Coordenadas: (-23.5505, -46.6333)
🔍 Zoom: 13 (nível municipal)
✨ Animação suave de 1.5 segundos
💬 Notificação: "Mapa centralizado em São Paulo"
```

### Exemplo 2: Prefeito de Campinas

**Configuração:**
- Cargo: Prefeito
- Estado: SP
- Cidade: Campinas

**Resultado:**
```
🎯 Mapa centraliza em: Campinas, SP
📍 Coordenadas: (-22.9099, -47.0626)
🔍 Zoom: 13 (nível municipal)
✨ Animação suave
💬 Notificação: "Mapa centralizado em Campinas"
```

### Exemplo 3: Deputado Estadual de SP

**Configuração:**
- Cargo: Deputado Estadual
- Estado: SP
- Cidade: (não obrigatório)

**Resultado:**
```
🎯 Mapa centraliza em: Estado de São Paulo
📍 Coordenadas: (-23.55, -46.63) [capital]
🔍 Zoom: 7 (nível estadual)
✨ Animação suave
💬 Notificação: "Mapa centralizado no estado"
```

### Exemplo 4: Senador

**Configuração:**
- Cargo: Senador
- Estado: SP
- Cidade: (não aplicável)

**Resultado:**
```
🎯 Mapa centraliza em: Estado de São Paulo
📍 Coordenadas: (-23.55, -46.63)
🔍 Zoom: 7 (nível estadual)
✨ Animação suave
💬 Notificação: "Mapa centralizado no estado"
```

## Níveis de Zoom

| Cargo | Zoom | Visualização |
|-------|------|--------------|
| Vereador | 13 | Cidade completa com bairros visíveis |
| Prefeito | 13 | Cidade completa com bairros visíveis |
| Deputado Estadual | 7 | Estado completo |
| Deputado Federal | 7 | Estado completo |
| Senador | 7 | Estado completo |
| Sem configuração | 5 | Brasil inteiro |

## Logs no Console

Ao abrir o mapa, você verá logs detalhados no console do navegador (F12):

```javascript
🗺️ Carregando configuração de área de operação...
📍 Configuração: {
  cargo: "vereador",
  estado: "SP",
  cidade: "São Paulo"
}
🎯 Centralizando no município: São Paulo, SP
✅ Cidade encontrada: (-23.5505, -46.6333)
🔍 Zoom: 13 (nível municipal)
```

## Indicador Visual

No cabeçalho do mapa, você verá a área configurada:

```
Centro de Inteligência Territorial
Visualize e analise dados territoriais em mapas interativos

✓ Contatos são geocodificados automaticamente ao cadastrar
📍 Área: São Paulo, SP
```

## Tecnologias Utilizadas

### Geocodificação de Cidades

**API:** Nominatim (OpenStreetMap)
- Endpoint: `https://nominatim.openstreetmap.org/search`
- Formato: `?q=Cidade,Estado,Brazil&format=json&limit=1`
- User-Agent: `HelpChats-CRM/1.0 (map-interface)`

**Exemplo de requisição:**
```javascript
const query = encodeURIComponent('São Paulo, SP, Brazil');
const response = await fetch(
  `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
  {
    headers: {
      'User-Agent': 'HelpChats-CRM/1.0 (map-interface)'
    }
  }
);
```

### Coordenadas Pré-definidas dos Estados

Para fallback rápido, temos coordenadas pré-definidas:

```javascript
const STATE_COORDS = {
  SP: [-23.55, -46.63],  // São Paulo
  RJ: [-22.91, -43.17],  // Rio de Janeiro
  MG: [-19.92, -43.94],  // Belo Horizonte
  BA: [-12.97, -38.51],  // Salvador
  PR: [-25.43, -49.27],  // Curitiba
  RS: [-30.03, -51.23],  // Porto Alegre
  PE: [-8.05, -34.87],   // Recife
  CE: [-3.72, -38.52],   // Fortaleza
  PA: [-1.46, -48.50],   // Belém
  GO: [-16.68, -49.25],  // Goiânia
  SC: [-27.59, -48.55],  // Florianópolis
  ES: [-20.32, -40.34],  // Vitória
  MT: [-15.60, -56.10],  // Cuiabá
  MS: [-20.44, -54.65],  // Campo Grande
  DF: [-15.78, -47.93]   // Brasília
};
```

### Animação do Mapa

**Biblioteca:** Leaflet
- Método: `map.flyTo()`
- Duração: 1.5 segundos
- Easing: 0.25 (suave)

```javascript
map.flyTo([lat, lon], zoom, {
  duration: 1.5,
  easeLinearity: 0.25
});
```

## Tratamento de Erros

### Cidade não encontrada no Nominatim

```
⚠️ Cidade não encontrada no Nominatim: Nome da Cidade
📍 Centralizando no estado: SP (zoom: 10)
```

**Fallback:** Centraliza no estado usando coordenadas pré-definidas

### Erro na API Nominatim

```
❌ Erro ao geocodificar cidade: timeout
📍 Centralizando no estado: SP
```

**Fallback:** Centraliza no estado

### Estado sem coordenadas pré-definidas

```
⚠️ Coordenadas não encontradas para o estado: XX
ℹ️ Usando centro padrão do mapa
```

**Fallback:** Centro do Brasil (Brasília)

### Sem configuração

```
ℹ️ Nenhuma área de operação configurada, usando centro padrão
```

**Fallback:** Centro do Brasil (Brasília, zoom 5)

## Testando a Funcionalidade

### Teste 1: Cargo Municipal

1. Acesse `/helpchat/mapa-config`
2. Selecione: Vereador
3. Estado: SP
4. Cidade: São Paulo
5. Clique em "Salvar Configurações"
6. **Resultado esperado:** Mapa abre centralizado em São Paulo com zoom 13

### Teste 2: Cargo Estadual

1. Acesse `/helpchat/mapa-config`
2. Selecione: Deputado Estadual
3. Estado: RJ
4. Clique em "Salvar Configurações"
5. **Resultado esperado:** Mapa abre centralizado no Rio de Janeiro com zoom 7

### Teste 3: Mudança de Configuração

1. Configure: Vereador de Campinas, SP
2. Salve e veja o mapa centralizado em Campinas
3. Volte para configurações
4. Mude para: Prefeito de Santos, SP
5. Salve
6. **Resultado esperado:** Mapa agora centralizado em Santos

## Verificação no Console

Abra o console do navegador (F12) e procure por:

```
✅ Sucesso:
🗺️ Carregando configuração de área de operação...
📍 Configuração: { cargo: "vereador", estado: "SP", cidade: "São Paulo" }
🎯 Centralizando no município: São Paulo, SP
✅ Cidade encontrada: (-23.5505, -46.6333)
🔍 Zoom: 13 (nível municipal)

⚠️ Avisos:
⚠️ Cidade não encontrada no Nominatim: Nome da Cidade
📍 Centralizando no estado: SP (zoom: 10)

❌ Erros:
❌ Erro ao geocodificar cidade: timeout
❌ Erro ao carregar área de operação: Network Error
```

## Benefícios

### Para o Usuário
- ✅ Experiência personalizada
- ✅ Mapa já abre na região de interesse
- ✅ Não precisa navegar manualmente
- ✅ Indicador visual da área configurada

### Para o Sistema
- ✅ Configuração persistente no banco
- ✅ Carregamento automático
- ✅ Fallbacks inteligentes
- ✅ Logs detalhados para debug

### Para a Análise Territorial
- ✅ Foco imediato na área de atuação
- ✅ Zoom apropriado para o cargo
- ✅ Melhor visualização dos contatos
- ✅ Análise mais eficiente

## Arquivos Relacionados

**Frontend:**
- `frontend-berry/src/views/helpchat/mapa-config/index.jsx` - Configuração
- `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx` - Mapa (centralização)

**Backend:**
- `backend/src/controllers/AreaOfOperationController.ts` - API
- `backend/src/models/CompaniesSettings.ts` - Modelo de dados

**Rotas:**
- `GET /geo-kpis/area-of-operation` - Buscar configuração
- `PUT /geo-kpis/area-of-operation` - Salvar configuração

## Próximas Melhorias

### Curto Prazo
- 🔧 Cache de coordenadas de cidades (evitar requisições repetidas)
- 🔧 Indicador de carregamento durante geocodificação
- 🔧 Botão para recentralizar no mapa

### Médio Prazo
- 🔧 Desenhar polígono da cidade no mapa
- 🔧 Destacar área de atuação visualmente
- 🔧 Filtro automático por área configurada

### Longo Prazo
- 🔧 Múltiplas áreas de atuação
- 🔧 Histórico de áreas
- 🔧 Comparação entre áreas

## Conclusão

✅ **Funcionalidade Implementada e Funcionando!**

O mapa agora centraliza automaticamente na cidade/estado configurado:
1. Configure cargo + cidade + estado
2. Salve
3. Mapa abre centralizado automaticamente
4. Zoom apropriado para o cargo
5. Indicador visual da área

**Profissional, automático e inteligente!** 🎯🗺️
