# Script para limpar sintaxe TypeScript de arquivos JavaScript

$files = Get-ChildItem -Path "src" -Filter "*.js" -Recurse

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $original = $content
    
    # Remover anotações de tipo em parâmetros de função
    $content = $content -replace ':\s*(string|number|boolean|any|void|null|undefined|[\w<>[\],\s]+)\s*([,\)])', '$2'
    
    # Remover anotações de tipo em arrow functions
    $content = $content -replace '\(([^:)]+):\s*(string|number|boolean|any|void|[\w<>[\],\s]+)\)', '($1)'
    
    # Remover interfaces
    $content = $content -replace '(?m)^interface\s+\w+\s*\{[^}]*\}\s*', ''
    
    # Remover types
    $content = $content -replace '(?m)^type\s+\w+\s*=\s*[^;]+;\s*', ''
    
    # Remover React.FC<Props>
    $content = $content -replace 'React\.FC<\w+>', 'function'
    
    # Remover Dispatch, SetStateAction do React
    $content = $content -replace 'Dispatch<SetStateAction<[^>]+>>', ''
    $content = $content -replace 'SetStateAction<[^>]+>', ''
    
    # Remover Record<string, any>
    $content = $content -replace 'Record<[^>]+>', ''
    
    if ($content -ne $original) {
        Write-Host "Limpando: $($file.Name)"
        Set-Content -Path $file.FullName -Value $content -NoNewline
    }
}

Write-Host "Limpeza concluída!"



























