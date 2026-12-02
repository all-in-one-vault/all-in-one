using System.Collections;
using Game.Core;
using Game.Gameplay;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace Game.Tests
{
    public sealed class CollectibleTests
    {
        private ScoreService _score;
        private MemorySaveSystem _save;
        private GameObject _player;

        [SetUp]
        public void SetUp()
        {
            var config = ScriptableObject.CreateInstance<GameConfig>();
            _save = new MemorySaveSystem();
            _score = new ScoreService(config, _save);
            Services.Register(config); // replaces whatever Bootstrapper registered
            Services.Register<Game.Save.ISaveSystem>(_save);
            Services.Register(_score);

            _player = new GameObject("TestPlayer", typeof(CharacterController), typeof(PlayerController));
            _player.transform.position = Vector3.zero;
        }

        [TearDown]
        public void TearDown()
        {
            Object.Destroy(_player);
        }

        [UnityTest]
        public IEnumerator Coin_TouchingPlayer_AddsScoreAndDestroysItself()
        {
            GameObject coin = CoinSpawner.CreateCoin(_player.transform.position);

            yield return new WaitForFixedUpdate();
            yield return new WaitForFixedUpdate();

            Assert.AreEqual(10, _score.Score);
            Assert.IsTrue(coin == null, "coin should be destroyed"); // Unity's == null on destroyed objects
        }

        [UnityTest]
        public IEnumerator HighScore_IsSavedWhenDirty()
        {
            CoinSpawner.CreateCoin(_player.transform.position);
            yield return new WaitForFixedUpdate();
            yield return new WaitForFixedUpdate();

            _score.SaveIfDirty();

            Assert.AreEqual(1, _save.SaveCount);
            Assert.AreEqual(10, _save.Stored.highScore);
        }
    }
}
