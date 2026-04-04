export function createMirroredImage(skinImg, srcX, srcY, srcW, srcH) {
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = srcW;
  tempCanvas.height = srcH;
  const tempCtx = tempCanvas.getContext('2d');

  tempCtx.translate(srcW, 0);
  tempCtx.scale(-1, 1);
  tempCtx.drawImage(skinImg, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);

  return tempCanvas;
}

export function createFlippedImage(skinImg, srcX, srcY, srcW, srcH, flipAxis) {
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = srcW;
  tempCanvas.height = srcH;
  const tempCtx = tempCanvas.getContext('2d');

  if (flipAxis === 'x') {
    tempCtx.translate(srcW, 0);
    tempCtx.scale(-1, 1);
  } else if (flipAxis === 'y') {
    tempCtx.translate(0, srcH);
    tempCtx.scale(1, -1);
  }

  tempCtx.drawImage(skinImg, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);
  return tempCanvas;
}

/**
 * Creates a widened image by duplicating columns: ABCD → DABCDA
 * Takes the last column and places it at the start, takes the first column and places it at the end
 * @param {HTMLImageElement|HTMLCanvasElement} skinImg - Source image
 * @param {number} srcX - X coordinate in source
 * @param {number} srcY - Y coordinate in source
 * @param {number} srcW - Width of source region
 * @param {number} srcH - Height of source region
 * @returns {HTMLCanvasElement} Canvas with widened image (width increased by 2)
 */
export function createWidenedImage(skinImg, srcX, srcY, srcW, srcH) {
  // Create a temporary canvas to extract the original region
  const extractCanvas = document.createElement('canvas');
  extractCanvas.width = srcW;
  extractCanvas.height = srcH;
  const extractCtx = extractCanvas.getContext('2d');
  extractCtx.drawImage(skinImg, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);

  // Get pixel data
  const imageData = extractCtx.getImageData(0, 0, srcW, srcH);
  const pixels = imageData.data;

  // Create output canvas with increased width
  const newWidth = srcW + 2;
  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = newWidth;
  outputCanvas.height = srcH;
  const outputCtx = outputCanvas.getContext('2d');
  const outputImageData = outputCtx.createImageData(newWidth, srcH);
  const outputPixels = outputImageData.data;

  // Process each row
  for (let y = 0; y < srcH; y++) {
    // Get first column (A) and last column (D) pixels
    const firstColIndex = y * srcW * 4;
    const lastColIndex = (y * srcW + (srcW - 1)) * 4;

    // Copy last column to start (D)
    outputPixels[(y * newWidth) * 4] = pixels[lastColIndex];
    outputPixels[(y * newWidth) * 4 + 1] = pixels[lastColIndex + 1];
    outputPixels[(y * newWidth) * 4 + 2] = pixels[lastColIndex + 2];
    outputPixels[(y * newWidth) * 4 + 3] = pixels[lastColIndex + 3];

    // Copy original pixels (ABCD)
    for (let x = 0; x < srcW; x++) {
      const srcIndex = (y * srcW + x) * 4;
      const dstIndex = (y * newWidth + x + 1) * 4;
      outputPixels[dstIndex] = pixels[srcIndex];
      outputPixels[dstIndex + 1] = pixels[srcIndex + 1];
      outputPixels[dstIndex + 2] = pixels[srcIndex + 2];
      outputPixels[dstIndex + 3] = pixels[srcIndex + 3];
    }

    // Copy first column to end (A)
    const endIndex = (y * newWidth + newWidth - 1) * 4;
    outputPixels[endIndex] = pixels[firstColIndex];
    outputPixels[endIndex + 1] = pixels[firstColIndex + 1];
    outputPixels[endIndex + 2] = pixels[firstColIndex + 2];
    outputPixels[endIndex + 3] = pixels[firstColIndex + 3];
  }

  outputCtx.putImageData(outputImageData, 0, 0);
  return outputCanvas;
}
