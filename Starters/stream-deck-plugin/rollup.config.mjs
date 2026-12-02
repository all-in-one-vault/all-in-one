import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import path from "node:path";
import url from "node:url";

const isWatching = !!process.env.ROLLUP_WATCH;
const sdPlugin = "com.example.focustimer.sdPlugin";

/** @type {import("rollup").RollupOptions} */
export default {
  input: "src/plugin.ts",
  onwarn(warning, warn) {
    // Third-party noise (zod inside the SDK): misplaced /*@__PURE__*/ comments and circular imports.
    const fromDeps = (warning.id ?? warning.ids?.[0] ?? "").includes("node_modules");
    if (fromDeps && (warning.code === "INVALID_ANNOTATION" || warning.code === "CIRCULAR_DEPENDENCY")) return;
    warn(warning);
  },
  output: {
    file: `${sdPlugin}/bin/plugin.js`,
    format: "es",
    sourcemap: isWatching,
    sourcemapPathTransform: (relativeSourcePath, sourcemapPath) =>
      url.pathToFileURL(path.resolve(path.dirname(sourcemapPath), relativeSourcePath)).href,
  },
  plugins: [
    {
      name: "watch-externals",
      buildStart() {
        this.addWatchFile(`${sdPlugin}/manifest.json`);
      },
    },
    typescript({ noEmit: false, outDir: undefined, include: ["src/**/*.ts"] }),
    nodeResolve({ browser: false, exportConditions: ["node"], preferBuiltins: true }),
    commonjs(),
    !isWatching && terser(),
    {
      name: "emit-module-package-file",
      generateBundle() {
        // bin/plugin.js is an ES module; tell Node so via a package.json next to it.
        this.emitFile({ fileName: "package.json", source: `{ "type": "module" }`, type: "asset" });
      },
    },
  ],
};
