import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import AdmZip from 'adm-zip';

async function startServer() {
  const app = express();
  const PORT = 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  // API endpoint to generate and download Netlify ZIP package
  app.get('/api/download-netlify-zip', (req, res) => {
    try {
      const distPath = path.resolve(__dirname, 'dist');
      
      // Ensure dist exists and is up to date
      if (!fs.existsSync(distPath)) {
        console.log('Building project before zipping...');
        execSync('npm run build', { stdio: 'inherit' });
      }

      const zip = new AdmZip();
      zip.addLocalFolder(distPath);
      const zipBuffer = zip.toBuffer();

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename=cupidoradio-netlify.zip');
      res.send(zipBuffer);
    } catch (error: any) {
      console.error('Error generating Netlify zip:', error);
      res.status(500).json({ error: 'Failed to generate deployment package', details: error.message });
    }
  });

  if (!isProduction) {
    // Create Vite server in middleware mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
