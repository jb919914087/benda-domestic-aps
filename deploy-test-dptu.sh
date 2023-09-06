sshpass -p Dev898898  ssh root@47.99.41.98  'echo clear ; rm -rf /usr/local/nginx/html/webTest-dptu/; mkdir /usr/local/nginx/html/webTest-dptu/; ls -l /usr/local/nginx/html/webTest-dptu/'
sshpass -p Dev898898 scp  -r  dist/* root@47.99.41.98:/usr/local/nginx/html/webTest-dptu/
sshpass -p Dev898898  ssh root@47.99.41.98  'echo webTest-dptu ; ls -l /usr/local/nginx/html/webTest-dptu/'
sshpass -p Dev898898  ssh root@47.99.41.98  'echo js ; ls -l /usr/local/nginx/html/webTest-dptu/static/js'
sshpass -p Dev898898  ssh root@47.99.41.98  'echo css ; ls -l /usr/local/nginx/html/webTest-dptu/static/css'
