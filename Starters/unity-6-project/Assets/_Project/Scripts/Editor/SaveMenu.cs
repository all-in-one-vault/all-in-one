using System.IO;
using UnityEditor;
using UnityEngine;

namespace Game.Editor
{
    public static class SaveMenu
    {
        private static string SavePath => Path.Combine(Application.persistentDataPath, "save.json");

        [MenuItem("Tools/Game/Open Save Folder")]
        private static void OpenSaveFolder() => EditorUtility.RevealInFinder(SavePath);

        [MenuItem("Tools/Game/Delete Save")]
        private static void DeleteSave()
        {
            if (File.Exists(SavePath) && EditorUtility.DisplayDialog("Delete save", SavePath, "Delete", "Cancel"))
            {
                File.Delete(SavePath);
                Debug.Log("Save deleted.");
            }
        }
    }
}
