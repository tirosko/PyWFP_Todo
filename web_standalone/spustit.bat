@echo off
setlocal

if exist "%~dp0..\.venv\Scripts\python.exe" goto use_venv
where py >nul 2>nul
if not errorlevel 1 goto use_py
where python >nul 2>nul
if not errorlevel 1 goto use_python

echo Python sa nenasiel. Nainstaluj Python 3 alebo vytvorene virtualne prostredie.
pause
exit /b 1

:use_venv
"%~dp0..\.venv\Scripts\python.exe" "%~dp0spustit.py"
goto end

:use_py
py -3 "%~dp0spustit.py"
goto end

:use_python
python "%~dp0spustit.py"

:end
if errorlevel 1 pause
