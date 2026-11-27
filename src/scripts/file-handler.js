import { config } from './config.js';
import { elements, showSpinner, hideSpinner, showError, getSelectedSkinType, setSelectedSkinType } from './ui.js';
import { processMinecraftSkin } from './skin-processor.js';

// Store current skin data for re-processing when character type or skin type changes
let currentSkinImg = null;
let currentSkinConfig = null;

function getConfigForSkin(width, height) {
  const matchingFormat = config.skinFormats.find(
    (format) => format.skinImageSize.width === width && format.skinImageSize.height === height
  );

  if (!matchingFormat) {
    throw new Error(`No configuration found for skin size ${width}x${height}`);
  }

  return matchingFormat;
}

// A skin PNG has no edition marker; only the 64x32 size is a reliable hint (LCE era).
// A 64x64 upload only undoes an LCE preselect, so a manual Java/Bedrock pick survives.
function preselectSkinTypeFromSize(skinConfig) {
  if (skinConfig.skinImageSize.height === 32) {
    setSelectedSkinType('lce');
  } else if (getSelectedSkinType() === 'lce') {
    setSelectedSkinType('java');
  }
}

export function reprocessCurrentSkin() {
  if (currentSkinImg && currentSkinConfig) {
    processMinecraftSkin(currentSkinImg, currentSkinConfig);
  }
}

export function setupFileUpload() {
  elements.uploadBtn.addEventListener('click', () => {
    elements.fileInput.click();
  });

  elements.fileInput.addEventListener('change', handleFileSelect);
}

function handleFileSelect() {
  if (elements.fileInput.files && elements.fileInput.files[0]) {
    const file = elements.fileInput.files[0];

    if (file.type !== 'image/png') {
      showError('Please upload a PNG file');
      return;
    }

    showSpinner();
    elements.errorMessage.style.display = 'none';

    const reader = new FileReader();
    reader.onload = (e) => loadImageFromData(e.target.result);
    reader.readAsDataURL(file);
  }
}

function loadImageFromData(dataUrl) {
  const img = new Image();

  img.onload = function () {
    try {
      const skinConfig = getConfigForSkin(img.width, img.height);
      preselectSkinTypeFromSize(skinConfig);

      // Store current skin data for re-processing
      currentSkinImg = img;
      currentSkinConfig = skinConfig;

      elements.originalPreview.src = dataUrl;
      elements.previewSection.style.display = 'block';

      processMinecraftSkin(img, skinConfig);

      hideSpinner();
      elements.outputContainer.style.display = 'block';
    } catch (error) {
      showError(error.message);
      hideSpinner();
    }
  };

  img.onerror = function () {
    showError('Error loading the image');
    hideSpinner();
  };

  img.src = dataUrl;
}

export function setupDragAndDrop() {
  const uploadSection = document.querySelector('.upload-section');

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
    uploadSection.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach((eventName) => {
    uploadSection.addEventListener(eventName, () => {
      uploadSection.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    uploadSection.addEventListener(eventName, () => {
      uploadSection.classList.remove('drag-over');
    });
  });

  uploadSection.addEventListener('drop', handleDrop);
}

function handleDrop(e) {
  const dt = e.dataTransfer;
  const files = dt.files;

  if (files.length > 0) {
    elements.fileInput.files = files;
    const event = new Event('change', { bubbles: true });
    elements.fileInput.dispatchEvent(event);
  }
}

export function setupUsernameFeature() {
  elements.fetchSkinBtn.addEventListener('click', () => fetchSkinFromUsername(elements.usernameInput.value));
  elements.usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      fetchSkinFromUsername(elements.usernameInput.value);
    }
  });
}

async function fetchSkinFromUsername(username) {
  username = username.trim();
  if (!username) {
    showError('Please enter a Minecraft username');
    return;
  }

  showSpinner();
  elements.errorMessage.style.display = 'none';

  try {
    const response = await fetch(`https://mineskin.eu/skin/${username}`);
    if (!response.ok) {
      throw new Error('User not found or API error');
    }

    const blob = await response.blob();
    const img = new Image();

    img.onload = function () {
      try {
        const skinConfig = getConfigForSkin(img.width, img.height);
        preselectSkinTypeFromSize(skinConfig);

        // Store current skin data for re-processing
        currentSkinImg = img;
        currentSkinConfig = skinConfig;

        elements.originalPreview.src = img.src;
        elements.previewSection.style.display = 'block';

        processMinecraftSkin(img, skinConfig);

        hideSpinner();
        elements.outputContainer.style.display = 'block';
      } catch (error) {
        showError(error.message);
        hideSpinner();
      }
    };

    img.onerror = function () {
      showError('Error loading the skin image');
      hideSpinner();
    };

    img.src = URL.createObjectURL(blob);
  } catch (error) {
    showError(`Failed to fetch skin: ${error.message}`);
    hideSpinner();
  }
}
