# Script para limpar sintaxes TypeScript restantes dos arquivos JavaScript

$sourceDir = "src"

# Encontrar todos os arquivos .js
$jsFiles = Get-ChildItem -Path $sourceDir -Recurse -Include "*.js"

Write-Host "Limpando sintaxes TypeScript de $($jsFiles.Count) arquivos JavaScript..."

foreach ($file in $jsFiles) {
    Write-Host "Processando: $($file.FullName)"
    
    # Ler o conteúdo do arquivo
    $content = Get-Content -Path $file.FullName -Raw
    $originalContent = $content
    
    # Remover type assertions (as Type)
    $content = $content -replace '\s+as\s+[^;,\)\]\}]+', ''
    
    # Remover optional chaining com tipos (?.)
    # Manter o optional chaining mas remover tipos
    
    # Remover generics restantes
    $content = $content -replace '<[^<>]*>', ''
    
    # Remover type annotations em parâmetros de função mais agressivamente
    $content = $content -replace '(\w+)\s*:\s*[^,\)\=\{]+([,\)\=\{])', '$1$2'
    
    # Remover type annotations em declarações de variáveis
    $content = $content -replace '(const|let|var)\s+(\w+)\s*:\s*[^=]+\s*=', '$1 $2 ='
    
    # Remover union types e intersection types
    $content = $content -replace '\s*\|\s*[^,\)\]\}\;]+', ''
    $content = $content -replace '\s*\&\s*[^,\)\]\}\;]+', ''
    
    # Remover tipos de retorno de função
    $content = $content -replace '(\))\s*:\s*[^{]+(\{)', '$1 $2'
    
    # Limpar linhas vazias excessivas
    $content = $content -replace '\n\s*\n\s*\n', "`n`n"
    
    # Só escrever se houve mudanças
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -Encoding UTF8
        Write-Host "  -> Arquivo atualizado"
    } else {
        Write-Host "  -> Nenhuma mudança necessária"
    }
}

Write-Host "Limpeza concluída!"