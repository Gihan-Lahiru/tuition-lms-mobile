import sys
import os
from PIL import Image

def generate_icons(source_image_path, target_dirs):
    """
    Generates all standard PWA, iOS, and Web Favicon icons from a master image.
    Outputs:
      - icon-192.png (192x192)
      - icon-512.png (512x512)
      - icon-maskable-192.png (192x192 with safe-zone margin)
      - icon-maskable-512.png (512x512 with safe-zone margin)
      - logo.png (512x512)
      - mw-learn.png (512x512)
      - favicon.png (64x64)
      - favicon-32.png (32x32)
    """
    if not os.path.exists(source_image_path):
        print(f"Error: Source image not found at {source_image_path}", file=sys.stderr)
        sys.exit(1)

    src = Image.open(source_image_path).convert("RGBA")

    # Generate standard square icon
    def make_square(img, size):
        res = img.copy()
        res.thumbnail((size, size), Image.Resampling.LANCZOS)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        offset = ((size - res.width) // 2, (size - res.height) // 2)
        out.paste(res, offset, res)
        return out

    # Generate maskable icon (padded by ~15% safe zone on all edges)
    def make_maskable(img, size):
        safe_size = int(size * 0.75)
        res = img.copy()
        res.thumbnail((safe_size, safe_size), Image.Resampling.LANCZOS)
        out = Image.new("RGBA", (size, size), (3, 7, 18, 255)) # sleek dark backing for maskable
        offset = ((size - res.width) // 2, (size - res.height) // 2)
        out.paste(res, offset, res)
        return out

    icon_512 = make_square(src, 512)
    icon_192 = make_square(src, 192)
    icon_mask_512 = make_maskable(src, 512)
    icon_mask_192 = make_maskable(src, 192)
    fav_64 = make_square(src, 64)
    fav_32 = make_square(src, 32)

    for target_dir in target_dirs:
        os.makedirs(target_dir, exist_ok=True)
        icon_512.save(os.path.join(target_dir, "icon-512.png"), "PNG")
        icon_512.save(os.path.join(target_dir, "logo.png"), "PNG")
        icon_512.save(os.path.join(target_dir, "mw-learn.png"), "PNG")
        icon_192.save(os.path.join(target_dir, "icon-192.png"), "PNG")
        icon_mask_512.save(os.path.join(target_dir, "icon-maskable-512.png"), "PNG")
        icon_mask_192.save(os.path.join(target_dir, "icon-maskable-192.png"), "PNG")
        fav_64.save(os.path.join(target_dir, "favicon.png"), "PNG")
        fav_32.save(os.path.join(target_dir, "favicon-32.png"), "PNG")
        print(f"Icons generated in: {target_dir}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python generate_pwa_icons.py <source_image> [target_dir1 target_dir2 ...]")
        sys.exit(1)
    
    source = sys.argv[1]
    dirs = sys.argv[2:] if len(sys.argv) > 2 else ["."]
    generate_icons(source, dirs)
