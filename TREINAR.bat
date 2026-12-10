@echo off
REM Modo treino: dados de exemplo, separados dos dados reais. Usuario: demo  Senha: demo
cd /d "%~dp0"
title CaixaEzz - MODO TREINO (feche esta janela para sair)
where python >nul 2>nul
if %errorlevel%==0 (python demo.py) else (py demo.py)
pause
