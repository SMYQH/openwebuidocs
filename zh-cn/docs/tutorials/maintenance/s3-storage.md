---
sidebar_position: 40
title: "S3 存储"
---

# 🪣 切换到 S3 存储 {#switching-to-s3-storage}

本指南介绍如何将 Open WebUI 配置中默认的 `local` 存储切换为 Amazon S3。

## 前提条件 {#prerequisites}

在学习本教程之前，您需要具备以下条件：

- 一个有效的 AWS 账户
- AWS Access Key 和 Secret Key，或默认 AWS 凭据链可找到的其他凭据（例如 IAM 角色）
- 在 S3 中创建和上传对象所需的 AWS IAM 权限
- 已在系统上安装 Docker

## 什么是 Amazon S3 {#what-is-amazon-s3}

Amazon S3 是 AWS 的对象存储服务。更多信息见[Amazon S3 官方页面](https://aws.amazon.com/s3/)。

# 配置方法 {#how-to-set-up}

## 1. 所需环境变量 {#1-s3-environment-variables}

要配置此选项，请准备以下环境变量（仅 `S3_BUCKET_NAME` 为必需项，见第 2 步）：

| **Open-WebUI 环境变量** | **示例值** |
|-------------------------------------|---------------------------------------------|
| `S3_ACCESS_KEY_ID` | ABC123 |
| `S3_SECRET_ACCESS_KEY` | SuperSecret |
| `S3_ENDPOINT_URL`                   | https://s3.us-east-1.amazonaws.com          |
| `S3_REGION_NAME` | us-east-1 |
| `S3_BUCKET_NAME` | my-awesome-bucket-name |

- S3_ACCESS_KEY_ID：您 AWS 账户访问密钥的标识符，可在 AWS 管理控制台或 AWS CLI 中创建访问密钥时获取。
- S3_SECRET_ACCESS_KEY：AWS 访问密钥对的密钥部分，在 AWS 中创建访问密钥时提供，请妥善保存。
- S3_ENDPOINT_URL：指向 S3 服务端点的 URL，通常可在 AWS 服务文档或账户设置中找到。
- S3_REGION_NAME：S3 存储桶所在的 AWS 区域，例如 "us-east-1"，可在 AWS 管理控制台的 S3 存储桶详情中查看。
- S3_BUCKET_NAME：您在 AWS 中创建存储桶时指定的唯一名称。

有关可用 S3 端点 URL 的完整列表，请参阅：[Amazon S3 常规端点](https://docs.aws.amazon.com/general/latest/gr/s3.html)

有关所有 `Cloud Storage` 配置选项，请参阅 [Open-WebUI 云存储配置](/reference/env-configuration#cloud-storage) 文档。

## 2. 运行 Open-WebUI {#2-run-open-webui}

启动 Open-WebUI 实例前，还需要设置最后一个环境变量 `STORAGE_PROVIDER`。它告诉 Open-WebUI 使用哪个存储提供商。`STORAGE_PROVIDER` 的默认值为 `local`。空值或未知值会导致启动中止并报告“Unsupported storage provider”。使用 `s3` 时，每个上传文件都会先写入 `/app/backend/data/uploads` 再复制到存储桶，每次读取也会将对象下载回此处，因此仍然需要本地数据卷。

| **存储提供商** | **类型** | **描述** | **默认值** |
|----------------------|----------|-------------------------------------------------------------------------------------------------|-------------|
| `local`              | str      | 文件保留在 `/app/backend/data/uploads` 下                                                    | 是         |
| `s3`                 | str      | 使用 S3 客户端库及 Amazon S3 存储中提到的相关环境变量         | 否          |
| `gcs`                | str      | 使用 GCS 客户端库及 Google Cloud Storage 中提到的相关环境变量     | 否          |
| `azure`              | str      | 使用 Azure Blob Storage 客户端，配合 `AZURE_STORAGE_ENDPOINT` 与 `AZURE_STORAGE_CONTAINER_NAME`，以及 `AZURE_STORAGE_KEY`；若不提供该密钥则使用默认的 Azure 凭据 | 否          |

要使用 Amazon S3，需将 `STORAGE_PROVIDER` 设为 `s3`（必须完全匹配小写拼写），并配置第 1 步准备的环境变量。仅 `S3_BUCKET_NAME` 为必需项，通常也需要 `S3_REGION_NAME`。如果未设置 `S3_ACCESS_KEY_ID` 和 `S3_SECRET_ACCESS_KEY`，系统会使用默认 AWS 凭据链，例如 IAM 角色。`S3_ENDPOINT_URL` 仅在使用 S3 兼容服务时需要。还可设置 `S3_KEY_PREFIX`、`S3_ADDRESSING_STYLE`（MinIO 风格的端点使用 `path`）、`S3_USE_ACCELERATE_ENDPOINT` 和 `S3_ENABLE_TAGGING`。

这里还将 `ENV` 设置为 "dev"，这样可以查看 Open-WebUI 的 Swagger 文档，以便进一步测试并确认 S3 存储配置是否正常工作。

```sh
docker run -d \
  -p 3000:8080 \
  -v open-webui:/app/backend/data \
  -e STORAGE_PROVIDER="s3" \
  -e S3_ACCESS_KEY_ID="ABC123" \
  -e S3_SECRET_ACCESS_KEY="SuperSecret" \
  -e S3_ENDPOINT_URL="https://s3.us-east-1.amazonaws.com" \
  -e S3_REGION_NAME="us-east-1" \
  -e S3_BUCKET_NAME="my-awesome-bucket-name" \
  -e ENV="dev" \
  --name open-webui \
  ghcr.io/open-webui/open-webui:main
```

## 3. 测试配置 {#3-test-the-set-up}

现在 Open-WebUI 已经运行，让我们上传一个简单的 `Hello, World` 文本文件来测试配置。

![在 Open-WebUI 中上传文件](/images/tutorials/amazon-s3/amazon-s3-upload-file.png)

并确认我们能从所选 LLM 获得响应。

![在 Open-WebUI 中获取响应](/images/tutorials/amazon-s3/amazon-s3-oui-response.png)

Open-WebUI 中看起来一切正常。接下来通过 AWS 管理控制台确认文本文件已上传并保存在指定的 S3 存储桶中。现在可以在存储桶中看到该文件。对象名称由上传的文件名（`hello.txt`）和前置的唯一 ID（`<file-id>_hello.txt`，如有设置则位于 `S3_KEY_PREFIX` 下）组成。Open-WebUI 通过此方式跟踪所有上传的文件。

![S3 存储桶中的对象](/images/tutorials/amazon-s3/amazon-s3-object-in-bucket.png)

通过 Open-WebUI 的 Swagger 文档，使用文件的唯一 ID（4405fabb-603e-4919-972b-2b39d6ad7f5b）查找并查看其详情：

![按 ID 查看文件](/images/tutorials/amazon-s3/amazon-s3-get-file-by-id.png)
