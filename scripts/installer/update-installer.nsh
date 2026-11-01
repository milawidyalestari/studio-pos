; Studio POS Update Installer Script
; This script handles the update installation process

!include "MUI2.nsh"
!include "FileFunc.nsh"

; Custom page for update detection
!macro customInit
  ; Check if Studio POS is already installed
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\{com.studio-pos.app}" "InstallLocation"
  ${If} $0 == ""
    ; Not installed, show error
    MessageBox MB_OK|MB_ICONEXCLAMATION "Studio POS tidak terdeteksi di sistem ini.$\n$\nSilakan install versi lengkap terlebih dahulu."
    Quit
  ${EndIf}
  
  ; Set installation directory to existing installation
  StrCpy $INSTDIR $0
  
  ; Check if app is running
  nsExec::ExecToStack 'tasklist /FI "IMAGENAME eq Studio POS.exe" /NH'
  Pop $0
  Pop $1
  ${If} $1 != "INFO: No tasks are running which match the specified criteria."
    MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "Studio POS sedang berjalan.$\n$\nKlik OK untuk menutup aplikasi dan melanjutkan update, atau Cancel untuk membatalkan." IDOK close_app
    Quit
    
    close_app:
      ; Try to close the app gracefully
      nsExec::ExecToStack 'taskkill /IM "Studio POS.exe" /T'
      Sleep 2000
      
      ; Force close if still running
      nsExec::ExecToStack 'taskkill /F /IM "Studio POS.exe" /T'
      Sleep 1000
  ${EndIf}
!macroend

; Custom page before installation
!macro customInstall
  DetailPrint "Backing up user data..."
  
  ; Backup database if exists
  ${If} ${FileExists} "$INSTDIR\resources\database\*.*"
    CreateDirectory "$INSTDIR\backup_${__DATE__}"
    CopyFiles /SILENT "$INSTDIR\resources\database\*.*" "$INSTDIR\backup_${__DATE__}"
  ${EndIf}
  
  DetailPrint "Installing update files..."
!macroend

; Custom finish page
!macro customFinish
  DetailPrint "Update installation completed successfully!"
  
  ; Clean up old backups (keep only last 3)
  ; This would require a more complex script, skipping for now
!macroend
