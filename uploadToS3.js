const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');

const INPUT_FILE = path.join(__dirname, 'api_requests.jsonl');
const BUCKET_NAME = process.env.S3_BUCKET;
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';

/**
 * Fetches the EC2 instance ID from IMDSv2 (with IMDSv1 and local fallback).
 */
async function getEc2InstanceId() {
  if (process.env.EC2_INSTANCE_ID) {
    return process.env.EC2_INSTANCE_ID;
  }

  const metadataUrl = 'http://169.254.169.254/latest/meta-data/instance-id';
  const tokenUrl = 'http://169.254.169.254/latest/api/token';

  try {
    const tokenRes = await fetch(tokenUrl, {
      method: 'PUT',
      headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '60' },
      signal: AbortSignal.timeout(1500),
    });

    const headers = tokenRes.ok
      ? { 'X-aws-ec2-metadata-token': await tokenRes.text() }
      : {};

    const idRes = await fetch(metadataUrl, {
      headers,
      signal: AbortSignal.timeout(1500),
    });

    if (idRes.ok) {
      const instanceId = (await idRes.text()).trim();
      if (instanceId) return instanceId;
    }
  } catch {
    // Not running on EC2 or IMDS unreachable; fall back to hostname.
  }

  return os.hostname();
}

/**
 * Formats date-time as YYYY-MM-DDTHH-mm-ssZ for the upload identifier.
 */
function formatDateTime(date) {
  return date.toISOString().replace(/[:.]/g, '-').slice(0, 19) + 'Z';
}

/**
 * Reads and parses newline-delimited JSON records from the local file.
 */
function readLocalRecords(filePath) {
  if (!fs.existsSync(filePath)) {
    return [];
  }

  const content = fs.readFileSync(filePath, 'utf8').trim();
  if (!content) {
    return [];
  }

  return content
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line));
}

/**
 * Fetches existing JSON array from S3 if the object exists, otherwise returns [].
 */
async function fetchExistingS3Data(s3, bucket, key) {
  try {
    const response = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const body = await response.Body.transformToString('utf8');
    const parsed = JSON.parse(body);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (err) {
    if (err.name === 'NoSuchKey' || err.$metadata?.httpStatusCode === 404) {
      return [];
    }
    throw err;
  }
}

async function uploadAndDeleteLocal() {
  if (!BUCKET_NAME) {
    throw new Error('S3_BUCKET environment variable is required.');
  }

  const newRecords = readLocalRecords(INPUT_FILE);
  if (newRecords.length === 0) {
    console.log('No local records to upload. Skipping.');
    return;
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const s3Key = `${year}/${month}/file.json`;

  const instanceId = await getEc2InstanceId();
  const dateTime = formatDateTime(now);
  const uploadId = `${instanceId}-${dateTime}`;

  const s3 = new S3Client({ region: AWS_REGION });
  const existingRecords = await fetchExistingS3Data(s3, BUCKET_NAME, s3Key);

  const taggedNewRecords = newRecords.map((record) => ({
    ...record,
    uploadId,
  }));

  const combinedRecords = [...existingRecords, ...taggedNewRecords];

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
      Body: JSON.stringify(combinedRecords, null, 2),
      ContentType: 'application/json',
      Metadata: {
        'upload-id': uploadId,
        'instance-id': instanceId,
        'uploaded-at': now.toISOString(),
      },
    })
  );

  console.log(
    `Appended ${newRecords.length} records to s3://${BUCKET_NAME}/${s3Key} (uploadId: ${uploadId})`
  );

  // Delete the local file only after S3 append succeeds.
  fs.unlinkSync(INPUT_FILE);
  console.log(`Deleted local file: ${INPUT_FILE}`);
}

if (require.main === module) {
  uploadAndDeleteLocal().catch((err) => {
    console.error('S3 upload failed:', err);
    process.exit(1);
  });
}

module.exports = {
  getEc2InstanceId,
  formatDateTime,
  readLocalRecords,
  fetchExistingS3Data,
  uploadAndDeleteLocal,
};
