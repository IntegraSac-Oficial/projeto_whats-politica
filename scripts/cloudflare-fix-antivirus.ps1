# Script para resolver problema de antivirus com cloudflared
param([int]$Port = 8080)

$tempDir = "$env:TEMP\cloudflared"
$exePath = "$tempDir\cloudflared.exe"

Write-Host "=== Cloudflare Tunnel - Resolvendo Antivirus ===" -ForegroundColor Cyan
Write-Host ""

# Verificar se arquivo existe mas foi bloqueado
if (Test-Path $exePath) {
    Write-Host "Arquivo encontrado, mas pode estar bloqueado pelo antivirus." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "OPCOES:" -ForegroundColor Green
    Write-Host "1. Adicionar excecao no Windows Defender (recomendado)" -ForegroundColor White
    Write-Host "2. Baixar manualmente e adicionar excecao" -ForegroundColor White
    Write-Host "3. Usar versao portable de outra fonte" -ForegroundColor White
    Write-Host ""
    
    $choice = Read-Host "Escolha uma opcao (1/2/3)"
    
    if ($choice -eq "1") {
        Write-Host ""
        Write-Host "Adicionando excecao no Windows Defender..." -ForegroundColor Cyan
        try {
            Add-MpPreference -ExclusionPath $tempDir -ErrorAction SilentlyContinue
            Add-MpPreference -ExclusionPath $exePath -ErrorAction SilentlyContinue
            Write-Host "Excecao adicionada! Tentando executar novamente..." -ForegroundColor Green
            Write-Host ""
            & $exePath tunnel --url http://localhost:$Port
        } catch {
            Write-Host "Erro ao adicionar excecao automaticamente." -ForegroundColor Red
            Write-Host ""
            Write-Host "Adicione manualmente:" -ForegroundColor Yellow
            Write-Host "1. Abra: Configuracoes > Seguranca do Windows > Protecao contra virus e ameacas" -ForegroundColor White
            Write-Host "2. Clique em: Gerenciar configuracoes (em Configuracoes de protecao contra virus e ameacas)" -ForegroundColor White
            Write-Host "3. Role ate: Exclusoes" -ForegroundColor White
            Write-Host "4. Clique em: Adicionar ou remover exclusoes" -ForegroundColor White
            Write-Host "5. Adicione a pasta: $tempDir" -ForegroundColor White
        }
    } elseif ($choice -eq "2") {
        Write-Host ""
        Write-Host "Baixe manualmente:" -ForegroundColor Yellow
        Write-Host "1. Acesse: https://github.com/cloudflare/cloudflared/releases/latest" -ForegroundColor White
        Write-Host "2. Baixe: cloudflared-windows-amd64.exe" -ForegroundColor White
        Write-Host "3. Renomeie para: cloudflared.exe" -ForegroundColor White
        Write-Host "4. Coloque em: $tempDir" -ForegroundColor White
        Write-Host "5. Adicione excecao no Windows Defender para essa pasta" -ForegroundColor White
        Write-Host "6. Execute: $exePath tunnel --url http://localhost:$Port" -ForegroundColor White
    } else {
        Write-Host ""
        Write-Host "Tentando baixar novamente..." -ForegroundColor Cyan
        Remove-Item $exePath -Force -ErrorAction SilentlyContinue
        Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile $exePath -UseBasicParsing
        Write-Host "Baixado! Adicione excecao no Windows Defender e execute novamente." -ForegroundColor Yellow
    }
} else {
    Write-Host "Arquivo nao encontrado. Baixando..." -ForegroundColor Cyan
    if (-not (Test-Path $tempDir)) {
        New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
    }
    
    try {
        Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile $exePath -UseBasicParsing
        Write-Host "Download concluido!" -ForegroundColor Green
        Write-Host ""
        Write-Host "IMPORTANTE: Se o Windows Defender bloquear:" -ForegroundColor Yellow
        Write-Host "1. Abra: Configuracoes > Seguranca do Windows" -ForegroundColor White
        Write-Host "2. Adicione excecao para: $tempDir" -ForegroundColor White
        Write-Host ""
        Write-Host "Tentando executar..." -ForegroundColor Cyan
        & $exePath tunnel --url http://localhost:$Port
    } catch {
        Write-Host "Erro ao baixar ou executar." -ForegroundColor Red
        Write-Host "Baixe manualmente de: https://github.com/cloudflare/cloudflared/releases/latest" -ForegroundColor Yellow
    }
}

