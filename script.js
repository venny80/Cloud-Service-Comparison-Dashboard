// script.js
/*
document.addEventListener('DOMContentLoaded', () => {
    console.log("Script loaded and DOM fully parsed.");

    const comparisonResultsSection = document.getElementById('comparison-results');

    // Object to hold all fetched and processed data
    const allCloudData = [];

    async function fetchAWSPricing() {
        comparisonResultsSection.innerHTML = "<p>Fetching AWS pricing (this might take a moment due to large files)...</p>";
        console.log("Starting AWS pricing fetch...");

        try {
            // Step 1: Fetch the AWS Price List index
            const indexResponse = await fetch('https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/index.json');
            if (!indexResponse.ok) {
                throw new Error(`HTTP error! status: ${indexResponse.status} for AWS index`);
            }
            const indexData = await indexResponse.json();
            console.log("AWS Index Data fetched.");

            // Step 2: Identify EC2 and S3 Offer URLs
            // Find the latest version of EC2 and S3 offers
            const ec2OfferUrl = indexData.offers['AmazonEC2'].currentVersionUrl;
            const s3OfferUrl = indexData.offers['AmazonS3'].currentVersionUrl;

            if (!ec2OfferUrl || !s3OfferUrl) {
                throw new Error("Could not find EC2 or S3 offer URLs in AWS index.");
            }

            console.log(`EC2 Offer URL: ${ec2OfferUrl}`);
            console.log(`S3 Offer URL: ${s3OfferUrl}`);

            // Step 3: Fetch Detailed Offer Files for EC2 and S3
            const [ec2Response, s3Response] = await Promise.all([
                fetch(`https://pricing.us-east-1.amazonaws.com${ec2OfferUrl}`),
                fetch(`https://pricing.us-east-1.amazonaws.com${s3OfferUrl}`)
            ]);

            if (!ec2Response.ok) throw new Error(`HTTP error! status: ${ec2Response.status} for EC2 offer`);
            if (!s3Response.ok) throw new Error(`HTTP error! status: ${s3Response.status} for S3 offer`);

            const ec2Data = await ec2Response.json();
            const s3Data = await s3Response.json();
            console.log("EC2 and S3 Offer Data fetched.");

            // Step 4: Parse and Filter Data
            // We'll focus on a single instance type (e.g., t2.micro) and S3 Standard storage for simplicity.
            // Navigating these JSON structures requires understanding their keys.
            // Example path: products -> productCode -> terms -> OnDemand -> priceDimensions -> pricePerUnit
            // This filtering logic can get quite complex due to the vast number of products/attributes.

            let awsEc2Price = null;
            let awsS3Price = null; // Price per GB-month for S3 Standard

            // --- EC2 t2.micro price in us-east-1 ---
            // Iterate through products to find t2.micro instance in us-east-1
            for (const sku in ec2Data.products) {
                const product = ec2Data.products[sku];
                // Check for instance type, operating system, preInstalledSw, etc.
                // This is a simplified search. Real-world filtering needs more precision.
                if (product.productFamily === "Compute Instance" &&
                    product.attributes['instanceType'] === 't2.micro' &&
                    product.attributes['location'] === 'US East (N. Virginia)' &&
                    product.attributes['operatingSystem'] === 'Linux' && // or Windows
                    product.attributes['preInstalledSw'] === 'NA' &&
                    product.attributes['capacitystatus'] === 'Used' && // On-Demand
                    product.attributes['tenancy'] === 'Shared') {

                    // Find OnDemand terms
                    const terms = ec2Data.terms.OnDemand[sku];
                    if (terms) {
                        const termCode = Object.keys(terms)[0]; // Get the first (and usually only) termCode
                        const priceDimensions = terms[termCode].priceDimensions;
                        const priceDimensionCode = Object.keys(priceDimensions)[0]; // Get the first price dimension
                        awsEc2Price = parseFloat(priceDimensions[priceDimensionCode].pricePerUnit.USD);
                        break; // Found the price, exit loop
                    }
                }
            }

            // --- S3 Standard storage price in us-east-1 (per GB-month) ---
            for (const sku in s3Data.products) {
                const product = s3Data.products[sku];
                if (product.productFamily === "Storage" &&
                    product.attributes['location'] === 'US East (N. Virginia)' &&
                    product.attributes['storageClass'] === 'Standard' &&
                    product.attributes['volumeType'] === 'Standard' &&
                    product.attributes['usagetype'].includes('TimedStorage-ByteHrs')) { // Look for hourly/byte-hour usage

                    const terms = s3Data.terms.OnDemand[sku];
                    if (terms) {
                        const termCode = Object.keys(terms)[0];
                        const priceDimensions = terms[termCode].priceDimensions;
                        const priceDimensionCode = Object.keys(priceDimensions)[0];
                        awsS3Price = parseFloat(priceDimensions[priceDimensionCode].pricePerUnit.USD);
                        break;
                    }
                }
            }


            if (awsEc2Price !== null) {
                allCloudData.push({
                    service: "EC2",
                    type: "t2.micro",
                    region: "us-east-1",
                    pricePerHour: awsEc2Price,
                    provider: "AWS",
                    unit: "hour"
                });
            } else {
                console.warn("Could not find AWS EC2 t2.micro price in us-east-1.");
            }

            if (awsS3Price !== null) {
                allCloudData.push({
                    service: "S3 Standard",
                    type: "Storage",
                    region: "us-east-1",
                    pricePerUnit: awsS3Price,
                    unit: "GB-month",
                    provider: "AWS"
                });
            } else {
                console.warn("Could not find AWS S3 Standard storage price in us-east-1.");
            }

            comparisonResultsSection.innerHTML += `
                <h3>AWS Pricing (Live Data)</h3>
                <p>EC2 t2.micro (us-east-1): $${awsEc2Price ? awsEc2Price.toFixed(4) : 'N/A'} per hour</p>
                <p>S3 Standard (us-east-1): $${awsS3Price ? awsS3Price.toFixed(6) : 'N/A'} per GB-month</p>
            `;
            console.log("AWS Live Data Loaded:", allCloudData);

        } catch (error) {
            console.error("Error fetching AWS pricing:", error);
            comparisonResultsSection.innerHTML += `<p style="color: red;">Error fetching AWS pricing: ${error.message}. Please check console for details. (Large files or CORS issues possible)</p>`;
        }
    }

    // Call the AWS function
    fetchAWSPricing();

    // Placeholder for GCP and Azure for now
    // We will implement these in the next steps based on our strategy.
    async function fetchGCPPricing() {
        console.log("GCP pricing fetch placeholder.");
        // We will implement GCP API call here in the next step
        const gcpData = {
            service: "Compute Engine",
            type: "e2-micro",
            region: "us-central1",
            pricePerHour: 0.0076, // Example price
            provider: "GCP",
            unit: "hour"
        };
        allCloudData.push(gcpData);
        comparisonResultsSection.innerHTML += `
            <h3>GCP Compute Engine (e2-micro)</h3>
            <p>Region: ${gcpData.region}, Price per hour: $${gcpData.pricePerHour}</p>
        `;
    }
    fetchGCPPricing();

    async function fetchAzurePricing() {
        console.log("Azure pricing fetch placeholder.");
        // We will implement Azure by fetching a local JSON file in the next step
        const azureData = {
            service: "Virtual Machines",
            type: "B1s",
            region: "East US",
            pricePerHour: 0.0069, // Example price
            provider: "Azure",
            unit: "hour"
        };
        allCloudData.push(azureData);
        comparisonResultsSection.innerHTML += `
            <h3>Azure Virtual Machine (B1s)</h3>
            <p>Region: ${azureData.region}, Price per hour: $${azureData.pricePerHour}</p>
        `;
    }
    fetchAzurePricing();
});
*/
// script.js






/*
document.addEventListener('DOMContentLoaded', () => {
    console.log("Script loaded and DOM fully parsed.");

    const comparisonResultsSection = document.getElementById('comparison-results');
    
    // An array to hold the structured data for all cloud providers
    const allCloudData = [];

    // --- Static Data for AWS, GCP, and Azure ---
    // This data is hardcoded to bypass API fetching issues and move the project forward.
    const staticData = [
        // AWS Data
        {
            service: "EC2",
            type: "t2.micro",
            region: "us-east-1",
            pricePerHour: 0.0116,
            provider: "AWS",
            unit: "hour"
        },
        {
            service: "S3",
            type: "Standard Storage",
            region: "us-east-1",
            pricePerUnit: 0.023,
            provider: "AWS",
            unit: "GB-month"
        },
        // GCP Data
        {
            service: "Compute Engine",
            type: "e2-micro",
            region: "us-central1",
            pricePerHour: 0.0076,
            provider: "GCP",
            unit: "hour"
        },
        {
            service: "Cloud Storage",
            type: "Standard Storage",
            region: "us-central1",
            pricePerUnit: 0.02,
            provider: "GCP",
            unit: "GB-month"
        },
        // Azure Data
        {
            service: "Virtual Machines",
            type: "B1s",
            region: "East US",
            pricePerHour: 0.0069,
            provider: "Azure",
            unit: "hour"
        },
        {
            service: "Blob Storage",
            type: "Hot Storage",
            region: "East US",
            pricePerUnit: 0.015,
            provider: "Azure",
            unit: "GB-month"
        }
    ];

    // Populate the allCloudData array with the static data
    allCloudData.push(...staticData);
    
    // Log the data to the console for verification
    console.log("Static data loaded:", allCloudData);

    // --- Dynamic Data Display ---
    function renderComparisonData() {
        // Clear previous content
        comparisonResultsSection.innerHTML = '';
        
        // Loop through the data and create HTML elements
        allCloudData.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.classList.add('comparison-item');
            
            let priceString = '';
            if (item.unit === 'hour') {
                priceString = `$${item.pricePerHour.toFixed(4)} per hour`;
            } else if (item.unit === 'GB-month') {
                priceString = `$${item.pricePerUnit.toFixed(6)} per ${item.unit}`;
            }

            itemElement.innerHTML = `
                <h3>${item.provider} - ${item.service} (${item.type})</h3>
                <p>Region: ${item.region}</p>
                <p>Price: <strong>${priceString}</strong></p>
            `;
            
            comparisonResultsSection.appendChild(itemElement);
        });
    }

    // --- Basic Filtering and Interactivity ---
    const providerFilter = document.getElementById('provider-filter');

    providerFilter.addEventListener('change', (event) => {
        const selectedProvider = event.target.value;
        let filteredData = [];

        if (selectedProvider === 'all') {
            // If "all" is selected, use the original static data
            filteredData = allCloudData;
        } else {
            // Otherwise, filter the data based on the selected provider
            filteredData = allCloudData.filter(item => item.provider === selectedProvider);
        }

        // Re-render the page with the filtered data
        renderFilteredData(filteredData);
    });

    function renderFilteredData(dataToRender) {
        // Clear previous content
        comparisonResultsSection.innerHTML = '';
        
        // Loop through the provided data and create HTML elements
        dataToRender.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.classList.add('comparison-item');
            
            let priceString = '';
            if (item.unit === 'hour') {
                priceString = `$${item.pricePerHour.toFixed(4)} per hour`;
            } else if (item.unit === 'GB-month') {
                priceString = `$${item.pricePerUnit.toFixed(6)} per ${item.unit}`;
            }

            itemElement.innerHTML = `
                <h3>${item.provider} - ${item.service} (${item.type})</h3>
                <p>Region: ${item.region}</p>
                <p>Price: <strong>${priceString}</strong></p>
            `;
            
            comparisonResultsSection.appendChild(itemElement);
        });
    }

    // Initial render with all data
    renderFilteredData(allCloudData);

});
*/


// script.js (frontend)

// script.js
// This script handles data fetching from the backend and dynamic rendering of the dashboard.

document.addEventListener('DOMContentLoaded', () => {
    console.log("Script loaded and DOM fully parsed.");

    // DOM element references
    const comparisonResultsSection = document.getElementById('comparison-results');
    const providerFilter = document.getElementById('provider-filter');

    // Global array to hold all fetched and processed data
    let allCloudData = [];

    /**
     * Fetches data from a specific backend API endpoint.
     * @param {string} url The URL of the API endpoint.
     * @returns {Promise<Array>} A promise that resolves with the data array.
     */
    async function fetchDataFromBackend(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch from ${url}. Server responded with status: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`Error fetching data from ${url}:`, error);
            // Return an empty array on error so the application doesn't crash
            return [];
        }
    }

    /**
     * Fetches and processes data for all cloud providers.
     */
    async function fetchAllCloudData() {
        comparisonResultsSection.innerHTML = "<p>Fetching live data from APIs...</p>";

        try {
            // Use Promise.all to fetch data from different sources concurrently.
            const [awsData, gcpData, azureData] = await Promise.all([
                fetchDataFromBackend('http://localhost:3000/api/aws'),
                fetchDataFromBackend('http://localhost:3000/api/gcp'),
                fetchDataFromBackend('http://localhost:3000/api/azure')
            ]);
            
            // Consolidate all the data into the global array
            allCloudData = [
                ...awsData,
                ...gcpData,
                ...azureData
            ];
            
            console.log("All data loaded:", allCloudData);
            
            // Render the data on the page
            renderFilteredData(allCloudData);

        } catch (error) {
            console.error("Failed to load all data:", error);
            comparisonResultsSection.innerHTML = `<p style="color: red;">Error: Failed to fetch all cloud data. Check the server and console for details.</p>`;
        }
    }

    /**
     * Renders the provided data array to the dashboard.
     * @param {Array} dataToRender The array of data objects to display.
     */
    function renderFilteredData(dataToRender) {
        // Clear previous content
        comparisonResultsSection.innerHTML = '';
        
        // Loop through the provided data and create HTML elements
        dataToRender.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.classList.add('comparison-item');
            
            let priceString = '';
            if (item.unit === 'hour') {
                priceString = `$${item.pricePerHour.toFixed(4)} per hour`;
            } else if (item.unit === 'GB-month') {
                priceString = `$${item.pricePerUnit.toFixed(6)} per ${item.unit}`;
            }

            itemElement.innerHTML = `
                <h3>${item.provider} - ${item.service} (${item.type})</h3>
                <p>Region: ${item.region}</p>
                <p>Price: <strong>${priceString}</strong></p>
            `;
            
            comparisonResultsSection.appendChild(itemElement);
        });
    }

    // Add event listener for the provider filter
    providerFilter.addEventListener('change', (event) => {
        const selectedProvider = event.target.value;
        let filteredData = [];

        if (selectedProvider === 'all') {
            filteredData = allCloudData;
        } else {
            filteredData = allCloudData.filter(item => item.provider === selectedProvider);
        }

        renderFilteredData(filteredData);
    });

    // Initial call to start the fetching process
    fetchAllCloudData();
});