#!/bin/sh
set -eu
# nginx resolves the backend per request, so it boots and serves the site without one
ns=$(awk '$1 == "nameserver" { print $2; exit }' /etc/resolv.conf)
ns=${ns%%\%*}
ns=${ns:-127.0.0.1}
case $ns in *:*) ns="[$ns]" ;; esac
echo "resolver $ns valid=10s;" > /tmp/resolver.conf
echo "set \$backend \"${BACKEND_HOST:-backend}:8080\";" > /tmp/backend.conf
exec nginx -g 'daemon off;'
