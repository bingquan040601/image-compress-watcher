# 图片自动压缩工具

监听指定目录，检测到新增图片后自动压缩并输出到另一个目录。拖进去即压缩，无需手动操作。

## 特性

- 自动监听 `input/` 目录，新增图片立即触发压缩
- 支持 JPG / JPEG / PNG / WebP 格式
- 压缩率高：JPG 使用 mozjpeg 编码，PNG 使用调色板模式
- 重启服务后自动跳过已处理的文件，不重复压缩
- 实时显示压缩前后体积与压缩率

## 环境要求

- Node.js >= 16

## 安装

```bash
npm install
```

## 使用

```bash
node index.js
```

启动后把图片拖入 `input/` 目录，压缩结果自动输出到 `output/`。

```
🚀 图片自动压缩监听服务已启动...
📂 监听目录: /your/path/input

📸 发现新图片: photo.jpg
✨ 压缩完成！
📉 体积: 3.20MB -> 1.47MB (54.1% OFF)
```

## 目录结构

```
├── input/       # 放入待压缩的原始图片
├── output/      # 压缩结果输出目录
├── index.js
└── package.json
```

## 压缩策略

| 格式 | 策略 |
|------|------|
| JPG / JPEG | mozjpeg 编码，quality 80 |
| PNG | 调色板模式，quality 80 |
| WebP | sharp 默认参数 |

## 依赖

| 包 | 用途 |
|---|---|
| [sharp](https://github.com/lovell/sharp) | 图片压缩，基于 libvips |
| [chokidar](https://github.com/paulmillr/chokidar) | 跨平台文件监听 |