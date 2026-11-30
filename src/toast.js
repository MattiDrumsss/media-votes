export const toast = (text, label, fn) => window.dispatchEvent(new CustomEvent('mv-toast', { detail: label ? { text, label, fn } : text }));
