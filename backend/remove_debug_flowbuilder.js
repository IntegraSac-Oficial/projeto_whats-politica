const fs = require('fs');
const path = require('path');

// Caminhos dos arquivos
const helperPath = path.join(__dirname, 'src', 'helpers', 'FlowBuilderHelper.ts');
const backupPath = helperPath + '.backup';

console.log('🔧 REMOVENDO LOGS DE DEBUG DO FLOWBUILDER');
console.log('========================================\n');

try {
  if (fs.existsSync(backupPath)) {
    // Restaurar arquivo original
    const originalContent = fs.readFileSync(backupPath, 'utf8');
    fs.writeFileSync(helperPath, originalContent);
    
    // Remover backup
    fs.unlinkSync(backupPath);
    
    console.log('✅ Logs de debug removidos');
    console.log('✅ Arquivo original restaurado');
    console.log('✅ Backup removido');
  } else {
    console.log('⚠️  Arquivo de backup não encontrado');
  }
} catch (error) {
  console.error('❌ Erro ao remover logs de debug:', error);
}