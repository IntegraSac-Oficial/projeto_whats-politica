# Script para converter arquivos TypeScript para JavaScript
# Remove type annotations e interfaces

$sourceDir = "src"

# Encontrar todos os arquivos .tsx e .ts
$tsFiles = Get-ChildItem -Path $sourceDir -Recurse -Include "*.tsx", "*.ts"

Write-Host "Encontrados $($tsFiles.Count) arquivos TypeScript para converter..."

foreach ($file in $tsFiles) {
    Write-Host "Convertendo: $($file.FullName)"
    
    # Ler o conteúdo do arquivo
    $content = Get-Content -Path $file.FullName -Raw
    
    # Remover imports de tipos TypeScript
    $content = $content -replace "import\s+\{\s*[^}]*\}\s+from\s+['\`"][^'\`"]*types[^'\`"]*['\`"];?\s*\n?", ""
    $content = $content -replace "import\s+\{\s*I[A-Z][^}]*\}\s+from\s+['\`"][^'\`"]*['\`"];?\s*\n?", ""
    $content = $content -replace "import\s+type\s+\{[^}]*\}\s+from\s+['\`"][^'\`"]*['\`"];?\s*\n?", ""
    
    # Remover interfaces
    $content = $content -replace "(?s)interface\s+\w+\s*\{[^}]*\}\s*\n?", ""
    $content = $content -replace "(?s)export\s+interface\s+\w+\s*\{[^}]*\}\s*\n?", ""
    
    # Remover type annotations de parâmetros de função
    $content = $content -replace "(\w+)\s*:\s*[^,)=]+([,)=])", '$1$2'
    
    # Remover type annotations de variáveis
    $content = $content -replace "(\w+)\s*:\s*[^=;]+\s*=", '$1 ='
    
    # Remover generics
    $content = $content -replace "<[^>]*>", ""
    
    # Remover as const assertions
    $content = $content -replace "\s+as\s+const", ""
    
    # Determinar a nova extensão
    $newExtension = if ($file.Extension -eq ".tsx") { ".js" } else { ".js" }
    $newPath = $file.FullName -replace "\.(tsx?|ts)$", $newExtension
    
    # Escrever o arquivo convertido
    Set-Content -Path $newPath -Value $content -Encoding UTF8
    
    # Remover o arquivo original
    Remove-Item -Path $file.FullName -Force
    
    Write-Host "  -> Convertido para: $newPath"
}

Write-Host "Conversão concluída! $($tsFiles.Count) arquivos convertidos."