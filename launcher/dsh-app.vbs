' Deepseek Harness hidden launcher
' Runs the PowerShell launcher with its console window hidden (SW_HIDE = 0).
' This file lives in <project>\launcher; the ps1 is in the same folder.
Option Explicit
Dim shell, fso, scriptDir, ps1
Set shell = CreateObject("WScript.Shell")
Set fso   = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
ps1 = scriptDir & "\dsh-app.ps1"
If Not fso.FileExists(ps1) Then
    shell.Popup "dsh-app.ps1 not found: " & ps1, 5, "Deepseek Harness", 16
    WScript.Quit 1
End If
' 0 = hidden window; True = do not wait.
shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File " & Chr(34) & ps1 & Chr(34), 0, False
