---
title: "欧拉(openEuler 22.03)系统中可道云网盘的安装示例"
keywords: 欧拉, openEuler
description: 在 OpenEuler 22.03 LTS 上从零安装 Nginx、PHP、MySQL 与 kodbox 的分步教程
---

<div id="openeuler" class="tab-pane fade in active" markdown="1">

## 概述 {: #overview data-alias="s-9a377ae"}

OpenEuler（openEuler，欧拉操作系统）是华为开源的服务器 Linux 发行版，与 CentOS/RHEL 兼容，适合部署可道云。

### 软件版本 {: #software-versions data-alias="s-5a24344"}

- **nginx** 1.21
- **php** 8.0
- **MySQL** 8.0
- **redis** 4.0

### 安装依赖环境 {: #install-dependencies data-alias="s-7ea5553"}

以下命令安装 Nginx、PHP、MySQL、Redis 及缩略图生成所需的 ImageMagick、ffmpeg：

```bash
yum install nginx
yum install php php-fpm php-mysqlnd php-zip php-gd php-mbstring php-xml php-pear php-bcmath php-intl
yum install mysql-server redis
systemctl enable nginx php-fpm mysqld redis
systemctl start nginx php-fpm mysqld redis

# 支持 pdf、视频等文件生成封面缩略图,支持视频转码
yum install ImageMagick ffmpeg
```

#### (可选)编译安装 ImageMagick {: #build-imagemagick data-alias="s-88e26fb"}

> 提示：
>
> - 对于HEIC格式的在线预览，需要手动编译ImageMagick以增加支持。

```bash
export PKG_CONFIG_PATH=/usr/local/lib/pkgconfig
yum remove ImageMagick -y
yum install gcc gcc-c++ autoconf make automake libtool libtool-ltdl-devel
yum install -y fftw fftw-devel fftw-devel bzip2-devel freetype-devel libjpeg-devel libpng-devel libtiff-devel giflib-devel zlib-devel ghostscript-devel djvulibre-devel libwmf-devel libX11-devel libXext-devel libXt-devel libxml2-devel librsvg2-devel OpenEXR-devel openjpeg2 openjpeg2-devel LibRaw LibRaw-devel

cd /usr/src/
git clone https://github.com/strukturag/libde265.git
git clone https://github.com/strukturag/libheif.git
git clone --depth 1 https://github.com/ImageMagick/ImageMagick.git

cd libde265/
mkdir build && cd build && cmake .. && make && make install
cd /usr/src/libheif/
mkdir build && cd build && cmake --preset=release .. && make && make install
cd /usr/src/ImageMagick
export PKG_CONFIG_PATH=/usr/local/lib64/pkgconfig:$PKG_CONFIG_PATH
./configure
make -j 8
make install
echo "/usr/local/lib64" > /etc/ld.so.conf.d/libheif.conf
ldconfig
identify --version
```

### NGINX {: #nginx}

`/etc/nginx/nginx.conf`需要注意的配置

```nginx
listen 80;              ##访问端口
root /var/www/html;     #改成自己的站点目录
server_name _;          #访问域名 '_'代表任何域名都能访问
```

需要添加的配置，以解析PHP

```nginx
location ~ [^/]\.php(/|$) {
    try_files $uri =404;
    fastcgi_pass unix:/run/php-fpm/www.sock;
    fastcgi_index index.php;
    set $path_info $fastcgi_path_info;
    set $real_script_name $fastcgi_script_name;
    if ($fastcgi_script_name ~ "^(.+?\.php)(/.+)$") {
        set $real_script_name $1;
        set $path_info $2;
    }
    fastcgi_param SCRIPT_FILENAME $document_root$real_script_name;
    fastcgi_param SCRIPT_NAME $real_script_name;
    fastcgi_param PATH_INFO $path_info;
    include fastcgi_params;
}
```

[Nginx 配置说明](/setup/nginx/)

### PHP {: #php}

配置参数调整

```bash
PHP_INI=/etc/php.ini
PHP_FPM=/etc/php-fpm.d/www.conf
sed -i \
   -e "s/max_execution_time = .*/max_execution_time = 3600/g" \
   -e "s/max_input_time = .*/max_input_time = 3600/g" \
   -e "s/memory_limit = .*/memory_limit = 512M/g" \
   -e "s/post_max_size = .*/post_max_size = 512M/g" \
   -e "s/upload_max_filesize = .*/upload_max_filesize = 512M/g" \
   ${PHP_INI}

sed -i \
   -e "s/pm.max_children = .*/pm.max_children = 100/g" \
   -e "s/pm.start_servers = .*/pm.start_servers = 10/g" \
   -e "s/pm.min_spare_servers = .*/pm.min_spare_servers = 10/g" \
   -e "s/pm.max_spare_servers = .*/pm.max_spare_servers = 50/g" \
   -e "s/;pm.max_requests = 500/pm.max_requests = 500/g" \
   -e "s/user = apache/user = nginx/g" \
   -e "s/group = apache/group = nginx/g" \
   -e "s/;listen.mode = 0660/listen.mode = 0666/g" \
   -e "s/;listen.owner = nobody/listen.owner = nginx/g" \
   -e "s/;listen.group = nobody/listen.group = nginx/g" \
   ${PHP_FPM}

chown -R root:nginx /var/lib/php
systemctl restart php-fpm
```

### MySQL {: #mysql}

这里需要使用 MySQL 命令行界面创建`KodBox`所使用的数据库用户和数据库。首次登录时，`KodBox`将创建数据库表。

要启动 MySQL 命令行模式，请使用以下命令：

```bash
sudo mysql
```

输入以下行，将`username`和`password`替换为适当的值，并使用 Enter 键确认：

```sql
CREATE USER 'username'@'localhost' IDENTIFIED BY 'password';
CREATE DATABASE IF NOT EXISTS kodbox CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
GRANT ALL PRIVILEGES ON kodbox.* TO 'username'@'localhost';
FLUSH PRIVILEGES;
```

### Redis {: #redis}

由于系统默认不包含`php-redis`扩展，这里需要手动编译，执行

```bash
yum install git php-devel make -y
git clone https://github.com/phpredis/phpredis.git
cd phpredis
phpize
./configure
make && make install
```

示例输出：

```text
Installing shared extensions:     /usr/lib64/php/modules/
```

继续执行：

```bash
echo "extension=redis.so" > /etc/php.d/20-redis.ini
systemctl restart php-fpm
```

#### 安装 KodBox {: #install-kodbox data-alias="s-fcb0101"}

关闭selinux

```bash
setenforce 0
sed -i "s/SELINUX=enforcing/SELINUX=disabled/g" /etc/selinux/config
```

下载最新版本的kodbox安装包，解压到站点目录

```bash
yum install -y unzip
cd /var/www/html/
curl -L "https://api.kodcloud.com/?app/version&download=server.link" -o kodbox.zip
unzip kodbox.zip && rm -f kodbox.zip
chown -R nginx:nginx /var/www/html
chmod -R 755 /var/www/html
systemctl restart nginx
```

设置防火墙

```bash
firewall-cmd --zone=public --add-port=80/tcp --permanent
firewall-cmd --reload
```

然后在浏览器访问[安装向导](./start.md), 完成系统初始化步骤。

</div>
