'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', '/public');
const HINT =
  'To load a file, use the path /file/<FILE_NAME>, e.g. /file/index.html';

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
};

function sendText(res, statusCode, message) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/plain');
  res.end(message);
}

function createServer() {
  return http.createServer((req, res) => {
    const [pathname] = req.url.split('?');

    if (pathname === '/file') {
      sendText(res, 200, HINT);

      return;
    }

    if (!pathname.startsWith('/file/')) {
      sendText(res, 400, HINT);

      return;
    }

    if (pathname.includes('../')) {
      sendText(res, 400, 'Bad request: path traversal is not allowed');

      return;
    }

    if (pathname.includes('//')) {
      sendText(res, 404, 'Not found');

      return;
    }

    const fileName = pathname.slice('/file/'.length) || 'index.html';
    const filePath = path.join(PUBLIC_DIR, fileName);

    if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
      sendText(res, 400, 'Bad request');

      return;
    }

    fs.readFile(filePath, (error, data) => {
      if (error) {
        sendText(res, 404, 'Not found');

        return;
      }

      const extension = path.extname(filePath);

      res.statusCode = 200;
      res.setHeader('Content-Type', MIME_TYPES[extension] || 'text/plain');
      res.end(data);
    });
  });
}

module.exports = {
  createServer,
};
