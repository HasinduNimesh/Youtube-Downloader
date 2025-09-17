import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure yt-dlp path - check if we have a virtual environment
const venvYtDlp = path.join(__dirname, '../../.venv/Scripts/yt-dlp.exe');
const YT_DLP_PATH = fs.existsSync(venvYtDlp) ? venvYtDlp : 'yt-dlp';

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5000'],
  credentials: true
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Store for tracking downloads
const downloads = new Map();
const clients = new Set();

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.add(ws);
  
  ws.on('close', () => {
    console.log('Client disconnected');
    clients.delete(ws);
  });
});

// Broadcast progress to all connected clients
function broadcastProgress(id, progress, status) {
  const message = JSON.stringify({
    type: 'progress',
    id,
    progress,
    status
  });
  
  clients.forEach(client => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(message);
    }
  });
}

// Helper function to extract YouTube video ID
function extractVideoId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Helper function to format duration from yt-dlp output
function parseDuration(durationStr) {
  if (!durationStr) return 0;
  
  // Handle various formats: "PT4M13S", "4:13", "253", etc.
  if (durationStr.startsWith('PT')) {
    // ISO 8601 duration format
    const match = durationStr.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (match) {
      const hours = parseInt(match[1] || '0');
      const minutes = parseInt(match[2] || '0');
      const seconds = parseInt(match[3] || '0');
      return hours * 3600 + minutes * 60 + seconds;
    }
  }
  
  if (durationStr.includes(':')) {
    // "4:13" or "1:04:13" format
    const parts = durationStr.split(':').map(p => parseInt(p));
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
  }
  
  // Assume it's already in seconds
  return parseInt(durationStr) || 0;
}

// API Routes

// Get video information
app.post('/api/video-info', async (req, res) => {
  const { url } = req.body;
  
  console.log('📥 Received video info request for URL:', url);
  
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }
  
  const videoId = extractVideoId(url);
  if (!videoId) {
    return res.status(400).json({ error: 'Invalid YouTube URL' });
  }
  
  try {
    // Use yt-dlp to get video information
    const ytDlp = spawn(YT_DLP_PATH, [
      '--print', '%(title)s|||%(uploader)s|||%(duration)s|||%(thumbnail)s',
      '--no-warnings',
      url
    ]);
    
    let output = '';
    let error = '';
    
    ytDlp.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    ytDlp.stderr.on('data', (data) => {
      error += data.toString();
    });
    
    ytDlp.on('error', (err) => {
      console.error('Failed to start yt-dlp process:', err);
      return res.status(500).json({ 
        error: 'Failed to start yt-dlp. Make sure yt-dlp is properly installed.' 
      });
    });
    
    ytDlp.on('close', (code) => {
      console.log(`yt-dlp process exited with code ${code}`);
      if (code !== 0) {
        console.error('yt-dlp error:', error);
        return res.status(500).json({ 
          error: 'Failed to fetch video information. Make sure yt-dlp is installed and the URL is valid.' 
        });
      }
      
      try {
        const [title, channel, duration, thumbnail] = output.trim().split('|||');
        
        res.json({
          id: videoId,
          title: title || 'Unknown Title',
          channel: channel || 'Unknown Channel',
          duration: parseDuration(duration),
          thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
        });
      } catch (parseError) {
        console.error('Error parsing yt-dlp output:', parseError);
        res.status(500).json({ error: 'Failed to parse video information' });
      }
    });
    
  } catch (error) {
    console.error('Error fetching video info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start download
app.post('/api/download', async (req, res) => {
  const { id, url, type, options } = req.body;
  
  if (!id || !url || !type || !options) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  try {
    // Create downloads directory if it doesn't exist
    const downloadsDir = path.join(__dirname, 'downloads');
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true });
    }
    
    // Build yt-dlp command
    const args = ['--newline'];
    
    if (type === 'audio') {
      // Audio download
      args.push('-x'); // Extract audio
      args.push('--audio-format', options.format);
      args.push('--audio-quality', `${options.kbps}K`);
    } else {
      // Video download
      if (options.quality) {
        args.push('-f', `best[height<=${options.quality.replace('p', '')}]`);
      }
      if (options.container === 'mp4') {
        args.push('--merge-output-format', 'mp4');
      }
    }
    
    // Add thumbnail if requested
    if (options.includeThumb) {
      args.push('--write-thumbnail');
    }
    
    // Add subtitles if requested
    if (options.includeSubs) {
      args.push('--write-auto-sub');
    }
    
    // Add trimming if specified
    if (options.trim && (options.trim.start || options.trim.end)) {
      if (options.trim.start) {
        args.push('--download-sections', `*${options.trim.start}-${options.trim.end || 'inf'}`);
      }
    }
    
    // Output template
    const filename = `${id}_%(title)s.%(ext)s`;
    args.push('-o', path.join(downloadsDir, filename));
    
    // Add the URL
    args.push(url);
    
    console.log('Starting download with args:', args);
    
    // Start the download process
    const ytDlp = spawn(YT_DLP_PATH, args);
    
    // Store download info
    downloads.set(id, {
      process: ytDlp,
      status: 'downloading',
      progress: 0
    });
    
    let output = '';
    
    ytDlp.stdout.on('data', (data) => {
      output += data.toString();
      
      // Parse progress from yt-dlp output
      const lines = output.split('\n');
      lines.forEach(line => {
        // Look for download progress: [download]  45.2% of 12.34MiB at 1.23MiB/s ETA 00:05
        const progressMatch = line.match(/\[download\]\s+(\d+\.?\d*)%/);
        if (progressMatch) {
          const progress = parseFloat(progressMatch[1]);
          downloads.set(id, { ...downloads.get(id), progress });
          broadcastProgress(id, progress, 'downloading');
        }
      });
    });
    
    ytDlp.stderr.on('data', (data) => {
      console.error('yt-dlp stderr:', data.toString());
    });
    
    ytDlp.on('close', (code) => {
      if (code === 0) {
        downloads.set(id, { ...downloads.get(id), status: 'done', progress: 100 });
        broadcastProgress(id, 100, 'done');
        console.log(`Download ${id} completed successfully`);
      } else {
        downloads.set(id, { ...downloads.get(id), status: 'error' });
        broadcastProgress(id, downloads.get(id).progress, 'error');
        console.error(`Download ${id} failed with code ${code}`);
      }
    });
    
    res.json({ message: 'Download started', id });
    
  } catch (error) {
    console.error('Error starting download:', error);
    res.status(500).json({ error: 'Failed to start download' });
  }
});

// Get download status
app.get('/api/download/:id/status', (req, res) => {
  const { id } = req.params;
  const download = downloads.get(id);
  
  if (!download) {
    return res.status(404).json({ error: 'Download not found' });
  }
  
  res.json({
    id,
    status: download.status,
    progress: download.progress
  });
});

// List downloaded files
app.get('/api/downloads', (req, res) => {
  const downloadsDir = path.join(__dirname, 'downloads');
  
  if (!fs.existsSync(downloadsDir)) {
    return res.json([]);
  }
  
  try {
    const files = fs.readdirSync(downloadsDir);
    const fileList = files.map(file => ({
      name: file,
      path: `/downloads/${file}`,
      size: fs.statSync(path.join(downloadsDir, file)).size
    }));
    
    res.json(fileList);
  } catch (error) {
    console.error('Error listing downloads:', error);
    res.status(500).json({ error: 'Failed to list downloads' });
  }
});

// Serve downloaded files
app.use('/downloads', express.static(path.join(__dirname, 'downloads')));

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 YouTube Downloader server running on port ${PORT}`);
  console.log(`📁 Downloads will be saved to: ${path.join(__dirname, 'downloads')}`);
  console.log(`🌐 Frontend available at: http://localhost:${PORT}`);
  console.log(`📡 WebSocket server running for real-time progress updates`);
  console.log(`\n⚠️  Make sure you have yt-dlp installed:`);
  console.log(`   pip install yt-dlp`);
  console.log(`   or`);
  console.log(`   brew install yt-dlp (macOS)`);
  console.log(`   or`);
  console.log(`   Download from: https://github.com/yt-dlp/yt-dlp/releases\n`);
});