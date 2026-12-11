@echo off
REM Instala o CaixaEzz neste computador: Python (se faltar), codigo e atalho.
setlocal
set "DESTINO=C:\CaixaEzz"
set "ZIP=%TEMP%\caixaezz.zip"

if exist "%DESTINO%\server.py" (
  echo O CaixaEzz ja esta instalado em %DESTINO%. Nada foi alterado.
  pause
  exit /b
)

where pythonw >nul 2>nul
if errorlevel 1 where pyw >nul 2>nul
if errorlevel 1 (
  echo Instalando o Python...
  winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
)

echo Baixando o CaixaEzz...
curl -L -o "%ZIP%" https://github.com/GabrielFSantana/CaixaEzz/archive/refs/heads/main.zip
if errorlevel 1 (
  echo Nao consegui baixar. Confira a internet e tente de novo.
  pause
  exit /b
)

mkdir "%DESTINO%"
tar -xf "%ZIP%" -C "%DESTINO%" --strip-components=1
del "%ZIP%"

call "%DESTINO%\CRIAR_ATALHO.bat"
echo Pronto. Abra pelo atalho CaixaEzz na Area de Trabalho.
pause
