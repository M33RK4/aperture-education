; adds the "create a desktop shortcut" tickbox page to the installer, and takes care of the app's old name
; (Aperture Tunes & Education).
; createDesktopShortcut is off in package.json so this page is the only thing that decides

!ifndef BUILD_UNINSTALLER
  Var shortcutCheckbox
  Var wantDesktopShortcut ; "0" means no, anything else means yes
!endif

; the folder the old version is in has the old name: a folder with the new name gets suggested instead. the old
; version gets taken off from wherever it is, the installer finds that in the registry.
; (this is the only place where something can be hooked to the "for me / for everyone" page, which sets the folder)
!macro customWelcomePage
  !include FileFunc.nsh
  !include LogicLib.nsh

  Function NewNameFolder
    ${GetFileName} "$INSTDIR" $0
    ${If} $0 == "aperture-tunes-education"
      ${GetParent} "$INSTDIR" $1
      StrLen $2 "$LOCALAPPDATA\"
      StrCpy $3 "$1" $2
      ${If} $3 == "$LOCALAPPDATA\"
        StrCpy $1 "$LOCALAPPDATA\Programs"
      ${EndIf}
      StrCpy $INSTDIR "$1\${APP_FILENAME}"
    ${EndIf}
  FunctionEnd
  !define MUI_PAGE_CUSTOMFUNCTION_LEAVE NewNameFolder
!macroend

; the page code has to live in here, it breaks if it loads before the installer's ui stuff
!macro customPageAfterChangeDir
  !include nsDialogs.nsh
  !include LogicLib.nsh

  Page custom ShortcutPageCreate ShortcutPageLeave

  Function ShortcutPageCreate
    !insertmacro MUI_HEADER_TEXT "Shortcuts" "Choose whether to add a shortcut to your desktop."
    nsDialogs::Create 1018
    Pop $0
    ${NSD_CreateCheckbox} 0 0 100% 12u "Create a &desktop shortcut"
    Pop $shortcutCheckbox
    ${If} $wantDesktopShortcut != "0"
      ${NSD_Check} $shortcutCheckbox
    ${EndIf}
    nsDialogs::Show
  FunctionEnd

  Function ShortcutPageLeave
    ${NSD_GetState} $shortcutCheckbox $0
    ${If} $0 == ${BST_CHECKED}
      StrCpy $wantDesktopShortcut "1"
    ${Else}
      StrCpy $wantDesktopShortcut "0"
    ${EndIf}

    ; the installer only looks for this app by its new name. the old one has to be closed too, and by you: it might be
    ; in the middle of something (cmd's exit code: 0 when find.exe found it)
    ${Do}
      nsExec::Exec `"$SYSDIR\cmd.exe" /D /C tasklist /FI "IMAGENAME eq Aperture Tunes & Education.exe" /FO CSV /NH | "$SYSDIR\find.exe" /I "Aperture Tunes"`
      Pop $0
      ${If} $0 != 0
        ${ExitDo}
      ${EndIf}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Aperture Tunes & Education is open. That's this app under its old name, and it gets replaced.$\r$\n$\r$\nClose it first (if it's next to the clock: right-click its icon, then Quit), then press Retry." IDRETRY again
      Abort
      again:
    ${Loop}
  FunctionEnd
!macroend

!macro customInstall
  RMDir "$LOCALAPPDATA\Programs\Aperture Tunes Personalized" ; where the old one was, if nothing is left in there
  ${If} $wantDesktopShortcut != "0"
    CreateShortCut "$newDesktopLink" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
    WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
  ${Else}
    Delete "$newDesktopLink" ; reinstalling without the tick removes the old shortcut
  ${EndIf}
!macroend

!macro customUnInstall
  Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
!macroend
