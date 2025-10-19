const { Sequelize } = require('sequelize');
const path = require('path');

// Configuração do banco de dados
const sequelize = new Sequelize({
  dialect: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'onticket',
  username: 'onticket',
  password: '123456',
  logging: false
});

async function testeFlowBuilderDetalhado() {
  try {
    console.log('🔍 TESTE DETALHADO DO FLOWBUILDER');
    console.log('================================\n');

    // 1. Verificar flows ativos
    console.log('1. VERIFICANDO FLOWS ATIVOS:');
    const flowsAtivos = await sequelize.query(`
      SELECT 
        id, 
        name, 
        active, 
        "triggerType", 
        "triggerKeywords",
        "triggerTags",
        "triggerQueues",
        "triggerSchedule",
        "companyId",
        priority,
        "createdAt"
      FROM "FlowBuilders" 
      WHERE active = true
      ORDER BY priority DESC, "createdAt" DESC
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`✅ Encontrados ${flowsAtivos.length} flows ativos:`);
    flowsAtivos.forEach(flow => {
      console.log(`   - ID: ${flow.id}, Nome: "${flow.name}", Trigger: ${flow.triggerType || 'all'}`);
      if (flow.triggerKeywords) {
        try {
          const keywords = JSON.parse(flow.triggerKeywords);
          console.log(`     Keywords: ${JSON.stringify(keywords)}`);
        } catch (e) {
          console.log(`     Keywords: ${flow.triggerKeywords} (erro no parse)`);
        }
      }
    });
    console.log('');

    // 2. Verificar tickets recentes
    console.log('2. VERIFICANDO TICKETS RECENTES:');
    const ticketsRecentes = await sequelize.query(`
      SELECT 
        id, 
        status, 
        "queueId", 
        "userId", 
        "contactId",
        "whatsappId",
        "amountUsedBotQueues",
        "useIntegration",
        "integrationId",
        "createdAt"
      FROM "Tickets" 
      WHERE "createdAt" > NOW() - INTERVAL '1 hour'
      ORDER BY "createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`✅ Encontrados ${ticketsRecentes.length} tickets na última hora:`);
    ticketsRecentes.forEach(ticket => {
      console.log(`   - ID: ${ticket.id}, Status: ${ticket.status}, Queue: ${ticket.queueId}, User: ${ticket.userId}`);
      console.log(`     WhatsApp: ${ticket.whatsappId}, BotQueues: ${ticket.amountUsedBotQueues}, Integration: ${ticket.useIntegration}`);
    });
    console.log('');

    // 3. Verificar mensagens recentes
    console.log('3. VERIFICANDO MENSAGENS RECENTES:');
    const mensagensRecentes = await sequelize.query(`
      SELECT 
        m.id, 
        m.body, 
        m."ticketId", 
        m."fromMe", 
        m."createdAt",
        t.status as ticket_status,
        t."queueId",
        t."userId"
      FROM "Messages" m
      JOIN "Tickets" t ON m."ticketId" = t.id
      WHERE m."createdAt" > NOW() - INTERVAL '30 minutes'
        AND m."fromMe" = false
        AND m.body IS NOT NULL
        AND m.body != ''
      ORDER BY m."createdAt" DESC
      LIMIT 5
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`✅ Encontradas ${mensagensRecentes.length} mensagens recebidas nos últimos 30 min:`);
    mensagensRecentes.forEach(msg => {
      console.log(`   - Ticket: ${msg.ticketId}, Status: ${msg.ticket_status}, Queue: ${msg.queueId}, User: ${msg.userId}`);
      console.log(`     Mensagem: "${msg.body}"`);
      
      // Testar se essa mensagem deveria ativar um flow
      const shouldExecute = msg.ticket_status === 'pending';
      console.log(`     Deveria executar flow? ${shouldExecute ? '✅ SIM' : '❌ NÃO'} (status: ${msg.ticket_status})`);
      
      // Testar match com keywords
      if (flowsAtivos.length > 0) {
        const messageNormalized = msg.body.toLowerCase().trim();
        let foundMatch = false;
        
        for (const flow of flowsAtivos) {
          if (flow.triggerType === 'keyword' && flow.triggerKeywords) {
            try {
              const keywords = JSON.parse(flow.triggerKeywords);
              if (Array.isArray(keywords)) {
                for (const keyword of keywords) {
                  if (messageNormalized.includes(keyword.toLowerCase())) {
                    console.log(`     ✅ MATCH com flow "${flow.name}" (keyword: "${keyword}")`);
                    foundMatch = true;
                    break;
                  }
                }
              }
            } catch (e) {
              console.log(`     ❌ Erro ao processar keywords do flow ${flow.id}`);
            }
          } else if (!flow.triggerType || flow.triggerType === 'all') {
            console.log(`     ✅ MATCH com flow catch-all "${flow.name}"`);
            foundMatch = true;
            break;
          }
        }
        
        if (!foundMatch) {
          console.log(`     ❌ Nenhum flow fez match com a mensagem`);
        }
      }
      console.log('');
    });

    // 4. Verificar execuções de flow
    console.log('4. VERIFICANDO EXECUÇÕES DE FLOW:');
    const execucoes = await sequelize.query(`
      SELECT 
        fe.id,
        fe."flowBuilderId",
        fe."ticketId",
        fe.status,
        fe."currentNodeId",
        fe."lastExecutedAt",
        fe."completedAt",
        fe."errorMessage",
        fe."createdAt",
        fb.name as flow_name
      FROM "FlowExecutions" fe
      JOIN "FlowBuilders" fb ON fe."flowBuilderId" = fb.id
      WHERE fe."createdAt" > NOW() - INTERVAL '1 hour'
      ORDER BY fe."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`✅ Encontradas ${execucoes.length} execuções na última hora:`);
    if (execucoes.length === 0) {
      console.log('   ❌ NENHUMA EXECUÇÃO ENCONTRADA - Este é o problema!');
    } else {
      execucoes.forEach(exec => {
        console.log(`   - Flow: "${exec.flow_name}" (ID: ${exec.flowBuilderId})`);
        console.log(`     Ticket: ${exec.ticketId}, Status: ${exec.status}`);
        console.log(`     Criado: ${exec.createdAt}`);
        if (exec.errorMessage) {
          console.log(`     ❌ Erro: ${exec.errorMessage}`);
        }
      });
    }
    console.log('');

    // 5. Verificar configuração do WhatsApp
    console.log('5. VERIFICANDO CONFIGURAÇÃO DO WHATSAPP:');
    const whatsapps = await sequelize.query(`
      SELECT 
        id,
        name,
        "flowIdWelcome",
        "flowIdNotPhrase",
        status
      FROM "Whatsapps"
      WHERE status = 'CONNECTED'
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`✅ Encontradas ${whatsapps.length} conexões WhatsApp ativas:`);
    whatsapps.forEach(wa => {
      console.log(`   - ID: ${wa.id}, Nome: "${wa.name}"`);
      console.log(`     Flow Welcome: ${wa.flowIdWelcome || 'não configurado'}`);
      console.log(`     Flow NotPhrase: ${wa.flowIdNotPhrase || 'não configurado'}`);
    });
    console.log('');

    // 6. Resumo e diagnóstico
    console.log('6. DIAGNÓSTICO FINAL:');
    console.log('===================');
    
    if (flowsAtivos.length === 0) {
      console.log('❌ PROBLEMA: Nenhum flow ativo encontrado');
    } else {
      console.log(`✅ ${flowsAtivos.length} flows ativos encontrados`);
    }
    
    if (ticketsRecentes.length === 0) {
      console.log('⚠️  Nenhum ticket recente para testar');
    } else {
      const ticketsPending = ticketsRecentes.filter(t => t.status === 'pending');
      console.log(`✅ ${ticketsPending.length}/${ticketsRecentes.length} tickets em status 'pending' (elegíveis para flow)`);
    }
    
    if (mensagensRecentes.length === 0) {
      console.log('⚠️  Nenhuma mensagem recente para testar');
    } else {
      console.log(`✅ ${mensagensRecentes.length} mensagens recentes encontradas`);
    }
    
    if (execucoes.length === 0) {
      console.log('❌ PROBLEMA PRINCIPAL: Nenhuma execução de flow registrada');
      console.log('   Isso indica que o FlowBuilder não está sendo chamado ou está falhando silenciosamente');
    } else {
      console.log(`✅ ${execucoes.length} execuções de flow encontradas`);
    }

    console.log('\n🔧 PRÓXIMOS PASSOS RECOMENDADOS:');
    if (execucoes.length === 0) {
      console.log('1. Verificar logs em tempo real durante envio de mensagem');
      console.log('2. Adicionar logs de debug no FlowBuilderHelper');
      console.log('3. Verificar se handleFlowExecution está sendo chamado');
      console.log('4. Verificar condições no shouldExecuteFlow');
    }

  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  } finally {
    await sequelize.close();
  }
}

testeFlowBuilderDetalhado();