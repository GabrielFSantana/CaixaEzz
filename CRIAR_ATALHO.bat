@echo off
REM Cria um atalho "CaixaEzz" na Area de Trabalho.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\CaixaEzz.lnk');" ^
  "$s.TargetPath='%~dp0INICIAR.bat'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.IconLocation='shell32.dll,43'; $s.Save()"
echo Atalho "CaixaEzz" criado na Area de Trabalho.
pause
