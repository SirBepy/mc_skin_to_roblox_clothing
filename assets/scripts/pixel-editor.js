import { elements } from './ui.js';
import { canvases } from './canvas.js';

// Editor state
let currentTool = 'pencil';
let currentColor = '#000000';
let gridEnabled = false;
let undoStack = [];
let redoStack = [];
let editingCanvas = null; // 'shirt' or 'pants'
let editorCtx = null;
let originalImageData = null;

// Initialize pixel editor
export function initPixelEditor() {
  setupEditorButtons();
  setupToolButtons();
  setupColorPickers();
  setupUndoRedo();
  setupDoneButton();
  setupEditorCanvas();
}

function setupEditorButtons() {
  elements.editShirtBtn.addEventListener('click', () => openEditor('shirt'));
  elements.editPantsBtn.addEventListener('click', () => openEditor('pants'));
}

function openEditor(canvasType) {
  editingCanvas = canvasType;
  elements.editorTitle.textContent = `Edit ${canvasType.charAt(0).toUpperCase() + canvasType.slice(1)} Skin`;

  // Get the skin-only canvas (without template)
  const sourceCanvas = canvases[canvasType].skinOnlyCanvas;

  // Setup editor canvas with same dimensions
  elements.editorCanvas.width = sourceCanvas.width;
  elements.editorCanvas.height = sourceCanvas.height;
  editorCtx = elements.editorCanvas.getContext('2d');
  editorCtx.imageSmoothingEnabled = false;

  // Copy source canvas to editor
  editorCtx.drawImage(sourceCanvas, 0, 0);

  // Save original state for undo
  originalImageData = editorCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  undoStack = [];
  redoStack = [];

  // Open panel
  elements.pixelEditorPanel.classList.add('open');
}

function closeEditor() {
  elements.pixelEditorPanel.classList.remove('open');
  editingCanvas = null;
  undoStack = [];
  redoStack = [];
}

function setupDoneButton() {
  elements.editorDoneBtn.addEventListener('click', () => {
    if (editingCanvas) {
      // Apply changes to the skin-only canvas
      const targetCanvas = canvases[editingCanvas].skinOnlyCanvas;
      const targetCtx = targetCanvas.getContext('2d');
      targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      targetCtx.drawImage(elements.editorCanvas, 0, 0);

      // Redraw the template canvas with the updated skin
      redrawTemplateCanvas(editingCanvas);
    }
    closeEditor();
  });
}

function redrawTemplateCanvas(canvasType) {
  // Redraw the main canvas (with template) using the updated skin-only canvas
  const canvasObj = canvases[canvasType];
  const skinOnlyCanvas = canvasObj.skinOnlyCanvas;

  // Clear main canvas
  canvasObj.ctx.clearRect(0, 0, canvasObj.canvas.width, canvasObj.canvas.height);

  // Draw template
  if (canvasObj.template) {
    canvasObj.ctx.drawImage(canvasObj.template, 0, 0);
  }

  // Draw skin on top
  canvasObj.ctx.drawImage(skinOnlyCanvas, 0, 0);
}

function setupToolButtons() {
  elements.pencilTool.addEventListener('click', () => setTool('pencil'));
  elements.eyedropperTool.addEventListener('click', () => setTool('eyedropper'));
  elements.gridToggle.addEventListener('click', toggleGrid);
}

function setTool(tool) {
  currentTool = tool;

  // Update active state
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  if (tool === 'pencil') {
    elements.pencilTool.classList.add('active');
  } else if (tool === 'eyedropper') {
    elements.eyedropperTool.classList.add('active');
  }
}

function toggleGrid() {
  gridEnabled = !gridEnabled;
  if (gridEnabled) {
    elements.editorCanvas.classList.add('grid-enabled');
    elements.gridToggle.classList.add('active');
  } else {
    elements.editorCanvas.classList.remove('grid-enabled');
    elements.gridToggle.classList.remove('active');
  }
}

function setupColorPickers() {
  // Sync color picker and hex input
  elements.colorPicker.addEventListener('input', (e) => {
    currentColor = e.target.value;
    elements.hexInput.value = currentColor;
  });

  elements.hexInput.addEventListener('input', (e) => {
    let value = e.target.value;
    // Ensure it starts with #
    if (!value.startsWith('#')) {
      value = '#' + value;
    }
    // Validate hex color
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      currentColor = value;
      elements.colorPicker.value = value;
    }
    elements.hexInput.value = value;
  });
}

function setupEditorCanvas() {
  elements.editorCanvas.addEventListener('click', handleCanvasClick);
}

function handleCanvasClick(e) {
  if (!editorCtx) return;

  const rect = elements.editorCanvas.getBoundingClientRect();
  const scaleX = elements.editorCanvas.width / rect.width;
  const scaleY = elements.editorCanvas.height / rect.height;
  const x = Math.floor((e.clientX - rect.left) * scaleX);
  const y = Math.floor((e.clientY - rect.top) * scaleY);

  if (currentTool === 'pencil') {
    drawPixel(x, y, currentColor);
  } else if (currentTool === 'eyedropper') {
    pickColor(x, y);
  }
}

function drawPixel(x, y, color) {
  // Save state for undo
  saveState();

  // Draw pixel
  editorCtx.fillStyle = color;
  editorCtx.fillRect(x, y, 1, 1);
}

function pickColor(x, y) {
  const imageData = editorCtx.getImageData(x, y, 1, 1);
  const data = imageData.data;
  const r = data[0];
  const g = data[1];
  const b = data[2];

  // Convert to hex
  const hex = '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');

  currentColor = hex;
  elements.colorPicker.value = hex;
  elements.hexInput.value = hex;

  // Auto-switch to pencil
  setTool('pencil');
}

function setupUndoRedo() {
  elements.undoBtn.addEventListener('click', undo);
  elements.redoBtn.addEventListener('click', redo);
}

function saveState() {
  const imageData = editorCtx.getImageData(0, 0, elements.editorCanvas.width, elements.editorCanvas.height);
  undoStack.push(imageData);

  // Limit stack size to 30
  if (undoStack.length > 30) {
    undoStack.shift();
  }

  // Clear redo stack when new action is performed
  redoStack = [];
}

function undo() {
  if (undoStack.length === 0) return;

  // Save current state to redo stack
  const currentState = editorCtx.getImageData(0, 0, elements.editorCanvas.width, elements.editorCanvas.height);
  redoStack.push(currentState);

  // Restore previous state
  const previousState = undoStack.pop();
  editorCtx.putImageData(previousState, 0, 0);
}

function redo() {
  if (redoStack.length === 0) return;

  // Save current state to undo stack
  const currentState = editorCtx.getImageData(0, 0, elements.editorCanvas.width, elements.editorCanvas.height);
  undoStack.push(currentState);

  // Restore next state
  const nextState = redoStack.pop();
  editorCtx.putImageData(nextState, 0, 0);
}
