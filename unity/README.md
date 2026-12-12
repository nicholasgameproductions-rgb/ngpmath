# Snow Rider — editable Unity project integration

This component is source code for use in an authorized editable Unity project, not a modification of the currently embedded compiled game. The remote WebGL build is unchanged.

1. Add SnowRiderNightController.cs to Assets/Scripts and attach it to a scene object.
2. Assign the actual gameplay camera, main directional light, original **background music AudioSource** (not the effects source), a licensed replacement AudioClip, a transparent particle material, and a dark skybox material.
3. Configure the material for stretched transparent particles. If the game's materials do not respond to directional/ambient lighting or fog, adjust those materials in the Unity editor. The script cannot replace unknown custom shaders.
4. Bind toggles to SetNight, SetRain and SetCustomMusic; bind volume to SetMusicVolume. Trigger music from a real user gesture in WebGL if autoplay is blocked.
5. Test in the original editor: menu, gameplay, death/restart, score persistence, audio and mobile rendering. Rebuild WebGL and use a licensed deployment. Keep a backup of the original project and build.

The component changes the actual scene lighting, fog, reflection intensity, skybox and world-space particles, not the page CSS. It only mutes the assigned original music source when the replacement plays; effects use their existing sources. No physics, collision, score, or save code is changed.

This is uncompiled integration code because the original Unity project and editor are not available here. It must not be described as a deployed Snow Rider mod until integrated and tested. The existing production site deliberately runs the untouched game with its native music, without any visual overlay.
