# Data Collection Dashboard

A real-time web dashboard for monitoring data collection jobs and processes.

![Dashboard](https://img.shields.io/badge/status-active-success)
![Node.js](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen)

## Features

- **Real-time Updates**: WebSocket-based live updates
- **Job Monitoring**: Track multiple collection jobs simultaneously
- **Status Overview**: At-a-glance summary of all jobs
- **Progress Tracking**: Visual progress bars for running jobs
- **REST API**: Simple API for data collection scripts to report status
- **Responsive Design**: Works on desktop and mobile devices

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server

```bash
npm start
```

The dashboard will be available at `http://localhost:3000`

## Usage

### View the Dashboard

Open your browser and navigate to:
```
http://localhost:3000
```

### Integrating with Data Collection Scripts

Your data collection scripts can send updates to the dashboard using the REST API.

#### API Endpoint

```
POST http://localhost:3000/api/jobs
```

#### Payload Structure

```json
{
  "id": "unique-job-id",
  "name": "Job Name",
  "status": "running",
  "progress": 45,
  "message": "Processing item 45 of 100",
  "startTime": "2025-12-30T10:00:00Z",
  "endTime": null
}
```

#### Status Values

- `pending` - Job is queued
- `running` - Job is currently executing
- `completed` - Job finished successfully
- `failed` - Job encountered an error

### Example: Python Script

```python
import requests
import time
import uuid
from datetime import datetime

API_URL = "http://localhost:3000/api/jobs"

def update_job_status(job_id, name, status, progress=0, message=""):
    """Send job status update to dashboard"""
    payload = {
        "id": job_id,
        "name": name,
        "status": status,
        "progress": progress,
        "message": message,
        "startTime": datetime.utcnow().isoformat() + "Z"
    }

    try:
        response = requests.post(API_URL, json=payload)
        response.raise_for_status()
        print(f"Status updated: {status} - {progress}%")
    except Exception as e:
        print(f"Failed to update status: {e}")

# Example usage
job_id = str(uuid.uuid4())

# Start job
update_job_status(job_id, "Data Collection Job", "running", 0, "Starting...")

# Simulate progress
for i in range(0, 101, 10):
    time.sleep(1)
    update_job_status(job_id, "Data Collection Job", "running", i, f"Processing item {i}")

# Complete job
update_job_status(job_id, "Data Collection Job", "completed", 100, "Finished successfully")
```

### Example: Node.js Script

```javascript
const axios = require('axios');

const API_URL = 'http://localhost:3000/api/jobs';

async function updateJobStatus(jobId, name, status, progress = 0, message = '') {
  try {
    await axios.post(API_URL, {
      id: jobId,
      name: name,
      status: status,
      progress: progress,
      message: message,
      startTime: new Date().toISOString()
    });
    console.log(`Status updated: ${status} - ${progress}%`);
  } catch (error) {
    console.error('Failed to update status:', error.message);
  }
}

// Example usage
const jobId = 'job-' + Date.now();

(async () => {
  await updateJobStatus(jobId, 'Data Collection', 'running', 0, 'Starting...');

  for (let i = 0; i <= 100; i += 20) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    await updateJobStatus(jobId, 'Data Collection', 'running', i, `Processing ${i}%`);
  }

  await updateJobStatus(jobId, 'Data Collection', 'completed', 100, 'Done!');
})();
```

### Example: Bash/cURL

```bash
#!/bin/bash

JOB_ID="job-$(date +%s)"
API_URL="http://localhost:3000/api/jobs"

# Start job
curl -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "{
    \"id\": \"$JOB_ID\",
    \"name\": \"Bash Collection Job\",
    \"status\": \"running\",
    \"progress\": 0,
    \"message\": \"Starting...\",
    \"startTime\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"
  }"

# Update progress
curl -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "{
    \"id\": \"$JOB_ID\",
    \"name\": \"Bash Collection Job\",
    \"status\": \"running\",
    \"progress\": 50,
    \"message\": \"Halfway there...\"
  }"

# Complete job
curl -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "{
    \"id\": \"$JOB_ID\",
    \"name\": \"Bash Collection Job\",
    \"status\": \"completed\",
    \"progress\": 100,
    \"message\": \"Completed successfully\",
    \"endTime\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"
  }"
```

## API Reference

### Get Current Status

```
GET /api/status
```

Returns the current state of all jobs and summary statistics.

### Update/Create Job

```
POST /api/jobs
```

Create a new job or update an existing one.

### Delete Job

```
DELETE /api/jobs/:id
```

Remove a specific job from the dashboard.

### Clear All Jobs

```
POST /api/clear
```

Remove all jobs from the dashboard.

## Configuration

You can change the port by setting the `PORT` environment variable:

```bash
PORT=8080 npm start
```

## Architecture

- **Backend**: Node.js + Express
- **WebSocket**: Real-time bidirectional communication
- **Frontend**: Vanilla JavaScript (no frameworks)
- **Storage**: In-memory (jobs reset on server restart)

## Future Enhancements

- Persistent storage (database)
- Authentication and authorization
- Job scheduling and automation
- Export job history to CSV/JSON
- Email/Slack notifications
- Job filtering and search

## License

ISC
