using Game.Core;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Game.Gameplay
{
    /// <summary>Top-down mover on a CharacterController, reading the Input System "Player/Move" action.</summary>
    [RequireComponent(typeof(CharacterController))]
    public sealed class PlayerController : MonoBehaviour
    {
        private const float Gravity = -20f;
        private const float TurnSpeed = 12f;

        private CharacterController _controller;
        private InputAction _move;
        private bool _ownsAction;
        private float _speed = 6f;
        private float _verticalVelocity;

        private void Awake()
        {
            _controller = GetComponent<CharacterController>();
            if (Services.TryGet(out GameConfig config))
            {
                _speed = config.MoveSpeed;
            }

            // Project-wide actions (Project Settings → Input System Package). Fallback if missing.
            _move = InputSystem.actions != null ? InputSystem.actions.FindAction("Player/Move") : null;
            if (_move == null)
            {
                _move = CreateFallbackMoveAction();
                _ownsAction = true;
            }
        }

        private void OnEnable() => _move.Enable();

        private void OnDisable()
        {
            if (_ownsAction)
            {
                _move.Disable(); // never disable shared project-wide actions
            }
        }

        private void OnDestroy()
        {
            if (_ownsAction)
            {
                _move.Dispose();
            }
        }

        private void Update()
        {
            Vector2 input = _move.ReadValue<Vector2>();
            var direction = new Vector3(input.x, 0f, input.y);
            if (direction.sqrMagnitude > 1f)
            {
                direction.Normalize();
            }

            _verticalVelocity = _controller.isGrounded ? -1f : _verticalVelocity + Gravity * Time.deltaTime;
            Vector3 velocity = direction * _speed + Vector3.up * _verticalVelocity;
            _controller.Move(velocity * Time.deltaTime);

            if (direction.sqrMagnitude > 0.01f)
            {
                Quaternion target = Quaternion.LookRotation(direction, Vector3.up);
                transform.rotation = Quaternion.Slerp(transform.rotation, target, TurnSpeed * Time.deltaTime);
            }
        }

        private static InputAction CreateFallbackMoveAction()
        {
            var action = new InputAction("Move", InputActionType.Value, expectedControlType: "Vector2");
            action.AddCompositeBinding("2DVector")
                .With("Up", "<Keyboard>/w")
                .With("Down", "<Keyboard>/s")
                .With("Left", "<Keyboard>/a")
                .With("Right", "<Keyboard>/d");
            action.AddCompositeBinding("2DVector")
                .With("Up", "<Keyboard>/upArrow")
                .With("Down", "<Keyboard>/downArrow")
                .With("Left", "<Keyboard>/leftArrow")
                .With("Right", "<Keyboard>/rightArrow");
            action.AddBinding("<Gamepad>/leftStick");
            return action;
        }
    }
}
