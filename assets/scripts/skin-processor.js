import { canvases, drawTemplate, addLabels } from './canvas.js';
import { createMirroredImage, createFlippedImage, createWidenedImage } from './utils.js';
import { getSelectedCharacterType } from './ui.js';

export function checkForNewSkinFormat(skinImg, skinConfig) {
  if (skinConfig.skinImageSize.height === 32) return false;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = skinConfig.skinImageSize.width;
  tempCanvas.height = skinConfig.skinImageSize.height;
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.drawImage(skinImg, 0, 0);

  const imageData = tempCtx.getImageData(16, 48, 16, 16);
  const data = imageData.data;

  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 0) return true;
  }

  return false;
}

export function processMinecraftSkin(skinImg, skinConfig) {
  const hasNewFormat = checkForNewSkinFormat(skinImg, skinConfig);

  Object.entries(canvases).forEach(([garmentType, canvasObj]) => {
    drawTemplate(canvasObj, skinConfig);

    createGarmentTemplate(skinImg, garmentType, hasNewFormat, canvasObj.ctx, skinConfig);
    createGarmentTemplate(skinImg, garmentType, hasNewFormat, canvasObj.skinOnlyCtx, skinConfig);

    addLabels(canvasObj.ctx, skinConfig.garments[garmentType]);
  });
}

function drawSkinRegion(ctx, skinImg, region, hasNewFormat, allRegions) {
  const { drawRegion, skinMap, mirrorFromIfOld, flipAxis } = region;
  const characterType = getSelectedCharacterType();
  const isDefaultCharacter = characterType === 'default';

  if (!skinMap && mirrorFromIfOld) {
    const mirrorRegion = allRegions[mirrorFromIfOld];
    const mirrorSkinMap = mirrorRegion.skinMap;

    let mirroredCanvas = createMirroredImage(
      skinImg,
      mirrorSkinMap.x,
      mirrorSkinMap.y,
      mirrorSkinMap.w,
      mirrorSkinMap.h
    );

    // Widen the mirrored image if needed for default character
    if (isDefaultCharacter && (mirrorSkinMap.w === 4 || mirrorSkinMap.w === 8)) {
      mirroredCanvas = createWidenedImage(mirroredCanvas, 0, 0, mirrorSkinMap.w, mirrorSkinMap.h);
    }

    const finalWidth = isDefaultCharacter && (mirrorSkinMap.w === 4 || mirrorSkinMap.w === 8) ? mirrorSkinMap.w + 2 : mirrorSkinMap.w;

    ctx.drawImage(
      mirroredCanvas,
      0,
      0,
      finalWidth,
      mirrorSkinMap.h,
      drawRegion.x,
      drawRegion.y,
      drawRegion.w,
      drawRegion.h
    );
  } else if (!hasNewFormat && mirrorFromIfOld) {
    const mirrorRegion = allRegions[mirrorFromIfOld];
    const mirrorSkinMap = mirrorRegion.skinMap;

    let mirroredCanvas = createMirroredImage(
      skinImg,
      mirrorSkinMap.x,
      mirrorSkinMap.y,
      mirrorSkinMap.w,
      mirrorSkinMap.h
    );

    // Widen the mirrored image if needed for default character
    if (isDefaultCharacter && (mirrorSkinMap.w === 4 || mirrorSkinMap.w === 8)) {
      mirroredCanvas = createWidenedImage(mirroredCanvas, 0, 0, mirrorSkinMap.w, mirrorSkinMap.h);
    }

    const finalWidth = isDefaultCharacter && (mirrorSkinMap.w === 4 || mirrorSkinMap.w === 8) ? mirrorSkinMap.w + 2 : mirrorSkinMap.w;

    ctx.drawImage(
      mirroredCanvas,
      0,
      0,
      finalWidth,
      mirrorSkinMap.h,
      drawRegion.x,
      drawRegion.y,
      drawRegion.w,
      drawRegion.h
    );
  } else if (flipAxis && skinMap) {
    let flippedCanvas = createFlippedImage(skinImg, skinMap.x, skinMap.y, skinMap.w, skinMap.h, flipAxis);

    // Widen the flipped image if needed for default character
    if (isDefaultCharacter && (skinMap.w === 4 || skinMap.w === 8)) {
      flippedCanvas = createWidenedImage(flippedCanvas, 0, 0, skinMap.w, skinMap.h);
    }

    const finalWidth = isDefaultCharacter && (skinMap.w === 4 || skinMap.w === 8) ? skinMap.w + 2 : skinMap.w;

    ctx.drawImage(flippedCanvas, 0, 0, finalWidth, skinMap.h, drawRegion.x, drawRegion.y, drawRegion.w, drawRegion.h);
  } else if (skinMap) {
    // For default character, widen regions with width of 4 or 8
    if (isDefaultCharacter && (skinMap.w === 4 || skinMap.w === 8)) {
      const widenedCanvas = createWidenedImage(skinImg, skinMap.x, skinMap.y, skinMap.w, skinMap.h);
      ctx.drawImage(
        widenedCanvas,
        0,
        0,
        skinMap.w + 2,
        skinMap.h,
        drawRegion.x,
        drawRegion.y,
        drawRegion.w,
        drawRegion.h
      );
    } else {
      ctx.drawImage(
        skinImg,
        skinMap.x,
        skinMap.y,
        skinMap.w,
        skinMap.h,
        drawRegion.x,
        drawRegion.y,
        drawRegion.w,
        drawRegion.h
      );
    }
  }
}

function createGarmentTemplate(skinImg, garmentType, hasNewFormat, ctx, skinConfig) {
  const garmentConfig = skinConfig.garments[garmentType];
  const regions = garmentConfig.regions;

  Object.entries(regions).forEach(([regionName, region]) => {
    if (!hasNewFormat && !region.mirrorFromIfOld && !region.skinMap) return;

    drawSkinRegion(ctx, skinImg, region, hasNewFormat, regions);
  });
}
