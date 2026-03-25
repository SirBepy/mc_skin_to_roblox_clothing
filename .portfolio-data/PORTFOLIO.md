## The What

A browser-based converter that takes a Minecraft character skin (.png) and generates matching Roblox shirt and pants clothing templates. Users upload a skin or fetch one by Minecraft username, and the tool outputs downloadable images ready to upload to Roblox. A built-in pixel editor lets you tweak the result before downloading.

## The Why

Minecraft and Roblox players often want to carry their character's look across both games. Existing tools required downloads or had poor UI. This tool does the conversion instantly in the browser with no server needed.

## The How

The core conversion uses the HTML5 Canvas API to remap pixel regions from the Minecraft skin UV layout onto the Roblox template UV layout. It handles both the classic 64x32 skin format and the newer 64x64 format with mirrored limbs. The pixel editor is built on a separate canvas with zoom, undo/redo history, pencil and eyedropper tools, all implemented without any external libraries.
