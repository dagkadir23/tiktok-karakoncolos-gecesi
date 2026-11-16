@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  echo Paketler kuruluyor...
  call npm install
)

rem Oyun penceresi: adres cubugu olmayan, dikey (9:16) ayri pencere -> LIVE Studio'da "Pencere yakalama" ile secilir
set "TARAYICI="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "TARAYICI=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined TARAYICI if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "TARAYICI=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined TARAYICI if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "TARAYICI=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"

rem Oyun penceresi AYRI profille acilir: ustu baska pencereyle kapansa bile oyun durmasin
rem (Chrome normalde kapali kalan pencerede animasyonu durdurur -> yayinda donmus goruntu olur)
set "OYUNPROFIL=%LOCALAPPDATA%\KarakoncolosGecesi-tarayici"
set "OYUNBAYRAK=--user-data-dir="%OYUNPROFIL%" --no-first-run --no-default-browser-check --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --autoplay-policy=no-user-gesture-required"

rem Sunucu acildiktan 2 sn sonra pencereleri ac
if defined TARAYICI (
  start "" cmd /c "ping -n 3 127.0.0.1 >nul & start "" "%TARAYICI%" --app=http://localhost:3960/panel & start "" "%TARAYICI%" %OYUNBAYRAK% --app=http://localhost:3960/ --window-size=608,1080 --window-position=40,0"
) else (
  start "" cmd /c "ping -n 3 127.0.0.1 >nul & start "" http://localhost:3960/panel & start "" http://localhost:3960/"
)

echo.
echo  Oyun sunucusu calisiyor. Bu pencereyi yayin bitene kadar KAPATMA.
echo  Oyun : http://localhost:3960/        (yayina bu pencere eklenir)
echo  Panel: http://localhost:3960/panel   (sadece sende, yayina ekleme)
echo.
node server.js
pause
