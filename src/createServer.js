'use strict';

const path = require('node:path');
const fsp = require('node:fs/promises');

const http = require('node:http');

const publicDir = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
};

function createServer() {
  return http.createServer(async (req, res) => {
    const rawPathname = (req.url || '/').split('?')[0];

    if (rawPathname.includes('//')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Not Found');

      return;
    }

    if (rawPathname.includes('../')) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Bad Request');

      return;
    }

    if (rawPathname === '/file' || !rawPathname.startsWith('/file/')) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Use /file/<filename> to load files');

      return;
    }

    const relativePath = rawPathname.slice('/file/'.length) || 'index.html';
    const filePath = path.resolve(publicDir, relativePath);

    if (!filePath.startsWith(publicDir + path.sep)) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Bad Request');

      return;
    }

    try {
      const content = await fsp.readFile(filePath, 'utf-8');
      const ext = path.extname(filePath);

      res.setHeader('Content-Type', MIME_TYPES[ext] || 'text/plain');

      res.statusCode = 200;
      res.end(content);
    } catch (err) {
      res.statusCode = err.code === 'ENOENT' ? 404 : 500;
      res.setHeader('Content-Type', 'text/plain');
      res.end(err.code === 'ENOENT' ? 'Not Found' : 'Internal Server Error');
    }
  });
}

module.exports = {
  createServer,
};
