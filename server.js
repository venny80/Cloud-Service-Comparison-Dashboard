// server.js
const express = require('express');
const cors = require('cors');

const app = express();
const port = 3000;

// Use CORS to allow your frontend to make requests
app.use(cors());

// A single source of static data for all endpoints.
const data = {
    "aws": [
        {
            "service": "EC2",
            "type": "t2.micro",
            "region": "us-east-1",
            "pricePerHour": 0.0116,
            "provider": "AWS",
            "unit": "hour"
        },
        {
            "service": "S3",
            "type": "Standard Storage",
            "region": "us-east-1",
            "pricePerUnit": 0.023,
            "provider": "AWS",
            "unit": "GB-month"
        }
    ],
    "gcp": [
        {
            "service": "Compute Engine",
            "type": "e2-micro",
            "region": "us-central1",
            "pricePerHour": 0.0076,
            "provider": "GCP",
            "unit": "hour"
        },
        {
            "service": "Cloud Storage",
            "type": "Standard Storage",
            "region": "us-central1",
            "pricePerUnit": 0.02,
            "provider": "GCP",
            "unit": "GB-month"
        }
    ],
    "azure": [
        {
            "service": "Virtual Machines",
            "type": "B1s",
            "region": "East US",
            "pricePerHour": 0.0069,
            "provider": "Azure",
            "unit": "hour"
        },
        {
            "service": "Blob Storage",
            "type": "Hot Storage",
            "region": "East US",
            "pricePerUnit": 0.015,
            "provider": "Azure",
            "unit": "GB-month"
        }
    ]
};

// AWS pricing endpoint
app.get('/api/aws', (req, res) => {
    // This is where you would put the complex AWS API fetch logic.
    // For this project, we will simulate it by sending back the static data.
    res.json(data.aws);
});

// GCP pricing endpoint
app.get('/api/gcp', (req, res) => {
    // This simulates fetching data from the GCP API.
    res.json(data.gcp);
});

// Azure pricing endpoint
app.get('/api/azure', (req, res) => {
    // This simulates fetching data from the Azure API.
    res.json(data.azure);
});

// Start the server
app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});