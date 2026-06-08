const paletteGrid = document.querySelector('#palette-grid');
const generateButton = document.querySelector('#generate-button');
const modeButtons = document.querySelectorAll('.mode-button');
const paletteDescription = document.querySelector('#palette-description');
const toast = document.querySelector('#toast');

const paletteSize = 5;
let selectedMode = 'analogous';
let toastTimer;

const modeDescriptions = {
  analogous: 'Five neighboring hues with a shared visual temperature.',
  complementary: 'A base hue paired with balanced colors from its opposite.',
};

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

function normalizeHue(hue) {
  return ((hue % 360) + 360) % 360;
}

function hslToRgb(hue, saturation, lightness) {
  const normalizedSaturation = saturation / 100;
  const normalizedLightness = lightness / 100;
  const chroma = (1 - Math.abs(2 * normalizedLightness - 1)) * normalizedSaturation;
  const hueSection = normalizeHue(hue) / 60;
  const secondComponent = chroma * (1 - Math.abs((hueSection % 2) - 1));

  let red = 0;
  let green = 0;
  let blue = 0;

  if (hueSection < 1) {
    [red, green, blue] = [chroma, secondComponent, 0];
  } else if (hueSection < 2) {
    [red, green, blue] = [secondComponent, chroma, 0];
  } else if (hueSection < 3) {
    [red, green, blue] = [0, chroma, secondComponent];
  } else if (hueSection < 4) {
    [red, green, blue] = [0, secondComponent, chroma];
  } else if (hueSection < 5) {
    [red, green, blue] = [secondComponent, 0, chroma];
  } else {
    [red, green, blue] = [chroma, 0, secondComponent];
  }

  const match = normalizedLightness - chroma / 2;

  return {
    red: Math.round((red + match) * 255),
    green: Math.round((green + match) * 255),
    blue: Math.round((blue + match) * 255),
  };
}

function rgbToHex(red, green, blue) {
  const toHexPair = (value) =>
    clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0');

  return `#${toHexPair(red)}${toHexPair(green)}${toHexPair(blue)}`.toUpperCase();
}

function getHarmonyOffsets(mode, size) {
  if (mode === 'complementary') {
    return [0, 24, 180, 204, 336].slice(0, size);
  }

  const middle = (size - 1) / 2;
  return Array.from({ length: size }, (_, index) => (index - middle) * 24);
}

function getColorName(hue, lightness) {
  if (lightness > 76) {
    return 'Mist';
  }

  const names = [
    'Crimson',
    'Tangerine',
    'Amber',
    'Meadow',
    'Jade',
    'Lagoon',
    'Azure',
    'Indigo',
    'Violet',
    'Orchid',
    'Rose',
    'Coral',
  ];

  return names[Math.floor(normalizeHue(hue) / 30)];
}

function getReadableTextColor({ red, green, blue }) {
  const linearValues = [red, green, blue].map((value) => {
    const channel = value / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    0.2126 * linearValues[0] + 0.7152 * linearValues[1] + 0.0722 * linearValues[2];

  return luminance > 0.42 ? '#171714' : '#FFFFFF';
}

function generatePalette(mode = 'analogous', size = paletteSize) {
  const baseHue = Math.floor(Math.random() * 360);
  const baseSaturation = 62 + Math.floor(Math.random() * 14);
  const baseLightness = 48 + Math.floor(Math.random() * 9);
  const offsets = getHarmonyOffsets(mode, size);
  const saturationChanges = [-8, 2, 0, 6, -4];
  const lightnessChanges = [14, 5, -3, 4, 12];

  return offsets.map((offset, index) => {
    const hue = normalizeHue(baseHue + offset);
    const saturation = clamp(baseSaturation + saturationChanges[index], 44, 84);
    const lightness = clamp(baseLightness + lightnessChanges[index], 38, 74);
    const rgb = hslToRgb(hue, saturation, lightness);

    return {
      hue,
      saturation,
      lightness,
      rgb,
      hex: rgbToHex(rgb.red, rgb.green, rgb.blue),
      name: getColorName(hue, lightness),
      textColor: getReadableTextColor(rgb),
    };
  });
}

function renderPalette() {
  const palette = generatePalette(selectedMode);

  paletteGrid.innerHTML = palette
    .map(
      (color, index) => `
        <button
          class="color-card"
          type="button"
          data-color="${color.hex}"
          aria-label="Copy ${color.hex}"
          style="--swatch-color: ${color.hex}; --card-text: ${color.textColor}"
        >
          <span class="card-content">
            <span class="color-index">0${index + 1}</span>
            <span class="copy-hint">COPY</span>
            <span class="color-meta">
              <span class="color-name">${color.name}</span>
              <span class="hex-value">${color.hex}</span>
              <span class="rgb-value">RGB ${color.rgb.red}, ${color.rgb.green}, ${color.rgb.blue}</span>
            </span>
          </span>
        </button>
      `,
    )
    .join('');

  document.documentElement.style.setProperty('--accent', palette[2].hex);
}

async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.setAttribute('readonly', '');
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  document.execCommand('copy');
  textArea.remove();
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1800);
}

generateButton.addEventListener('click', renderPalette);

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    selectedMode = button.dataset.mode;
    modeButtons.forEach((modeButton) => {
      const isActive = modeButton === button;
      modeButton.classList.toggle('is-active', isActive);
      modeButton.setAttribute('aria-pressed', String(isActive));
    });
    paletteDescription.textContent = modeDescriptions[selectedMode];
    renderPalette();
  });
});

paletteGrid.addEventListener('click', async (event) => {
  const colorCard = event.target.closest('.color-card');
  if (!colorCard) {
    return;
  }

  const color = colorCard.dataset.color;

  try {
    await copyToClipboard(color);
    showToast(`Copied ${color}`);
  } catch {
    showToast('Copy failed');
  }
});

document.addEventListener('keydown', (event) => {
  const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

  if (event.code === 'Space' && !isTyping) {
    event.preventDefault();
    renderPalette();
  }
});

renderPalette();
