using System;
using System.IO;
using UnityEngine;

namespace Game.Save
{
    /// <summary>
    /// JSON file save. Writes to a temp file, then swaps it in, so a crash mid-write
    /// never leaves a half-written save. A corrupt file is kept as .bad and defaults load.
    /// </summary>
    public sealed class JsonSaveSystem : ISaveSystem
    {
        public JsonSaveSystem(string path)
        {
            FilePath = path ?? throw new ArgumentNullException(nameof(path));
        }

        public string FilePath { get; }

        public SaveData Load()
        {
            if (!File.Exists(FilePath))
            {
                return new SaveData();
            }

            try
            {
                string json = File.ReadAllText(FilePath);
                SaveData data = JsonUtility.FromJson<SaveData>(json);
                return data == null ? new SaveData() : Migrate(data);
            }
            catch (Exception e) when (e is ArgumentException || e is IOException || e is UnauthorizedAccessException)
            {
                Debug.LogWarning($"Save unreadable ({e.Message}); keeping a copy and starting fresh.");
                TryBackupCorrupt();
                return new SaveData();
            }
        }

        public bool Save(SaveData data)
        {
            if (data == null)
            {
                throw new ArgumentNullException(nameof(data));
            }

            data.version = SaveData.CurrentVersion;
            string tempPath = FilePath + ".tmp";
            try
            {
                string directory = Path.GetDirectoryName(FilePath);
                if (!string.IsNullOrEmpty(directory))
                {
                    Directory.CreateDirectory(directory);
                }

                File.WriteAllText(tempPath, JsonUtility.ToJson(data, prettyPrint: true));
                if (File.Exists(FilePath))
                {
                    File.Replace(tempPath, FilePath, destinationBackupFileName: null);
                }
                else
                {
                    File.Move(tempPath, FilePath);
                }

                return true;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
            {
                Debug.LogError($"Save failed: {e.Message}");
                return false;
            }
        }

        public void Delete()
        {
            if (File.Exists(FilePath))
            {
                File.Delete(FilePath);
            }
        }

        // Step old versions forward. Never edit a step after it has shipped.
        private static SaveData Migrate(SaveData data)
        {
            while (data.version < SaveData.CurrentVersion)
            {
                data.version++;
                switch (data.version)
                {
                    // case 2: data.gems = 0; break;
                    default:
                        break;
                }
            }

            return data;
        }

        private void TryBackupCorrupt()
        {
            try
            {
                File.Copy(FilePath, FilePath + ".bad", overwrite: true);
            }
            catch (IOException)
            {
                // Best effort only.
            }
        }
    }
}
