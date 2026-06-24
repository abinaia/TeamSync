# AWS Production Architecture

## Overview

This document describes how TeamSync would be deployed and scaled on AWS for production use.

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        AWS Account                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              CloudFront CDN (Global)                      │   │
│  │          (Serves Next.js web app + assets)               │   │
│  └──────────────┬───────────────────────────────────────────┘   │
│                 │                                                 │
│  ┌──────────────▼───────────────────────────────────────────┐   │
│  │           S3 + CloudFront                                 │   │
│  │      (Next.js static assets + SPA)                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Application Load Balancer (ALB)              │   │
│  │          (Route /api to NestJS, others to S3)            │   │
│  └──────────────┬───────────────────────────────────────────┘   │
│                 │                                                 │
│  ┌──────────────▼───────────────────────────────────────────┐   │
│  │          ECS Fargate Cluster (Availability Zones)        │   │
│  │                                                            │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │   │
│  │  │   NestJS    │  │   NestJS    │  │   NestJS    │      │   │
│  │  │  Task (2)   │  │  Task (2)   │  │  Task (2)   │      │   │
│  │  │             │  │             │  │ (standby)   │      │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘      │   │
│  │      (us-east-1a) (us-east-1b)   (us-east-1c)          │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         AWS Secrets Manager                               │   │
│  │  (JWT_SECRET, DB credentials, API keys)                 │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         Amazon RDS Aurora PostgreSQL                     │   │
│  │  (Primary: us-east-1a, Read Replicas: 1b, 1c)           │   │
│  │   - Auto backups (30-day retention)                       │   │
│  │   - Enhanced monitoring + performance insights           │   │
│  │   - Encryption at rest (KMS)                             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         ElastiCache Redis (Optional)                      │   │
│  │  - Cache project list (1hr TTL)                           │   │
│  │  - Cache user permissions (30min TTL)                    │   │
│  │  - Reduces DB load by 40-60%                             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         CloudWatch Logs + Alarms                          │   │
│  │  - API response time (p95 < 200ms target)               │   │
│  │  - Error rate (target < 0.1%)                            │   │
│  │  - DB CPU usage (target < 60%)                           │   │
│  │  - ECS memory usage (target < 70%)                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

Mobile Distribution (via Firebase App Distribution or TestFlight/Google Play)
```

## Component Deployment Decisions

### 1. NestJS Backend → AWS ECS Fargate

**Why ECS Fargate (not Lambda)?**
- **Pros for Fargate**:
  - Persistent WebSocket connections (future real-time updates)
  - Flexible timeout (Lambda max 15min)
  - Lower cold start overhead for stateful operations
  - Better cost for sustained load (>50 req/sec)
  
- **Pros for Lambda** (rejected):
  - Pay-per-invocation (better for low traffic)
  - Auto-scaling extreme spikes
  
**Fargate Configuration**:
- **Task Definition**:
  - CPU: 1 vCPU, Memory: 2 GB
  - 2 replicas in primary AZ, 1 standby in secondary AZ for HA
- **Auto-scaling**:
  - Min: 2 tasks
  - Max: 10 tasks
  - Trigger: CPU > 70%, Memory > 75%, Request count > 1000 req/min
- **Container Registry**: Amazon ECR (private)
- **Health checks**: HTTP GET `/api/health`, 30-second grace period

**Cost Estimate**: ~$200/month (2 vCPU-years)

### 2. Next.js Web App → S3 + CloudFront

**Why NOT Amplify/Vercel?**
- **Amplify Pros**: Built-in CI/CD, custom domains, redirects
- **Amplify Cons**: Vendor lock-in, limited control over caching
- **S3+CloudFront Pros**: Full control, cheaper at scale, better caching granularity

**Configuration**:
- **S3 Bucket**:
  - Static website hosting enabled
  - Versioned deployments (for rollback)
  - Lifecycle policies: Delete old versions after 30 days
  - Block all public access; serve through CloudFront only

- **CloudFront Distribution**:
  - Origin: S3 bucket
  - OAI (Origin Access Identity) for private bucket access
  - Behavior 1: `/api/*` → ALB (NestJS backend)
  - Behavior 2: Static assets → S3 with cache (1 year)
  - Behavior 3: HTML files → S3 with no-cache (SPA routing)
  - Geo-restriction: None (serve globally)
  - Compression: Enabled for js, css, html, json
  - Security headers: Added via Lambda@Edge (future enhancement)

**Cost Estimate**: ~$50/month

### 3. React Native Mobile App → Firebase App Distribution → Play/App Store

**Distribution**:
- **Development**: Firebase App Distribution (beta testing)
- **Production**: Google Play + Apple App Store
- **Delivery**: Over-the-air updates via EAS Updates (Expo)

**Why Firebase App Distribution?**
- Free beta testing platform
- Testers can install from link without store approval
- Crash analytics via Crashlytics
- Real-time performance monitoring

**Cost Estimate**: Free (Firebase) + ~$100/year (app store fees)

## Database: Amazon RDS Aurora PostgreSQL

### Configuration

```
Primary Instance (us-east-1a):
  - Instance Type: db.t4g.medium (2 vCPU, 4 GB RAM)
  - Storage: 100 GB (auto-scaling to 500 GB max)
  - Backup: Automated backups (30-day retention)
  - Performance Insights: Enabled (1 year free)
  - Enhanced Monitoring: Enabled (1s granularity)

Read Replicas (Auto-failover):
  - us-east-1b: db.t4g.small (1 vCPU, 2 GB RAM)
  - us-east-1c: db.t4g.small (1 vCPU, 2 GB RAM)

High Availability:
  - Multi-AZ deployment with automatic failover
  - RTO (Recovery Time Objective): <2 minutes
  - RPO (Recovery Point Objective): <1 minute
```

### Encryption & Security

- **At Rest**: AWS KMS (managed key)
- **In Transit**: TLS 1.2+ (forced)
- **Backups**: Encrypted with same key
- **Subnet**: Private subnets (no public IP)
- **Security Group**: Allow only from ECS security group

### Scaling Strategy

For 1M+ tasks:
1. **Immediate** (current): No changes needed (Aurora handles throughput)
2. **>10M rows**: Enable read replicas for analytical queries
3. **>100M rows**: Partition tasks by projectId (shard at application layer)
4. **>1B rows**: Distributed database (e.g., CockroachDB) or DynamoDB

**Cost Estimate**: ~$150/month (primary + 2 read replicas)

## Secrets Management

### AWS Secrets Manager

```
Secret: TeamSync/Production/Database
  - DB_HOST
  - DB_USER
  - DB_PASSWORD
  - DB_NAME

Secret: TeamSync/Production/JWT
  - JWT_SECRET
  - JWT_EXPIRATION
  - JWT_REFRESH_EXPIRATION

Secret: TeamSync/Production/External
  - SENDGRID_API_KEY (future notifications)
  - STRIPE_SECRET_KEY (future billing)
```

### Rotation Strategy

- **Database credentials**: Rotated every 90 days (automatic)
- **JWT secrets**: Rotated annually (manual, during maintenance window)
- **API keys**: Rotated when leaked (immediate)

### Access Control

- ECS task role has IAM permission to read Secrets Manager
- Lambda functions do NOT have direct access (use Parameter Store for Lambda)
- All access is logged to CloudTrail

### CI/CD Secret Injection

```yaml
# GitHub Actions
- name: Deploy to ECS
  env:
    AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
    AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
  run: |
    aws ecs update-service \
      --cluster teamsync-prod \
      --service teamsync-api \
      --force-new-deployment
```

**Secrets NEVER stored in**:
- Code repository
- CI/CD logs
- Container images
- Commit history (`.env` in `.gitignore`)

## CI/CD Pipeline

### GitHub Actions Workflow

```yaml
name: Deploy to AWS

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'npm'

      - name: Install dependencies
        working-directory: ./apps/backend
        run: npm install

      - name: Run linter
        working-directory: ./apps/backend
        run: npm run lint

      - name: Run tests
        working-directory: ./apps/backend
        run: npm test -- --coverage
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/test

      - name: Upload coverage
        uses: codecov/codecov-action@v3

  build-backend:
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      - uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - name: Login to ECR
        run: aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin ${{ secrets.AWS_ACCOUNT_ID }}.dkr.ecr.us-east-1.amazonaws.com

      - name: Build and push image
        working-directory: ./apps/backend
        run: |
          docker build -t teamsync-api:${{ github.sha }} .
          docker tag teamsync-api:${{ github.sha }} ${{ secrets.AWS_ACCOUNT_ID }}.dkr.ecr.us-east-1.amazonaws.com/teamsync-api:${{ github.sha }}
          docker push ${{ secrets.AWS_ACCOUNT_ID }}.dkr.ecr.us-east-1.amazonaws.com/teamsync-api:${{ github.sha }}

      - name: Update ECS service
        run: |
          aws ecs update-service \
            --cluster teamsync-prod \
            --service teamsync-api \
            --force-new-deployment

  deploy-web:
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20

      - name: Build Next.js
        working-directory: ./apps/web
        run: |
          npm install
          npm run build

      - name: Upload to S3
        run: |
          aws s3 sync ./apps/web/out s3://teamsync-web-prod/ --delete

      - name: Invalidate CloudFront
        run: |
          aws cloudfront create-invalidation \
            --distribution-id ${{ secrets.CLOUDFRONT_DISTRIBUTION_ID }} \
            --paths "/*"
```

### Deployment Strategy: Blue-Green

```
Current State (Blue):
  - NestJS API v1.2.3
  - Traffic: 100%

Deploy v1.3.0 (Green):
  1. Deploy new ECS task definition
  2. Route traffic: 10% → Green, 90% → Blue
  3. Monitor: Error rate, latency, CPU for 5 min
  4. If OK: Route 100% to Green
  5. If error: Rollback 100% to Blue (RTO < 1 min)
  6. Keep Blue running for 1 hour (quick rollback)
```

**Rollback Time**: < 1 minute
**Typical Deployment**: 5-10 minutes end-to-end

## Scaling Strategy

### Immediate Scaling (Current Load)

**Assumptions**:
- 10,000 concurrent users
- 100 req/sec average, 500 req/sec peak
- <100ms p95 response time

**Current Setup**:
- 2 NestJS tasks (0.5 vCPU each) = 1 vCPU total
- 1 Database (2 vCPU)
- No caching layer

### Scaling Bottleneck #1: Database Connections

**Problem**: PostgreSQL max connections = 100
- NestJS pool size = 10 (per task)
- 2 tasks × 10 = 20 connections (20% utilization)
- At 10 tasks: 100 connections (100% utilization) → connection pool exhaustion

**Solution**: PgBouncer Connection Pool

```
PgBouncer (ECS task):
  - Max connections: Unlimited (from app perspective)
  - Pool to RDS: 100 connections (PgBouncer's pool_size)
  - Multiplexing: Queries queued, reused connections
  - Cost: Minimal (small t3.micro container)
```

**Result**: Scales to 50+ tasks without connection pool issues

### Scaling Bottleneck #2: Database CPU

**Problem**: Single database CPU becomes saturated
- Read-heavy queries (task lists) cause CPU spikes
- No query caching layer

**Solution**: ElastiCache Redis + Cache-Aside Pattern

```javascript
// Pseudocode: Get project tasks with cache
async getProjectTasks(projectId) {
  const cacheKey = `project:${projectId}:tasks`;
  let tasks = await redis.get(cacheKey);
  
  if (!tasks) {
    tasks = await db.task.findMany({ where: { projectId } });
    await redis.set(cacheKey, JSON.stringify(tasks), 'EX', 3600); // 1 hour TTL
  }
  
  return tasks;
}

// Invalidate cache on task update
async updateTask(taskId, data) {
  const task = await db.task.update(taskId, data);
  await redis.del(`project:${task.projectId}:tasks`); // Invalidate
  return task;
}
```

**Cache Hit Rate**: ~70% (based on typical project management patterns)
**DB CPU Reduction**: 50-60%
**Cost**: ~$50/month (cache.t4g.small, 1 GB)

### Scaling Bottleneck #3: Uneven Load Distribution

**Problem**: Mobile app generates continuous background syncs
- Every 5 minutes, 100k mobile users request their task list
- Thundering herd: All requests hit DB at same time

**Solution**: Staggered Sync

```javascript
// Mobile app: Add random jitter to sync interval
const jitter = Math.random() * 300_000; // 0-5 minutes random
const syncInterval = 300_000 + jitter;
setInterval(() => refreshTasks(), syncInterval);
```

**Result**: Spreads load over 5-minute window, reduces spikes 10x

### Full-Scale Deployment (1M Users)

```
Load Balancer:
  - ALB with target group

API Tier:
  - 10-20 ECS tasks (auto-scaling)
  - 0.5-1 vCPU each

Database:
  - RDS Aurora (db.r6g.xlarge, 4 vCPU)
  - 3 read replicas (r6g.large)
  - Parameter group tuned for 1M task queries

Caching:
  - ElastiCache Redis cluster (3 nodes)
  - Keyspace: Projects, users, task lists

Async Processing (future):
  - SQS for notifications, reports
  - Lambda functions (or ECS scheduled tasks) for batch jobs
  - S3 for large file exports

Monitoring:
  - CloudWatch: API response time, error rate, DB CPU
  - X-Ray: Trace slow requests end-to-end
  - Custom metrics: Cache hit rate, queue depth
```

## Disaster Recovery

### Backup Strategy

| Data | Frequency | Retention | Recovery |
|------|-----------|-----------|----------|
| **Database** | Hourly | 30 days | RDS automated backup (point-in-time restore) |
| **User uploads** | N/A (not in scope) | N/A | Would use S3 versioning + cross-region replication |
| **Configuration** | Manual | Indefinite | Infrastructure as code (Terraform) in git |

### RTO & RPO

| Scenario | RTO | RPO | Action |
|----------|-----|-----|--------|
| **Database crash** | 2 min | <1 min | Failover to read replica (automatic) |
| **Entire AZ down** | 5 min | <1 min | ALB routes to other AZ, RDS promotes standby |
| **Account compromise** | 10 min | 24 hr | Restore database from backup, rotate credentials |
| **Ransomware** | 1 hr | 24 hr | Restore full stack from immutable backup |

### Active-Active vs Active-Passive

**Current Setup**: Active-Passive (us-east-1 primary)
- **Pros**: Simpler, cheaper, no write conflicts
- **Cons**: RTO = 5 minutes

**Future (if needed)**: Active-Active across regions
- Deploy API + database in us-west-2
- Cross-region replication (async)
- Route based on user geography
- **RTO**: <30 seconds, **Complexity**: High

## Security Considerations

### Network Security

- **VPC with public/private subnets**: ALB in public, ECS/RDS in private
- **Security Groups**:
  - ALB: Allow HTTP/HTTPS from everywhere (0.0.0.0/0)
  - ECS: Allow from ALB security group only
  - RDS: Allow from ECS security group only
- **WAF (Web Application Firewall)**:
  - Rate limiting: 2000 requests per 5 minutes per IP
  - SQL injection detection (AWS managed rules)
  - XSS protection

### API Security

- **HTTPS only**: ALB terminates TLS 1.2+
- **CORS**: Whitelist known domains (web app domain)
- **HSTS**: Enforce HTTPS for 1 year
- **API rate limiting**: 100 requests per minute per API key (if implemented)

### Data Security

- **Encryption at rest**: RDS (KMS), S3 (KMS), Secrets Manager
- **Encryption in transit**: TLS everywhere
- **Database activity monitoring**: AWS RDS activity stream
- **Sensitive field masking**: Logs don't include passwords, tokens

## Cost Estimation (Monthly)

| Service | Usage | Cost |
|---------|-------|------|
| ECS Fargate | 2 vCPU-month + 4 GB-month | $150 |
| RDS Aurora | 1 primary + 2 read replicas | $150 |
| ALB | Hours + LCU | $20 |
| S3 | 100 GB storage + CloudFront | $50 |
| CloudFront | 1 TB data transfer | $50 |
| Secrets Manager | 1 secret | $0.40 |
| CloudWatch | Logs + alarms | $20 |
| **Total** | | **~$440** |

**Optimizations for cost**:
- Reserved instances (1-year): -30%
- Spot instances for batch jobs: -70%
- Automated scale-down during low traffic: -20%

## Future Enhancements

1. **Real-time updates**: WebSocket → Lambda (Appsync) or persistent ECS connections
2. **Notifications**: SNS + SES for email, Twilio for SMS
3. **File uploads**: S3 pre-signed URLs for direct browser upload
4. **Analytics**: QuickSight for dashboards, Athena for historical data
5. **Observability**: DataDog or New Relic for advanced APM
