# Snow Rider — Unity scene integration

The optional [scene controller](SnowRiderNightController.cs) changes lighting, fog, reflections, the skybox and world-space rain in an editable Unity project you have permission to modify.

**Integration code only.** The original Unity project and editor are not available here. The embedded production WebGL game is unchanged.

## Integration

1. Add `SnowRiderNightController.cs` to Assets/Scripts and attach it to a scene object.
2. Assign the gameplay camera, main directional light, original background-music AudioSource, licensed replacement AudioClip, transparent particle material and dark skybox material.
3. Configure the particle material for stretched transparency. Materials using incompatible custom shaders may need separate editor changes.
4. Bind controls to SetNight, SetRain, SetCustomMusic and SetMusicVolume. WebGL audio may require a user gesture.
5. Test menu, gameplay, restart, score persistence, audio and mobile rendering in the original editor before rebuilding WebGL.

The replacement music only mutes the assigned background music source; sound effects retain their existing sources. Physics, collisions, scores and saves are not modified.

## Verification

Compare a daylight run with a night run on the same course. Toggle rain independently, restart the scene and check whether the music volume and sound effects behave as expected. Verify the exported WebGL build on a phone as well as in the editor.

Keep an original backup, use licensed assets and obtain permission before deploying a modified game.

[Back to ngpmath](../README.md)
