#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "$0")"

if ! command -v docker >/dev/null 2>&1; then
  echo "错误：未检测到 Docker，请先安装 Docker 和 Docker Compose。"
  exit 1
fi
if ! docker compose version >/dev/null 2>&1; then
  echo "错误：未检测到 Docker Compose 插件。"
  exit 1
fi
if ! command -v openssl >/dev/null 2>&1; then
  echo "错误：未检测到 openssl，无法自动生成安全密钥。"
  exit 1
fi

touch .env
chmod 600 .env

if ! grep -q '^POSTGRES_PASSWORD=[^[:space:]]' .env; then
  printf '\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
fi
if ! grep -q '^BETTER_AUTH_SECRET=[^[:space:]]' .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=[^[:space:]]' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi
if ! grep -q '^NOBE_INSTALL_TOKEN=[^[:space:]]' .env; then
  INSTALL_TOKEN="$(openssl rand -hex 24)"
  printf 'NOBE_INSTALL_TOKEN=%s\n' "$INSTALL_TOKEN" >> .env
else
  INSTALL_TOKEN="$(sed -n 's/^NOBE_INSTALL_TOKEN=//p' .env | tail -n 1)"
fi

SITE_URL="$(sed -n 's/^BETTER_AUTH_URL=//p' .env | tail -n 1)"
SITE_URL="${SITE_URL%/}"
if [ -z "$SITE_URL" ]; then
  SITE_URL="https://www.nobe.cc"
fi

mkdir -p data/postgres data/redis data/images

echo "数据库密码、认证密钥和一次性安装令牌已自动生成并保存在服务器本地 .env。"
echo "正在构建并启动 Nobe..."
docker compose --parallel 1 up -d --build

echo
echo "Nobe 容器已启动。请使用以下专属链接完成初始化："
echo "$SITE_URL/install?token=$INSTALL_TOKEN"
echo "请勿将此安装链接分享给他人；安装完成后该链接将自动失效。"
