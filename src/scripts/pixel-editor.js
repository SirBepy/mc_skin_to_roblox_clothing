import { elements, getSelectedCharacterType } from './ui.js';
import { canvases } from './canvas.js';
import { config } from './config.js';

// Editor state
let currentTool = 'pencil';
let currentColor = '#000000';
let undoStack = [];
let redoStack = [];
let editingCanvas = null; // 'shirt' or 'pants'
let editorCtx = null;
let originalImageData = null;
let isDrawing = false;
let lastDrawnPixel = null;
let currentSkinFormat = null; // Will store the skin format config (modern or legacy)

// Initialize pixel editor
export function initPixelEditor() {
  setupEditorButtons();
  setupToolButtons();
  setupColorPickers();
  setupUndoRedo();
  setupDoneButton();
  setupEditorCanvas();
  setupKeyboardShortcuts();
}

function setupEditorButtons() {
  elements.editShirtBtn.addEventListener('click', () => openEditor('shirt'));
  elements.editPantsBtn.addEventListener('click', () => openEditor('pants'));
}

// Helper: Get grid dimensions for a region based on character type
function getGridDimensions(skinMapW, skinMapH) {
  const isDefaultCharacter = getSelectedCharacterType() === 'default';

  if (!isDefaultCharacter) {
    // Steve mode: use original dimensions
    return { gridW: skinMapW, gridH: skinMapH };
  }

  // Default mode: apply widening rules
  let gridW = skinMapW;
  let gridH = skinMapH;

  // Widen width: 4→6, 8→10, 12→14
  if (skinMapW === 4) gridW = 6;
  else if (skinMapW === 8) gridW = 10;
  else if (skinMapW === 12) gridW = 14;

  // Widen height: 4→6 (for tops/bottoms)
  if (skinMapH === 4) gridH = 6;

  return { gridW, gridH };
}

// Helper: Find which region a point is in
function findRegionAtPoint(x, y, garmentType) {
  if (!currentSkinFormat) return null;

  const garmentConfig = currentSkinFormat.garments[garmentType];
  if (!garmentConfig) return null;

  // Check each region
  for (const [regionName, region] of Object.entries(garmentConfig.regions)) {
    if (!region.drawRegion) continue;

    const dr = region.drawRegion;
    if (x >= dr.x && x < dr.x + dr.w && y >= dr.y && y < dr.y + dr.h) {
      return { regionName, region };
    }
  }

  return null;
}

// Helper: Calculate logical pixel info for a click within a region
function getLogicalPixelInfo(x, y, regionData) {
  const { region } = regionData;
  const dr = region.drawRegion;
  const sm = region.skinMap;

  if (!sm) return null; // Skip regions without skinMap (use mirrorFromIfOld)

  // Get grid dimensions based on character type
  const { gridW, gridH } = getGridDimensions(sm.w, sm.h);

  // Calculate position within region
  const relX = x - dr.x;
  const relY = y - dr.y;

  // Calculate which logical pixel was clicked (using integer division)
  const logicalX = Math.floor(relX * gridW / dr.w);
  const logicalY = Math.floor(relY * gridH / dr.h);

  // Calculate EXACT integer pixel boundaries
  // This prevents fractional pixels and ensures crisp edges
  const pixelStartX = dr.x + Math.floor(dr.w * logicalX / gridW);
  const pixelStartY = dr.y + Math.floor(dr.h * logicalY / gridH);
  const pixelEndX = dr.x + Math.floor(dr.w * (logicalX + 1) / gridW);
  const pixelEndY = dr.y + Math.floor(dr.h * (logicalY + 1) / gridH);

  const pixelW = pixelEndX - pixelStartX;
  const pixelH = pixelEndY - pixelStartY;

  return {
    x: pixelStartX,
    y: pixelStartY,
    w: pixelW,
    h: pixelH,
    logicalX,
    logicalY,
    regionName: regionData.regionName
  };
}

function openEditor(canvasType) {
  editingCanvas = canvasType;
  elements.editorTitle.textContent = `Edit ${canvasType.charAt(0).toUpperCase() + canvasType.slice(1)} Skin`;

  // Determine skin format (modern vs legacy) based on canvas dimensions
  // For simplicity, assume modern format (64x64)
  currentSkinFormat = config.skinFormats.find(f => f.name === 'modern');

  // Get the skin-only canvas (without template)
  const sourceCanvas = canvases[canvasType].skinOnlyCanvas;

  // Setup editor canvas with same dimensions
  elements.editorCanvas.width = sourceCanvas.width;
  elements.editorCanvas.height = sourceCanvas.height;
  editorCtx = elements.editorCanvas.getContext('2d');
  editorCtx.imageSmoothingEnabled = false;

  // Copy source canvas to editor
  editorCtx.drawImage(sourceCanvas, 0, 0);

  // Initialize undo/redo stacks (saveState will handle first state)
  originalImageData = editorCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  undoStack = [];
  redoStack = [];

  // Hide body overflow to prevent scrolling
  document.body.style.overflow = 'hidden';

  // Open panel
  elements.pixelEditorPanel.classList.add('open');
}

function closeEditor() {
  elements.pixelEditorPanel.classList.remove('open');
  editingCanvas = null;
  undoStack = [];
  redoStack = [];
  isDrawing = false;
  lastDrawnPixel = null;

  // Reset tool state
  if (currentTool !== 'pencil') {
    setTool('pencil');
  }

  // Restore body overflow
  document.body.style.overflow = '';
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
  elements.editorCanvas.addEventListener('mousedown', handleMouseDown);
  elements.editorCanvas.addEventListener('mousemove', handleMouseMove);
  elements.editorCanvas.addEventListener('mouseup', handleMouseUp);
  elements.editorCanvas.addEventListener('mouseleave', handleMouseUp);
  elements.editorCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function handleMouseDown(e) {
  if (!editorCtx) {
    console.error('Editor context not initialized!');
    return;
  }

  // Prevent context menu on right click
  if (e.button === 2) {
    e.preventDefault();
    return;
  }

  const canvasCoords = getCanvasCoords(e);
  if (!canvasCoords) return;

  // Find region at click point
  const regionData = findRegionAtPoint(canvasCoords.x, canvasCoords.y, editingCanvas);
  if (!regionData) return; // Clicked outside any region

  const pixelInfo = getLogicalPixelInfo(canvasCoords.x, canvasCoords.y, regionData);
  if (!pixelInfo) return;

  // Middle click (button 1) = eyedropper
  if (e.button === 1) {
    e.preventDefault();
    pickColor(pixelInfo.x, pixelInfo.y);
    return;
  }

  // Left click (button 0) = draw with pencil
  if (e.button === 0 && currentTool === 'pencil') {
    isDrawing = true;
    // Save state once at start of drawing stroke
    saveState();
    drawLogicalPixel(pixelInfo, currentColor);
  } else if (e.button === 0 && currentTool === 'eyedropper') {
    pickColor(pixelInfo.x, pixelInfo.y);
  }
}

function handleMouseMove(e) {
  if (!isDrawing || currentTool !== 'pencil' || !editorCtx) return;

  const canvasCoords = getCanvasCoords(e);
  if (!canvasCoords) return;

  // Find region at current point
  const regionData = findRegionAtPoint(canvasCoords.x, canvasCoords.y, editingCanvas);
  if (!regionData) return; // Outside any region

  const pixelInfo = getLogicalPixelInfo(canvasCoords.x, canvasCoords.y, regionData);
  if (!pixelInfo) return;

  // Only draw if we moved to a different logical pixel
  const pixelKey = `${pixelInfo.regionName},${pixelInfo.logicalX},${pixelInfo.logicalY}`;
  if (pixelKey !== lastDrawnPixel) {
    drawLogicalPixel(pixelInfo, currentColor, true); // Skip saveState during drag
    lastDrawnPixel = pixelKey;
  }
}

function handleMouseUp(e) {
  isDrawing = false;
  lastDrawnPixel = null;
}

function getCanvasCoords(e) {
  const rect = elements.editorCanvas.getBoundingClientRect();
  const scaleX = elements.editorCanvas.width / rect.width;
  const scaleY = elements.editorCanvas.height / rect.height;
  const x = Math.floor((e.clientX - rect.left) * scaleX);
  const y = Math.floor((e.clientY - rect.top) * scaleY);

  return { x, y };
}

function drawLogicalPixel(pixelInfo, color, skipSaveState = false) {
  console.log(`Drawing logical pixel at region ${pixelInfo.regionName} (${pixelInfo.logicalX}, ${pixelInfo.logicalY})`);

  // Save state for undo (skip during drag to save one state per stroke)
  if (!skipSaveState) {
    saveState();
  }

  // Draw logical pixel as a rectangle
  editorCtx.fillStyle = color;
  editorCtx.fillRect(pixelInfo.x, pixelInfo.y, pixelInfo.w, pixelInfo.h);

  console.log(`Pixel block ${pixelInfo.w.toFixed(1)}x${pixelInfo.h.toFixed(1)} drawn successfully`);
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

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Only handle shortcuts when editor is open
    if (!elements.pixelEditorPanel.classList.contains('open')) return;

    // Ctrl+Z = Undo
    if (e.ctrlKey && !e.shiftKey && e.key === 'z') {
      e.preventDefault();
      undo();
    }
    // Ctrl+Shift+Z = Redo
    else if (e.ctrlKey && e.shiftKey && e.key === 'Z') {
      e.preventDefault();
      redo();
    }
  });
}
