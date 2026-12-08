import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// 1. Copy MediaPipe Wasm runtime files from node_modules/@mediapipe/tasks-vision/wasm
const srcWasmDir = path.join(rootDir, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const destWasmDir = path.join(rootDir, 'public', 'wasm');

if (fs.existsSync(srcWasmDir)) {
  fs.mkdirSync(destWasmDir, { recursive: true });
  for (const file of fs.readdirSync(srcWasmDir)) {
    const destFile = path.join(destWasmDir, file);
    if (!fs.existsSync(destFile)) {
      fs.copyFileSync(path.join(srcWasmDir, file), destFile);
    }
  }
  console.log('[setupAssets] MediaPipe Wasm runtime ready in public/wasm/');
}

// 2. Ensure MediaPipe 3D Pose Landmarker .task models exist in public/models/
const modelsDir = path.join(rootDir, 'public', 'models');
fs.mkdirSync(modelsDir, { recursive: true });

const MODELS = [
  {
    name: 'pose_landmarker_full.task',
    url: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
  },
  {
    name: 'pose_landmarker_lite.task',
    url: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  },
];

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const tmpPath = `${destPath}.tmp`;
    const file = fs.createWriteStream(tmpPath);
    https
      .get(url, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.rmSync(tmpPath, { force: true });
          downloadFile(res.headers.location, destPath).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          file.close();
          fs.rmSync(tmpPath, { force: true });
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        res.pipe(file);
        file.on('finish', () => {
          file.close(() => {
            fs.renameSync(tmpPath, destPath);
            resolve();
          });
        });
      })
      .on('error', (err) => {
        file.close();
        fs.rmSync(tmpPath, { force: true });
        reject(err);
      });
  });
}

for (const m of MODELS) {
  const target = path.join(modelsDir, m.name);
  if (!fs.existsSync(target)) {
    try {
      console.log(`[setupAssets] Downloading ${m.name}...`);
      await downloadFile(m.url, target);
      console.log(`[setupAssets] Saved ${m.name}`);
    } catch (err) {
      console.warn(`[setupAssets] Warning: could not auto-download ${m.name}: ${err.message}`);
    }
  }
}
