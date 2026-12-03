import '@fontsource/amiri/700.css';
import '@fontsource/marcellus/400.css';
import './style.css';
import { createSky } from './scene/sky.js';

const canvas = document.getElementById('sky');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
if (reduced) document.documentElement.classList.add('still');

createSky(canvas, { still: reduced, quality: weak ? 'low' : 'high' })
  .then(() => canvas.classList.add('ready'))
  .catch((err) => {
    console.error(err);
    canvas.hidden = true;
    document.querySelector('.fallback').hidden = false;
  });
