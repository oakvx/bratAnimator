/* The scenes built with professional 3D models. Only their addresses are here:
 * the 3D library, the models and the scene itself load when first needed.
 * Origins and licences of the models: assets/models/CREDITS.md */
(function (root) {
    "use strict";
    const Engine = root.BratScene3D || (typeof require === "function" ? require("./scene3d.js") : null);
    if (!Engine) return;
    for (const name of ["campfire", "pond", "vinyl", "silk", "cellar", "drive"]) Engine.registerStage(name, "assets/js/stage/" + name + ".js");
})(typeof globalThis !== "undefined" ? globalThis : window);
