/**
 * 图片自动压缩监听服务
 *
 * 监听 input/ 目录，检测到新增图片后自动压缩并输出到 output/。
 * 支持格式：jpg / jpeg / png / webp
 *
 * 使用方式：
 *   node index.js
 *
 * 依赖：
 *   - sharp     图片压缩（基于 libvips）
 *   - chokidar  文件系统监听
 */

const sharp = require("sharp"); // 图片压缩引擎，基于 libvips，速度快于 ImageMagick
const chokidar = require("chokidar"); // 跨平台文件监听，修复了原生 fs.watch 的诸多 bug
const path = require("path"); // 路径拼接与解析（Node 内置）
const fs = require("fs"); // 文件读写与检查（Node 内置）

// ANSI 颜色工具，\x1b[Xm 设置颜色，\x1b[0m 重置
const c = {
  reset: (s) => `\x1b[0m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
};

const INPUT_DIR = "./input"; // 监听目录：用户把图片拖进来的地方
const OUTPUT_DIR = "./output"; // 输出目录：压缩后的图片存放位置

// 将字节数格式化为合适的单位（B / KB / MB / GB）
function formatSize(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)}KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)}MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)}GB`;
}

// 程序启动时确保目录存在，避免后续操作报错，省去用户手动创建
if (!fs.existsSync(INPUT_DIR)) fs.mkdirSync(INPUT_DIR);
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);

console.log(c.bold(c.cyan("🚀 图片自动压缩监听服务已启动...")));
console.log(c.dim(`📂 监听目录: ${path.resolve(INPUT_DIR)}`));
console.log(c.dim(`💡 将图片拖入 input/ 文件夹，压缩结果自动保存至 output/`));

/**
 * 监听 input/ 目录的文件新增事件。
 *
 * awaitWriteFinish 确保文件完整写入后再触发，避免读取到不完整的文件。
 */
const watcher = chokidar.watch(INPUT_DIR, {
  ignored: /(^|[\/\\])\../, // 忽略以 . 开头的隐藏文件（如 .DS_Store）
  persistent: true, // 保持进程运行，不因无事件而自动退出
  awaitWriteFinish: {
    stabilityThreshold: 1000, // 文件大小连续 1s 无变化才触发，防止读到写到一半的大文件
    pollInterval: 100, // 每 100ms 检查一次文件大小是否稳定
  },
});

/**
 * 处理新增图片文件：压缩后写入 output/。
 *
 * 压缩策略：
 *   - jpg/jpeg：mozjpeg 编码，quality 80
 *   - png：调色板模式，quality 80
 *   - webp：sharp 默认参数
 *
 * @param {string} filePath - 新增文件的绝对路径
 */
watcher.on("add", async (filePath) => {
  const ext = path.extname(filePath).toLowerCase(); // 取扩展名并转小写，统一处理 .JPG/.jpg 等情况
  const fileName = path.basename(filePath); // 取文件名（含扩展名），用于构造输出路径

  // 非支持格式直接跳过，早返回避免后续代码嵌套
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) return;

  const outputPath = path.join(OUTPUT_DIR, fileName); // 拼接输出路径，文件名与原始一致

  // 已存在说明上次启动时已处理过，跳过避免重启后重复压缩
  if (fs.existsSync(outputPath)) {
    console.log(c.yellow(`⏭️  已处理过，跳过: ${fileName}`));
    return;
  }

  console.log(c.cyan(`\n📸 发现新图片: ${fileName}`));

  try {
    // rotate() 无参数时依据 EXIF 方向标签自动矫正旋转，防止手机竖拍照片压缩后横置
    let transform = sharp(filePath).rotate();

    // 不同格式使用不同压缩参数，mozjpeg 是 jpeg 的高压缩率编码器
    if (ext === ".jpg" || ext === ".jpeg") {
      transform = transform.jpeg({ quality: 80, mozjpeg: true });
    } else if (ext === ".png") {
      transform = transform.png({ palette: true, quality: 80 }); // palette 启用调色板模式，减少颜色数以降低体积
    }
    // webp 使用 sharp 默认参数，无需额外配置

    await transform.toFile(outputPath); // 真正执行压缩并写入

    const originalBytes = fs.statSync(filePath).size;
    const compressedBytes = fs.statSync(outputPath).size;
    const oldSize = formatSize(originalBytes); // 原始文件大小，自动选单位
    const newSize = formatSize(compressedBytes); // 压缩后大小，自动选单位

    console.log(c.green(c.bold("✨ 压缩完成！")));
    // 压缩率 = 1 - 新体积/旧体积，乘 100 转百分比
    console.log(
      c.dim(`📉 体积: ${oldSize} -> ${newSize} `) +
        c.green(`(${((1 - compressedBytes / originalBytes) * 100).toFixed(1)}% OFF)`),
    );
    console.log(c.dim(`📁 输出目录: ${path.resolve(outputPath)}`));
  } catch (err) {
    console.error(c.red(c.bold(`❌ 压缩失败: ${err.message}`))); // 捕获异常并打印，不影响后续文件的处理
  }
});
