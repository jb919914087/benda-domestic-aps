

call npm run build-test

ssh root@47.99.41.98  "echo clear ; rm -rf /usr/local/nginx/html/webServiceTest/; mkdir /usr/local/nginx/html/webServiceTest/; ls -l /usr/local/nginx/html/webServiceTest/"
scp  -r  dist/* root@47.99.41.98:/usr/local/nginx/html/webServiceTest/
ssh root@47.99.41.98  "echo webServiceTest ; ls -l /usr/local/nginx/html/webServiceTest/"
ssh root@47.99.41.98  "echo js ; ls -l /usr/local/nginx/html/webServiceTest/static/js"
ssh root@47.99.41.98  "echo css ; ls -l /usr/local/nginx/html/webServiceTest/static/css"

ssh root@47.99.41.98  "echo chmod  webTest ; chmod -R o+X /usr/local/nginx/html/webServiceTest"

read -n1 -p "Press any key to continue..."