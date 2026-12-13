#!/usr/bin/env python3
"""从模板生成一个 3D 浮空照片墙相册目录。

用法:
    python scaffold_album.py <目标目录> [--title 标题] [--kicker 小英文] [--subtitle 副标题] [--footer 页脚]

行为:
    - 把 assets/template 整体复制到目标目录（不覆盖已存在的 index.html）
    - 创建空的 photos 子目录
    -- 可选参数会写入 assets/config.js 的对应文字字段
"""
import argparse
import re
import shutil
import sys
from pathlib import Path

TEMPLATE = Path(__file__).resolve().parent.parent / "assets" / "template"


def set_kv(cfg_text: str, key: str, value: str) -> str:
    value = value.replace("\\", "\\\\").replace('"', '\\"')
    pattern = rf'{key}: ".*"'
    if not re.search(pattern, cfg_text):
        raise ValueError(f"config.js 中未找到字段 {key}")
    return re.sub(pattern, f'{key}: "{value}"', cfg_text, count=1)


def main() -> int:
    ap = argparse.ArgumentParser(description="生成 3D 浮空照片墙相册目录")
    ap.add_argument("target", help="相册目标目录，例如 D:\\TeleAgent输出\\新相册")
    ap.add_argument("--title", help="主标题（大字）")
    ap.add_argument("--kicker", help="标题上方的小英文")
    ap.add_argument("--subtitle", help="副标题，留空则只显示张数")
    ap.add_argument("--footer", help="页脚一句话")
    args = ap.parse_args()

    if not TEMPLATE.is_dir():
        sys.exit(f"模板缺失: {TEMPLATE}")

    target = Path(args.target).expanduser().resolve()
    if (target / "index.html").exists():
        sys.exit(f"目标已存在 index.html，拒绝覆盖: {target}")

    target.mkdir(parents=True, exist_ok=True)
    shutil.copytree(TEMPLATE, target, dirs_exist_ok=True)
    (target / "photos").mkdir(exist_ok=True)

    overrides = {
        "title": args.title,
        "kicker": args.kicker,
        "subtitle": args.subtitle,
        "footer": args.footer,
    }
    to_write = {k: v for k, v in overrides.items() if v is not None}
    if to_write:
        cfg_path = target / "assets" / "config.js"
        cfg = cfg_path.read_text(encoding="utf-8")
        for key, value in to_write.items():
            cfg = set_kv(cfg, key, value)
        cfg_path.write_text(cfg, encoding="utf-8")

    file_count = sum(1 for p in target.rglob("*") if p.is_file())
    print(f"OK: 相册已生成 -> {target}")
    print(f"模板文件 {file_count} 个，photos 目录已创建（空）")
    print("下一步: 把照片放进 photos\\ -> 双击 重建相册.cmd -> 双击 打开相册.cmd")
    return 0


if __name__ == "__main__":
    sys.exit(main())