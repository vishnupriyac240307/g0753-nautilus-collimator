import { GameEngine } from './engine.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new GameEngine();
  });
} else {
  new GameEngine();
}
