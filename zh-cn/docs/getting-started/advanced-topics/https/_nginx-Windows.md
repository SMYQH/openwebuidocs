### 在 Windows 上为 Nginx 配置自签名证书 {#self-signed-certificate-with-nginx-on-windows}

在 Windows 上进行内部使用或开发时，可以使用自签名证书，让 Nginx 在局域网内通过 HTTPS 提供 Open WebUI。这是浏览器允许访问麦克风的前提。本指南假设你用 `pip` 安装 Open WebUI，并通过 `open-webui serve` 运行，无需 Docker。

#### 第 1 步：安装 OpenSSL {#step-1-install-openssl}

从 [Shining Light Productions](https://slproweb.com/) 安装预编译的二进制文件，或使用 [Chocolatey](https://chocolatey.org/) 安装：

```bash
choco install openssl -y
```

此时，`openssl version` 应打印版本号，例如 `OpenSSL 3.x.x`。

#### 第 2 步：安装 Nginx {#step-2-install-nginx}

从 [nginx.org](https://nginx.org) 下载 Windows 版 Nginx，解压到一个目录，例如 `C:\nginx`。

#### 第 3 步：生成证书 {#step-3-generate-a-certificate}

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout nginx.key -out nginx.crt
```

将 `nginx.key` 和 `nginx.crt` 移到 `C:\nginx`。

#### 第 4 步：配置 Nginx {#step-4-configure-nginx}

使用 `ipconfig` 查找局域网 IP 地址（例如 `192.168.1.15`），再用下方配置替换 `C:\nginx\conf\nginx.conf`，填入你的地址：

```conf
worker_processes  1;

events {
    worker_connections  1024;
}

http {
    include       mime.types;
    default_type  application/octet-stream;

    sendfile        on;
    keepalive_timeout  120;

    map $http_upgrade $connection_upgrade {
        default upgrade;
        ''      close;
    }

    server {
        listen 80;
        server_name 192.168.1.15;

        return 301 https://$host$request_uri;
    }

    server {
        listen 443 ssl;
        server_name 192.168.1.15;

        ssl_certificate C:\\nginx\\nginx.crt;
        ssl_certificate_key C:\\nginx\\nginx.key;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
        ssl_prefer_server_ciphers on;

        # Profile and model images - cached for performance
        location ~ ^/api/v1/(users/[^/]+/profile/image|models/model/profile/image)$ {
            proxy_pass http://localhost:8080;
            proxy_http_version 1.1;
            proxy_set_header Host $host;

            # Cache images for 1 day
            expires 1d;
            add_header Cache-Control "public, max-age=86400";
        }

        location ~* ^/(auth|api|oauth|admin|signin|signup|signout|login|logout|sso)/ {
            proxy_pass http://localhost:8080;

            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection $connection_upgrade;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            proxy_buffering off;
            proxy_cache off;
            client_max_body_size 100M;
            proxy_read_timeout 10m;

            add_header Cache-Control "no-store, no-cache, must-revalidate" always;
            expires -1;
        }

        location ~* \.(css|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|eot)$ {
            proxy_pass http://localhost:8080;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            
            expires 7d;
            add_header Cache-Control "public, immutable";
        }

        location / {
            proxy_pass http://localhost:8080;

            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection $connection_upgrade;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            proxy_buffering off;
            proxy_cache off;
            client_max_body_size 100M;
            
            # Extended timeout for long LLM completions (30 minutes)
            proxy_read_timeout 1800;
            proxy_send_timeout 1800;
            proxy_connect_timeout 1800;

            add_header Cache-Control "public, max-age=300, must-revalidate";
        }
    }
}
```

在 `C:\nginx` 下运行 `nginx -t` 检查配置文件，再用 `nginx` 启动 Nginx，或用 `nginx -s reload` 重新加载已运行的实例。

在局域网内的另一台设备上打开 `https://192.168.1.15`。如果页面无法加载，请在 Windows 防火墙中放行 Nginx。
