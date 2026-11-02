@echo off
setlocal
call "%~dp0windows-build-env.cmd"
set "STRING_STUDIO=%~1"
if not defined STRING_STUDIO set "STRING_STUDIO=%ProgramFiles%\Android\Android Studio\bin\studio64.exe"
if not exist "%STRING_STUDIO%" (
  echo Android Studio was not found. Pass its studio64.exe path as the first argument.
  exit /b 1
)
echo Close all existing Android Studio windows before using this launcher.
echo Gradle cache: %GRADLE_USER_HOME%
echo Java and native temp: %TEMP%
start "" "%STRING_STUDIO%" "%STRING_PROJECT_ROOT%\android"
