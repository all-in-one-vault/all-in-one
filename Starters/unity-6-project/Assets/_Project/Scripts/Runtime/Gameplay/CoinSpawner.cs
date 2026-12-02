using Game.Core;
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>Keeps up to MaxCoins coins alive inside the arena.</summary>
    public sealed class CoinSpawner : MonoBehaviour
    {
        private static readonly Color CoinColor = new Color(1f, 0.78f, 0.16f);

        private GameConfig _config;
        private float _nextSpawnAt;

        private void Start()
        {
            _config = Services.Get<GameConfig>();
            for (int i = 0; i < 3; i++)
            {
                Spawn();
            }
        }

        private void Update()
        {
            if (Time.time < _nextSpawnAt)
            {
                return;
            }

            _nextSpawnAt = Time.time + _config.SpawnInterval;
            if (transform.childCount < _config.MaxCoins)
            {
                Spawn();
            }
        }

        public static GameObject CreateCoin(Vector3 position, Transform parent = null)
        {
            GameObject coin = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            coin.name = "Coin";
            coin.transform.SetParent(parent, worldPositionStays: false);
            coin.transform.position = position;
            coin.transform.localScale = Vector3.one * 0.6f;

            var sphere = coin.GetComponent<SphereCollider>();
            sphere.isTrigger = true;

            var body = coin.AddComponent<Rigidbody>();
            body.isKinematic = true;
            body.useGravity = false;

            coin.GetComponent<Renderer>().material.color = CoinColor; // URP Lit maps .color to _BaseColor
            coin.AddComponent<Collectible>();
            return coin;
        }

        private void Spawn()
        {
            float h = _config.ArenaHalfSize - 1f;
            var position = new Vector3(Random.Range(-h, h), 0.8f, Random.Range(-h, h));
            CreateCoin(position, transform);
        }
    }
}
