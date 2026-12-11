# fun_aws

Generates random API-request-like records every 5 seconds and archives them to AWS S3 every 5 minutes via cron.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (e.g., in `.env` or your shell/EC2 IAM role):
   ```bash
   export S3_BUCKET=your-bucket-name
   export AWS_REGION=us-east-1
   ```

3. Start the data generator:
   ```bash
   npm start
   ```

4. Make `cron.sh` executable and install the cron job (runs every 5 minutes):
   ```bash
   chmod +x cron.sh
   crontab crontab.example
   ```

## Docker

1. Fill in `.env` (see `.env.example`) with your `S3_BUCKET`, `AWS_REGION`, and AWS credentials (or use an EC2 IAM role).

2. Build and run with Docker Compose:
   ```bash
   docker compose up -d --build
   ```

   Or with `docker` directly:
   ```bash
   docker build -t fun_aws .
   docker run -d --name fun_aws --env-file .env fun_aws
   ```

## S3 Storage Format

- Records are appended to `s3://<bucket>/<year>/<month>/file.json`.
- Each upload is uniquely identified by `{instance-id}-{date-time}` (via EC2 IMDSv2, with local hostname fallback) stored in S3 object metadata (`upload-id`) and on each appended record.
- Once the S3 upload succeeds, the local `api_requests.jsonl` file is deleted.
- When the month or year changes, a new `<year>/<month>/file.json` folder is created automatically without deleting previous months' data.
