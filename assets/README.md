Place the DeepSeek shortcut icon here as `deepseek.ico`.

The install.ps1 script uses `config\config.json` -> `shortcut.icon`
(`assets\deepseek.ico` by default). If the file is missing, the shortcut falls
back to the generic shortcut icon and a warning is printed; the config path is
always used once the file exists.

## How to obtain a DeepSeek .ico

Windows shortcut (.lnk) icons must be `.ico` files — the repo's `favicon.svg`
and `wordmark.svg` cannot be used directly.

Recommended sources:

1. **Official favicon conversion** — grab the official favicon and convert
   `svg` -> `ico` at https://favicon.io/favicon-converter/ or
   https://icoconvert.com/ (upload the SVG, choose at least 256x256, save as
   `.ico`).
2. **ImageMagick** (if installed): `magick favicon.svg -define icon:auto-resize=16,32,48,64,128,256 deepseek.ico`.
3. **Inkscape + ImageMagick** for a crisp multi-size `.ico`.

Once you place `deepseek.ico` here, run `install.ps1` again to update the
desktop shortcut with the new icon.
