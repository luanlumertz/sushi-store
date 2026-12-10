$ErrorActionPreference = "Stop"

$previousDatabaseUrl = [Environment]::GetEnvironmentVariable("DATABASE_URL", "Process")
$previousOutputEncoding = $OutputEncoding
$projectRoot = Split-Path -Parent $PSScriptRoot
$catalogScript = Join-Path $projectRoot "prisma/refresh-catalog.ts"
$connection = $null
$exitCode = 0

Push-Location $projectRoot
try {
    $destination = Read-Host "Banco: 1 = local (.env), 2 = remoto (URL direta)"
    if ($destination -eq "1") {
        Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    }
    elseif ($destination -eq "2") {
        $connection = Read-Host "Cole a URL direta do banco remoto" -AsSecureString
        $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $connection).Password
    }
    else {
        throw "Destino invalido. Escolha 1 ou 2."
    }

    $OutputEncoding = [System.Text.UTF8Encoding]::new()
    $nodeArgs = @("--import", "tsx", $catalogScript)
    $targetJson = & node @nodeArgs --target
    if ($LASTEXITCODE -ne 0) { throw "Nao foi possivel identificar o banco de destino." }
    $target = $targetJson | ConvertFrom-Json
    if ($destination -eq "1" -and $target.host -notin @("localhost", "127.0.0.1", "[::1]")) {
        throw "O .env nao aponta para um banco local. Use a opcao 2 para um banco remoto."
    }

    Write-Host "Host: $($target.host) | Porta: $($target.port) | Banco: $($target.database)"
    & node @nodeArgs
    if ($LASTEXITCODE -ne 0) { throw "Nao foi possivel conferir o catalogo." }

    if ((Read-Host "Aplicar esta atualizacao pontual nos produtos iniciais da Loja? (s/n)") -ieq "s") {
        & node @nodeArgs --apply
        if ($LASTEXITCODE -ne 0) { throw "A atualizacao do catalogo nao foi concluida." }
        Write-Host "Novas Demos usam o novo catalogo. Restaure uma Demo existente para renovar seus produtos."
    }
    else {
        Write-Host "Operacao cancelada."
    }
}
catch {
    $exitCode = 1
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    [Environment]::SetEnvironmentVariable("DATABASE_URL", $previousDatabaseUrl, "Process")
    $OutputEncoding = $previousOutputEncoding
    if ($null -ne $connection) { $connection.Dispose() }
    Remove-Variable connection -ErrorAction SilentlyContinue
    Pop-Location
}

exit $exitCode
