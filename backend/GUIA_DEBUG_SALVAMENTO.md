# 🔧 GUIA DE DEBUG - Problema de Salvamento do FlowBuilder

## 🎯 Objetivo
Identificar por que as alterações feitas na interface do FlowBuilder não estão sendo salvas no banco de dados.

## ✅ Status Atual
- ✅ FlowBuilder executa perfeitamente (mensagens são enviadas)
- ✅ Backend está funcionando
- ❌ Interface não salva alterações no banco

## 🔍 Como Debugar

### 1️⃣ Preparação
1. Certifique-se que o backend está rodando (`npm run dev`)
2. Abra o terminal onde está rodando o backend
3. **IMPORTANTE**: Os logs de debug foram adicionados e aparecerão no terminal

### 2️⃣ Teste no Navegador
1. Abra o FlowBuilder no navegador
2. Vá para o Flow 6 (ou qualquer flow)
3. **Abra o DevTools (F12)**
4. **Vá na aba "Network" (Rede)**
5. **Limpe o log** (botão de lixeira)

### 3️⃣ Faça uma Alteração
1. Edite algum texto no flow
2. **Clique em "ATUALIZAR" ou "SALVAR"**
3. **Observe simultaneamente:**
   - **Terminal do backend** (logs de debug)
   - **Aba Network do navegador** (requisições HTTP)

### 4️⃣ Análise dos Logs

#### No Terminal do Backend:
Procure por estas mensagens:

```
🔧 [DEBUG] saveFlow chamado:
🔧 [DEBUG] update chamado:
✅ [DEBUG] Flow salvo com sucesso:
✅ [DEBUG] FlowBuilder atualizado:
```

#### Na Aba Network:
Procure por requisições para:
- `POST /flowbuilder/flow` (salvar estrutura)
- `PUT /flowbuilder/6` (atualizar propriedades)

### 5️⃣ Cenários Possíveis

#### ✅ Cenário 1: Logs aparecem no backend
- **Significa**: A requisição está chegando no backend
- **Problema**: Pode ser na lógica de salvamento
- **Ação**: Verificar se os dados estão corretos nos logs

#### ❌ Cenário 2: Nenhum log aparece
- **Significa**: A interface não está fazendo requisição
- **Problema**: Frontend não está enviando dados
- **Ação**: Verificar erros no console do navegador

#### ⚠️ Cenário 3: Erro na Network
- **Significa**: Requisição falha (400, 500, etc)
- **Problema**: Erro de validação ou servidor
- **Ação**: Verificar resposta de erro

## 📊 Informações para Reportar

Quando testar, me informe:

### Do Terminal (Backend):
- [ ] Apareceram logs de debug?
- [ ] Qual método foi chamado? (`saveFlow` ou `update`)
- [ ] Quantos nodes/elementos foram recebidos?
- [ ] Houve algum erro?

### Do DevTools (Frontend):
- [ ] Qual URL foi chamada?
- [ ] Qual método HTTP? (GET, POST, PUT)
- [ ] Qual o status da resposta? (200, 400, 500)
- [ ] Há erros no Console?
- [ ] Qual o conteúdo do Request/Response?

## 🎯 Endpoints Esperados

### Para salvar estrutura do flow:
```
POST /flowbuilder/flow
Body: {
  flowBuilderId: 6,
  nodes: [...],
  connections: [...],
  variables: {...}
}
```

### Para atualizar propriedades:
```
PUT /flowbuilder/6
Body: {
  name: "...",
  active: true,
  flow: {...},
  variables: {...}
}
```

## 🚀 Próximos Passos

1. **Teste agora** seguindo o guia acima
2. **Reporte os resultados** com as informações solicitadas
3. **Com base nos logs**, identificaremos se o problema é:
   - Frontend não enviando dados
   - Backend não recebendo corretamente
   - Dados sendo perdidos no processo
   - Erro de validação ou permissão

---

**Data:** 18/10/2025  
**Status:** Logs de debug ativados ✅  
**Próximo:** Aguardando teste do usuário 🔍