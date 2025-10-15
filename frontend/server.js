//simple express server to run frontend production build;
require('dotenv').config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const app = express();

express.static.mime.define({ 'application/javascript': ['js'] });

app.use((req, res, next) => {
  if (req.url === '/serviceWorker.js') {
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
});

app.use(express.static(path.join(__dirname, "build"), {
  maxAge: '7d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('serviceWorker.js')) {
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Service-Worker-Allowed', '/');
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

app.get("/serviceWorker.js", (req, res) => {
  const swPath = path.join(__dirname, "public", "serviceWorker.js");

  if (fs.existsSync(swPath)) {
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(swPath);
  } else {
    res.status(404).send('Service Worker não encontrado');
  }
});

app.get("/*", (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, "build", "index.html"));
});

app.use((err, req, res, next) => {
  console.error('Erro no servidor:', err);
  next(err);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Frontend rodando na porta ${PORT}`);
});
