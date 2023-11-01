sshpass -p Dev898898  ssh root@47.99.41.98  'echo clear ; rm -rf /usr/local/nginx/html/webServiceTest/; mkdir /usr/local/nginx/html/webServiceTest/; ls -l /usr/local/nginx/html/webServiceTest/'
sshpass -p Dev898898 scp  -r  dist/* root@47.99.41.98:/usr/local/nginx/html/webServiceTest/
sshpass -p Dev898898  ssh root@47.99.41.98  'echo webServiceTest ; ls -l /usr/local/nginx/html/webServiceTest/'
sshpass -p Dev898898  ssh root@47.99.41.98  'echo js ; ls -l /usr/local/nginx/html/webServiceTest/static/js'
sshpass -p Dev898898  ssh root@47.99.41.98  'echo css ; ls -l /usr/local/nginx/html/webServiceTest/static/css'
