using Game.Gameplay;
using NUnit.Framework;

namespace Game.Tests
{
    public sealed class ScoreRulesTests
    {
        [Test]
        public void FirstCollect_StartsComboAtOne()
        {
            Assert.AreEqual(1, ScoreRules.NextCombo(0, float.PositiveInfinity));
        }

        [Test]
        public void QuickCollect_RaisesCombo()
        {
            Assert.AreEqual(3, ScoreRules.NextCombo(2, ScoreRules.ComboWindowSeconds - 0.01f));
        }

        [Test]
        public void Combo_IsCapped()
        {
            Assert.AreEqual(ScoreRules.MaxCombo, ScoreRules.NextCombo(ScoreRules.MaxCombo, 0.1f));
        }

        [Test]
        public void SlowCollect_ResetsCombo()
        {
            Assert.AreEqual(1, ScoreRules.NextCombo(4, ScoreRules.ComboWindowSeconds + 0.01f));
        }

        [TestCase(1, 10)]
        [TestCase(3, 30)]
        [TestCase(99, 50)]
        public void CoinValue_ScalesWithCombo(int combo, int expected)
        {
            Assert.AreEqual(expected, ScoreRules.CoinValue(10, combo));
        }
    }
}
