<!-- TODO: one day consider stylized SVG title headers instead of plain markdown headings -->

<img src="assets/images/favicon.png" width="48" alt="project icon" />

# Minecraft to Roblox Skin Converter

> Browser-based tool that maps Minecraft character skin textures onto Roblox shirt and pants templates for direct upload.

![Deploy](https://github.com/SirBepy/mc_skin_to_roblox_clothing/actions/workflows/deploy.yml/badge.svg) ![Last Commit](https://img.shields.io/github/last-commit/SirBepy/mc_skin_to_roblox_clothing) ![HTML](https://img.shields.io/badge/HTML-E34F26?logo=html5&logoColor=white) ![CSS](https://img.shields.io/badge/CSS-1572B6?logo=css3&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

**Live:** https://sirbepy.github.io/mc_skin_to_roblox_clothing/

---

## About

A browser-based converter that takes a Minecraft character skin (.png) and generates matching Roblox shirt and pants clothing templates. Users upload a skin or fetch one by Minecraft username, and the tool outputs downloadable images ready to upload to Roblox. A built-in pixel editor lets you tweak the result before downloading.

Minecraft and Roblox players often want to carry their character's look across both games. Existing tools required downloads or had poor UI. This tool does the conversion instantly in the browser with no server needed.

The core conversion uses the HTML5 Canvas API to remap pixel regions from the Minecraft skin UV layout onto the Roblox template UV layout. It handles both the classic 64x32 skin format and the newer 64x64 format with mirrored limbs. The pixel editor is built on a separate canvas with zoom, undo/redo history, pencil and eyedropper tools, all implemented without any external libraries.

---

## How to run

Open `index.html` in a browser.

---

## Project write-up

See [PORTFOLIO.md](.portfolio-data/PORTFOLIO.md) for the full project write-up.
