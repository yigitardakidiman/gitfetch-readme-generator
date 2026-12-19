/**
 * Advanced Smart ASCII Art Processing Engine
 * Includes Flood-Fill Background Removal, Subject Auto-Crop, Percentile Auto-Exposure,
 * Unsharp Micro-Contrast, Sobel Edge Detection, Dithering, and Smart Profile Analysis.
 */

export const CHAR_SETS = {
  detailed: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrft/\\|()1{}[]?-_+~<>i!lI;:,"^`\'. ',
  standard: '@%#*+=-:. ',
  blocks: '█▓▒░ ',
  edgeLine: ' /\\|-_+=:~.',
  retro: 'NM%g|i;:,. '
};

const AUTO_OPTIMIZE_PROFILES = {
  logo: {
    kind: 'logo',
    label: 'Crisp Logo / Illustration',
    params: {
      asciiWidth: 55,
      charSetKey: 'standard',
      contrast: 1.35,
      brightness: 0,
      edgeSharpen: 0.2,
      bgThreshold: 10,
      autoEnhance: true,
      autoCrop: true,
      invert: false,
      dither: false
    }
  },
  'dark-portrait': {
    kind: 'dark-portrait',
    label: 'Low-Light Portrait',
    params: {
      asciiWidth: 60,
      charSetKey: 'detailed',
      contrast: 1.25,
      brightness: 14,
      edgeSharpen: 0.35,
      bgThreshold: 0,
      autoEnhance: true,
      autoCrop: true,
      invert: false,
      dither: false
    }
  },
  'bright-portrait': {
    kind: 'bright-portrait',
    label: 'High-Key Portrait',
    params: {
      asciiWidth: 60,
      charSetKey: 'detailed',
      contrast: 1.3,
      brightness: -10,
      edgeSharpen: 0.4,
      bgThreshold: 12,
      autoEnhance: true,
      autoCrop: true,
      invert: false,
      dither: false
    }
  },
  portrait: {
    kind: 'portrait',
    label: 'Balanced Portrait',
    params: {
      asciiWidth: 60,
      charSetKey: 'detailed',
      contrast: 1.25,
      brightness: 0,
      edgeSharpen: 0.35,
      bgThreshold: 5,
      autoEnhance: true,
      autoCrop: true,
      invert: false,
      dither: false
    }
  }
};

function clampValue(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function cloneProfileResult(profileKey) {
  const base = AUTO_OPTIMIZE_PROFILES[profileKey] || AUTO_OPTIMIZE_PROFILES.portrait;
  return {
    kind: base.kind,
    label: base.label,
    params: { ...base.params }
  };
}

/**
 * Main ASCII Conversion Function (Browser HTMLImageElement / Canvas)
 */
export function imageToAscii(img, options = {}) {
  const {
    width = 45,
    charSetKey = 'detailed',
    customCharSet = '',
    contrast = 1.0,
    brightness = 0,
    invert = false,
    aspectRatio = 0.52,
    autoEnhance = true,
    autoCrop = false,
    edgeSharpen = 0.4,       // 0.0 to 1.0 (Sobel edge blending)
    bgThreshold = 0,         // Remove low background noise (0 to 50)
    dither = false           // Floyd-Steinberg dithering
  } = options;

  return new Promise((resolve, reject) => {
    try {
      const imgW = Math.max(1, img.naturalWidth || img.width || width);
      const imgH = Math.max(1, img.naturalHeight || img.height || width);

      if (autoCrop) {
        const sampleW = Math.min(240, Math.max(width * 2, imgW));
        const sampleH = Math.max(1, Math.round((imgH / imgW) * sampleW));

        const canvas = document.createElement('canvas');
        canvas.width = sampleW;
        canvas.height = sampleH;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, sampleW, sampleH);

        const sampleImageData = ctx.getImageData(0, 0, sampleW, sampleH);
        const cropped = cropRgbaToSubject(sampleImageData.data, sampleW, sampleH);
        const height = Math.max(1, Math.round((cropped.height / cropped.width) * width * aspectRatio));
        const scaledData = downsampleRgbaBox(cropped.data, cropped.width, cropped.height, width, height);

        const lines = rgbaGridToAscii(scaledData, width, height, {
          charSetKey,
          customCharSet,
          contrast,
          brightness,
          invert,
          autoEnhance,
          edgeSharpen,
          bgThreshold,
          dither
        });

        resolve(lines);
        return;
      }

      const height = Math.max(1, Math.round((imgH / imgW) * width * aspectRatio));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      const lines = rgbaGridToAscii(imageData.data, width, height, {
        charSetKey,
        customCharSet,
        contrast,
        brightness,
        invert,
        autoEnhance,
        edgeSharpen,
        bgThreshold,
        dither
      });

      resolve(lines);
    } catch (err) {
      reject(err);
    }
  });
}

function downsampleRgbaBox(srcData, srcWidth, srcHeight, dstWidth, dstHeight) {
  if (srcWidth === dstWidth && srcHeight === dstHeight) {
    return srcData;
  }

  const out = new Uint8ClampedArray(dstWidth * dstHeight * 4);
  for (let y = 0; y < dstHeight; y++) {
    const y0 = Math.floor((y * srcHeight) / dstHeight);
    const y1 = Math.min(srcHeight, Math.max(y0 + 1, Math.floor(((y + 1) * srcHeight) / dstHeight)));
    for (let x = 0; x < dstWidth; x++) {
      const x0 = Math.floor((x * srcWidth) / dstWidth);
      const x1 = Math.min(srcWidth, Math.max(x0 + 1, Math.floor(((x + 1) * srcWidth) / dstWidth)));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;

      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const srcIdx = (sy * srcWidth + sx) * 4;
          rSum += srcData[srcIdx];
          gSum += srcData[srcIdx + 1];
          bSum += srcData[srcIdx + 2];
          aSum += srcData[srcIdx + 3];
          count++;
        }
      }

      const dstIdx = (y * dstWidth + x) * 4;
      if (count > 0) {
        out[dstIdx] = Math.round(rSum / count);
        out[dstIdx + 1] = Math.round(gSum / count);
        out[dstIdx + 2] = Math.round(bSum / count);
        out[dstIdx + 3] = Math.round(aSum / count);
      }
    }
  }

  return out;
}

function isColorMatch(r, g, b, targetRgb, threshold = 35) {
  const diffR = Math.abs(r - targetRgb.r);
  const diffG = Math.abs(g - targetRgb.g);
  const diffB = Math.abs(b - targetRgb.b);
  return (diffR + diffG + diffB) / 3 <= threshold;
}

function computeBorderMatchRatio(data, width, height, targetRgb, tolerance = 35) {
  let opaqueBorder = 0;
  let matchingBorder = 0;

  for (let y = 0; y < height; y++) {
    const yIsBorder = y === 0 || y === height - 1;
    for (let x = 0; x < width; x++) {
      if (!yIsBorder && x !== 0 && x !== width - 1) continue;
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];
      if (a < 50) continue;
      opaqueBorder++;
      if (isColorMatch(data[idx], data[idx + 1], data[idx + 2], targetRgb, tolerance)) {
        matchingBorder++;
      }
    }
  }

  return opaqueBorder > 0 ? matchingBorder / opaqueBorder : 0;
}

function averageCornerGroup(group) {
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < group.length; i++) {
    r += group[i].r;
    g += group[i].g;
    b += group[i].b;
  }
  return {
    r: Math.round(r / group.length),
    g: Math.round(g / group.length),
    b: Math.round(b / group.length)
  };
}

/**
 * Flood-Fill Border Background Removal
 * Detects solid light, dark, or colored backgrounds connected to the image perimeter
 * while preserving disconnected interior dark details (hair, eyes, clothes).
 */
export function detectBorderBackgroundMask(data, width, height) {
  if (!data || width < 2 || height < 2) {
    return null;
  }

  const cornerIndices = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4
  ];

  const opaqueCorners = [];
  for (let i = 0; i < cornerIndices.length; i++) {
    const idx = cornerIndices[i];
    const a = data[idx + 3];
    if (a >= 50) {
      opaqueCorners.push({
        r: data[idx],
        g: data[idx + 1],
        b: data[idx + 2],
        a
      });
    }
  }

  if (opaqueCorners.length < 2) {
    return null;
  }

  let baseRgb = null;
  let bestGroupLen = 0;

  // 1. Primary check: >=3 of 4 corners match within 32 AND >=60% perimeter match within 35
  for (let i = 0; i < opaqueCorners.length; i++) {
    const candidate = opaqueCorners[i];
    const group = opaqueCorners.filter((c) => isColorMatch(c.r, c.g, c.b, candidate, 32));
    if (group.length >= 3 && group.length > bestGroupLen) {
      const avgRgb = averageCornerGroup(group);
      const borderRatio = computeBorderMatchRatio(data, width, height, avgRgb, 35);
      if (borderRatio >= 0.60) {
        baseRgb = avgRgb;
        bestGroupLen = group.length;
      }
    }
  }

  // 2. Classic light-background fallback: >=2 corners match with lum > 160 AND >=50% border match
  if (!baseRgb) {
    for (let i = 0; i < opaqueCorners.length; i++) {
      const candidate = opaqueCorners[i];
      const group = opaqueCorners.filter((c) => isColorMatch(c.r, c.g, c.b, candidate, 32));
      if (group.length >= 2) {
        const avgRgb = averageCornerGroup(group);
        const lum = 0.299 * avgRgb.r + 0.587 * avgRgb.g + 0.114 * avgRgb.b;
        if (lum > 160) {
          const borderRatio = computeBorderMatchRatio(data, width, height, avgRgb, 35);
          if (borderRatio >= 0.50) {
            baseRgb = avgRgb;
            break;
          }
        }
      }
    }
  }

  if (!baseRgb) {
    return null;
  }

  const totalPixels = width * height;
  const mask = new Uint8Array(totalPixels);
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;
  let removedCount = 0;

  const tryEnqueue = (x, y) => {
    const gridIdx = y * width + x;
    if (visited[gridIdx]) return;
    visited[gridIdx] = 1;

    const pIdx = gridIdx * 4;
    const a = data[pIdx + 3];
    if (a < 50) return;

    if (isColorMatch(data[pIdx], data[pIdx + 1], data[pIdx + 2], baseRgb, 35)) {
      mask[gridIdx] = 1;
      removedCount++;
      queue[tail++] = gridIdx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = (curr - cx) / width;

    if (cy > 0) tryEnqueue(cx, cy - 1);
    if (cy < height - 1) tryEnqueue(cx, cy + 1);
    if (cx > 0) tryEnqueue(cx - 1, cy);
    if (cx < width - 1) tryEnqueue(cx + 1, cy);
  }

  const maxAllowedRemoval = Math.floor(totalPixels * 0.90);
  if (removedCount > 0 && removedCount <= maxAllowedRemoval) {
    return mask;
  }

  return null;
}

/**
 * Subject Auto-Crop around detected foreground bounding box
 */
export function cropRgbaToSubject(data, imgWidth, imgHeight) {
  if (!data || imgWidth <= 0 || imgHeight <= 0) {
    return { data, width: imgWidth, height: imgHeight, cropped: false };
  }

  const bgMask = detectBorderBackgroundMask(data, imgWidth, imgHeight);

  let minX = imgWidth;
  let minY = imgHeight;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < imgHeight; y++) {
    for (let x = 0; x < imgWidth; x++) {
      const gridIdx = y * imgWidth + x;
      const a = data[gridIdx * 4 + 3];
      if (a < 50 || (bgMask && bgMask[gridIdx] === 1)) {
        continue;
      }
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < minX || maxY < minY) {
    return { data, width: imgWidth, height: imgHeight, cropped: false };
  }

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const areaRatio = (boxW * boxH) / (imgWidth * imgHeight);

  if (areaRatio < 0.06 || areaRatio > 0.88) {
    return { data, width: imgWidth, height: imgHeight, cropped: false };
  }

  const padX = Math.max(1, Math.round(boxW * 0.06));
  const padY = Math.max(1, Math.round(boxH * 0.06));

  const x0 = Math.max(0, minX - padX);
  const y0 = Math.max(0, minY - padY);
  const x1 = Math.min(imgWidth - 1, maxX + padX);
  const y1 = Math.min(imgHeight - 1, maxY + padY);

  const cropW = x1 - x0 + 1;
  const cropH = y1 - y0 + 1;

  if (cropW === imgWidth && cropH === imgHeight) {
    return { data, width: imgWidth, height: imgHeight, cropped: false };
  }

  const croppedData = new Uint8ClampedArray(cropW * cropH * 4);
  const rowBytes = cropW * 4;
  for (let y = 0; y < cropH; y++) {
    const srcStart = ((y0 + y) * imgWidth + x0) * 4;
    const dstStart = y * rowBytes;
    croppedData.set(data.subarray(srcStart, srcStart + rowBytes), dstStart);
  }

  return { data: croppedData, width: cropW, height: cropH, cropped: true };
}

function getHistogramPercentile(hist, total, percentile) {
  if (total <= 0) return 0;
  const idx = clampValue(Math.round((total - 1) * percentile), 0, total - 1);
  const target = idx + 1;
  let cumulative = 0;
  for (let bin = 0; bin < 256; bin++) {
    cumulative += hist[bin];
    if (cumulative >= target) {
      return bin;
    }
  }
  return 255;
}

function autoStretchContrast(grayGrid, alphaGrid) {
  const hist = new Uint32Array(256);
  let fgCount = 0;
  let minVal = 255;
  let maxVal = 0;

  for (let i = 0; i < grayGrid.length; i++) {
    if (alphaGrid && alphaGrid[i] < 50) continue;
    const v = grayGrid[i];
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
    const bin = clampValue(Math.round(v), 0, 255);
    hist[bin]++;
    fgCount++;
  }

  if (fgCount === 0) return grayGrid;

  let pLow = getHistogramPercentile(hist, fgCount, 0.02);
  const pMed = getHistogramPercentile(hist, fgCount, 0.50);
  let pHigh = getHistogramPercentile(hist, fgCount, 0.98);

  if (pHigh <= pLow) {
    pLow = minVal;
    pHigh = maxVal;
  }
  if (pHigh <= pLow) {
    return grayGrid;
  }

  const span = pHigh - pLow;
  const medNorm = clampValue((pMed - pLow) / span, 0.08, 0.92);
  const gamma = Math.min(1.45, Math.max(0.58, Math.log(0.48) / Math.log(medNorm)));

  const result = new Float32Array(grayGrid.length);
  for (let i = 0; i < grayGrid.length; i++) {
    if (alphaGrid && alphaGrid[i] < 50) {
      result[i] = 255;
      continue;
    }
    const norm = clampValue((grayGrid[i] - pLow) / span, 0, 1);
    result[i] = Math.pow(norm, gamma) * 255;
  }
  return result;
}

function applyUnsharpMask(grayGrid, alphaGrid, width, height, amount = 0.32) {
  if (width < 6 || height < 6 || amount <= 0) {
    return grayGrid;
  }

  const out = new Float32Array(grayGrid);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (alphaGrid && alphaGrid[idx] < 50) continue;

      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nIdx = (y + dy) * width + (x + dx);
          if (alphaGrid && alphaGrid[nIdx] < 50) continue;
          sum += grayGrid[nIdx];
          count++;
        }
      }

      if (count > 0) {
        const localMean = sum / count;
        const sharpened = grayGrid[idx] + (grayGrid[idx] - localMean) * amount;
        out[idx] = clampValue(sharpened, 0, 255);
      }
    }
  }

  return out;
}

function rgbaGridToAscii(data, width, height, options = {}) {
  const {
    charSetKey = 'detailed',
    customCharSet = '',
    contrast = 1.0,
    brightness = 0,
    invert = false,
    autoEnhance = true,
    edgeSharpen = 0.4,
    bgThreshold = 0,
    dither = false
  } = options;

  const charSet = customCharSet || CHAR_SETS[charSetKey] || CHAR_SETS.detailed;

  // 1. Flood-fill border background detection (light, dark, and colored solid backgrounds)
  const bgMask = detectBorderBackgroundMask(data, width, height);

  // 2. Convert to grayscale float grid and apply Smart Background Removal
  let grayGrid = new Float32Array(width * height);
  const alphaGrid = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      const gridIdx = y * width + x;

      if (a < 50 || (bgMask && bgMask[gridIdx] === 1)) {
        grayGrid[gridIdx] = 255;
        alphaGrid[gridIdx] = 0;
        continue;
      }

      alphaGrid[gridIdx] = a;
      grayGrid[gridIdx] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  // 3. Auto-Enhance: Percentile Dynamic Range Stretch + Auto-Exposure + Unsharp Micro-Contrast
  if (autoEnhance) {
    grayGrid = autoStretchContrast(grayGrid, alphaGrid);
    if (width >= 6 && height >= 6) {
      grayGrid = applyUnsharpMask(grayGrid, alphaGrid, width, height, 0.32);
    }
  }

  // 4. Sobel Edge Detection for sharp facial/subject outlines
  let edgeGrid = null;
  let edgeDirGrid = null;
  if (edgeSharpen > 0) {
    const edgeRes = applySobelEdges(grayGrid, width, height);
    edgeGrid = edgeRes.magnitude;
    edgeDirGrid = edgeRes.direction;
  }

  // 5. Optional Floyd-Steinberg Dithering
  if (dither) {
    grayGrid = applyDithering(grayGrid, width, height);
  }

  // 6. Build ASCII Character Grid
  const lines = [];
  for (let y = 0; y < height; y++) {
    let line = '';
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const alpha = alphaGrid[idx];

      if (alpha < 50) {
        line += ' ';
        continue;
      }

      let val = grayGrid[idx];

      // Apply manual brightness & contrast
      val += brightness;
      val = (val - 128) * contrast + 128;
      val = Math.max(0, Math.min(255, val));

      // Background noise suppression
      if (bgThreshold > 0 && val > (255 - bgThreshold)) {
        line += ' ';
        continue;
      }

      if (invert) {
        val = 255 - val;
      }

      // Edge character substitution if strong edge detected
      let char = null;
      if (edgeSharpen > 0 && edgeGrid[idx] > (180 * (1.1 - edgeSharpen))) {
        const dir = edgeDirGrid[idx]; // 0: horizontal, 1: vertical, 2: diag1, 3: diag2
        if (dir === 0) char = '|';
        else if (dir === 1) char = '-';
        else if (dir === 2) char = '/';
        else if (dir === 3) char = '\\';
      }

      if (!char) {
        const charIdx = Math.floor((val / 255) * (charSet.length - 1));
        char = charSet[charIdx] || ' ';
      }

      line += char;
    }
    lines.push(line);
  }

  return lines;
}

function applySobelEdges(grayGrid, width, height) {
  const magnitude = new Float32Array(width * height);
  const direction = new Uint8Array(width * height);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p0 = grayGrid[(y - 1) * width + (x - 1)];
      const p1 = grayGrid[(y - 1) * width + x];
      const p2 = grayGrid[(y - 1) * width + (x + 1)];
      const p3 = grayGrid[y * width + (x - 1)];
      const p5 = grayGrid[y * width + (x + 1)];
      const p6 = grayGrid[(y + 1) * width + (x - 1)];
      const p7 = grayGrid[(y + 1) * width + x];
      const p8 = grayGrid[(y + 1) * width + (x + 1)];

      const gx = (-1 * p0) + (1 * p2) + (-2 * p3) + (2 * p5) + (-1 * p6) + (1 * p8);
      const gy = (-1 * p0) + (-2 * p1) + (-1 * p2) + (1 * p6) + (2 * p7) + (1 * p8);

      const mag = Math.sqrt(gx * gx + gy * gy);
      const idx = y * width + x;
      magnitude[idx] = mag;

      const angle = Math.atan2(gy, gx) * (180 / Math.PI);
      let dir = 0;
      if ((angle >= -22.5 && angle < 22.5) || angle >= 157.5 || angle < -157.5) {
        dir = 0;
      } else if ((angle >= 67.5 && angle < 112.5) || (angle >= -112.5 && angle < -67.5)) {
        dir = 1;
      } else if ((angle >= 22.5 && angle < 67.5) || (angle >= -157.5 && angle < -112.5)) {
        dir = 2;
      } else {
        dir = 3;
      }
      direction[idx] = dir;
    }
  }

  return { magnitude, direction };
}

function applyDithering(grayGrid, width, height) {
  const result = new Float32Array(grayGrid);

  for (let y = 0; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const oldVal = result[y * width + x];
      const newVal = oldVal < 128 ? 0 : 255;
      result[y * width + x] = newVal;
      const err = oldVal - newVal;

      result[y * width + (x + 1)] += err * (7 / 16);
      result[(y + 1) * width + (x - 1)] += err * (3 / 16);
      result[(y + 1) * width + x] += err * (5 / 16);
      result[(y + 1) * width + (x + 1)] += err * (1 / 16);
    }
  }
  return result;
}

/**
 * Smart Image Analyzer for Auto-Optimize (pure RGBA buffer, Node & Browser compatible)
 */
export function analyzeImageForAscii(data, imgWidth, imgHeight) {
  if (!data || imgWidth <= 0 || imgHeight <= 0) {
    return cloneProfileResult('portrait');
  }

  const maxDim = 64;
  let w = imgWidth;
  let h = imgHeight;
  let sample = data;
  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
    sample = downsampleRgbaBox(data, imgWidth, imgHeight, w, h);
  }

  const bgMask = detectBorderBackgroundMask(sample, w, h);
  const total = w * h;
  const grayGrid = new Float32Array(total);
  const alphaGrid = new Uint8Array(total);
  const fgLumas = [];
  const hist256 = new Uint32Array(256);

  let sum = 0;
  let minFg = 255;
  let maxFg = 0;

  for (let i = 0; i < total; i++) {
    const pIdx = i * 4;
    const a = sample[pIdx + 3];
    if (a < 50 || (bgMask && bgMask[i] === 1)) {
      grayGrid[i] = 255;
      alphaGrid[i] = 0;
      continue;
    }
    const lum = 0.299 * sample[pIdx] + 0.587 * sample[pIdx + 1] + 0.114 * sample[pIdx + 2];
    grayGrid[i] = lum;
    alphaGrid[i] = a;
    fgLumas.push(lum);
    sum += lum;
    if (lum < minFg) minFg = lum;
    if (lum > maxFg) maxFg = lum;
    hist256[clampValue(Math.round(lum), 0, 255)]++;
  }

  const fgCount = fgLumas.length;
  if (fgCount === 0) {
    return cloneProfileResult('portrait');
  }

  const medLuma = getHistogramPercentile(hist256, fgCount, 0.50);
  const meanLuma = sum / fgCount;
  let varianceSum = 0;
  for (let i = 0; i < fgCount; i++) {
    const diff = fgLumas[i] - meanLuma;
    varianceSum += diff * diff;
  }
  const stdLuma = Math.sqrt(varianceSum / fgCount);

  // Normalized 16-bin histogram over foreground tonal span to detect flat logos vs continuous-tone photos
  const normBins16 = new Uint32Array(16);
  const span = maxFg - minFg;
  if (span > 0) {
    for (let i = 0; i < fgCount; i++) {
      const bin = clampValue(Math.floor(((fgLumas[i] - minFg) / span) * 16), 0, 15);
      normBins16[bin]++;
    }
  } else {
    normBins16[0] = fgCount;
  }

  let activeNormBins = 0;
  const activeMinCount = fgCount * 0.03;
  const sortedBins = Array.from(normBins16).sort((a, b) => b - a);
  for (let b = 0; b < 16; b++) {
    if (normBins16[b] >= activeMinCount) {
      activeNormBins++;
    }
  }
  const top4NormShare =
    (sortedBins[0] + sortedBins[1] + sortedBins[2] + sortedBins[3]) / fgCount;

  // Average Sobel gradient across interior foreground pixels
  const sobel = applySobelEdges(grayGrid, w, h);
  let gradSum = 0;
  let gradCount = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (alphaGrid[idx] < 50) continue;
      gradSum += sobel.magnitude[idx];
      gradCount++;
    }
  }
  const avgGrad = gradCount > 0 ? gradSum / gradCount : 0;

  const isLogo =
    stdLuma < 6 ||
    (top4NormShare >= 0.80 && activeNormBins <= 6) ||
    (top4NormShare >= 0.90 && avgGrad >= 0);

  if (isLogo) {
    return cloneProfileResult('logo');
  }
  if (medLuma < 90) {
    return cloneProfileResult('dark-portrait');
  }
  if (medLuma > 175) {
    return cloneProfileResult('bright-portrait');
  }
  return cloneProfileResult('portrait');
}

/**
 * Browser helper: analyzes an HTMLImageElement via a small offscreen canvas
 */
export function analyzeImageElement(img) {
  const srcW = Math.max(1, img?.naturalWidth || img?.width || 64);
  const srcH = Math.max(1, img?.naturalHeight || img?.height || 64);
  const scale = Math.min(1, 64 / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  return analyzeImageForAscii(imageData.data, w, h);
}

export function getDefaultAsciiAvatar() {
  return [
    "                               @@@@@@@@@@@@",
    "                         @@@@@@@@@@@@@@@@@@@@@@@@@",
    "                    @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "                 @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "              @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "            @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "          @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "         @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "       @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "      @@@@@@@@@@@      @@@@@@@@@@@@@@@@@@@@@@@@@@@@      @@@@@@@@@@@",
    "     @@@@@@@@@@@          @@@@@@          @@@@@@          @@@@@@@@@@@",
    "    @@@@@@@@@@@@                                          @@@@@@@@@@@@",
    "   @@@@@@@@@@@@@                                          @@@@@@@@@@@@@",
    "  @@@@@@@@@@@@@@                                          @@@@@@@@@@@@@@",
    " @@@@@@@@@@@@@@@@                                        @@@@@@@@@@@@@@@@",
    " @@@@@@@@@@@@@@                                            @@@@@@@@@@@@@@",
    " @@@@@@@@@@@@@                                              @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@@                                               @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@                                                @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@                                                @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@                                                @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@                                                @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@                                                @@@@@@@@@@@@@",
    "@@@@@@@@@@@@@@                                              @@@@@@@@@@@@@@",
    "@@@@@@@@@@@@@@                                              @@@@@@@@@@@@@@",
    " @@@@@@@@@@@@@@                                            @@@@@@@@@@@@@@",
    " @@@@@@@@@@@@@@@                                          @@@@@@@@@@@@@@@",
    " @@@@@@@@@@@@@@@@@                                      @@@@@@@@@@@@@@@@@",
    "  @@@@@@@@@@@@@@@@@@                                  @@@@@@@@@@@@@@@@@@",
    "   @@@@@@@   @@@@@@@@@@                            @@@@@@@@@@@@@@@@@@@@",
    "   @@@@@@@@     @@@@@@@@@@@@@@              @@@@@@@@@@@@@@@@@@@@@@@@@@@",
    "     @@@@@@@@    @@@@@@@@@@@                  @@@@@@@@@@@@@@@@@@@@@@@",
    "      @@@@@@@@     @@@@@@@@@                  @@@@@@@@@@@@@@@@@@@@@@",
    "       @@@@@@@@                               @@@@@@@@@@@@@@@@@@@@@",
    "        -@@@@@@@                              @@@@@@@@@@@@@@@@@@@-",
    "          @@@@@@@@                            @@@@@@@@@@@@@@@@@@",
    "            @@@@@@@@@@@@@@@@                  @@@@@@@@@@@@@@@@",
    "              @@@@@@@@@@@@@@                  @@@@@@@@@@@@@@",
    "                %@@@@@@@@@@@                  @@@@@@@@@@@%",
    "                    @@@@@@@@                  @@@@@@@@",
    "                        @@@                    @@@"
  ];
}

export function rgbaToAscii(data, imgWidth, imgHeight, options = {}) {
  const {
    width = 54,
    charSetKey = 'detailed',
    customCharSet = '',
    contrast = 1.2,
    brightness = 0,
    invert = false,
    aspectRatio = 0.52,
    autoEnhance = true,
    autoCrop = false,
    edgeSharpen = 0.4,
    bgThreshold = 0,
    dither = false
  } = options;

  if (!data || imgWidth <= 0 || imgHeight <= 0 || width <= 0) {
    return [];
  }

  let srcData = data;
  let srcWidth = imgWidth;
  let srcHeight = imgHeight;

  if (autoCrop) {
    const cropped = cropRgbaToSubject(data, imgWidth, imgHeight);
    srcData = cropped.data;
    srcWidth = cropped.width;
    srcHeight = cropped.height;
  }

  const height = Math.max(1, Math.round((srcHeight / srcWidth) * width * aspectRatio));
  const scaledData = downsampleRgbaBox(srcData, srcWidth, srcHeight, width, height);

  return rgbaGridToAscii(scaledData, width, height, {
    charSetKey,
    customCharSet,
    contrast,
    brightness,
    invert,
    autoEnhance,
    edgeSharpen,
    bgThreshold,
    dither
  });
}
