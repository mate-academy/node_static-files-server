'use strict';

const http = require('http');
const fs = require('fs').promises;
const path = require('path');

const publicDirectory = path.resolve(__dirname, '../public');
const contentTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
};

function isOutsideDirectory(directory, filePath) {
  const relativePath = path.relative(directory, filePath);

  return (
    relativePath === '..' ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  );
}

function createServer() {
  return http.createServer(async (req, res) => {
    const sendMessage = (status, message) => {
      res.writeHead(status, { 'Content-Type': 'text/plain' });
      res.end(message);
    };

    let pathname;

    try {
      // Check the original path before URL normalization removes traversal.
      pathname = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      sendMessage(400, 'Invalid pathname');

      return;
    }

    if (pathname.replace(/\\/g, '/').split('/').includes('..')) {
      sendMessage(400, 'Path traversal is not allowed');

      return;
    }

    if (pathname.includes('//')) {
      sendMessage(404, 'File not found');

      return;
    }

    if (!pathname.startsWith('/file/')) {
      sendMessage(
        pathname === '/file' ? 200 : 400,
        'Use /file/<filename> to load files, or /file/ for index.html',
      );

      return;
    }

    const filename = pathname.slice('/file/'.length) || 'index.html';
    const filePath = path.resolve(publicDirectory, filename);

    if (isOutsideDirectory(publicDirectory, filePath)) {
      sendMessage(400, 'Path traversal is not allowed');

      return;
    }

    try {
      const realDirectory = await fs.realpath(publicDirectory);
      const realFilePath = await fs.realpath(filePath);

      // A symbolic link must not expose files outside public either.
      if (isOutsideDirectory(realDirectory, realFilePath)) {
        sendMessage(400, 'Path traversal is not allowed');

        return;
      }

      const stats = await fs.stat(realFilePath);

      if (!stats.isFile()) {
        sendMessage(404, 'File not found');

        return;
      }

      const content = await fs.readFile(realFilePath);
      const contentType = contentTypes[path.extname(filePath)] || 'text/plain';

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    } catch {
      sendMessage(404, 'File not found');
    }
  });
}

module.exports = {
  createServer,
};
