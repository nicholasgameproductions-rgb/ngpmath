using UnityEngine;
using UnityEngine.Rendering;

[DisallowMultipleComponent]
public sealed class SnowRiderNightController : MonoBehaviour
{
    [Header("Assign from the editable game scene")]
    public Camera gameplayCamera;
    public Light sun;
    public AudioSource originalMusic;
    public AudioClip replacementMusic;
    public Material rainMaterial;
    public Material nightSky;
    [Range(0f, 1f)] public float musicVolume = .32f;
    public bool nightOn = true;
    public bool rainOn = true;
    public bool customMusicOn = true;

    ParticleSystem rain;
    AudioSource soundtrack;
    bool originalMute;
    bool originalCaptured;
    bool applied;
    Color ambient, fogColor, cameraBackground, lightColor;
    bool fog;
    FogMode fogMode;
    float fogDensity, lightIntensity, reflectionIntensity;
    AmbientMode ambientMode;
    Material previousSky;

    void Start()
    {
        if (!gameplayCamera || !sun) { Debug.LogWarning("Assign gameplay camera and sun."); return; }
        ambient = RenderSettings.ambientLight;
        ambientMode = RenderSettings.ambientMode;
        fog = RenderSettings.fog;
        fogColor = RenderSettings.fogColor;
        fogMode = RenderSettings.fogMode;
        fogDensity = RenderSettings.fogDensity;
        reflectionIntensity = RenderSettings.reflectionIntensity;
        previousSky = RenderSettings.skybox;
        cameraBackground = gameplayCamera.backgroundColor;
        lightIntensity = sun.intensity;
        lightColor = sun.color;
        applied = true;
        CreateRain();
        soundtrack = gameObject.AddComponent<AudioSource>();
        soundtrack.playOnAwake = false;
        soundtrack.loop = true;
        soundtrack.spatialBlend = 0f;
        soundtrack.clip = replacementMusic;
        soundtrack.volume = musicVolume;
        SetNight(nightOn);
        SetRain(rainOn);
        SetCustomMusic(customMusicOn);
    }

    void CreateRain()
    {
        if (!rainMaterial) return;
        GameObject volume = new GameObject("NGP world-space rain");
        volume.transform.SetParent(transform, false);
        rain = volume.AddComponent<ParticleSystem>();
        rain.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
        var main = rain.main;
        main.loop = true;
        main.playOnAwake = false;
        main.simulationSpace = ParticleSystemSimulationSpace.World;
        main.startLifetime = new ParticleSystem.MinMaxCurve(.9f, 1.6f);
        main.startSpeed = new ParticleSystem.MinMaxCurve(9f, 13f);
        main.startSize = new ParticleSystem.MinMaxCurve(.012f, .025f);
        main.startColor = new Color(.66f, .78f, .94f, .48f);
        main.maxParticles = 650;
        var emission = rain.emission;
        emission.rateOverTime = 220f;
        var shape = rain.shape;
        shape.shapeType = ParticleSystemShapeType.Box;
        shape.scale = new Vector3(25f, .25f, 30f);
        shape.rotation = new Vector3(90f, 0f, 0f);
        var velocity = rain.velocityOverLifetime;
        velocity.enabled = true;
        velocity.space = ParticleSystemSimulationSpace.World;
        velocity.x = new ParticleSystem.MinMaxCurve(-2f);
        velocity.y = new ParticleSystem.MinMaxCurve(-7f);
        velocity.z = new ParticleSystem.MinMaxCurve(0f);
        var renderer = rain.GetComponent<ParticleSystemRenderer>();
        renderer.sharedMaterial = rainMaterial;
        renderer.renderMode = ParticleSystemRenderMode.Stretch;
        renderer.lengthScale = 2.2f;
        renderer.velocityScale = .12f;
        UpdateRainPosition();
    }

    void LateUpdate()
    {
        UpdateRainPosition();
        if (!soundtrack) return;
        // WebGL may delay audio until the player's first interaction.
        // Never mute original music until the replacement has actually started.
        if (customMusicOn && soundtrack.isPlaying && originalMusic && !originalCaptured)
        {
            originalMute = originalMusic.mute;
            originalCaptured = true;
            originalMusic.mute = true;
        }
        if ((!customMusicOn || !soundtrack.isPlaying) && originalCaptured)
            RestoreMusic();
    }

    void UpdateRainPosition()
    {
        if (!rain || !gameplayCamera) return;
        Vector3 forward = gameplayCamera.transform.forward;
        forward.y = 0f;
        if (forward.sqrMagnitude > .001f) forward.Normalize();
        rain.transform.position = gameplayCamera.transform.position + forward * 8f + Vector3.up * 9f;
    }

    public void SetNight(bool enabled)
    {
        nightOn = enabled;
        if (!applied) return;
        RenderSettings.ambientMode = enabled ? AmbientMode.Flat : ambientMode;
        RenderSettings.ambientLight = enabled ? new Color(.16f,.22f,.34f) : ambient;
        RenderSettings.fog = enabled || fog;
        RenderSettings.fogColor = enabled ? new Color(.035f,.055f,.095f) : fogColor;
        RenderSettings.fogMode = enabled ? FogMode.ExponentialSquared : fogMode;
        RenderSettings.fogDensity = enabled ? .018f : fogDensity;
        RenderSettings.reflectionIntensity = enabled ? .32f : reflectionIntensity;
        if (nightSky) RenderSettings.skybox = enabled ? nightSky : previousSky;
        gameplayCamera.backgroundColor = enabled ? new Color(.025f,.04f,.075f) : cameraBackground;
        sun.color = enabled ? new Color(.57f,.70f,1f) : lightColor;
        sun.intensity = enabled ? .38f : lightIntensity;
    }

    public void SetRain(bool enabled)
    {
        rainOn = enabled;
        if (!rain) return;
        if (enabled) rain.Play();
        else rain.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
    }

    public void SetCustomMusic(bool enabled)
    {
        customMusicOn = enabled;
        if (!soundtrack) return;
        if (enabled && replacementMusic && originalMusic)
        {
            soundtrack.clip = replacementMusic;
            soundtrack.volume = musicVolume;
            if (!soundtrack.isPlaying) soundtrack.Play();
        }
        else { soundtrack.Stop(); RestoreMusic(); }
    }

    public void SetMusicVolume(float value)
    {
        musicVolume = Mathf.Clamp01(value);
        if (soundtrack) soundtrack.volume = musicVolume;
    }

    void RestoreMusic()
    {
        if (originalCaptured && originalMusic) originalMusic.mute = originalMute;
        originalCaptured = false;
    }

    void OnDisable()
    {
        if (soundtrack) soundtrack.Stop();
        RestoreMusic();
        if (rain) rain.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
        if (applied) { SetNight(false); applied = false; }
    }
}
