const { Sequelize } = require('sequelize');
const fs = require('fs');
const path = require('path');

// Configuração do banco - usando variáveis de ambiente ou padrões
const sequelize = new Sequelize({
  dialect: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || '5432',
  database: process.env.DB_NAME || 'onticket',
  username: process.env.DB_USER || 'onticket',
  password: process.env.DB_PASS || '123456',
  logging: false
});

async function analisarBanco() {
  const resultado = {
    timestamp: new Date().toISOString(),
    migrationsExecutadas: [],
    tabelas: [],
    colunas: {},
    indices: [],
    views: [],
    funcoes: [],
    triggers: [],
    constraints: [],
    sequences: [],
    extensions: []
  };

  try {
    console.log('🔍 Conectando ao banco de dados...');
    await sequelize.authenticate();
    console.log('✅ Conexão estabelecida!\n');

    // 1. Migrations executadas
    console.log('📋 Verificando migrations executadas...');
    const migrations = await sequelize.query(
      'SELECT * FROM "SequelizeMeta" ORDER BY name',
      { type: Sequelize.QueryTypes.SELECT }
    );
    resultado.migrationsExecutadas = migrations.map(m => m.name);
    console.log(`   ✅ ${migrations.length} migrations encontradas\n`);

    // 2. Tabelas
    console.log('📊 Listando tabelas...');
    const tabelas = await sequelize.query(`
      SELECT 
        table_name,
        table_type
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.tabelas = tabelas.map(t => t.table_name);
    console.log(`   ✅ ${tabelas.length} tabelas encontradas\n`);

    // 3. Colunas de cada tabela
    console.log('📝 Extraindo colunas de cada tabela...');
    for (const tabela of resultado.tabelas) {
      const colunas = await sequelize.query(`
        SELECT 
          column_name,
          data_type,
          character_maximum_length,
          is_nullable,
          column_default,
          ordinal_position
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = :tableName
        ORDER BY ordinal_position
      `, {
        replacements: { tableName: tabela },
        type: Sequelize.QueryTypes.SELECT
      });
      
      resultado.colunas[tabela] = colunas;
    }
    console.log(`   ✅ Colunas extraídas de ${resultado.tabelas.length} tabelas\n`);

    // 4. Índices
    console.log('🔑 Extraindo índices...');
    const indices = await sequelize.query(`
      SELECT 
        i.indexname,
        i.tablename,
        i.indexdef,
        CASE WHEN i.indexdef LIKE '%UNIQUE%' THEN true ELSE false END as is_unique
      FROM pg_indexes i
      WHERE i.schemaname = 'public'
        AND i.indexname NOT LIKE 'pg_%'
      ORDER BY i.tablename, i.indexname
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.indices = indices;
    console.log(`   ✅ ${indices.length} índices encontrados\n`);

    // 5. Views e Materialized Views
    console.log('👁️  Extraindo views...');
    const views = await sequelize.query(`
      SELECT 
        schemaname,
        viewname,
        definition
      FROM pg_views 
      WHERE schemaname = 'public'
      ORDER BY viewname
    `, { type: Sequelize.QueryTypes.SELECT });
    
    const materializedViews = await sequelize.query(`
      SELECT 
        schemaname,
        matviewname as viewname,
        definition
      FROM pg_matviews 
      WHERE schemaname = 'public'
      ORDER BY matviewname
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.views = [...views, ...materializedViews.map(mv => ({ ...mv, is_materialized: true }))];
    console.log(`   ✅ ${resultado.views.length} views encontradas (${views.length} normais, ${materializedViews.length} materializadas)\n`);

    // 6. Funções
    console.log('⚙️  Extraindo funções...');
    const funcoes = await sequelize.query(`
      SELECT 
        routine_name,
        routine_type,
        data_type as return_type
      FROM information_schema.routines 
      WHERE routine_schema = 'public'
        AND routine_type = 'FUNCTION'
      ORDER BY routine_name
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.funcoes = funcoes;
    console.log(`   ✅ ${funcoes.length} funções encontradas\n`);

    // 7. Triggers
    console.log('🎯 Extraindo triggers...');
    const triggers = await sequelize.query(`
      SELECT 
        trigger_name,
        event_object_table as table_name,
        action_timing,
        event_manipulation,
        action_statement
      FROM information_schema.triggers 
      WHERE trigger_schema = 'public'
      ORDER BY event_object_table, trigger_name
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.triggers = triggers;
    console.log(`   ✅ ${triggers.length} triggers encontrados\n`);

    // 8. Constraints (Foreign Keys, Primary Keys, etc)
    console.log('🔗 Extraindo constraints...');
    const constraints = await sequelize.query(`
      SELECT 
        tc.constraint_name,
        tc.table_name,
        tc.constraint_type,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      LEFT JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.table_schema = 'public'
      ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.constraints = constraints;
    console.log(`   ✅ ${constraints.length} constraints encontradas\n`);

    // 9. Sequences
    console.log('🔢 Extraindo sequences...');
    const sequences = await sequelize.query(`
      SELECT 
        sequence_name,
        data_type,
        start_value,
        minimum_value,
        maximum_value,
        increment
      FROM information_schema.sequences 
      WHERE sequence_schema = 'public'
      ORDER BY sequence_name
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.sequences = sequences;
    console.log(`   ✅ ${sequences.length} sequences encontradas\n`);

    // 10. Extensions
    console.log('🔌 Extraindo extensions...');
    const extensions = await sequelize.query(`
      SELECT 
        extname,
        extversion
      FROM pg_extension
      ORDER BY extname
    `, { type: Sequelize.QueryTypes.SELECT });
    
    resultado.extensions = extensions;
    console.log(`   ✅ ${extensions.length} extensions encontradas\n`);

    return resultado;

  } catch (error) {
    console.error('❌ Erro durante análise:', error.message);
    throw error;
  }
}

async function analisarMigrations() {
  const migrationsPath = path.join(__dirname, 'src', 'database', 'migrations');
  const migrations = [];

  console.log('📁 Analisando arquivos de migration...');
  
  if (!fs.existsSync(migrationsPath)) {
    console.log('⚠️  Diretório de migrations não encontrado!');
    return migrations;
  }

  const arquivos = fs.readdirSync(migrationsPath)
    .filter(f => f.endsWith('.ts'))
    .sort();

  for (const arquivo of arquivos) {
    const caminhoCompleto = path.join(migrationsPath, arquivo);
    const conteudo = fs.readFileSync(caminhoCompleto, 'utf8');
    
    // Extrair informações básicas
    const nomeMigration = arquivo.replace('.ts', '');
    
    // Tentar identificar o que a migration faz
    const criaTabela = conteudo.match(/createTable\(["']([^"']+)["']/i);
    const alteraTabela = conteudo.match(/addColumn\(["']([^"']+)["']/i) || conteudo.match(/alterTable\(["']([^"']+)["']/i);
    const criaIndice = conteudo.match(/addIndex\(["']([^"']+)["']/i);
    const criaView = conteudo.match(/CREATE\s+(?:MATERIALIZED\s+)?VIEW\s+([^\s]+)/i);
    const criaFuncao = conteudo.match(/CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([^\s(]+)/i);
    const criaTrigger = conteudo.match(/CREATE\s+(?:OR\s+REPLACE\s+)?TRIGGER\s+([^\s]+)/i);

    migrations.push({
      nome: nomeMigration,
      arquivo: arquivo,
      criaTabela: criaTabela ? criaTabela[1] : null,
      alteraTabela: alteraTabela ? alteraTabela[1] : null,
      criaIndice: criaIndice ? criaIndice[1] : null,
      criaView: criaView ? criaView[1] : null,
      criaFuncao: criaFuncao ? criaFuncao[1] : null,
      criaTrigger: criaTrigger ? criaTrigger[1] : null,
      conteudo: conteudo.substring(0, 500) // Primeiros 500 chars para referência
    });
  }

  console.log(`   ✅ ${migrations.length} migrations analisadas\n`);
  return migrations;
}

async function compararBancoMigrations(banco, migrations) {
  const comparacao = {
    tabelasSemMigration: [],
    tabelasComMigration: [],
    colunasSemMigration: {},
    indicesSemMigration: [],
    viewsSemMigration: [],
    funcoesSemMigration: [],
    triggersSemMigration: [],
    migrationsNaoExecutadas: [],
    migrationsExecutadasSemArquivo: []
  };

  // Tabelas
  const tabelasCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    if (m.criaTabela) {
      tabelasCriadasPorMigrations.add(m.criaTabela);
    }
  });

  banco.tabelas.forEach(tabela => {
    if (tabelasCriadasPorMigrations.has(tabela)) {
      comparacao.tabelasComMigration.push(tabela);
    } else {
      comparacao.tabelasSemMigration.push(tabela);
    }
  });

  // Migrations não executadas
  const migrationsExecutadasSet = new Set(banco.migrationsExecutadas);
  migrations.forEach(m => {
    if (!migrationsExecutadasSet.has(m.nome)) {
      comparacao.migrationsNaoExecutadas.push(m.nome);
    }
  });

  // Migrations executadas sem arquivo
  const migrationsArquivosSet = new Set(migrations.map(m => m.nome));
  banco.migrationsExecutadas.forEach(m => {
    if (!migrationsArquivosSet.has(m)) {
      comparacao.migrationsExecutadasSemArquivo.push(m);
    }
  });

  // Views
  const viewsCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    if (m.criaView) {
      viewsCriadasPorMigrations.add(m.criaView.toLowerCase());
    }
  });

  banco.views.forEach(view => {
    const nomeView = view.viewname.toLowerCase();
    if (!viewsCriadasPorMigrations.has(nomeView)) {
      comparacao.viewsSemMigration.push(view.viewname);
    }
  });

  // Funções
  const funcoesCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    if (m.criaFuncao) {
      funcoesCriadasPorMigrations.add(m.criaFuncao.toLowerCase());
    }
  });

  banco.funcoes.forEach(funcao => {
    const nomeFuncao = funcao.routine_name.toLowerCase();
    if (!funcoesCriadasPorMigrations.has(nomeFuncao)) {
      comparacao.funcoesSemMigration.push(funcao.routine_name);
    }
  });

  // Triggers
  const triggersCriadosPorMigrations = new Set();
  migrations.forEach(m => {
    if (m.criaTrigger) {
      triggersCriadosPorMigrations.add(m.criaTrigger.toLowerCase());
    }
  });

  banco.triggers.forEach(trigger => {
    const nomeTrigger = trigger.trigger_name.toLowerCase();
    if (!triggersCriadosPorMigrations.has(nomeTrigger)) {
      comparacao.triggersSemMigration.push(trigger.trigger_name);
    }
  });

  return comparacao;
}

async function main() {
  try {
    console.log('🚀 INICIANDO ANÁLISE COMPLETA DO BANCO DE DADOS\n');
    console.log('='.repeat(60) + '\n');

    // Analisar banco
    const banco = await analisarBanco();

    // Analisar migrations
    const migrations = await analisarMigrations();

    // Comparar
    console.log('🔍 Comparando banco com migrations...\n');
    const comparacao = await compararBancoMigrations(banco, migrations);

    // Salvar resultados
    const outputDir = path.join(__dirname, 'analise_migrations');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const resultadoCompleto = {
      banco,
      migrations,
      comparacao,
      resumo: {
        totalTabelas: banco.tabelas.length,
        totalMigrations: migrations.length,
        migrationsExecutadas: banco.migrationsExecutadas.length,
        tabelasSemMigration: comparacao.tabelasSemMigration.length,
        migrationsNaoExecutadas: comparacao.migrationsNaoExecutadas.length,
        viewsSemMigration: comparacao.viewsSemMigration.length,
        funcoesSemMigration: comparacao.funcoesSemMigration.length,
        triggersSemMigration: comparacao.triggersSemMigration.length
      }
    };

    fs.writeFileSync(
      path.join(outputDir, 'analise_completa.json'),
      JSON.stringify(resultadoCompleto, null, 2),
      'utf8'
    );

    // Relatório resumido
    const relatorio = `
# RELATÓRIO DE ANÁLISE: BANCO DE DADOS vs MIGRATIONS

**Data da Análise:** ${new Date().toLocaleString('pt-BR')}

## 📊 RESUMO EXECUTIVO

- **Total de Tabelas no Banco:** ${banco.tabelas.length}
- **Total de Migrations:** ${migrations.length}
- **Migrations Executadas:** ${banco.migrationsExecutadas.length}
- **Migrations Não Executadas:** ${comparacao.migrationsNaoExecutadas.length}
- **Tabelas sem Migration Correspondente:** ${comparacao.tabelasSemMigration.length}
- **Views sem Migration:** ${comparacao.viewsSemMigration.length}
- **Funções sem Migration:** ${comparacao.funcoesSemMigration.length}
- **Triggers sem Migration:** ${comparacao.triggersSemMigration.length}

## ⚠️ DISCREPÂNCIAS ENCONTRADAS

### Tabelas sem Migration Correspondente (${comparacao.tabelasSemMigration.length})
${comparacao.tabelasSemMigration.length > 0 ? comparacao.tabelasSemMigration.map(t => `- ${t}`).join('\n') : 'Nenhuma'}

### Migrations Não Executadas (${comparacao.migrationsNaoExecutadas.length})
${comparacao.migrationsNaoExecutadas.length > 0 ? comparacao.migrationsNaoExecutadas.map(m => `- ${m}`).join('\n') : 'Nenhuma'}

### Migrations Executadas sem Arquivo (${comparacao.migrationsExecutadasSemArquivo.length})
${comparacao.migrationsExecutadasSemArquivo.length > 0 ? comparacao.migrationsExecutadasSemArquivo.map(m => `- ${m}`).join('\n') : 'Nenhuma'}

### Views sem Migration (${comparacao.viewsSemMigration.length})
${comparacao.viewsSemMigration.length > 0 ? comparacao.viewsSemMigration.map(v => `- ${v}`).join('\n') : 'Nenhuma'}

### Funções sem Migration (${comparacao.funcoesSemMigration.length})
${comparacao.funcoesSemMigration.length > 0 ? comparacao.funcoesSemMigration.map(f => `- ${f}`).join('\n') : 'Nenhuma'}

### Triggers sem Migration (${comparacao.triggersSemMigration.length})
${comparacao.triggersSemMigration.length > 0 ? comparacao.triggersSemMigration.map(t => `- ${t}`).join('\n') : 'Nenhuma'}

## 📋 TODAS AS TABELAS NO BANCO

${banco.tabelas.map(t => `- ${t}`).join('\n')}

## 📋 TODAS AS MIGRATIONS

${migrations.map(m => `- ${m.nome}`).join('\n')}

---

*Análise completa salva em: analise_completa.json*
`;

    fs.writeFileSync(
      path.join(outputDir, 'RELATORIO.md'),
      relatorio,
      'utf8'
    );

    console.log('\n' + '='.repeat(60));
    console.log('✅ ANÁLISE CONCLUÍDA!');
    console.log('='.repeat(60));
    console.log('\n📊 RESUMO:');
    console.log(`   - Tabelas: ${banco.tabelas.length}`);
    console.log(`   - Migrations: ${migrations.length}`);
    console.log(`   - Migrations Executadas: ${banco.migrationsExecutadas.length}`);
    console.log(`   - Tabelas sem Migration: ${comparacao.tabelasSemMigration.length}`);
    console.log(`   - Migrations Não Executadas: ${comparacao.migrationsNaoExecutadas.length}`);
    console.log(`   - Views sem Migration: ${comparacao.viewsSemMigration.length}`);
    console.log(`   - Funções sem Migration: ${comparacao.funcoesSemMigration.length}`);
    console.log(`   - Triggers sem Migration: ${comparacao.triggersSemMigration.length}`);
    console.log('\n📁 Resultados salvos em: backend/analise_migrations/');
    console.log('   - analise_completa.json (dados completos)');
    console.log('   - RELATORIO.md (relatório resumido)\n');

  } catch (error) {
    console.error('\n❌ ERRO:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

main();
