const fs = require('fs');
const path = require('path');
const { analisarBanco } = require('./analisar_migrations');

// Caminho das migrations
const migrationsPath = path.join(__dirname, 'src', 'database', 'migrations');

/**
 * Analisa todas as migrations e extrai informações sobre o que cada uma cria
 */
function analisarMigrations() {
  console.log('📚 Analisando migrations...\n');
  
  const migrations = [];
  const arquivos = fs.readdirSync(migrationsPath)
    .filter(f => f.endsWith('.ts'))
    .sort();

  for (const arquivo of arquivos) {
    const caminhoCompleto = path.join(migrationsPath, arquivo);
    const conteudo = fs.readFileSync(caminhoCompleto, 'utf8');
    
    const migration = {
      arquivo: arquivo,
      nome: arquivo.replace('.ts', ''),
      timestamp: extrairTimestamp(arquivo),
      acoes: {
        criaTabelas: [],
        alteraTabelas: [],
        criaColunas: {},
        removeColunas: {},
        criaIndices: {},
        removeIndices: {},
        criaViews: [],
        criaMaterializedViews: [],
        criaFuncoes: [],
        criaTriggers: [],
        criaExtensoes: [],
        insereDados: [],
        outras: []
      }
    };

    // Analisar conteúdo da migration
    analisarConteudoMigration(conteudo, migration);
    
    migrations.push(migration);
  }

  console.log(`✅ ${migrations.length} migrations analisadas\n`);
  return migrations;
}

/**
 * Extrai timestamp do nome do arquivo
 */
function extrairTimestamp(nomeArquivo) {
  const match = nomeArquivo.match(/^(\d{14})/);
  return match ? match[1] : null;
}

/**
 * Analisa o conteúdo de uma migration e identifica o que ela faz
 */
function analisarConteudoMigration(conteudo, migration) {
  // Criar tabelas
  const createTableMatches = conteudo.matchAll(/createTable\(["']([^"']+)["']/gi);
  for (const match of createTableMatches) {
    migration.acoes.criaTabelas.push(match[1]);
  }

  // Alterar tabelas (addColumn, removeColumn, etc)
  const addColumnMatches = conteudo.matchAll(/(?:addColumn|add-column)\(["']([^"']+)["']\s*,\s*["']([^"']+)["']/gi);
  for (const match of addColumnMatches) {
    const tabela = match[1];
    const coluna = match[2];
    if (!migration.acoes.criaColunas[tabela]) {
      migration.acoes.criaColunas[tabela] = [];
    }
    migration.acoes.criaColunas[tabela].push(coluna);
  }

  const removeColumnMatches = conteudo.matchAll(/(?:removeColumn|remove-column)\(["']([^"']+)["']\s*,\s*["']([^"']+)["']/gi);
  for (const match of removeColumnMatches) {
    const tabela = match[1];
    const coluna = match[2];
    if (!migration.acoes.removeColunas[tabela]) {
      migration.acoes.removeColunas[tabela] = [];
    }
    migration.acoes.removeColunas[tabela].push(coluna);
  }

  // Criar índices
  const addIndexMatches = conteudo.matchAll(/(?:addIndex|add-index)\(["']([^"']+)["']/gi);
  for (const match of addIndexMatches) {
    const tabela = match[1];
    if (!migration.acoes.criaIndices[tabela]) {
      migration.acoes.criaIndices[tabela] = [];
    }
    // Tentar extrair nome do índice
    const indexNameMatch = conteudo.substring(conteudo.indexOf(match[0])).match(/name:\s*["']([^"']+)["']/);
    if (indexNameMatch) {
      migration.acoes.criaIndices[tabela].push(indexNameMatch[1]);
    }
  }

  // Views e Materialized Views (via SQL direto)
  const createViewMatches = conteudo.matchAll(/CREATE\s+(?:OR\s+REPLACE\s+)?(?:MATERIALIZED\s+)?VIEW\s+([^\s\(]+)/gi);
  for (const match of createViewMatches) {
    const viewName = match[1].replace(/["']/g, '');
    if (conteudo.includes('MATERIALIZED VIEW')) {
      migration.acoes.criaMaterializedViews.push(viewName);
    } else {
      migration.acoes.criaViews.push(viewName);
    }
  }

  // Funções (via SQL direto)
  const createFunctionMatches = conteudo.matchAll(/CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([^\s\(]+)/gi);
  for (const match of createFunctionMatches) {
    migration.acoes.criaFuncoes.push(match[1].replace(/["']/g, ''));
  }

  // Triggers (via SQL direto)
  const createTriggerMatches = conteudo.matchAll(/CREATE\s+(?:OR\s+REPLACE\s+)?TRIGGER\s+([^\s]+)/gi);
  for (const match of createTriggerMatches) {
    migration.acoes.criaTriggers.push(match[1].replace(/["']/g, ''));
  }

  // Extensões
  const createExtensionMatches = conteudo.matchAll(/CREATE\s+EXTENSION\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s;]+)/gi);
  for (const match of createExtensionMatches) {
    migration.acoes.criaExtensoes.push(match[1].replace(/["']/g, ''));
  }

  // INSERTs (seeds dentro de migrations)
  const insertMatches = conteudo.matchAll(/INSERT\s+INTO\s+["']?([^"'\s\(]+)["']?/gi);
  for (const match of insertMatches) {
    migration.acoes.insereDados.push(match[1]);
  }
}

/**
 * Compara o banco de dados com as migrations
 */
function compararBancoComMigrations(analiseBanco, migrations) {
  console.log('🔍 Comparando banco com migrations...\n');
  
  const comparacao = {
    tabelas: {
      noBancoSemMigration: [],
      naMigrationSemBanco: [],
      ok: []
    },
    colunas: {},
    indices: {},
    views: {
      noBancoSemMigration: [],
      naMigrationSemBanco: [],
      ok: []
    },
    materializedViews: {
      noBancoSemMigration: [],
      naMigrationSemBanco: [],
      ok: []
    },
    funcoes: {
      noBancoSemMigration: [],
      naMigrationSemBanco: [],
      ok: []
    },
    triggers: {
      noBancoSemMigration: [],
      naMigrationSemBanco: [],
      ok: []
    },
    extensoes: {
      noBancoSemMigration: [],
      naMigrationSemBanco: [],
      ok: []
    }
  };

  // Comparar tabelas
  const tabelasCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    m.acoes.criaTabelas.forEach(t => tabelasCriadasPorMigrations.add(t));
  });

  analiseBanco.tabelas.forEach(tabela => {
    if (tabelasCriadasPorMigrations.has(tabela)) {
      comparacao.tabelas.ok.push(tabela);
    } else {
      comparacao.tabelas.noBancoSemMigration.push(tabela);
    }
  });

  tabelasCriadasPorMigrations.forEach(tabela => {
    if (!analiseBanco.tabelas.includes(tabela)) {
      comparacao.tabelas.naMigrationSemBanco.push(tabela);
    }
  });

  // Comparar views
  const viewsCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    m.acoes.criaViews.forEach(v => viewsCriadasPorMigrations.add(v));
  });

  analiseBanco.views.forEach(v => {
    const viewName = v.viewname;
    if (viewsCriadasPorMigrations.has(viewName)) {
      comparacao.views.ok.push(viewName);
    } else {
      comparacao.views.noBancoSemMigration.push(viewName);
    }
  });

  // Comparar materialized views
  const mvCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    m.acoes.criaMaterializedViews.forEach(mv => mvCriadasPorMigrations.add(mv));
  });

  analiseBanco.materializedViews.forEach(mv => {
    const mvName = mv.matviewname;
    if (mvCriadasPorMigrations.has(mvName)) {
      comparacao.materializedViews.ok.push(mvName);
    } else {
      comparacao.materializedViews.noBancoSemMigration.push(mvName);
    }
  });

  // Comparar funções
  const funcoesCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    m.acoes.criaFuncoes.forEach(f => funcoesCriadasPorMigrations.add(f));
  });

  analiseBanco.funcoes.forEach(f => {
    const funcName = f.routine_name;
    if (funcoesCriadasPorMigrations.has(funcName)) {
      comparacao.funcoes.ok.push(funcName);
    } else {
      comparacao.funcoes.noBancoSemMigration.push(funcName);
    }
  });

  // Comparar triggers
  const triggersCriadosPorMigrations = new Set();
  migrations.forEach(m => {
    m.acoes.criaTriggers.forEach(t => triggersCriadosPorMigrations.add(t));
  });

  analiseBanco.triggers.forEach(t => {
    const triggerName = t.trigger_name;
    if (triggersCriadosPorMigrations.has(triggerName)) {
      comparacao.triggers.ok.push(triggerName);
    } else {
      comparacao.triggers.noBancoSemMigration.push(triggerName);
    }
  });

  // Comparar extensões
  const extensoesCriadasPorMigrations = new Set();
  migrations.forEach(m => {
    m.acoes.criaExtensoes.forEach(e => extensoesCriadasPorMigrations.add(e));
  });

  analiseBanco.extensoes.forEach(e => {
    const extName = e.extname;
    if (extensoesCriadasPorMigrations.has(extName)) {
      comparacao.extensoes.ok.push(extName);
    } else {
      comparacao.extensoes.noBancoSemMigration.push(extName);
    }
  });

  return comparacao;
}

/**
 * Função principal
 */
async function analisarCompleto() {
  try {
    // 1. Analisar banco
    const analiseBanco = await analisarBanco();
    
    // 2. Analisar migrations
    const migrations = analisarMigrations();
    
    // 3. Comparar
    const comparacao = compararBancoComMigrations(analiseBanco, migrations);
    
    // 4. Gerar relatório
    const relatorio = {
      timestamp: new Date().toISOString(),
      resumo: {
        totalTabelas: analiseBanco.tabelas.length,
        totalMigrations: migrations.length,
        migrationsExecutadas: analiseBanco.migrationsExecutadas.length,
        tabelasSemMigration: comparacao.tabelas.noBancoSemMigration.length,
        viewsSemMigration: comparacao.views.noBancoSemMigration.length,
        funcoesSemMigration: comparacao.funcoes.noBancoSemMigration.length
      },
      analiseBanco: analiseBanco,
      migrations: migrations,
      comparacao: comparacao
    };
    
    // Salvar relatório completo
    const outputPath = path.join(__dirname, 'relatorio_migrations_completo.json');
    fs.writeFileSync(outputPath, JSON.stringify(relatorio, null, 2), 'utf8');
    console.log(`\n💾 Relatório completo salvo em: ${outputPath}\n`);
    
    // Gerar relatório resumido em texto
    gerarRelatorioTexto(relatorio);
    
    return relatorio;
    
  } catch (error) {
    console.error('❌ Erro durante análise completa:', error);
    throw error;
  }
}

/**
 * Gera relatório em formato texto legível
 */
function gerarRelatorioTexto(relatorio) {
  const texto = [];
  
  texto.push('='.repeat(80));
  texto.push('RELATÓRIO DE ANÁLISE: BANCO DE DADOS vs MIGRATIONS');
  texto.push('='.repeat(80));
  texto.push('');
  texto.push(`Data/Hora: ${new Date(relatorio.timestamp).toLocaleString('pt-BR')}`);
  texto.push('');
  
  texto.push('📊 RESUMO:');
  texto.push(`   - Total de tabelas no banco: ${relatorio.resumo.totalTabelas}`);
  texto.push(`   - Total de migrations: ${relatorio.resumo.totalMigrations}`);
  texto.push(`   - Migrations executadas: ${relatorio.resumo.migrationsExecutadas}`);
  texto.push(`   - Tabelas sem migration: ${relatorio.resumo.tabelasSemMigration}`);
  texto.push(`   - Views sem migration: ${relatorio.resumo.viewsSemMigration}`);
  texto.push(`   - Funções sem migration: ${relatorio.resumo.funcoesSemMigration}`);
  texto.push('');
  
  if (relatorio.comparacao.tabelas.noBancoSemMigration.length > 0) {
    texto.push('⚠️  TABELAS NO BANCO SEM MIGRATION:');
    relatorio.comparacao.tabelas.noBancoSemMigration.forEach(t => {
      texto.push(`   - ${t}`);
    });
    texto.push('');
  }
  
  if (relatorio.comparacao.views.noBancoSemMigration.length > 0) {
    texto.push('⚠️  VIEWS NO BANCO SEM MIGRATION:');
    relatorio.comparacao.views.noBancoSemMigration.forEach(v => {
      texto.push(`   - ${v}`);
    });
    texto.push('');
  }
  
  if (relatorio.comparacao.materializedViews.noBancoSemMigration.length > 0) {
    texto.push('⚠️  MATERIALIZED VIEWS NO BANCO SEM MIGRATION:');
    relatorio.comparacao.materializedViews.noBancoSemMigration.forEach(mv => {
      texto.push(`   - ${mv}`);
    });
    texto.push('');
  }
  
  if (relatorio.comparacao.funcoes.noBancoSemMigration.length > 0) {
    texto.push('⚠️  FUNÇÕES NO BANCO SEM MIGRATION:');
    relatorio.comparacao.funcoes.noBancoSemMigration.forEach(f => {
      texto.push(`   - ${f}`);
    });
    texto.push('');
  }
  
  if (relatorio.comparacao.triggers.noBancoSemMigration.length > 0) {
    texto.push('⚠️  TRIGGERS NO BANCO SEM MIGRATION:');
    relatorio.comparacao.triggers.noBancoSemMigration.forEach(t => {
      texto.push(`   - ${t.trigger_name} (tabela: ${t.event_object_table})`);
    });
    texto.push('');
  }
  
  if (relatorio.comparacao.extensoes.noBancoSemMigration.length > 0) {
    texto.push('⚠️  EXTENSÕES NO BANCO SEM MIGRATION:');
    relatorio.comparacao.extensoes.noBancoSemMigration.forEach(e => {
      texto.push(`   - ${e.extname} (versão: ${e.extversion})`);
    });
    texto.push('');
  }
  
  texto.push('='.repeat(80));
  
  const outputPath = path.join(__dirname, 'relatorio_migrations.txt');
  fs.writeFileSync(outputPath, texto.join('\n'), 'utf8');
  console.log(`📄 Relatório texto salvo em: ${outputPath}\n`);
}

// Executar se chamado diretamente
if (require.main === module) {
  analisarCompleto()
    .then(() => {
      console.log('✅ Análise completa concluída!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro fatal:', error);
      process.exit(1);
    });
}

module.exports = { analisarCompleto, analisarMigrations, compararBancoComMigrations };

