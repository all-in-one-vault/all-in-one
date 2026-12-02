using Game.Core;
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>Trigger pickup. Needs a trigger collider and a kinematic Rigidbody on the same object.</summary>
    [RequireComponent(typeof(Collider))]
    public sealed class Collectible : MonoBehaviour
    {
        [SerializeField] private float spinDegreesPerSecond = 90f;

        private bool _collected;

        private void Update()
        {
            transform.Rotate(0f, spinDegreesPerSecond * Time.deltaTime, 0f, Space.World);
        }

        private void OnTriggerEnter(Collider other)
        {
            if (_collected || other.GetComponent<PlayerController>() == null)
            {
                return;
            }

            _collected = true;
            Services.Get<ScoreService>().Collect(Time.time);
            Destroy(gameObject);
        }
    }
}
