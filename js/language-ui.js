import { languages, language, rememberLanguage, t, translatePage } from './i18n.js';

// Keep the focused option separate from the saved choice until the player confirms.
export function setupLanguagePicker(onChange) {
  const toggle = document.getElementById('language');
  const list = document.getElementById('language-list');
  const picker = toggle.parentElement;
  const options = languages.map(item => {
    const option = document.createElement('button');
    option.type = 'button';
    option.tabIndex = -1;
    option.lang = item.locale;
    option.setAttribute('role', 'option');
    option.innerHTML = `<span class="language-badge" aria-hidden="true">${item.code}</span>
      <span>${item.label}</span>
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>`;
    option.addEventListener('click', () => {
      close();
      if (item !== language) {
        rememberLanguage(item.locale);
        translatePage();
        refresh();
        onChange();
      }
      toggle.focus({ preventScroll: true });
    });
    list.append(option);
    return option;
  });

  function refresh() {
    document.getElementById('language-code').textContent = language.code;
    toggle.setAttribute('aria-label', t('language') + ', ' + language.label);
    options.forEach(option => option.setAttribute('aria-selected', String(option.lang === language.locale)));
  }

  function close() {
    list.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }

  function position() {
    if (list.hidden) return;
    const rect = toggle.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 20;
    const above = rect.top - 20;
    const upwards = below < list.scrollHeight && above > below;
    list.classList.toggle('above', upwards);
    list.style.maxHeight = Math.max(0, upwards ? above : below) + 'px';
    const centred = rect.left + (rect.width - list.offsetWidth) / 2;
    const left = Math.max(12, Math.min(centred, window.innerWidth - list.offsetWidth - 12));
    list.style.left = Math.round(left - rect.left) + 'px';

    // Scroll just the list. Moving the title card here would move the anchor.
    const focused = list.querySelector(':focus');
    if (focused) {
      const top = focused.offsetTop;
      const bottom = top + focused.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    }
  }

  function fit() {
    if (list.hidden) return;
    // Rotating a phone can move the button below the visible part of the menu.
    toggle.scrollIntoView({ block: 'nearest' });
    position();
  }

  function open(index = languages.indexOf(language)) {
    list.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    options[index].focus({ preventScroll: true });
    fit();
  }

  toggle.addEventListener('click', () => list.hidden ? open() : close());
  picker.addEventListener('keydown', event => {
    // Game shortcuts must not move the walker, start a city or mute the game here.
    event.stopPropagation();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const index = options.indexOf(event.target);
    const n = options.length;
    switch (event.key) {
      case 'Enter':
      case ' ':
        // Let the button activate once, even if the key is held down.
        if (event.repeat) event.preventDefault();
        return;
      case 'ArrowDown': open(index < 0 ? undefined : (index + 1) % n); break;
      case 'ArrowUp': open(index < 0 ? undefined : (index + n - 1) % n); break;
      case 'Home': open(0); break;
      case 'End': open(n - 1); break;
      case 'Escape':
        close();
        toggle.focus({ preventScroll: true });
        break;
      case 'Tab':
        close();
        toggle.focus({ preventScroll: true });
        return;
      default:
        // Cycle through languages sharing an initial.
        if (event.key.length !== 1) return;
        for (let step = 1; step <= n; step++) {
          const next = (index + step) % n;
          if (languages[next].label.toLowerCase().startsWith(event.key.toLowerCase())) {
            open(next);
            break;
          }
        }
    }
    event.preventDefault();
  });

  function dismissOutside(event) {
    if (!list.hidden && !picker.contains(event.target)) close();
  }
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
  window.addEventListener('blur', close);
  window.addEventListener('resize', () => {
    if (!list.hidden) requestAnimationFrame(fit);
  });
  document.getElementById('screen-menu').addEventListener('scroll', position);
  refresh();
}
