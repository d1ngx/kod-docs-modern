---
title: "封面预览组件安装 - imaginary"
type: how-to
edition: ["开源版", "企业版", "teamOS"]
keywords: ["imaginary", "封面生成", "缩略图", "文件封面", "在线预览", "ImageMagick", "fileThumb"]
description: "使用 Docker 部署 imaginary 服务，加速 KodBox 文件封面与缩略图生成，并在封面生成插件中完成对接。"
---

本指南说明如何用 Docker 部署 imaginary，并把它接到 KodBox 的「文件封面生成」插件。imaginary 是高性能、无状态的图像处理服务，用于缩放、裁剪和格式转换；KodBox 配合它能显著提升封面图生成效率，对象存储上的图片封面尤其明显。

> **提示**
>
> - ARM 版本使用 `registry.cn-hangzhou.aliyuncs.com/kodcloud/imaginary:arm64`
> - 龙芯版本使用 `registry.cn-hangzhou.aliyuncs.com/kodcloud/imaginary:loongarch64`
> - imaginary 默认占用 `9000` 端口。若同机已部署 MinIO，请改映射其他宿主机端口，避免冲突。

## 前置条件 {: #prerequisites}

- 已正常运行 KodBox，并在插件中心启用 **文件封面生成**。
- 服务器已安装 Docker；建议预留约 4 GB 内存、4 核 CPU 给 imaginary。
- 图片、文档封面仍依赖 ImageMagick / FFmpeg 处理部分格式；视频封面继续走 FFmpeg。安装说明见 [依赖环境配置优化](/setup/others/#psd-preview)。

## 使用 Docker 安装 imaginary {: #install-imaginary}

```bash
docker run -itd -p 9000:9000 --name imaginary -m 4g --cpus=4 --restart always --tmpfs /tmp:size=1024m \
  registry.cn-hangzhou.aliyuncs.com/kodcloud/imaginary \
  -enable-url-source \
  -concurrency 15 \
  -max-allowed-resolution 500 \
  -key your_api_key_here
```

参数说明：

- `-m 4g --cpus=4`：限制最大可用资源为 4 GB 内存、4 核 CPU。
- `--tmpfs /tmp:size=1024m`：强制 tmp 走内存（不留缓存）。
- `-enable-url-source`：允许从 URL 拉取图像。对象存储场景需要开启此项。
- `-concurrency`：处理并发数。
- `-max-allowed-resolution`：最大允许像素，单位 MP。
- `-key`：API 认证密钥。请替换 `your_api_key_here`；若启用密钥，插件侧需填写同一密钥。

或者使用 `compose.yml`：

```yaml
services:
  imaginary:
    image: registry.cn-hangzhou.aliyuncs.com/kodcloud/imaginary:latest
    container_name: imaginary
    restart: always
    ports:
      - 127.0.0.1:9000:9000
    environment:
      - PORT=9000
    tmpfs:
      - /tmp:size=1024m
    command: >
      -enable-url-source
      -concurrency 15
      -max-allowed-resolution 500
    deploy:
      resources:
        limits:
          memory: 4096M  # 等价于 -m 4g
          cpus: '4.0'    # 等价于 --cpus=4
```

完整运行参数请参考 [h2non/imaginary](https://github.com/h2non/imaginary)。

Compose 示例把端口绑定在 `127.0.0.1`，适合 KodBox 与 imaginary 同机部署。若两者不在同一台机器，请改为内网可达地址，并限制来源 IP。

## 在封面生成插件中填写接口地址 {: #configure-plugin}

进入 **后台管理 → 插件中心 → 文件封面生成**，将服务方式切换为 **Imaginary**，启用服务，并填写接口地址：

- KodBox 以传统 LNMP / 宝塔部署、imaginary 在宿主机监听 `9000` 时，填 `http://127.0.0.1:9000`
- KodBox 与 imaginary 在同一 Docker Compose 网络中时，填 `http://imaginary:9000`（见 [Docker Compose 部署示例](/setup/docker/)）
- 跨机部署时填 `http://[IP]:9000`

若启动参数包含 `-key`，点击 **更多**，把同一密钥填入 API Key。

![文件封面生成插件中的 Imaginary 配置](/setup/images/imaginary.png){:width="500px"}

## 验证配置是否生效 {: #verify}

- 在插件页点击 **连接测试**，确认检测通过。
- 打开包含图片的目录，确认封面能正常生成。
- 若使用对象存储，再抽查一张存储桶内的图片封面，确认无需把原图整文件拉回 KodBox 也能出图。

## 相关延伸 {: #related-guides}

- ImageMagick 与 FFmpeg：[依赖环境配置优化](/setup/others/#psd-preview)
- 对象存储对接：[多云对象存储实战](/admin/storage-s3/)
- 端口清单：[网络端口与反向代理配置总表](/reference/ports-and-proxy/)
