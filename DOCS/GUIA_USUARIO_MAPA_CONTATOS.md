# 📍 Guia do Usuário - Mapa de Contatos

## Como Usar o Mapa Interativo

### 🎯 Visão Geral

O sistema agora exibe seus contatos automaticamente no mapa! Basta cadastrar um contato com endereço e ele aparecerá no mapa em poucos segundos.

---

## 📝 Cadastrando Contatos para o Mapa

### Passo 1: Preencher Dados de Endereço

Ao cadastrar ou editar um contato, preencha **pelo menos um** dos campos abaixo:

#### Opção 1: CEP (Mais Preciso) ⭐
```
CEP: 01310-100
```
✅ Recomendado! O sistema busca automaticamente o endereço completo.

#### Opção 2: Endereço Completo
```
Rua: Av. Paulista
Número: 1000
Bairro: Bela Vista
Cidade: São Paulo
Estado: SP
```
✅ Funciona mesmo sem CEP!

#### Opção 3: Mínimo (Cidade)
```
Cidade: São Paulo
Estado: SP
```
⚠️ Menos preciso, mas funciona!

### Passo 2: Salvar

Clique em **"Salvar"** e pronto! 

✨ O sistema irá:
1. Salvar o contato imediatamente
2. Buscar as coordenadas automaticamente (em background)
3. Exibir o contato no mapa em 2-3 segundos

---

## 🗺️ Visualizando Contatos no Mapa

### Acessar o Mapa

1. No menu lateral, clique em **"Mapa Interativo"**
2. Ou acesse: `/helpchat/mapa-interativo`

### Entendendo os Marcadores

Os contatos aparecem como **pins coloridos** no mapa:

| Cor | Significado |
|-----|-------------|
| 🔵 Azul | Primeiro Contato |
| 🟢 Verde | Conquistado / Fidelizado |
| 🟠 Laranja | Engajado |
| ⚪ Cinza | Novo Contato |
| 🟣 Roxo | Outros estágios |

### Interagindo com o Mapa

#### Ver Detalhes do Contato
- Clique em qualquer **pin** no mapa
- Aparecerá um popup com:
  - Nome do contato
  - Telefone
  - Email
  - Tags
  - Estágio do pipeline
  - Botão "Ver detalhes"

#### Filtrar Contatos
1. Clique no botão **"Filtros"**
2. Escolha:
   - Estágio do pipeline
   - Tags específicas
3. O mapa atualiza automaticamente

#### Ativar/Desativar Camadas
1. Clique no ícone de **camadas** (pilha)
2. Marque/desmarque:
   - ✅ Contatos
   - ✅ Atendimentos
   - ✅ Eventos
   - ✅ Raio de Influência
   - ✅ Zonas Cegas
   - ✅ Mapa de Calor
   - ✅ E mais...

---

## 🎨 Recursos Avançados

### Desenhar Área de Análise

1. Clique em **"Desenhar Área"**
2. Clique no mapa para criar os pontos do polígono
3. Feche o polígono clicando no primeiro ponto
4. Veja a análise da área:
   - Quantidade de contatos
   - Lideranças na região
   - Bairros cobertos
   - Contatos com tags

### Exportar Dados

Após desenhar uma área:
1. Clique em **"CSV"** para exportar lista de contatos
2. Ou clique em **"Criar Lista"** para salvar como lista de contatos

### Expandir Mapa

- Clique em **"Expandir Mapa"** para visualização em tela cheia
- Pressione **ESC** para sair do modo tela cheia

---

## ❓ Perguntas Frequentes

### Por que meu contato não aparece no mapa?

**Verifique:**
1. ✅ O contato tem endereço cadastrado? (CEP, rua, bairro ou cidade)
2. ✅ Aguardou 2-3 segundos após salvar?
3. ✅ O endereço está correto?

**Solução:**
- Edite o contato e adicione/corrija o endereço
- Salve novamente
- Aguarde alguns segundos

### Posso adicionar coordenadas manualmente?

**Sim!** 
1. Edite o contato
2. Preencha os campos:
   - Latitude: -23.5505
   - Longitude: -46.6333
3. Salve

⚠️ Coordenadas manuais **não serão sobrescritas** pela geocodificação automática.

### Como atualizar a localização de um contato?

1. Edite o contato
2. Atualize o endereço (CEP, rua, etc.)
3. Salve
4. As coordenadas serão atualizadas automaticamente

### Quantos contatos posso visualizar no mapa?

- O sistema carrega até **1000 contatos** por vez
- Use os filtros para refinar a visualização
- Para grandes volumes, considere filtrar por:
  - Cidade
  - Bairro
  - Tags
  - Estágio do pipeline

### O mapa funciona offline?

**Não.** O mapa requer conexão com internet para:
- Carregar os tiles do mapa (OpenStreetMap)
- Geocodificar novos endereços
- Buscar coordenadas

---

## 💡 Dicas e Boas Práticas

### Para Melhor Precisão

1. **Sempre preencha o CEP** quando possível
2. Complete o endereço (rua, número, bairro)
3. Verifique se cidade e estado estão corretos

### Para Melhor Organização

1. Use **tags** para categorizar contatos
2. Mantenha o **estágio do pipeline** atualizado
3. As cores no mapa refletem o estágio

### Para Análise Territorial

1. Use **"Desenhar Área"** para analisar regiões
2. Ative a camada **"Mapa de Calor"** para ver concentrações
3. Use **"Zonas Cegas"** para identificar áreas sem cobertura

### Para Trabalho de Campo

1. Exporte listas de contatos por região (CSV)
2. Use filtros para focar em áreas específicas
3. Crie listas de contatos para campanhas regionais

---

## 🎯 Casos de Uso

### Planejamento de Visitas
1. Abra o mapa
2. Filtre por estágio: "Primeiro Contato"
3. Desenhe área da região que vai visitar
4. Exporte CSV com lista de contatos
5. Use para planejar rota de visitas

### Análise de Cobertura
1. Ative camada "Zonas Cegas"
2. Identifique áreas sem contatos
3. Planeje ações para cobrir essas regiões

### Identificação de Lideranças
1. Filtre por estágio: "Fidelizado"
2. Ative camada "Raio de Influência"
3. Veja áreas de atuação das lideranças

### Organização de Eventos
1. Desenhe área do evento
2. Veja quantos contatos estão na região
3. Crie lista para convidar

---

## 🆘 Suporte

### Problemas Comuns

**Contato não aparece no mapa:**
- Verifique se tem endereço cadastrado
- Aguarde 2-3 segundos após salvar
- Recarregue a página

**Mapa não carrega:**
- Verifique sua conexão com internet
- Limpe o cache do navegador
- Tente em modo anônimo

**Coordenadas incorretas:**
- Edite o contato
- Corrija o endereço
- Ou adicione coordenadas manualmente

---

## ✨ Novidades

### O que mudou?

**Antes:**
- ❌ Precisava clicar em botão para geocodificar
- ❌ Processo manual e demorado
- ❌ Contatos não apareciam automaticamente

**Agora:**
- ✅ Geocodificação automática ao cadastrar
- ✅ Contatos aparecem automaticamente no mapa
- ✅ Processo rápido e transparente
- ✅ Interface profissional

**Resultado:** Experiência muito mais fluida e profissional! 🎉

---

## 📞 Contato

Dúvidas ou sugestões? Entre em contato com o suporte técnico.

**Aproveite o mapa interativo e tenha uma visão territorial completa dos seus contatos!** 🗺️✨
