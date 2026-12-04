$ErrorActionPreference = "Stop"

$previousDatabaseUrl = [Environment]::GetEnvironmentVariable("DATABASE_URL", "Process")
$connection = $null
$exitCode = 0
$projectRoot = Split-Path -Parent $PSScriptRoot
$prismaCommand = Join-Path $projectRoot "node_modules/.bin/prisma.cmd"
$prismaConfig = Join-Path $projectRoot "prisma7.config.ts"

try {
    if (-not (Test-Path -LiteralPath $prismaCommand)) {
        throw "Prisma local nao encontrado. Execute npm install primeiro."
    }

    $connection = Read-Host "Cole a URL direta do Neon (Preview ou Production)" -AsSecureString
    $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $connection).Password

    $databaseUri = $null
    if (
        -not [Uri]::TryCreate($env:DATABASE_URL, [UriKind]::Absolute, [ref]$databaseUri) -or
        $databaseUri.Scheme -notin @("postgres", "postgresql") -or
        [string]::IsNullOrWhiteSpace($databaseUri.Host) -or
        [string]::IsNullOrWhiteSpace($databaseUri.AbsolutePath.Trim("/"))
    ) {
        throw "URL invalida. Informe uma URL PostgreSQL com host e nome do banco."
    }

    Write-Host ""
    Write-Host "Confira o destino antes de aplicar as migrations:"
    Write-Host "Host: $($databaseUri.Host)"
    $databasePort = if ($databaseUri.Port -eq -1) { 5432 } else { $databaseUri.Port }
    Write-Host "Porta: $databasePort"
    Write-Host "Banco: $($databaseUri.AbsolutePath.Trim('/'))"
    Write-Host ""

    $confirmation = Read-Host "Aplicar as migrations? (s/n)"
    if ($confirmation -ieq "s") {
        & $prismaCommand migrate deploy --config $prismaConfig
        if ($LASTEXITCODE -ne 0) {
            $exitCode = $LASTEXITCODE
            throw "Falha ao aplicar as migrations. O comando migrate status nao foi executado."
        }

        & $prismaCommand migrate status --config $prismaConfig
        if ($LASTEXITCODE -ne 0) {
            $exitCode = $LASTEXITCODE
            throw "Falha ao verificar o status das migrations."
        }

        Write-Host "Migrations aplicadas e status verificado."
    }
    else {
        Write-Host "Operacao cancelada."
    }
}
catch {
    if ($exitCode -eq 0) {
        $exitCode = 1
    }
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    [Environment]::SetEnvironmentVariable("DATABASE_URL", $previousDatabaseUrl, "Process")
    if ($null -ne $connection) {
        $connection.Dispose()
    }
    Remove-Variable connection, databaseUri, previousDatabaseUrl -ErrorAction SilentlyContinue
}

exit $exitCode
