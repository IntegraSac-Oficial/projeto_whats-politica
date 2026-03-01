import '@testing-library/jest-dom';

// Mock scrollIntoView for jsdom (not available in jsdom)
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = function() {};
}

// Mock window.matchMedia for MUI components
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  });
}
