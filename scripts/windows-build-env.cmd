@echo off
rem Called inside the wrapper's SETLOCAL; these settings never change Windows globally.
for %%I in ("%~dp0..") do set "STRING_PROJECT_ROOT=%%~fI"
set "GRADLE_USER_HOME=%STRING_PROJECT_ROOT%\.gradle-user"
set "TEMP=%STRING_PROJECT_ROOT%\.temp"
set "TMP=%TEMP%"
if not exist "%GRADLE_USER_HOME%" mkdir "%GRADLE_USER_HOME%"
if not exist "%TEMP%" mkdir "%TEMP%"
rem Applies to the wrapper, Gradle daemon, Kotlin daemon and Java workers.
set "JAVA_TOOL_OPTIONS=%JAVA_TOOL_OPTIONS% -Djava.io.tmpdir="%TEMP%""
