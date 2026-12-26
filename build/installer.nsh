; HomGuyma - NSIS customisation included by electron-builder (nsis.include).
; Value written by the application under
; HKCU\Software\Microsoft\Windows\CurrentVersion\Run
; (see AUTOSTART_ENTRY_NAME in electron/launcher.ts).
!macro customUnInstall
  ; Uninstalling must not leave a "start with Windows" entry pointing to a deleted exe,
  ; nor the Task Manager approval state of that entry.
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "HomGuyma"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "HomGuyma"
!macroend
