# Silhouettes for Scale

A [PhysCAD](https://physcad.io) plugin that shows real-world silhouettes, from a bacterium to the Sun, at the 3D view's current zoom. A glance tells you how big your model really is.

![Now and wanted](docs/now-vs-wanted.png)

**Left:** what the plugin can do today, a floating panel. **Right:** where it belongs, on the 3D view itself. PhysCAD's plugin API has no transparent overlay and no zoom event yet, so the panel polls the camera and the scale is approximate. If you'd like the version on the right, please say so in PhysCAD's feature requests.

## Install

Download `silhouettes-for-scale.physcadplugin` from [Releases](../../releases) and open it in PhysCAD. Or point *Developer: load from folder* at `plugin/`.

The toolbar button shows or hides the panel. The commands *Insert silhouette* and *List silhouettes* put a silhouette into a sketch.

The silhouettes come from Parametric SVG - a 2D parametric CAD program (Not released). See [CREDITS.md](CREDITS.md).

## License

Code: MIT. Silhouettes: CC0, see [CREDITS.md](CREDITS.md).
