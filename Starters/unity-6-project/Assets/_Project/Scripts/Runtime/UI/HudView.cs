using Game.Core;
using Game.Gameplay;
using UnityEngine;
using UnityEngine.UI;

namespace Game.UI
{
    /// <summary>Score (top-left) and best (top-right), built in code with uGUI.</summary>
    public sealed class HudView : MonoBehaviour
    {
        private Text _scoreText;
        private Text _bestText;
        private ScoreService _score;

        public static HudView Create()
        {
            var root = new GameObject("HUD");
            var canvas = root.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = root.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1920f, 1080f);
            scaler.matchWidthOrHeight = 0.5f;

            var hud = root.AddComponent<HudView>();
            hud._scoreText = CreateText(root.transform, "Score", new Vector2(0f, 1f), new Vector2(32f, -24f), TextAnchor.UpperLeft);
            hud._bestText = CreateText(root.transform, "Best", new Vector2(1f, 1f), new Vector2(-32f, -24f), TextAnchor.UpperRight);
            return hud;
        }

        private void Start()
        {
            _score = Services.Get<ScoreService>();
            _score.ScoreChanged += OnScoreChanged;
            OnScoreChanged(_score.Score, _score.Combo);
        }

        private void OnDestroy()
        {
            if (_score != null)
            {
                _score.ScoreChanged -= OnScoreChanged;
            }
        }

        private void OnScoreChanged(int score, int combo)
        {
            _scoreText.text = combo > 1 ? $"Score {score}   x{combo}" : $"Score {score}";
            _bestText.text = $"Best {_score.HighScore}";
        }

        private static Text CreateText(Transform parent, string name, Vector2 anchor, Vector2 offset, TextAnchor alignment)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, worldPositionStays: false);
            var rect = (RectTransform)go.transform;
            rect.anchorMin = anchor;
            rect.anchorMax = anchor;
            rect.pivot = anchor;
            rect.anchoredPosition = offset;
            rect.sizeDelta = new Vector2(700f, 90f);

            var text = go.AddComponent<Text>();
            text.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            text.fontSize = 56;
            text.alignment = alignment;
            text.color = Color.white;
            text.raycastTarget = false;
            return text;
        }
    }
}
