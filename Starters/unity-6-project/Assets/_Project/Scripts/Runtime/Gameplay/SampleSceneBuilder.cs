using Game.Core;
using Game.UI;
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>
    /// Builds the sample from code so the project works from text alone.
    /// When you start real content, replace this with prefabs placed in the scene.
    /// </summary>
    public static class SampleSceneBuilder
    {
        public static void Build(GameConfig config)
        {
            if (Object.FindAnyObjectByType<PlayerController>() != null)
            {
                return; // already built (or placed by hand)
            }

            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "Ground";
            float planeScale = config.ArenaHalfSize / 5f; // a Plane is 10 x 10 units
            ground.transform.localScale = new Vector3(planeScale, 1f, planeScale);
            ground.GetComponent<Renderer>().material.color = new Color(0.16f, 0.18f, 0.24f);

            GameObject player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            player.name = "Player";
            player.transform.position = new Vector3(0f, 1f, 0f);
            Object.Destroy(player.GetComponent<CapsuleCollider>()); // CharacterController is the collider
            player.AddComponent<CharacterController>();
            player.AddComponent<PlayerController>();
            player.GetComponent<Renderer>().material.color = new Color(0.35f, 0.75f, 1f);

            new GameObject("Coins").AddComponent<CoinSpawner>();

            Camera camera = Camera.main;
            if (camera == null)
            {
                camera = new GameObject("Main Camera").AddComponent<Camera>();
                camera.tag = "MainCamera";
            }

            CameraFollow follow = camera.GetComponent<CameraFollow>();
            if (follow == null)
            {
                follow = camera.gameObject.AddComponent<CameraFollow>();
            }

            follow.SetTarget(player.transform);
            HudView.Create();
            Services.Get<ScoreService>().ResetRound();
        }
    }
}
