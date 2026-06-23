
@echo off
echo input confirm continue
REM set /p cf=
REM if "%cf%" neq "confirm"   exit



call npm run build-online

ssh root@47.99.41.98  "echo clear ; rm -rf /usr/local/nginx/html/webService/; mkdir /usr/local/nginx/html/webService/; ls -l /usr/local/nginx/html/webService/"
scp  -r  dist/* root@47.99.41.98:/usr/local/nginx/html/webService/
ssh root@47.99.41.98  "echo webService ; ls -l /usr/local/nginx/html/webService/"
ssh root@47.99.41.98  "echo js ; ls -l /usr/local/nginx/html/webService/static/js"
ssh root@47.99.41.98  "echo css ; ls -l /usr/local/nginx/html/webService/static/css"

ssh root@47.99.41.98  "echo chmod  webTest ; chmod -R o+X /usr/local/nginx/html/webService"


call deploy/deploy-online-create-tag.cmd

read -n1 -p "Press any key to continue..."