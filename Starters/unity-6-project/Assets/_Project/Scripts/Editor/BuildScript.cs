using System;
using System.Linq;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Game.Editor
{
    /// <summary>Batch-mode builds: Unity.exe -batchmode -quit -projectPath . -executeMethod Game.Editor.BuildScript.BuildWindows</summary>
    public static class BuildScript
    {
        [MenuItem("Tools/Game/Build Windows")]
        public static void BuildWindows() => Build(BuildTarget.StandaloneWindows64, "build/Windows/MyUnityGame.exe");

        [MenuItem("Tools/Game/Build WebGL")]
        public static void BuildWebGL() => Build(BuildTarget.WebGL, "build/WebGL");

        private static void Build(BuildTarget target, string locationPath)
        {
            string[] scenes = EditorBuildSettings.scenes.Where(s => s.enabled).Select(s => s.path).ToArray();
            if (scenes.Length == 0)
            {
                Fail("No scenes in the build list. Add Main.unity in File → Build Profiles.");
                return;
            }

            var options = new BuildPlayerOptions
            {
                scenes = scenes,
                locationPathName = locationPath,
                target = target,
                options = BuildOptions.None,
            };

            BuildReport report = BuildPipeline.BuildPlayer(options);
            BuildSummary summary = report.summary;
            if (summary.result != BuildResult.Succeeded)
            {
                Fail($"Build {target} failed: {summary.result}, {summary.totalErrors} errors.");
                return;
            }

            Debug.Log($"Build {target} OK: {summary.outputPath} ({summary.totalSize / (1024 * 1024)} MB)");
        }

        private static void Fail(string message)
        {
            Debug.LogError(message);
            if (Application.isBatchMode)
            {
                EditorApplication.Exit(1);
            }
            else
            {
                throw new InvalidOperationException(message);
            }
        }
    }
}
