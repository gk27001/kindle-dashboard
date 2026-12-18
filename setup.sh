#!/bin/sh
# Kindle SSH 自动配置（GitHub Pages 版，单仓库单账号）
echo "== setup start =="

# 1. 找 dropbear 和现有主机密钥
DB=$(find /mnt/us /usr -name dropbear -type f 2>/dev/null | head -1)
HK=$(find /mnt/us /etc /var -name "dropbear_rsa_host_key*" -type f 2>/dev/null | head -1)
echo "dropbear: $DB"
echo "hostkey: $HK"

# 2. 从 GitHub Pages 拉公钥（curl 优先，wget 兜底）
mkdir -p /root/.ssh
cd /root/.ssh
KEYURL="https://gk27001.github.io/kindle-dashboard/kindle_key.pub"
if curl -L "$KEYURL" -o k.pub 2>/dev/null && [ -s k.pub ]; then
  echo "curl ok"
elif wget "$KEYURL" 2>/dev/null && [ -s kindle_key.pub ]; then
  mv -f kindle_key.pub k.pub
  echo "wget ok"
fi
mv -f k.pub authorized_keys 2>/dev/null
chmod 600 authorized_keys 2>/dev/null
echo "authorized_keys: $(wc -c < authorized_keys 2>/dev/null) bytes"

# 3. 没有主机密钥就用 dropbearkey 现生成
if [ -z "$HK" ]; then
  if command -v dropbearkey >/dev/null 2>&1; then
    dropbearkey -t rsa -f /root/dropbear_hostkey >/dev/null 2>&1
    HK=/root/dropbear_hostkey
    echo "hostkey generated"
  fi
fi

# 4. 启动 dropbear（端口 2222）
if [ -n "$DB" ]; then
  if [ -n "$HK" ]; then
    "$DB" -p 2222 -r "$HK" >/dev/null 2>&1 &
  else
    "$DB" -p 2222 >/dev/null 2>&1 &
  fi
  echo "DROPBEAR_STARTED"
else
  echo "NO_DROPBEAR_FOUND"
fi
echo "== setup end =="
