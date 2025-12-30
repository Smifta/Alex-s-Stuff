#!/usr/bin/env python3
"""
Example data collection script that reports status to the dashboard.

This script demonstrates how to integrate your data collection processes
with the real-time dashboard.
"""

import requests
import time
import uuid
from datetime import datetime
import random

API_URL = "http://localhost:3000/api/jobs"


def update_job_status(job_id, name, status, progress=0, message="", end_time=None):
    """
    Send job status update to the dashboard.

    Args:
        job_id: Unique identifier for the job
        name: Human-readable name for the job
        status: One of 'pending', 'running', 'completed', 'failed'
        progress: Integer 0-100 indicating completion percentage
        message: Optional status message
        end_time: Optional end time for completed/failed jobs
    """
    payload = {
        "id": job_id,
        "name": name,
        "status": status,
        "progress": progress,
        "message": message,
        "startTime": datetime.utcnow().isoformat() + "Z"
    }

    if end_time:
        payload["endTime"] = end_time

    try:
        response = requests.post(API_URL, json=payload)
        response.raise_for_status()
        print(f"[{job_id}] Status updated: {status} - {progress}% - {message}")
    except requests.exceptions.RequestException as e:
        print(f"[{job_id}] Failed to update status: {e}")


def simulate_data_collection():
    """Simulate a data collection process with progress updates."""
    job_id = str(uuid.uuid4())
    job_name = "Sample Data Collection"

    try:
        # Start the job
        update_job_status(job_id, job_name, "running", 0, "Initializing...")
        time.sleep(1)

        # Simulate collecting data in chunks
        total_items = 100
        for i in range(0, total_items + 1, 10):
            progress = int((i / total_items) * 100)
            message = f"Processing items {i}/{total_items}"

            update_job_status(job_id, job_name, "running", progress, message)

            # Simulate work
            time.sleep(random.uniform(0.5, 1.5))

            # Simulate occasional error (10% chance)
            if random.random() < 0.1 and i < total_items:
                update_job_status(
                    job_id,
                    job_name,
                    "failed",
                    progress,
                    f"Error occurred at item {i}: Connection timeout",
                    datetime.utcnow().isoformat() + "Z"
                )
                print(f"Job {job_id} failed!")
                return

        # Complete the job
        update_job_status(
            job_id,
            job_name,
            "completed",
            100,
            f"Successfully processed {total_items} items",
            datetime.utcnow().isoformat() + "Z"
        )
        print(f"Job {job_id} completed successfully!")

    except KeyboardInterrupt:
        update_job_status(
            job_id,
            job_name,
            "failed",
            0,
            "Job cancelled by user",
            datetime.utcnow().isoformat() + "Z"
        )
        print("\nJob cancelled!")


def simulate_multiple_jobs():
    """Simulate multiple concurrent data collection jobs."""
    jobs = [
        "Web Scraping Task",
        "Database Export",
        "API Data Fetch",
        "File Processing"
    ]

    print("Starting multiple jobs...")
    print(f"Open http://localhost:3000 to view the dashboard\n")

    for job_name in jobs:
        job_id = str(uuid.uuid4())
        update_job_status(job_id, job_name, "pending", 0, "Queued")
        print(f"Queued: {job_name}")
        time.sleep(0.5)

    print("\nJobs queued! They will start processing shortly.")
    print("This demo will run one job. For concurrent jobs, run this script multiple times.")


if __name__ == "__main__":
    print("=" * 60)
    print("Data Collection Dashboard - Example Client")
    print("=" * 60)
    print("\nMake sure the dashboard server is running:")
    print("  npm start")
    print("\nThen open http://localhost:3000 in your browser\n")
    print("=" * 60)

    # Check if server is running
    try:
        response = requests.get("http://localhost:3000/api/status", timeout=2)
        response.raise_for_status()
        print("✓ Dashboard server is running\n")
    except requests.exceptions.RequestException:
        print("✗ Dashboard server is not running!")
        print("  Start it with: npm start\n")
        exit(1)

    # Run simulation
    choice = input("Run (s)ingle job or (m)ultiple jobs? [s/m]: ").lower()

    if choice == 'm':
        simulate_multiple_jobs()
    else:
        simulate_data_collection()

    print("\nDone! Check the dashboard to see the results.")
