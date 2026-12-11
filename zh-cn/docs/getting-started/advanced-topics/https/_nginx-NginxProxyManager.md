### Nginx Proxy Manager {#nginx-proxy-manager}

Nginx Proxy Manager (NPM) 通过 Web 界面管理 Nginx，并为你获取 Let's Encrypt 证书。你需要用 Docker 运行 Open WebUI，还需要一个域名（免费的 DuckDNS 子域名也可以）。

1. **启动 Nginx Proxy Manager。** 创建一个目录，将以下内容保存为 `docker-compose.yml`，然后运行 `docker compose up -d`：

    ```yaml
    services:
      app:
        image: 'jc21/nginx-proxy-manager:latest'
        restart: unless-stopped
        ports:
          - '80:80'
          - '81:81'
          - '443:443'
        volumes:
          - ./data:/data
          - ./letsencrypt:/etc/letsencrypt
    ```

2. **将域名指向代理。** 在 DNS 提供商处，将域名指向代理的 IP（例如 `192.168.0.6`）。使用 DuckDNS 时，还要从其控制面板复制 API 令牌。

3. **获取证书。** 打开 `http://192.168.0.6:81`，登录，并按提示设置管理员凭据。进入 **SSL Certificates > Add SSL Certificate > Let's Encrypt**，分别输入普通域名和通配符域名（例如 `hello.duckdns.org` 和 `*.hello.duckdns.org`）。选择 **Use a DNS challenge**，选中 DuckDNS，再以 `dns_duckdns_token=YOUR_TOKEN` 的格式粘贴令牌。保存。若验证失败，将传播等待时间提高到 120 秒。

4. **添加代理主机。** 进入 **Hosts > Proxy Hosts > Add Proxy Host**：
    - **Domain Names**：例如 `openwebui.hello.duckdns.org`。
    - **Scheme** 设为 `http`，**Forward Hostname / IP** 设为运行 Open WebUI 的机器，**Forward Port** 设为发布端口（例如 `-p 3000:8080` 对应的 `3000`）。
    - 启用 **Websockets Support**。
    - 在 **SSL** 选项卡选择证书，再启用 **Force SSL** 和 **HTTP/2 Support**。
    - 在 **Advanced** 选项卡，将以下内容粘贴到 **Custom Nginx Configuration**，以关闭流式响应缓冲、避免耗时较长的生成请求超时，并允许上传大文件：

    ```nginx
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 1800;
    proxy_send_timeout 1800;
    proxy_connect_timeout 1800;
    client_max_body_size 100M;
    ```

5. **设置公共 URL。** 在 Open WebUI 中打开**设置 > 常规**，将 **WebUI URL** 设为 `https://openwebui.hello.duckdns.org`。SSO 登录后的重定向和通知链接会使用此地址。

打开 `https://openwebui.hello.duckdns.org`。如果代理无法访问 Open WebUI，请检查本地防火墙软件（例如 Portmaster）是否阻止了容器间或端口间的流量。
