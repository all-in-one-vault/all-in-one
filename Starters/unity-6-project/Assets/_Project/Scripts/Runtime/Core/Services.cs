using System;
using System.Collections.Generic;
using UnityEngine;

namespace Game.Core
{
    /// <summary>
    /// Tiny service locator. Register in Bootstrapper; Get in Awake/Start.
    /// Register replaces an existing entry, which lets tests swap in fakes.
    /// </summary>
    public static class Services
    {
        private static readonly Dictionary<Type, object> Registry = new Dictionary<Type, object>();

        public static void Register<T>(T service) where T : class
        {
            if (service == null)
            {
                throw new ArgumentNullException(nameof(service));
            }

            Registry[typeof(T)] = service;
        }

        public static T Get<T>() where T : class
        {
            if (Registry.TryGetValue(typeof(T), out object service))
            {
                return (T)service;
            }

            throw new InvalidOperationException(
                $"Service {typeof(T).Name} is not registered. Register it in Bootstrapper.");
        }

        public static bool TryGet<T>(out T service) where T : class
        {
            if (Registry.TryGetValue(typeof(T), out object found))
            {
                service = (T)found;
                return true;
            }

            service = null;
            return false;
        }

        public static void Clear() => Registry.Clear();

        // Runs before BeforeSceneLoad on every play, so "no domain reload" mode stays clean.
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        private static void ResetOnEnterPlay() => Registry.Clear();
    }
}
