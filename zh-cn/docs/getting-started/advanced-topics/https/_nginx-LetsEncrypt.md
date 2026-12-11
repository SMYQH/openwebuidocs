### Let's Encrypt {#lets-encrypt}

Let's Encrypt 签发所有浏览器都信任的免费证书。先在 80 端口运行 Nginx，让 Let's Encrypt 验证域名，再用新证书让 Nginx 切换到 HTTPS。

你需要装有 Compose 的 Docker，还需要一个域名（例如 `my-webui.com`），其 DNS `A` 记录应指向服务器的公网 IP。Let's Encrypt 不会为裸 IP 地址签发证书。

#### 第 1 步：配置证书验证环境 {#step-1-initial-setup-for-certificate-validation}

创建目录，并准备一份临时 Nginx 配置，让 Let's Encrypt 验证你的域名。

1. **创建目录结构**

    在项目根目录执行以下命令，为 Nginx 配置和 Let's Encrypt 证书创建目录：

    ```bash
    mkdir -p nginx/conf.d ssl/certbot/conf ssl/certbot/www
    ```

2. **创建临时 Nginx 配置**

    创建文件 `nginx/conf.d/open-webui.conf`。这个初始配置只监听 80 端口，并为 Certbot 提供验证文件。

    **记得把 `<YOUR_DOMAIN_NAME>` 替换成你的真实域名。**

    ```nginx
    # nginx/conf.d/open-webui.conf

    server {
        listen 80;
        listen [::]:80;
        server_name <YOUR_DOMAIN_NAME>;

        # Route for Let's Encrypt validation challenges
        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }

        # All other requests will be ignored for now
        location / {
            return 404;
        }
    }
    ```

3. **更新 `docker-compose.yml`**

    将 `nginx` 服务添加到 `docker-compose.yml` 中，并确保 `open-webui` 服务使用共享的 Docker 网络。

    ```yaml
    services:
      nginx:
        image: nginx:alpine
        restart: always
        ports:
          # Expose HTTP and HTTPS ports to the host machine
          - "80:80"
          - "443:443"
        volumes:
          # Mount Nginx configs and SSL certificate data
          - ./nginx/conf.d:/etc/nginx/conf.d
          - ./ssl/certbot/conf:/etc/letsencrypt
          - ./ssl/certbot/www:/var/www/certbot
        depends_on:
          - open-webui
        networks:
          - open-webui-network

      open-webui:
        # Your existing open-webui configuration...
        # ...
        # Ensure it's on the same network
        networks:
          - open-webui-network
        # Expose the port internally to the Docker network.
        # You do NOT need to publish it to the host (e.g., no `ports` section is needed here).
        expose:
          - 8080

    networks:
        open-webui-network:
            driver: bridge
    ```

#### 第 2 步：获取 SSL 证书 {#step-2-obtain-the-ssl-certificate}

此脚本会启动 Nginx，在容器中运行 Certbot 获取证书，然后停止 Nginx。

1. **创建证书申请脚本**

    在项目根目录创建一个名为 `enable_letsencrypt.sh` 的可执行脚本。

    **记得把 `<YOUR_DOMAIN_NAME>` 和 `<YOUR_EMAIL_ADDRESS>` 替换成你的真实信息。**

    ```bash
    #!/bin/bash
    # enable_letsencrypt.sh

    DOMAIN="<YOUR_DOMAIN_NAME>"
    EMAIL="<YOUR_EMAIL_ADDRESS>"

    echo "### Obtaining SSL certificate for $DOMAIN ###"

    # Start Nginx to serve the challenge
    docker compose up -d nginx

    # Run Certbot in a container to get the certificate
    docker run --rm \
      -v "./ssl/certbot/conf:/etc/letsencrypt" \
      -v "./ssl/certbot/www:/var/www/certbot" \
      certbot/certbot certonly \
      --webroot \
      --webroot-path=/var/www/certbot \
      --email "$EMAIL" \
      --agree-tos \
      --no-eff-email \
      --force-renewal \
      -d "$DOMAIN"

    if [[ $? != 0 ]]; then
        echo "Error: Failed to obtain SSL certificate."
        docker compose stop nginx
        exit 1
    fi

    # Stop Nginx before we apply the final config
    docker compose stop nginx
    echo "### Certificate obtained successfully! ###"
    ```

2. **让脚本可执行**

    ```bash
    chmod +x enable_letsencrypt.sh
    ```

3. **运行脚本**

    ```bash
    ./enable_letsencrypt.sh
    ```

#### 第 3 步：完成 Nginx 的 HTTPS 配置 {#step-3-finalize-nginx-configuration-for-https}

证书保存到 `ssl` 目录后，让 Nginx 切换到 HTTPS。以下配置会缓存静态资源和图片，绝不会缓存登录、API 或 OAuth 路由。

1. **更新用于 SSL 的 Nginx 配置**

    将 `nginx/conf.d/open-webui.conf` 的**全部内容替换为下面的最终配置。**

    **把 `<YOUR_DOMAIN_NAME>` 的 4 处都替换成你的域名。**

    ```nginx
    # nginx/conf.d/open-webui.conf

    # Redirect all HTTP traffic to HTTPS
    server {
        listen 80;
        listen [::]:80;
        server_name <YOUR_DOMAIN_NAME>;

        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }

        location / {
            return 301 https://$host$request_uri;
        }
    }

    server {
        listen 443 ssl;
        listen [::]:443 ssl;
        http2 on;
        server_name <YOUR_DOMAIN_NAME>;

        ssl_certificate /etc/letsencrypt/live/<YOUR_DOMAIN_NAME>/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/<YOUR_DOMAIN_NAME>/privkey.pem;

        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers 'TLS_AES_128_GCM_SHA256:TLS_AES_256_GCM_SHA384:ECDHE-RSA-AES128-GCM-SHA256';
        ssl_prefer_server_ciphers off;

        # Profile and model images - cached for performance
        location ~ ^/api/v1/(users/[^/]+/profile/image|models/model/profile/image)$ {
            proxy_pass http://open-webui:8080;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            # Cache images for 1 day
            expires 1d;
            add_header Cache-Control "public, max-age=86400";
        }

        location ~* ^/(auth|api|oauth|admin|signin|signup|signout|login|logout|sso)/ {
            proxy_pass http://open-webui:8080;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_read_timeout 10m;
            proxy_buffering off;
            proxy_cache off;
            client_max_body_size 100M;

            proxy_no_cache 1;
            proxy_cache_bypass 1;
            add_header Cache-Control "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0" always;
            add_header Pragma "no-cache" always;
            expires -1;
        }

        location ~* \.(css|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|eot)$ {
            proxy_pass http://open-webui:8080;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            # Cache static assets for 7 days
            expires 7d;
            add_header Cache-Control "public, immutable";
        }

        location / {
            proxy_pass http://open-webui:8080;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            # Extended timeout for long LLM completions (30 minutes)
            proxy_read_timeout 1800;
            proxy_send_timeout 1800;
            proxy_connect_timeout 1800;
            
            proxy_buffering off;
            proxy_cache off;
            client_max_body_size 100M;

            add_header Cache-Control "public, max-age=300, must-revalidate";
        }
    }
    ```

2. **启动所有服务**

    使用最终的安全配置启动 Nginx 和 Open WebUI：

    ```bash
    docker compose up -d
    ```

打开 `https://<YOUR_DOMAIN_NAME>`。

#### 第 4 步：自动续期证书 {#step-4-renew-the-certificate-automatically}

Let's Encrypt 证书会在 90 天后过期。添加一个 `cron` 任务来续期：

1. 打开 crontab 编辑器：

    ```bash
    sudo crontab -e
    ```

2. 添加以下行，以便每天凌晨 3:30 运行续期检查。只有当证书接近过期时，它才会执行续期。

    ```cron
    30 3 * * * /usr/bin/docker run --rm -v "<absolute_path>/ssl/certbot/conf:/etc/letsencrypt" -v "<absolute_path>/ssl/certbot/www:/var/www/certbot" certbot/certbot renew --quiet --webroot --webroot-path=/var/www/certbot && /usr/bin/docker compose -f "<absolute_path>/docker-compose.yml" exec -T nginx nginx -s reload
    ```
