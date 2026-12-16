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
if ! grep -qE '^POSTGRES_PASSWORD=.+; then
  printf '\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
fi
if ! grep -qE '^BETTER_AUTH_SECRET=.+; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -qE '^BETTER_AUTH_URL=.+; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf '\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
fi
if ! grep -q '^BETTER_AUTH_SECRET=' .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf '\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
fi
if ! grep -q '^BETTER_AUTH_SECRET=' .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf '\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
fi
if ! grep -q '^BETTER_AUTH_SECRET=' .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
 .env; then
  printf '\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
fi
if ! grep -q '^BETTER_AUTH_SECRET=' .env; then
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 48)" >> .env
fi
if ! grep -q '^BETTER_AUTH_URL=' .env; then
  printf 'BETTER_AUTH_URL=https://www.nobe.cc\n' >> .env
fi

mkdir -p data/postgres data/redis data/images

echo "安全密钥已自动生成并保存在服务器本地 .env（不会上传到 GitHub）。"
echo "正在构建并启动 Nobe..."
docker compose up -d --build

echo
echo "Nobe 容器已启动。请在浏览器打开 https://www.nobe.cc/install 完成网站初始化。"
echo "如果域名或反向代理尚未配置，也可以先通过服务器 IP:3000 访问安装页。"
