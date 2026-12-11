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

## Security & CI/CD

### Local Pre-Commit Protection (`git-secrets`)
`git-secrets` is configured in this repo to block accidental commits containing AWS credentials:
```bash
git secrets --scan
git secrets --scan-history
```

### GitHub Actions Deployment (EC2 + IAM Role)
The workflow in `.github/workflows/deploy.yml` verifies syntax on push to `main` and deploys to EC2 via SSH + Docker Compose. Add these **GitHub Repository Secrets** (**Settings → Secrets and variables → Actions**):

| Secret | Example / Description |
| :--- | :--- |
| `EC2_HOST` | Public IP or DNS of your EC2 instance |
| `EC2_USER` | SSH username (e.g., `ec2-user` or `ubuntu`) |
| `EC2_SSH_KEY` | Private SSH `.pem` key contents |
| `S3_BUCKET` | Target S3 bucket name |
| `AWS_REGION` | S3 bucket region (e.g., `us-east-1`) |

Attach an **EC2 IAM Role** with `s3:ListBucket`, `s3:GetObject`, and `s3:PutObject` permissions to the EC2 instance so no static AWS access keys are needed.

## S3 Storage Format

- Records are appended to `s3://<bucket>/<year>/<month>/file.json`.
- Each upload is uniquely identified by `{instance-id}-{date-time}` (via EC2 IMDSv2, with local hostname fallback) stored in S3 object metadata (`upload-id`) and on each appended record.
- Once the S3 upload succeeds, the local `api_requests.jsonl` file is deleted.
- When the month or year changes, a new `<year>/<month>/file.json` folder is created automatically without deleting previous months' data.
