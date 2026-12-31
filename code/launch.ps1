param([string]$Script)
# Launch an experiment as an independent Windows process (keeps running even if the launching terminal closes)
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path $dir ($Script -replace '\.py$', '.run.log')
$err = Join-Path $dir ($Script -replace '\.py$', '.err.log')
Remove-Item $log, $err -ErrorAction SilentlyContinue
$env:PYTHONIOENCODING = 'utf-8'
$p = Start-Process -FilePath python -ArgumentList '-I', '-u', $Script -WorkingDirectory $dir `
     -RedirectStandardOutput $log -RedirectStandardError $err -WindowStyle Hidden -PassThru
"PID $($p.Id) -> $log"
