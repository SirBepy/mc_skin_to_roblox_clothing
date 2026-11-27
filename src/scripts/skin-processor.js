import { canvases, drawTemplate, addLabels } from './canvas.js';
import { createMirroredImage, createFlippedImage, createWidenedImage } from './utils.js';
import { getSelectedCharacterType, getSelectedSkinType } from './ui.js';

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

function drawSkinRegion(ctx, skinImg, baseRegion, hasNewFormat, allRegions) {
  // Per-edition differences are declared in config as `typeOverrides: { bedrock: {...}, lce: {...} }`
  // on a region and replace its skinMap/flipAxis/mirrorFromIfOld for that edition.
  const region = { ...baseRegion, ...baseRegion.typeOverrides?.[getSelectedSkinType()] };
  const { drawRegion, skinMap, mirrorFromIfOld, flipAxis } = region;
  const isDefaultCharacter = getSelectedCharacterType() === 'default';

  // A missing skinMap or an old-format skin means the region is the mirror of another region.
  const isMirrored = mirrorFromIfOld && (!skinMap || !hasNewFormat);
  const sourceMap = isMirrored ? allRegions[mirrorFromIfOld].skinMap : skinMap;
  if (!sourceMap) return;

  let source = skinImg;
  let sourceX = sourceMap.x;
  let sourceY = sourceMap.y;
  const { w, h } = sourceMap;

  if (isMirrored) {
    source = createMirroredImage(skinImg, sourceX, sourceY, w, h);
    sourceX = 0;
    sourceY = 0;
  }

  if (flipAxis) {
    source = createFlippedImage(source, sourceX, sourceY, w, h, flipAxis);
    sourceX = 0;
    sourceY = 0;
  }

  // Widen the narrow faces for the default character
  const shouldWiden = isDefaultCharacter && (w === 4 || w === 8);
  if (shouldWiden) {
    source = createWidenedImage(source, sourceX, sourceY, w, h);
    sourceX = 0;
    sourceY = 0;
  }

  ctx.drawImage(source, sourceX, sourceY, shouldWiden ? w + 2 : w, h, drawRegion.x, drawRegion.y, drawRegion.w, drawRegion.h);
}

function createGarmentTemplate(skinImg, garmentType, hasNewFormat, ctx, skinConfig) {
  const garmentConfig = skinConfig.garments[garmentType];
  const regions = garmentConfig.regions;

  Object.entries(regions).forEach(([regionName, region]) => {
    if (!hasNewFormat && !region.mirrorFromIfOld && !region.skinMap) return;

    drawSkinRegion(ctx, skinImg, region, hasNewFormat, regions);
  });
}
