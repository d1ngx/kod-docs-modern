---
title: "核心概念导览"
type: explanation
edition: ["开源版", "企业版", "teamOS"]
keywords: ["核心概念", "架构原理", "虚拟文件系统", "权限模型", "插件架构", "同步机制"]
description: "理解 KodBox 底层设计逻辑：虚拟文件系统与存储托管权衡、四层细粒度权限优先级，以及插件与多端同步架构。"
---

本栏目属于 Diátaxis 的 **核心原理（Explanation）** 象限，专注讲清 KodBox 背后的设计取舍与运行机制，不夹杂冗长的逐行安装命令。在规划生产存储、设计企业部门权限或排查疑难问题前，先理解这三篇概念文档能少走大量弯路。

## 核心概念地图 {: #concepts-map data-alias="s-db63f45"}

| 概念专题 | 核心解答的问题 | 推荐阅读时机 |
| --- | --- | --- |
| [虚拟文件系统与存储托管原理](/concepts/storage-architecture/) | 为什么不能在宿主机直接改 `data/files`？删除文件后为何 S3/OSS 还在？托管存储与直接挂载目录怎么选？ | 部署前规划存储、对接对象存储或 NAS 共享目录前 |
| [组织架构与细粒度权限模型](/concepts/permissions-model/) | 系统角色、部门权限、文档权限与外链冲突时谁生效？为何外挂存储普通员工看不到？ | 设计企业组织架构与跨部门协作策略前 |
| [插件机制与多端同步架构](/concepts/plugins-and-sync/) | WebDAV 服务端和外部挂载有何区别？如何在客户端文件同步和 WebDAV 挂载之间选择？ | 规划全员同步方案与评估插件扩展前 |

## 相关实战入口 {: #practical-guides data-alias="s-e6e5d01"}

- 准备开始搭建：[1. 规划部署](/setup/planning/)
- 查阅存储与插件配置：[存储策略选型总表](/admin/storage-matrix/)
- 遇到具体报错：[告警与报错字典](/operations/error-dictionary/)
