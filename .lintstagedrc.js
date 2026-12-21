const path = require('node:path');

const repoRoot = __dirname;

const shellQuote = (value) => `"${value.replace(/(["\\$`])/g, '\\$1')}"`;

const toRootFiles = (filenames) =>
  filenames.map((file) =>
    path.relative(repoRoot, path.isAbsolute(file) ? file : path.join(repoRoot, file)),
  );

module.exports = {
  '*.{ts,tsx,js,jsx,mjs}': (filenames) => {
    const files = toRootFiles(filenames).map(shellQuote);
    if (files.length === 0) return [];
    return [`bun x --bun --no-install oxlint --fix ${files.join(' ')}`];
  },
};
