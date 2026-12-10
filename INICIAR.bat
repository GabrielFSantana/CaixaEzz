@echo off
REM Abre o CaixaEzz (sem janela preta). Para ver erros, rode: python server.py
cd /d "%~dp0"
where pythonw >nul 2>nul
if %errorlevel%==0 (
  start "" pythonw server.py
  exit /b
)
where pyw >nul 2>nul
if %errorlevel%==0 (
  start "" pyw server.py
  exit /b
)
echo.
echo  Python nao foi encontrado neste computador.
echo  Instale em https://www.python.org/downloads/  e marque a opcao "Add python.exe to PATH".
echo.
pause
