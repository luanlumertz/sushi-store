param(
    [ValidateSet("Create", "Delete")]
    [string]$Operation = "Create"
)

$ErrorActionPreference = "Stop"

$previousDatabaseUrl = [Environment]::GetEnvironmentVariable("DATABASE_URL", "Process")
$previousOutputEncoding = $OutputEncoding
$previousConsoleOutputEncoding = [Console]::OutputEncoding
$projectRoot = Split-Path -Parent $PSScriptRoot
$adminScript = Join-Path $PSScriptRoot "store-admin.ts"
$connection = $null
$password = $null
$confirmation = $null
$exitCode = 0

Push-Location $projectRoot
try {
    # Windows PowerShell usa encodings diferentes ao ler e escrever em processos nativos.
    $utf8 = [System.Text.UTF8Encoding]::new($false)
    [Console]::OutputEncoding = $utf8
    $OutputEncoding = $utf8

    $destination = Read-Host "Banco: 1 = local (.env), 2 = remoto (URL direta)"
    if ($destination -eq "1") {
        Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    }
    elseif ($destination -eq "2") {
        $connection = Read-Host "Cole a URL direta do banco remoto" -AsSecureString
        $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $connection).Password
    }
    else {
        throw "Destino inválido. Escolha 1 ou 2."
    }

    $nodeArgs = @("--conditions=react-server", "--import", "tsx", $adminScript)
    $targetJson = & node @nodeArgs --target
    if ($LASTEXITCODE -ne 0) { throw "Não foi possível identificar o banco de destino." }
    $target = $targetJson | ConvertFrom-Json

    if ($destination -eq "1" -and $target.host -notin @("localhost", "127.0.0.1", "[::1]")) {
        throw "O .env não aponta para um banco local. Use a opção 2 para um banco remoto."
    }

    Write-Host "Host: $($target.host) | Porta: $($target.port) | Banco: $($target.database)"
    if ($Operation -eq "Delete") {
        $adminEmail = (Read-Host "E-mail do administrador que deseja excluir (Enter para cancelar)").Trim()
        if ([string]::IsNullOrWhiteSpace($adminEmail)) {
            Write-Host "Operação cancelada."
            exit 0
        }

        $confirmedEmail = (Read-Host "A exclusão é definitiva. Digite $adminEmail para confirmar").Trim()
        if ($confirmedEmail -ine $adminEmail) { throw "Os e-mails informados não coincidem." }

        $password = Read-Host "Senha atual do administrador" -AsSecureString
        $inputData = @{
            email = $adminEmail
            confirmation = $confirmedEmail
            password = [System.Net.NetworkCredential]::new("", $password).Password
        } | ConvertTo-Json -Compress
        $beginMode = "--begin-delete"
        $confirmMode = "--confirm-delete"
        $failureMessage = "Administrador não excluído."
    }
    else {
        if ((Read-Host "Criar administrador da Loja neste banco? (s/n)") -ine "s") {
            Write-Host "Operação cancelada."
            exit 0
        }

        $adminName = Read-Host "Nome do administrador"
        $adminEmail = Read-Host "E-mail do administrador"
        $password = Read-Host "Senha (8 a 128 caracteres, com pelo menos uma letra e um número)" -AsSecureString
        $confirmation = Read-Host "Confirme a senha" -AsSecureString
        $plainPassword = [System.Net.NetworkCredential]::new("", $password).Password
        $plainConfirmation = [System.Net.NetworkCredential]::new("", $confirmation).Password
        if ($plainPassword -cne $plainConfirmation) { throw "As senhas não coincidem." }

        $inputData = @{ name = $adminName; email = $adminEmail; password = $plainPassword } | ConvertTo-Json -Compress
        $beginMode = "--begin"
        $confirmMode = "--confirm"
        $failureMessage = "Administrador não criado."
    }

    try {
        $ErrorActionPreference = "Continue"
        $adminOutput = $inputData | & node @nodeArgs $beginMode 2>&1
        $exitCode = $LASTEXITCODE
    }
    finally {
        Remove-Variable inputData, plainPassword, plainConfirmation -ErrorAction SilentlyContinue
        $ErrorActionPreference = "Stop"
    }
    if ($exitCode -ne 0) {
        foreach ($line in $adminOutput) { Write-Host "$line" }
        throw $failureMessage
    }

    if ($target.host -in @("localhost", "127.0.0.1", "[::1]")) {
        Write-Host "Consulte o código no Mailpit em http://localhost:8025."
    }
    else {
        Write-Host "Consulte o código enviado para $adminEmail."
    }

    $challengeId = "$adminOutput".Trim()
    $verified = $false
    for ($attempt = 1; $attempt -le 5; $attempt++) {
        $code = Read-Host "Código de seis dígitos (Enter para cancelar)"
        if ([string]::IsNullOrWhiteSpace($code)) { break }
        $verification = @{ id = $challengeId; code = $code.Trim() }
        if ($Operation -eq "Delete") {
            $verification.password = [System.Net.NetworkCredential]::new("", $password).Password
        }
        $verificationData = $verification | ConvertTo-Json -Compress
        try {
            $ErrorActionPreference = "Continue"
            $adminOutput = $verificationData | & node @nodeArgs $confirmMode 2>&1
            $exitCode = $LASTEXITCODE
        }
        finally {
            Remove-Variable verification, verificationData -ErrorAction SilentlyContinue
            $ErrorActionPreference = "Stop"
        }
        foreach ($line in $adminOutput) { Write-Host "$line" }
        if ($exitCode -eq 0) {
            $verified = $true
            break
        }
    }
    if (!$verified) { throw $failureMessage }
}
catch {
    if ($exitCode -eq 0) { $exitCode = 1 }
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    [Environment]::SetEnvironmentVariable("DATABASE_URL", $previousDatabaseUrl, "Process")
    [Console]::OutputEncoding = $previousConsoleOutputEncoding
    $OutputEncoding = $previousOutputEncoding
    foreach ($secret in @($connection, $password, $confirmation)) { if ($null -ne $secret) { $secret.Dispose() } }
    Remove-Variable inputData, verification, verificationData, code, plainPassword, plainConfirmation, connection, password, confirmation -ErrorAction SilentlyContinue
    Pop-Location
}

exit $exitCode
