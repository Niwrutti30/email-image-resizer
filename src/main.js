import './style.css';
import JSZip from 'jszip';

const TARGET_WIDTH = 2000;
const TARGET_HEIGHT = 2667;
const fileInput = document.querySelector('#fileInput');
const browseButton = document.querySelector('#browseButton');
const dropZone = document.querySelector('#dropZone');
const formatSelect = document.querySelector('#formatSelect');
const backgroundSelect = document.querySelector('#backgroundSelect');
const backgroundColor = document.querySelector('#backgroundColor');
const customColorRow = document.querySelector('#customColorRow');
const qualityRange = document.querySelector('#qualityRange');
const qualityValue = document.querySelector('#qualityValue');
const resultsSection = document.querySelector('#resultsSection');
const fileList = document.querySelector('#fileList');
const fileCount = document.querySelector('#fileCount');
const resizeButton = document.querySelector('#resizeButton');
const downloadAllButton = document.querySelector('#downloadAllButton');
const clearButton = document.querySelector('#clearButton');
const actionStatus = document.querySelector('#actionStatus');

let items = [];
let busy = false;

browseButton.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('click', (event) => {
  if (!event.target.closest('button')) fileInput.click();
});
fileInput.addEventListener('change', (event) => {
  addFiles([...event.target.files]);
  fileInput.value = '';
});

['dragenter', 'dragover'].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.add('dragover');
}));
['dragleave', 'drop'].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.remove('dragover');
}));
dropZone.addEventListener('drop', event => addFiles([...event.dataTransfer.files]));

backgroundSelect.addEventListener('change', () => {
  customColorRow.hidden = backgroundSelect.value !== 'custom';
  if (backgroundSelect.value === 'transparent' && formatSelect.value === 'image/jpeg') {
    formatSelect.value = 'image/png';
  }
});
formatSelect.addEventListener('change', () => {
  if (formatSelect.value === 'image/jpeg' && backgroundSelect.value === 'transparent') {
    backgroundSelect.value = 'white';
  }
});
qualityRange.addEventListener('input', () => qualityValue.textContent = `${qualityRange.value}%`);
resizeButton.addEventListener('click', processAll);
downloadAllButton.addEventListener('click', downloadZip);
clearButton.addEventListener('click', clearAll);

function addFiles(files) {
  const valid = files.filter(file => ['image/jpeg', 'image/png'].includes(file.type) ||
    /\.(jpe?g|png)$/i.test(file.name));
  const invalidCount = files.length - valid.length;
  if (invalidCount) alert(`${invalidCount} file(s) skipped. Please select JPG, JPEG, or PNG images only.`);
  valid.forEach(file => {
    const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    items.push({ id, file, previewUrl: URL.createObjectURL(file), outputBlob: null, outputName: null, dimensions: null, error: null });
  });
  renderList();
}

function renderList() {
  resultsSection.hidden = items.length === 0;
  fileCount.textContent = `(${items.length})`;
  fileList.innerHTML = '';
  items.forEach(item => {
    const row = document.createElement('div');
    row.className = 'file-item';
    const thumb = document.createElement('img');
    thumb.className = 'file-thumb';
    thumb.src = item.previewUrl;
    thumb.alt = '';
    const details = document.createElement('div');
    details.style.minWidth = '0';
    const name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = item.file.name;
    const info = document.createElement('div');
    info.className = 'file-info';
    info.textContent = `${formatBytes(item.file.size)} · ${item.file.type === 'image/png' ? 'PNG' : 'JPG'}`;
    details.append(name, info);
    const status = document.createElement('div');
    status.className = `file-status${item.outputBlob ? ' done' : ''}`;
    status.textContent = item.error || (item.outputBlob ? '✓ Resized' : 'Waiting');
    row.append(thumb, details, status);
    fileList.append(row);
  });
  downloadAllButton.disabled = !items.length || items.some(item => !item.outputBlob) || busy;
  resizeButton.disabled = !items.length || busy;
  resizeButton.textContent = busy ? 'Resizing…' : 'Resize images';
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function loadImage(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {}
  }
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be opened.')); };
    image.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not export this image.')), type, quality);
  });
}

async function resizeOne(item) {
  const image = await loadImage(item.file);
  const sourceWidth = image.width || image.naturalWidth;
  const sourceHeight = image.height || image.naturalHeight;
  if (!sourceWidth || !sourceHeight) throw new Error('Image dimensions could not be read.');

  const scale = Math.min(TARGET_WIDTH / sourceWidth, TARGET_HEIGHT / sourceHeight);
  const drawWidth = Math.max(1, Math.round(sourceWidth * scale));
  const drawHeight = Math.max(1, Math.round(sourceHeight * scale));
  const x = Math.floor((TARGET_WIDTH - drawWidth) / 2);
  const y = Math.floor((TARGET_HEIGHT - drawHeight) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_WIDTH;
  canvas.height = TARGET_HEIGHT;
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) throw new Error('Canvas is not available in this browser.');

  const backgroundMode = backgroundSelect.value;
  const outputType = formatSelect.value;
  if (outputType === 'image/jpeg' || backgroundMode === 'white') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  } else if (backgroundMode === 'custom') {
    context.fillStyle = backgroundColor.value;
    context.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, x, y, drawWidth, drawHeight);
  if (typeof image.close === 'function') image.close();

  const quality = Number(qualityRange.value) / 100;
  const blob = await canvasToBlob(canvas, outputType, quality);
  const extension = outputType === 'image/png' ? 'png' : 'jpg';
  const baseName = item.file.name.replace(/\.(jpe?g|png)$/i, '');
  item.outputBlob = blob;
  item.outputName = `${baseName}-2000x2667.${extension}`;
  item.dimensions = { width: TARGET_WIDTH, height: TARGET_HEIGHT, sourceWidth, sourceHeight, drawWidth, drawHeight };
  item.error = null;
}

async function processAll() {
  if (busy || !items.length) return;
  busy = true;
  items.forEach(item => { item.outputBlob = null; item.error = null; });
  actionStatus.textContent = 'Resizing images…';
  renderList();
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    try {
      await resizeOne(item);
    } catch (error) {
      item.error = error.message || 'Resize failed';
    }
    actionStatus.textContent = `Processed ${index + 1} of ${items.length} images`;
    renderList();
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  busy = false;
  const completed = items.filter(item => item.outputBlob).length;
  actionStatus.textContent = `${completed} of ${items.length} images resized successfully`;
  renderList();
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadZip() {
  const ready = items.filter(item => item.outputBlob);
  if (!ready.length) return;
  const zip = new JSZip();
  ready.forEach(item => zip.file(item.outputName, item.outputBlob));
  zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 4 } })
    .then(blob => downloadBlob(blob, 'email-images-2000x2667.zip'));
}

function clearAll() {
  items.forEach(item => URL.revokeObjectURL(item.previewUrl));
  items = [];
  actionStatus.textContent = 'Your images are ready';
  renderList();
}
