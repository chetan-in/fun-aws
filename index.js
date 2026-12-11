const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const OUTPUT_FILE = path.join(__dirname, 'api_requests.jsonl');
const INTERVAL_MS = 5000;

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const ENDPOINTS = ['/api/users', '/api/orders', '/api/products', '/api/auth/login', '/api/health'];
const STATUS_CODES = [200, 201, 204, 400, 401, 404, 500];
const REGIONS = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'];

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Generates a random API-request-like data object.
 */
function generateRandomRequest() {
  const method = pickRandom(METHODS);
  const endpoint = pickRandom(ENDPOINTS);

  return {
    requestId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    method,
    endpoint,
    statusCode: pickRandom(STATUS_CODES),
    responseTimeMs: Math.floor(Math.random() * 450) + 10,
    region: pickRandom(REGIONS),
    ip: `${Math.floor(Math.random() * 223) + 1}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 254) + 1}`,
    userId: `user_${Math.floor(Math.random() * 1000) + 1}`,
  };
}

/**
 * Appends a data object as a JSON line to the output file.
 */
function appendRequestToFile(data) {
  const line = `${JSON.stringify(data)}\n`;
  fs.appendFile(OUTPUT_FILE, line, 'utf8', (err) => {
    if (err) {
      console.error('Failed to append request data:', err);
      return;
    }
    console.log(`[${data.timestamp}] Appended ${data.method} ${data.endpoint} (${data.statusCode})`);
  });
}

function start() {
  console.log(`Writing random API request data to ${OUTPUT_FILE} every ${INTERVAL_MS / 1000} seconds...`);

  // Write an initial record immediately, then every 5 seconds.
  appendRequestToFile(generateRandomRequest());
  const timer = setInterval(() => {
    appendRequestToFile(generateRandomRequest());
  }, INTERVAL_MS);

  const shutdown = () => {
    clearInterval(timer);
    console.log('\nStopped generating API request data.');
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
