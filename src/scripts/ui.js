export const elements = {
  fetchSkinBtn: document.getElementById('fetchSkinBtn'),
  usernameInput: document.getElementById('usernameInput'),
  fileInput: document.getElementById('fileInput'),
  uploadBtn: document.getElementById('uploadBtn'),
  shirtCanvas: document.getElementById('shirtCanvas'),
  pantsCanvas: document.getElementById('pantsCanvas'),
  downloadShirtBtn: document.getElementById('downloadShirtBtn'),
  downloadPantsBtn: document.getElementById('downloadPantsBtn'),
  originalPreview: document.getElementById('original-preview'),
  previewSection: document.getElementById('preview-section'),
  spinner: document.getElementById('spinner'),
  errorMessage: document.getElementById('error-message'),
  outputContainer: document.getElementById('output-container'),
  showTemplateCheckbox: document.getElementById('show_roblox_template'),
  steveCharacterRadio: document.getElementById('steveCharacter'),
  defaultCharacterRadio: document.getElementById('defaultCharacter'),
  skinTypeRadios: document.querySelectorAll('input[name="skinType"]'),
  // Pixel Editor elements
  editShirtBtn: document.getElementById('editShirtBtn'),
  editPantsBtn: document.getElementById('editPantsBtn'),
  pixelEditorPanel: document.getElementById('pixelEditorPanel'),
  editorTitle: document.getElementById('editorTitle'),
  editorDoneBtn: document.getElementById('editorDoneBtn'),
  pencilTool: document.getElementById('pencilTool'),
  eyedropperTool: document.getElementById('eyedropperTool'),
  colorPicker: document.getElementById('colorPicker'),
  hexInput: document.getElementById('hexInput'),
  undoBtn: document.getElementById('undoBtn'),
  redoBtn: document.getElementById('redoBtn'),
  editorCanvas: document.getElementById('editorCanvas'),
  editorCanvasWrapper: document.getElementById('editorCanvasWrapper'),
};

export function showSpinner() {
  elements.spinner.style.display = 'block';
}

export function hideSpinner() {
  elements.spinner.style.display = 'none';
}

export function showError(message) {
  elements.errorMessage.innerHTML = message;
  elements.errorMessage.style.display = 'block';
}

export function downloadCanvas(filename, canvas) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function getSelectedSkinType() {
  return [...elements.skinTypeRadios].find((radio) => radio.checked).value;
}

export function setSelectedSkinType(skinType) {
  elements.skinTypeRadios.forEach((radio) => {
    radio.checked = radio.value === skinType;
  });
}

export function getSelectedCharacterType() {
  return elements.steveCharacterRadio.checked ? 'steve' : 'default';
}
