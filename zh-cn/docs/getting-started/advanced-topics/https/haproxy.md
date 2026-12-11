---
sidebar_position: 8
title: "使用 HAProxy 的 HTTPS"
---

# 如何使用 HAProxy 通过 HTTPS 提供 Open WebUI？ {#how-do-i-serve-open-webui-over-https-with-haproxy}

HAProxy 适合已经使用它或需要在多个 Open WebUI 实例间均衡流量的部署。以下配置使用 Let's Encrypt 证书终止 TLS，并将一个子域名的请求转发到 Open WebUI。安装 HAProxy 和 certbot：

```shell
sudo apt install haproxy certbot openssl -y   # Debian, Ubuntu
sudo dnf install haproxy certbot openssl -y   # RHEL, Fedora
```

## haproxy.cfg 中要写什么？ {#what-goes-in-haproxycfg}

将 `/etc/haproxy/haproxy.cfg` 替换为以下内容。将 `chat.example.com` 改成你的主机名，将 `127.0.0.1:8080` 改为 Open WebUI 的监听地址。

```shell
global
    log         127.0.0.1 local2
    chroot      /var/lib/haproxy
    pidfile     /var/run/haproxy.pid
    maxconn     4000
    user        haproxy
    group       haproxy
    daemon
    tune.ssl.default-dh-param 2048

defaults
    mode                    http
    log                     global
    option                  httplog
    option                  dontlognull
    option                  http-server-close
    option                  redispatch
    option                  h2-workaround-bogus-websocket-clients
    retries                 3
    timeout http-request    300s
    timeout queue           2m
    timeout connect         120s
    timeout client          10m
    timeout server          10m
    timeout http-keep-alive 120s
    timeout check           10s
    maxconn                 3000

frontend web
    bind 0.0.0.0:80
    bind 0.0.0.0:443 ssl crt /etc/haproxy/certs/

    # Let's Encrypt validation
    acl letsencrypt-acl path_beg /.well-known/acme-challenge/
    use_backend letsencrypt-backend if letsencrypt-acl

    # Redirect plain HTTP to HTTPS
    http-request redirect scheme https code 301 if !{ ssl_fc } !letsencrypt-acl

    acl chat-acl hdr(host) -i chat.example.com
    use_backend owui_chat if chat-acl

backend letsencrypt-backend
    server letsencrypt 127.0.0.1:8688

backend owui_chat
    option forwardfor
    option httpchk GET /health
    http-request set-header X-Forwarded-Proto https if { ssl_fc }
    server chat 127.0.0.1:8080 check
```

以下是此配置满足[反向代理要求](/getting-started/advanced-topics/https/requirements)的方式：

- HAProxy 会在 `mode http` 下转发 WebSocket 升级请求，并且不会缓冲流式响应。
- `option h2-workaround-bogus-websocket-clients` 使 HAProxy 不再向浏览器宣告支持 HTTP/2 上的 WebSocket，从而避免连接卡住。浏览器会改用 HTTP/1.1 升级。
- `option forwardfor` 和 `X-Forwarded-Proto` 所在行向 Open WebUI 提供客户端 IP 和协议。HAProxy 原样传递 `Host`。
- 客户端和服务器均使用 10 分钟的超时，适用于耗时较长的请求。HAProxy 没有设置请求体大小上限。

如上所示，通过 Open WebUI 专用主机名的根路径提供服务。该应用无法在 `/chat` 等子路径下运行。

要在多个实例间均衡流量，请为 `owui_chat` 添加更多 `server` 行。每个实例均需设置 `WEBSOCKET_MANAGER=redis` 和 `REDIS_URL`，使用共享数据库及相同的 `WEBUI_SECRET_KEY`（参见[扩展部署](/getting-started/advanced-topics/scaling)）。

## 如何获取证书？ {#how-do-i-get-the-certificate}

80 和 443 端口的流量必须能够到达 HAProxy，且 DNS 记录必须指向它。在家中部署时，请在路由器上转发这两个端口。

1. 如果 `/etc/haproxy/certs/` 中没有证书，HAProxy 就无法启动，因此先创建占位证书：

    ```shell
    sudo mkdir -p /etc/haproxy/certs
    openssl req -x509 -newkey rsa:2048 -keyout /tmp/haproxy.key -out /tmp/haproxy.crt -days 3650 -nodes -subj "/CN=localhost"
    cat /tmp/haproxy.crt /tmp/haproxy.key | sudo tee /etc/haproxy/certs/haproxy.pem > /dev/null
    ```

2. 检查配置并启动 HAProxy：

    ```shell
    sudo haproxy -c -f /etc/haproxy/haproxy.cfg
    sudo systemctl enable --now haproxy
    ```

3. 向 Let's Encrypt 注册一次，再申请证书。certbot 在 HAProxy 后面的 8688 端口响应验证请求：

    ```shell
    sudo certbot register --agree-tos --email you@example.com --non-interactive
    sudo certbot certonly -n --standalone --preferred-challenges http --http-01-port 8688 -d chat.example.com
    ```

4. HAProxy 要求证书和密钥位于同一个文件中：

    ```shell
    DOMAIN=chat.example.com
    sudo sh -c "cat /etc/letsencrypt/live/$DOMAIN/fullchain.pem /etc/letsencrypt/live/$DOMAIN/privkey.pem > /etc/haproxy/certs/$DOMAIN.pem"
    sudo chmod 600 /etc/haproxy/certs/$DOMAIN.pem
    sudo systemctl reload haproxy
    ```

certbot 的续期计时器会续期证书，但在重新生成合并文件之前，HAProxy 会继续使用旧文件。将第 4 步的命令放入 `/etc/letsencrypt/renewal-hooks/deploy/` 下的脚本，让它们在每次续期后运行。

[HAProxy Manager](https://github.com/shadowdao/haproxy-manager) 是社区维护的容器，可替你生成此配置并管理证书。请勿公开暴露它的 8000 端口。
