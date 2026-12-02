using System.IO;
using Game.Save;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace Game.Tests
{
    public sealed class JsonSaveSystemTests
    {
        private string _path;

        [SetUp]
        public void SetUp()
        {
            _path = Path.Combine(Path.GetTempPath(), $"unity_save_test_{System.Guid.NewGuid():N}.json");
        }

        [TearDown]
        public void TearDown()
        {
            foreach (string file in new[] { _path, _path + ".tmp", _path + ".bad" })
            {
                if (File.Exists(file))
                {
                    File.Delete(file);
                }
            }
        }

        [Test]
        public void Load_MissingFile_ReturnsDefaults()
        {
            SaveData data = new JsonSaveSystem(_path).Load();
            Assert.AreEqual(0, data.highScore);
            Assert.AreEqual(SaveData.CurrentVersion, data.version);
        }

        [Test]
        public void SaveThenLoad_RoundTrips()
        {
            var system = new JsonSaveSystem(_path);
            Assert.IsTrue(system.Save(new SaveData { highScore = 42, totalCoins = 7 }));
            Assert.IsTrue(system.Save(new SaveData { highScore = 50, totalCoins = 8 })); // exercises File.Replace

            SaveData loaded = new JsonSaveSystem(_path).Load();
            Assert.AreEqual(50, loaded.highScore);
            Assert.AreEqual(8, loaded.totalCoins);
            Assert.IsFalse(File.Exists(_path + ".tmp"));
        }

        [Test]
        public void Load_CorruptFile_ReturnsDefaultsAndKeepsBackup()
        {
            File.WriteAllText(_path, "{ not json");
            LogAssert.Expect(LogType.Warning, new System.Text.RegularExpressions.Regex("Save unreadable"));

            SaveData data = new JsonSaveSystem(_path).Load();

            Assert.AreEqual(0, data.highScore);
            Assert.IsTrue(File.Exists(_path + ".bad"));
        }
    }
}
