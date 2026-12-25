# Fit Check · STL 孔位复核

Open **public/fit.html** locally or follow the Fit Check link in Studio’s export dialog. No account or API key is required. Drop a binary STL and enter the dimensions from the drawing. Changing a target only changes the comparison. Saving the original copies the input bytes.

用浏览器打开 **public/fit.html** 或工作台导出窗口的 Fit Check。拖入二进制 STL，按设计图输入尺寸。修改目标值只会重新比较，不修改零件。保存原件会复制输入文件。

## Agent / CI

From the repository root, use Node 22 or later. The CLI only needs cli.mjs and measure.mjs. Arguments are file, width, height, thickness, horizontal pitch, diameter and tolerance, all in millimetres.

~~~sh
node fit/cli.mjs fit/stale.stl 80 30 6 64 4 0.1
node fit/cli.mjs fit/revB.stl 80 30 6 64 4 0.1
~~~

The first command should exit 1 with a measured pitch of 44. The second should exit 0 with a pitch of 64. Exit 2 means invalid input or unsupported geometry. Treat it as inconclusive. Parse stdout as JSON only on 0 or 1. Compare against an independent drawing, never a target inferred from the same export.

退出码 0 表示八项尺寸通过，1 表示存在超差，2 表示输入错误或无法判定。参数依次为文件、板宽、板高、板厚、水平孔距、孔径、公差。请从独立设计图读出目标值。板左下角为基准，目标孔沿横向对称且纵向居中。

## Scope

- Axis-aligned rectangular plate in XY, two straight Z bores, no chamfers. Closed, consistently wound binary STL with exact shared vertices, two Z levels, regular circular rings of at least 16 vertices, two triangles per wall edge. Maximum 40,000 triangles. Coordinates are interpreted as mm. No rotation inference.
- The eight checks cover width, height, thickness, horizontal pitch, two Euclidean center errors from the lower-left datum and two vertex-circle diameters. The inscribed diameter is informational. A polygonal bore can be tighter than its nominal diameter.
- 仅核对所列尺寸。只支持 XY 轴对齐、沿 Z 方向有两个直通圆孔的矩形板。孔径为顶点圆直径，内切直径仅供参考。不能据此判断实物装配、打印公差、材料强度或任意网格的可制造性。
- Run npm ci, npm run fit and npm run test:fit to regenerate fixtures with Sculta WASM and test against an independently triangulated mesh. Source lives in fit/. The offline HTML is generated.
- Inspired by [Sculta issue 915](https://github.com/wrong-nebula/sculta/issues/915). The stale pitch is an intentional negative control, not evidence of an engine bug.
