/* The scenes that load when first needed; only their addresses are here.
 * Stages are built with professional 3D models and the 3D library; sketches
 * are drawn (2D) and bring just their own typefaces.
 * Origins and licences of the models: assets/models/CREDITS.md */
(function (root) {
    "use strict";
    const Engine = root.BratScene3D || (typeof require === "function" ? require("./scene3d.js") : null);
    if (!Engine) return;
    for (const name of ["campfire", "pond", "vinyl", "silk", "cellar", "drive", "beach"]) Engine.registerStage(name, "assets/js/stage/" + name + ".js");
    for (const name of ["glass", "groovy", "stretch", "cutout", "pen", "dots", "echo", "gravity", "editorial", "jazz"]) Engine.registerSketch(name, "assets/js/flat/" + name + ".js");
})(typeof globalThis !== "undefined" ? globalThis : window);
