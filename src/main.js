import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/marcellus/400.css';
import './style.css';
import { createDesert } from './scene/desert.js';

const canvas = document.getElementById('desert');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Weak device guess: few cores or little memory → lighter scene.
const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;

createDesert(canvas, { quality: weak ? 'low' : 'high', still: reduced })
  .then(() => canvas.classList.add('ready'))
  .catch((err) => {
    console.error(err);
    canvas.hidden = true;
    document.querySelector('.fallback').hidden = false;
  });
