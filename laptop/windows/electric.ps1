# ELECTRIC - platforma comerciala pe laptop (Windows), fara internet si fara alte programe.
# Programul (node.exe + PHP WebAssembly + platforma) sta in %LOCALAPPDATA%\ELECTRIC-laptop\program,
# datele in %LOCALAPPDATA%\ELECTRIC-laptop\date (raman la reinstalare / versiune noua).
#   install    opreste versiunea veche (daca ruleaza), copiaza programul, pune iconitele, porneste
#   start      porneste serverul local (daca nu ruleaza deja) si deschide platforma in Edge, ca fereastra separata
#   stop       opreste serverul local (datele raman)
#   uninstall  opreste, scoate iconitele si programul; datele raman, daca nu cereti stergerea lor
# Compatibil Windows PowerShell 5.1. Mesajele sunt fara diacritice (consola Windows).
param(
    [ValidateSet('install', 'start', 'stop', 'uninstall')][string]$Action = 'start',
    [switch]$Quiet
)
$ErrorActionPreference = 'Continue'
$Here = Split-Path -Parent $PSScriptRoot            # ...\program (in arhiva sau instalat)
$Base = Join-Path $env:LOCALAPPDATA 'ELECTRIC-laptop'
$Program = Join-Path $Base 'program'
$Data = Join-Path $Base 'date'
$Version = '2.27.0'
$Name = 'ELECTRIC (laptop)'
$StopName = 'Opreste ELECTRIC (laptop)'

function Say([string]$t, [string]$c = 'Gray') { Write-Host ('  ' + $t) -ForegroundColor $c }
function Done([int]$code) {
    if (-not $Quiet -or $code -ne 0) { Write-Host ''; Read-Host '  Apasati Enter pentru inchidere' | Out-Null }
    exit $code
}
function Popup([string]$t, [int]$icon = 48) {
    try { (New-Object -ComObject WScript.Shell).Popup($t, 0, 'ELECTRIC (laptop)', $icon) | Out-Null } catch { }
}
function Fail([string]$t) {
    if ($Action -eq 'start') { Popup $t 16; exit 1 }
    Say $t 'Red'; Done 1
}

function Read-ServerInfo {
    $f = Join-Path $Data 'server.json'
    if (-not (Test-Path -LiteralPath $f)) { return $null }
    try { return (Get-Content -LiteralPath $f -Raw -Encoding UTF8 | ConvertFrom-Json) } catch { return $null }
}

# Raspunde serverul nostru (acelasi folder de date) pe portul dat?
function Test-Server([int]$port) {
    if ($port -le 0) { return $false }
    try {
        $r = [System.Net.HttpWebRequest]::Create('http://127.0.0.1:' + $port + '/__electric/ping')
        $r.Proxy = $null
        $r.Timeout = 2000
        $resp = $r.GetResponse()
        $sr = New-Object System.IO.StreamReader($resp.GetResponseStream())
        $txt = $sr.ReadToEnd()
        $sr.Close(); $resp.Close()
        $j = $txt | ConvertFrom-Json
        if ($j.app -ne 'electric-laptop') { return $false }
        $a = [System.IO.Path]::GetFullPath([string]$j.data).TrimEnd('\')
        $b = [System.IO.Path]::GetFullPath($Data).TrimEnd('\')
        return ($a -ieq $b)
    } catch { return $false }
}

function Get-RunningPort {
    $i = Read-ServerInfo
    if ($i -and (Test-Server ([int]$i.port))) { return [int]$i.port }
    return 0
}

function Find-Browser {
    foreach ($exe in @('msedge.exe', 'chrome.exe')) {
        foreach ($root in @('HKCU:\SOFTWARE', 'HKLM:\SOFTWARE', 'HKLM:\SOFTWARE\WOW6432Node')) {
            $p = (Get-ItemProperty -LiteralPath ($root + '\Microsoft\Windows\CurrentVersion\App Paths\' + $exe) -ErrorAction SilentlyContinue).'(default)'
            if ($p) { $p = $p.Trim('"'); if (Test-Path -LiteralPath $p) { return $p } }
        }
        foreach ($d in @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA)) {
            if (-not $d) { continue }
            if ($exe -eq 'msedge.exe') { $p = Join-Path $d 'Microsoft\Edge\Application\msedge.exe' }
            else { $p = Join-Path $d 'Google\Chrome\Application\chrome.exe' }
            if (Test-Path -LiteralPath $p) { return $p }
        }
    }
    return $null
}

function Open-Browser([int]$port) {
    $url = 'http://127.0.0.1:' + $port + '/'
    $b = Find-Browser
    if ($b) { Start-Process -FilePath $b -ArgumentList ('--app=' + $url) | Out-Null }
    else { Start-Process $url | Out-Null }
}

function Start-Server {
    $port = Get-RunningPort
    if ($port -gt 0) { return $port }
    $node = Join-Path $Program 'node\node.exe'
    $srv = Join-Path $Program 'runtime\server.mjs'
    if (-not (Test-Path -LiteralPath $node) -or -not (Test-Path -LiteralPath $srv)) {
        Fail 'Programul nu este instalat complet. Rulati din nou INSTALEAZA.bat din arhiva ELECTRIC-laptop.'
    }
    New-Item -ItemType Directory -Path $Data -Force | Out-Null
    $before = Read-ServerInfo
    $nodeArgs = @('"' + $srv + '"', '--app', '"' + (Join-Path $Program 'app') + '"', '--data', '"' + $Data + '"')
    Start-Process -FilePath $node -ArgumentList $nodeArgs -WorkingDirectory (Join-Path $Program 'runtime') -WindowStyle Hidden | Out-Null
    $end = (Get-Date).AddSeconds(90)
    while ((Get-Date) -lt $end) {
        Start-Sleep -Milliseconds 400
        $i = Read-ServerInfo
        if ($i -and (-not $before -or $i.startedAt -ne $before.startedAt -or $i.pid -ne $before.pid)) {
            if (Test-Server ([int]$i.port)) { return [int]$i.port }
        }
    }
    $log = Join-Path $Data 'jurnal\server.log'
    $tail = ''
    if (Test-Path -LiteralPath $log) { $tail = (Get-Content -LiteralPath $log -Tail 6 -Encoding UTF8) -join "`n" }
    Fail ("Platforma nu a pornit.`n`n" + $tail)
}

function Stop-Server {
    $i = Read-ServerInfo
    if (-not $i) { return }
    $p = Get-Process -Id ([int]$i.pid) -ErrorAction SilentlyContinue
    if (-not $p) { return }
    $path = ''
    try { $path = [string]$p.Path } catch { }
    # doar node.exe din programul nostru (nu alt program care a primit intre timp acelasi numar de proces)
    if (($p.ProcessName -eq 'node' -or $path -like '*node*') -and (-not $path -or $path -like ($Base + '*'))) {
        Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 800
    }
}

function New-Shortcut([string]$lnk, [string]$psArgs, [string]$desc) {
    $sh = New-Object -ComObject WScript.Shell
    $s = $sh.CreateShortcut($lnk)
    $s.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $s.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $Program 'windows\electric.ps1') + '" ' + $psArgs
    $s.WorkingDirectory = $Program
    $s.WindowStyle = 7
    $s.IconLocation = (Join-Path $Program 'windows\electric.ico') + ',0'
    $s.Description = $desc
    $s.Save()
}

function Get-StartFolder { return (Join-Path ([Environment]::GetFolderPath('Programs')) 'ELECTRIC (laptop)') }

function Install-Platform {
    Write-Host ''
    Say ('ELECTRIC ' + $Version + ' pe laptop - instalare (fara internet, fara alte programe)') 'Cyan'
    Write-Host ''
    if (-not (Test-Path -LiteralPath (Join-Path $Here 'node\node.exe'))) {
        Fail 'Nu gasesc programul langa INSTALEAZA.bat. Dezarhivati toata arhiva (clic dreapta -> Extragere totala).'
    }
    $src = [System.IO.Path]::GetFullPath($Here).TrimEnd('\')
    $dst = [System.IO.Path]::GetFullPath($Program).TrimEnd('\')
    if ($src -ine $dst) {
        Say 'Opresc versiunea pornita (daca exista)...'
        Stop-Server
        Say ('Copiez programul in ' + $Program + ' (un minut)...')
        if (Test-Path -LiteralPath $Program) {
            Remove-Item -LiteralPath $Program -Recurse -Force -ErrorAction SilentlyContinue
            if (Test-Path -LiteralPath (Join-Path $Program 'node\node.exe')) {
                Fail 'Versiunea veche este inca pornita. Inchideti fereastra ELECTRIC, asteptati un minut si rulati din nou INSTALEAZA.bat.'
            }
        }
        New-Item -ItemType Directory -Path $Program -Force | Out-Null
        Get-ChildItem -LiteralPath $Here | Copy-Item -Destination $Program -Recurse -Force
        if (-not (Test-Path -LiteralPath (Join-Path $Program 'node\node.exe'))) { Fail 'Copierea nu a reusit (spatiu pe disc?).' }
    }
    Get-ChildItem -LiteralPath $Program -Recurse -File | Unblock-File -ErrorAction SilentlyContinue
    New-Item -ItemType Directory -Path $Data -Force | Out-Null
    $desk = [Environment]::GetFolderPath('Desktop')
    if ($desk -and (Test-Path -LiteralPath $desk)) {
        New-Shortcut (Join-Path $desk ($Name + '.lnk')) 'start' 'ELECTRIC - platforma comerciala pe acest laptop'
        Say ('Iconita: ' + (Join-Path $desk ($Name + '.lnk')))
    }
    $start = Get-StartFolder
    New-Item -ItemType Directory -Path $start -Force | Out-Null
    New-Shortcut (Join-Path $start ($Name + '.lnk')) 'start' 'ELECTRIC - platforma comerciala pe acest laptop'
    New-Shortcut (Join-Path $start ($StopName + '.lnk')) 'stop' 'Opreste serverul local ELECTRIC (datele raman)'
    Say ('Meniul Start: ' + $start)
    Write-Host ''
    Say 'Pornesc platforma...'
    $port = Start-Server
    Open-Browser $port
    Write-Host ''
    Say 'Gata. De acum: dublu-clic pe iconita "ELECTRIC (laptop)" de pe Desktop.' 'Green'
    Say 'Prima data: aduceti datele de pe server ("Exporta copia completa" pe server).' 'Green'
    Say ('Datele de pe laptop: ' + $Data) 'Gray'
    Done 0
}

function Uninstall-Platform {
    Write-Host ''
    Say ('ELECTRIC ' + $Version + ' pe laptop - dezinstalare') 'Cyan'
    Stop-Server
    $desk = [Environment]::GetFolderPath('Desktop')
    if ($desk) { Remove-Item -LiteralPath (Join-Path $desk ($Name + '.lnk')) -Force -ErrorAction SilentlyContinue }
    Remove-Item -LiteralPath (Get-StartFolder) -Recurse -Force -ErrorAction SilentlyContinue
    $src = [System.IO.Path]::GetFullPath($Here).TrimEnd('\')
    if ((Test-Path -LiteralPath $Program) -and ($src -ine [System.IO.Path]::GetFullPath($Program).TrimEnd('\'))) {
        Remove-Item -LiteralPath $Program -Recurse -Force -ErrorAction SilentlyContinue
    }
    Say 'Iconitele si programul au fost scoase.' 'Green'
    Write-Host ''
    Say ('Datele de pe laptop sunt in ' + $Data) 'Yellow'
    Say 'Daca nu le-ati dus pe server ("Exporta copia completa"), pastrati-le.' 'Yellow'
    $a = Read-Host '  Stergeti si datele de pe laptop? Scrieti STERG pentru stergere, altfel Enter'
    if ($a -ceq 'STERG') {
        Remove-Item -LiteralPath $Data -Recurse -Force -ErrorAction SilentlyContinue
        Say 'Datele de pe laptop au fost sterse.' 'Green'
    } else {
        Say 'Datele au ramas (la o instalare noua reapar).' 'Green'
    }
    Done 0
}

switch ($Action) {
    'install' { Install-Platform }
    'uninstall' { Uninstall-Platform }
    'stop' { Stop-Server; exit 0 }
    default {
        $port = Start-Server
        Open-Browser $port
        exit 0
    }
}
