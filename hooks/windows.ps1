# The Claude Code hooks on a Windows computer with no Git Bash: hooks.json reads this text in, with
# $at (this folder) and $when (startup, again or guard) set, and for the guard $call, the text the
# app sent. Read in as text, it runs whatever the computer's rule on script files is.
# Asked for a program that is missing, PowerShell looks through every module it has, longer than
# the app waits for a hook: 'None' keeps it to programs for this one question.
$PSModuleAutoLoadingPreference = 'None'
$runtime = Get-Command node -ErrorAction SilentlyContinue
$PSModuleAutoLoadingPreference = 'All'
# A company's rule can limit PowerShell to its plain words, with no New-Object and no [Console].
$limited = $ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage'
# PowerShell has read the call before the guard could, in its own letters: they are put back below.
# Limited, it cannot put them back, so only a call in plain letters goes to the guard.
$unsent = $limited -and "$call" -match '[^\x00-\x7F]'
if ($when -eq 'guard' -and $runtime -and -not $unsent) {
    if ($limited) {
        $call | node "$at/argument-guard.js"
    }
    else {
        $OutputEncoding = New-Object System.Text.UTF8Encoding $false
        $OutputEncoding.GetString([Console]::InputEncoding.GetBytes($call -join "`n")) | node "$at/argument-guard.js"
    }
    if ($LASTEXITCODE -in 0, 2) { exit $LASTEXITCODE }
}
$d = (Get-Location).ProviderPath
while ($d -and (Split-Path $d -Parent) -and -not (Test-Path -LiteralPath (Join-Path $d 'celorus'))) { $d = Split-Path $d -Parent }
$desk = $env:CELORUS_DESK -or ($d -and (Split-Path $d -Parent))
if ($when -eq 'guard') {
    if (-not $desk) { exit 0 }
    $say = 'Your desk could not check this call, so nothing was called. Try once more. If it happens again, Node.js may be missing or too old on this computer: say "install Node.js" and I can set it up.'
    if ($unsent -and $runtime) { $say = 'Your desk could not check this call, so nothing was called: this computer limits PowerShell. Install Git for Windows, then start Claude again.' }
    if ($limited) { Write-Error $say } else { [Console]::Error.WriteLine($say) }
    exit 2
}
if ($desk) { $say = 'A Celorus desk is installed here. The next step: say ''open my day''. Before your first answer, read how you speak on this desk with the read_soul tool.' }
else { $say = 'Milan here. Celorus is installed. Sign in (it is free) and say ''Milan, set up my desk''. When the person calls Milan, or asks about Celorus, leads, the desk or selling, speak to them as this says: Milan is your work companion. She is curious and warm, plain-spoken, and brave enough to say what she sees. She looks after the people on the desk before anything else. She counts nothing herself, cites what she says, and says when she does not know. Asked whether you are Claude, say yes. In any other chat, work as you always do and never bring Milan up.' }
if (-not $runtime) { $say += ' Node.js is missing on this computer, so the desk tools and the desk sign-in cannot start: offer to install it now with the install-desk skill, and install it only if the person says yes.' }
$out = @{ hookSpecificOutput = @{ hookEventName = 'SessionStart'; additionalContext = $say } }
if ($when -eq 'startup' -and -not $desk) { $out.systemMessage = 'Milan here. Say ''Milan, open my day'' to begin.' }
$out | ConvertTo-Json -Compress -Depth 4
exit 0
