let ws = null;
let reconnectInterval = null;

// DOM elements
const connectionStatus = document.getElementById('connectionStatus');
const connectionText = document.getElementById('connectionText');
const lastUpdateEl = document.getElementById('lastUpdate');
const totalJobsEl = document.getElementById('totalJobs');
const runningJobsEl = document.getElementById('runningJobs');
const completedJobsEl = document.getElementById('completedJobs');
const failedJobsEl = document.getElementById('failedJobs');
const pendingJobsEl = document.getElementById('pendingJobs');
const jobsList = document.getElementById('jobsList');
const refreshBtn = document.getElementById('refreshBtn');
const clearBtn = document.getElementById('clearBtn');

// Initialize WebSocket connection
function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
        console.log('WebSocket connected');
        connectionStatus.className = 'status-dot connected';
        connectionText.textContent = 'Connected';
        if (reconnectInterval) {
            clearInterval(reconnectInterval);
            reconnectInterval = null;
        }
    };

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'initial' || message.type === 'update') {
            updateDashboard(message.data);
        }
    };

    ws.onclose = () => {
        console.log('WebSocket disconnected');
        connectionStatus.className = 'status-dot disconnected';
        connectionText.textContent = 'Disconnected - Reconnecting...';

        // Attempt to reconnect every 3 seconds
        if (!reconnectInterval) {
            reconnectInterval = setInterval(() => {
                console.log('Attempting to reconnect...');
                connectWebSocket();
            }, 3000);
        }
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

// Update dashboard with new data
function updateDashboard(data) {
    // Update summary cards
    totalJobsEl.textContent = data.summary.total;
    runningJobsEl.textContent = data.summary.running;
    completedJobsEl.textContent = data.summary.completed;
    failedJobsEl.textContent = data.summary.failed;
    pendingJobsEl.textContent = data.summary.pending;

    // Update last update time
    const lastUpdate = new Date(data.lastUpdate);
    lastUpdateEl.textContent = formatTime(lastUpdate);

    // Update jobs list
    renderJobs(data.jobs);
}

// Render jobs list
function renderJobs(jobs) {
    if (jobs.length === 0) {
        jobsList.innerHTML = `
            <div class="empty-state">
                <p>No collection jobs yet. Jobs will appear here when data collection starts.</p>
            </div>
        `;
        return;
    }

    // Sort jobs: running first, then pending, then failed, then completed
    const sortedJobs = [...jobs].sort((a, b) => {
        const statusOrder = { running: 0, pending: 1, failed: 2, completed: 3 };
        return statusOrder[a.status] - statusOrder[b.status];
    });

    jobsList.innerHTML = sortedJobs.map(job => `
        <div class="job-card status-${job.status}">
            <div class="job-header">
                <div class="job-name">${escapeHtml(job.name)}</div>
                <span class="job-status ${job.status}">${job.status}</span>
            </div>
            <div class="job-details">
                ID: ${escapeHtml(job.id)}
            </div>
            ${job.message ? `<div class="job-message">${escapeHtml(job.message)}</div>` : ''}
            ${job.status === 'running' ? `
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${job.progress}%"></div>
                </div>
                <div class="job-details">Progress: ${job.progress}%</div>
            ` : ''}
            <div class="job-footer">
                <div>
                    ${job.startTime ? `Started: ${formatTime(new Date(job.startTime))}` : ''}
                    ${job.endTime ? ` | Ended: ${formatTime(new Date(job.endTime))}` : ''}
                </div>
                <button class="delete-btn" onclick="deleteJob('${job.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

// Delete a job
async function deleteJob(jobId) {
    try {
        const response = await fetch(`/api/jobs/${jobId}`, {
            method: 'DELETE'
        });
        const result = await response.json();
        if (!result.success) {
            console.error('Failed to delete job');
        }
    } catch (error) {
        console.error('Error deleting job:', error);
    }
}

// Fetch current status
async function fetchStatus() {
    try {
        const response = await fetch('/api/status');
        const data = await response.json();
        updateDashboard(data);
    } catch (error) {
        console.error('Error fetching status:', error);
    }
}

// Clear all jobs
async function clearAllJobs() {
    if (!confirm('Are you sure you want to clear all jobs?')) {
        return;
    }

    try {
        const response = await fetch('/api/clear', {
            method: 'POST'
        });
        const result = await response.json();
        if (!result.success) {
            console.error('Failed to clear jobs');
        }
    } catch (error) {
        console.error('Error clearing jobs:', error);
    }
}

// Format time for display
function formatTime(date) {
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // seconds

    if (diff < 60) {
        return `${diff} seconds ago`;
    } else if (diff < 3600) {
        const minutes = Math.floor(diff / 60);
        return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    } else if (diff < 86400) {
        const hours = Math.floor(diff / 3600);
        return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleString();
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event listeners
refreshBtn.addEventListener('click', fetchStatus);
clearBtn.addEventListener('click', clearAllJobs);

// Initialize
connectWebSocket();
fetchStatus();

// Update relative times every 10 seconds
setInterval(() => {
    const lastUpdateTime = lastUpdateEl.getAttribute('data-time');
    if (lastUpdateTime) {
        lastUpdateEl.textContent = formatTime(new Date(lastUpdateTime));
    }
}, 10000);
