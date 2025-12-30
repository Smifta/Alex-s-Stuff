const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory storage for data collection status
let collectionStatus = {
  jobs: [],
  summary: {
    total: 0,
    running: 0,
    completed: 0,
    failed: 0,
    pending: 0
  },
  lastUpdate: new Date().toISOString()
};

// Broadcast to all connected WebSocket clients
function broadcast(data) {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('New client connected');

  // Send current status to new client
  ws.send(JSON.stringify({
    type: 'initial',
    data: collectionStatus
  }));

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

// API Routes

// Get current status
app.get('/api/status', (req, res) => {
  res.json(collectionStatus);
});

// Update job status (for data collection scripts to call)
app.post('/api/jobs', (req, res) => {
  const { id, name, status, progress, message, startTime, endTime } = req.body;

  const jobIndex = collectionStatus.jobs.findIndex(job => job.id === id);

  const job = {
    id,
    name,
    status, // pending, running, completed, failed
    progress: progress || 0,
    message: message || '',
    startTime: startTime || new Date().toISOString(),
    endTime: endTime || null,
    lastUpdate: new Date().toISOString()
  };

  if (jobIndex >= 0) {
    collectionStatus.jobs[jobIndex] = job;
  } else {
    collectionStatus.jobs.push(job);
  }

  // Update summary
  collectionStatus.summary.total = collectionStatus.jobs.length;
  collectionStatus.summary.running = collectionStatus.jobs.filter(j => j.status === 'running').length;
  collectionStatus.summary.completed = collectionStatus.jobs.filter(j => j.status === 'completed').length;
  collectionStatus.summary.failed = collectionStatus.jobs.filter(j => j.status === 'failed').length;
  collectionStatus.summary.pending = collectionStatus.jobs.filter(j => j.status === 'pending').length;
  collectionStatus.lastUpdate = new Date().toISOString();

  // Broadcast update to all connected clients
  broadcast({
    type: 'update',
    data: collectionStatus
  });

  res.json({ success: true, job });
});

// Delete a job
app.delete('/api/jobs/:id', (req, res) => {
  const { id } = req.params;
  collectionStatus.jobs = collectionStatus.jobs.filter(job => job.id !== id);

  // Update summary
  collectionStatus.summary.total = collectionStatus.jobs.length;
  collectionStatus.summary.running = collectionStatus.jobs.filter(j => j.status === 'running').length;
  collectionStatus.summary.completed = collectionStatus.jobs.filter(j => j.status === 'completed').length;
  collectionStatus.summary.failed = collectionStatus.jobs.filter(j => j.status === 'failed').length;
  collectionStatus.summary.pending = collectionStatus.jobs.filter(j => j.status === 'pending').length;
  collectionStatus.lastUpdate = new Date().toISOString();

  broadcast({
    type: 'update',
    data: collectionStatus
  });

  res.json({ success: true });
});

// Clear all jobs
app.post('/api/clear', (req, res) => {
  collectionStatus.jobs = [];
  collectionStatus.summary = {
    total: 0,
    running: 0,
    completed: 0,
    failed: 0,
    pending: 0
  };
  collectionStatus.lastUpdate = new Date().toISOString();

  broadcast({
    type: 'update',
    data: collectionStatus
  });

  res.json({ success: true });
});

// Serve dashboard
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
server.listen(PORT, () => {
  console.log(`Dashboard server running on http://localhost:${PORT}`);
  console.log(`WebSocket server ready for real-time updates`);
});
