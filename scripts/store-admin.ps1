param(
    [ValidateSet("Create", "Delete")]
    [string]$Operation = "Create"
)

$ErrorActionPreference = "Stop"

$previousDatabaseUrl = [Environment]::GetEnvironmentVariable("DATABASE_URL", "Process")
$previousOutputEncoding = $OutputEncoding
$projectRoot = Split-Path -Parent $PSScriptRoot
$adminScript = Join-Path $PSScriptRoot "store-admin.ts"
$connection = $null
$password = $null
$confirmation = $null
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

    $nodeArgs = @("--conditions=react-server", "--import", "tsx", $adminScript)
    $targetJson = & node @nodeArgs --target
    if ($LASTEXITCODE -ne 0) { throw "Nao foi possivel identificar o banco de destino." }
    $target = $targetJson | ConvertFrom-Json

    if ($destination -eq "1" -and $target.host -notin @("localhost", "127.0.0.1", "[::1]")) {
        throw "O .env nao aponta para um banco local. Use a opcao 2 para um banco remoto."
    }

    Write-Host "Host: $($target.host) | Porta: $($target.port) | Banco: $($target.database)"
    if ($Operation -eq "Delete") {
        $adminEmail = (Read-Host "E-mail do administrador que deseja excluir (Enter para cancelar)").Trim()
        if ([string]::IsNullOrWhiteSpace($adminEmail)) {
            Write-Host "Operacao cancelada."
        }
        else {
            $confirmedEmail = (Read-Host "A exclusao e definitiva. Digite $adminEmail para confirmar").Trim()
            if ($confirmedEmail -ine $adminEmail) { throw "Os e-mails informados nao coincidem." }

            $inputData = @{ email = $adminEmail; confirmation = $confirmedEmail } | ConvertTo-Json -Compress
            $OutputEncoding = [System.Text.UTF8Encoding]::new()
            $ErrorActionPreference = "Continue"
            $adminOutput = $inputData | & node @nodeArgs --delete 2>&1
            $exitCode = $LASTEXITCODE
            $ErrorActionPreference = "Stop"
            foreach ($line in $adminOutput) { Write-Host "$line" }
        }
    }
    elseif ((Read-Host "Criar administrador da Loja neste banco? (s/n)") -ine "s") {
        Write-Host "Operacao cancelada."
    }
    else {
        $adminName = Read-Host "Nome do administrador"
        $adminEmail = Read-Host "E-mail do administrador"
        $password = Read-Host "Senha (8 a 128 caracteres, com pelo menos uma letra e um numero)" -AsSecureString
        $confirmation = Read-Host "Confirme a senha" -AsSecureString
        $plainPassword = [System.Net.NetworkCredential]::new("", $password).Password
        $plainConfirmation = [System.Net.NetworkCredential]::new("", $confirmation).Password

        if ($plainPassword -cne $plainConfirmation) { throw "As senhas nao coincidem." }

        $inputData = @{ name = $adminName; email = $adminEmail; password = $plainPassword } | ConvertTo-Json -Compress
        $OutputEncoding = [System.Text.UTF8Encoding]::new()
        try {
            $ErrorActionPreference = "Continue"
            $adminOutput = $inputData | & node @nodeArgs --begin 2>&1
            $exitCode = $LASTEXITCODE
        }
        finally {
            $ErrorActionPreference = "Stop"
        }
        if ($exitCode -ne 0) {
            foreach ($line in $adminOutput) { Write-Host "$line" }
            throw "Administrador nao criado."
        }

        if ($destination -eq "1") { Write-Host "Consulte o codigo no Mailpit em http://localhost:8025." }
        else { Write-Host "Consulte o codigo enviado para $adminEmail." }
        $challengeId = "$adminOutput".Trim()
        $verified = $false
        for ($attempt = 1; $attempt -le 5; $attempt++) {
            $code = Read-Host "Codigo de seis digitos (Enter para cancelar)"
            if ([string]::IsNullOrWhiteSpace($code)) { break }
            $verificationData = @{ id = $challengeId; code = $code.Trim() } | ConvertTo-Json -Compress
            try {
                $ErrorActionPreference = "Continue"
                $adminOutput = $verificationData | & node @nodeArgs --confirm 2>&1
                $exitCode = $LASTEXITCODE
            }
            finally {
                $ErrorActionPreference = "Stop"
            }
            foreach ($line in $adminOutput) { Write-Host "$line" }
            if ($exitCode -eq 0) {
                $verified = $true
                break
            }
        }
        if (!$verified) { throw "Administrador nao criado." }
    }
}
catch {
    if ($exitCode -eq 0) { $exitCode = 1 }
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    [Environment]::SetEnvironmentVariable("DATABASE_URL", $previousDatabaseUrl, "Process")
    $OutputEncoding = $previousOutputEncoding
    foreach ($secret in @($connection, $password, $confirmation)) { if ($null -ne $secret) { $secret.Dispose() } }
    Remove-Variable inputData, verificationData, code, plainPassword, plainConfirmation, connection, password, confirmation -ErrorAction SilentlyContinue
    Pop-Location
}

exit $exitCode
