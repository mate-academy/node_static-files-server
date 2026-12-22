'use strict';

const path = require('node:path');
const fsp = require('node:fs/promises');

const http = require('node:http');

const PUBLIC_DIR = path.resolve(__dirname, '../public');

const CONTENT_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.txt': 'text/plain',
};

function createServer() {
  return http.createServer(async (req, res) => {
    const rawUrl = req.url || '/';
    const host = req.headers.host || 'localhost';
    const userUrl = new URL(rawUrl, `http://${host}`);

    if (rawUrl.includes('..') || userUrl.pathname.includes('..')) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Bad Request');

      return;
    }

    if (!userUrl.pathname.startsWith('/file/')) {
      res.statusCode = userUrl.pathname === '/file' ? 200 : 400;
      res.setHeader('Content-Type', 'text/plain');

      return res.end('The `pathname` does not start with `/file/`.');
    }

    if (userUrl.pathname.includes('//')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain');
      res.end('File Not Found');

      return;
    }

    let rawFileName;

    try {
      rawFileName =
        decodeURIComponent(userUrl.pathname.slice('/file/'.length)) ||
        'index.html';
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Bad Request');

      return;
    }

    const fileName = rawFileName === '' ? 'index.html' : rawFileName;

    const candidatePath = path.resolve(PUBLIC_DIR, fileName);

    try {
      const realPublicDir = await fsp.realpath(PUBLIC_DIR);
      const realTargetPath = await fsp.realpath(candidatePath);
      const relative = path.relative(realPublicDir, realTargetPath);

      if (
        relative === '' ||
        relative.startsWith('..') ||
        path.isAbsolute(relative)
      ) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'text/plain');

        return res.end('Bad Request');
      }

      const content = await fsp.readFile(realTargetPath);
      const contentType =
        CONTENT_TYPES[path.extname(realTargetPath)] || 'text/plain';

      res.statusCode = 200;
      res.setHeader('Content-Type', contentType);
      res.end(content);
    } catch (err) {
      const isNotFound =
        err && (err.code === 'ENOENT' || err.code === 'ENOTDIR');

      res.statusCode = isNotFound ? 404 : 500;
      res.setHeader('Content-Type', 'text/plain');
      res.end(isNotFound ? 'File Not Found' : 'Internal Server Error');
    }
  });
}

module.exports = {
  createServer,
};
