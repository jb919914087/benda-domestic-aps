@echo off
setlocal

REM 获取当前时间作为标签
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set "dt=%%I"
set "YYYY=%dt:~0,4%"
set "MM=%dt:~4,2%"
set "DD=%dt:~6,2%"
set "HH=%dt:~8,2%"
set "Min=%dt:~10,2%"
set "Sec=%dt:~12,2%"
set "Tag=%YYYY%-%MM%-%DD%_%HH%_%Min%_%Sec%_deploy_online"

REM 创建标签
git tag "%Tag%"

echo Tag "%Tag%" created successfully.
pause

