import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.join(__dirname, '..');

const envs = [
  {
    example: path.join(rootDir, 'backend', 'bridge', '.env.example'),
    target: path.join(rootDir, 'backend', 'bridge', '.env'),
  },
  {
    example: path.join(rootDir, 'frontend', '.env.example'),
    target: path.join(rootDir, 'frontend', '.env'),
  }
];

envs.forEach(({ example, target }) => {
  if (fs.existsSync(example)) {
    if (!fs.existsSync(target)) {
      fs.copyFileSync(example, target);
      console.log(`✅ Created ${path.relative(rootDir, target)} from template.`);
    } else {
      console.log(`ℹ️ ${path.relative(rootDir, target)} already exists, skipping copy.`);
    }
  } else {
    console.warn(`⚠️ Example env file not found at ${path.relative(rootDir, example)}`);
  }
});
