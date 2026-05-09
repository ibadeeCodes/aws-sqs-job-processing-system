# 🚀 SQS-Based Job Processing System (NestJS)

## 📌 Overview

This project demonstrates a complete **event-driven job processing system** using **NestJS**, **AWS SQS**, and **PostgreSQL**.

It showcases how to build a scalable, decoupled architecture where tasks are tracked in a database and processed asynchronously using message queues with full idempotency support.

---

## 🧠 Architecture

```text
Client → API (Producer) → PostgreSQL (Track)
              ↓
          SQS Queue → Worker → Processing → PostgreSQL (Update)
                                      ↓
                                     DLQ
```

---

## ⚙️ Tech Stack

* **Backend**: NestJS
* **Queue**: Amazon SQS
* **Database**: PostgreSQL (TypeORM)
* **Cloud**: AWS

---

## ✨ Features

* ✅ **Job Producer API** (`POST /jobs`): Validates, persists, and queues jobs.
* ✅ **Job Status API** (`GET /jobs/:id`): Real-time tracking of job lifecycle.
* ✅ **SQS Integration**: Uses AWS SDK v3 for reliable messaging.
* ✅ **Background Worker**: Poll-based consumer with retry semantics.
* ✅ **Database Tracking**: PostgreSQL stores every job's state and history.
* ✅ **Idempotency**: Prevents processing the same job multiple times.
* ✅ **Automatic Retries**: Leverages SQS visibility timeout for robust failure recovery.
* ✅ **DLQ Support**: Failed jobs move to DLQ after exhausting retries.

---

## 🔁 How It Works

1. Client sends job request to API.
2. API creates a **Job record** in PostgreSQL with `queued` status.
3. API pushes the job message (with `jobId`) to SQS.
4. Worker polls SQS and fetches the job record from DB.
5. **Idempotency Check**: If job is already `completed`, worker skips it.
6. Worker updates status to `processing` and increments attempt count.
7. Worker executes business logic (with simulated failure/delay).
8. On success → status updated to `completed` and message deleted from SQS.
9. On failure → status updated to `failed` with error logs in DB; message remains in SQS for automatic retry.

---

## 📁 Project Structure

```text
src/
 ├── modules/
 │    ├── sqs/        # SQS Client integration
 │    ├── jobs/       # API, Entity, and Persistence logic
 │    └── worker/     # Background consumer & retry logic
```

---

## 🔧 Setup

### 1. Install dependencies

```bash
npm install
```

---

### 2. Configure environment variables

```env
# AWS Configuration
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
SQS_QUEUE_URL=your_queue_url

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=password
DB_NAME=job_system
```

---

### 3. Run application

```bash
npm run start:dev
```

---

## 🧪 Testing the Flow

### Submit a Job

```bash
curl -X POST http://localhost:3000/jobs \
-H "Content-Type: application/json" \
-d '{
  "type": "report-gen",
  "userId": "user_99",
  "payload": { "format": "pdf" }
}'
```

### Track Job Status

```bash
curl http://localhost:3000/jobs/{jobId}
```

---

## 🔍 Observability

* **Database**: Inspect the `job` table for full audit trails of every task.
* **Logs**: Worker logs status transitions:
  * `Job received from SQS`
  * `Job status updated to 'processing'`
  * `Job status updated to 'completed' / 'failed'`
* **Retries**: SQS `ApproximateReceiveCount` is logged to track delivery attempts.

---

## 🚀 Future Improvements

* Exponential backoff retries (custom implementation)
* DLQ replay mechanism (API to re-queue failed jobs)
* Bulk job processing
* Separate microservices for Producer and Worker

---

## 🎯 Learning Outcome

This project demonstrates:

* **Event-driven architecture** patterns.
* **Distributed system** reliability with SQS/DLQ.
* **Data consistency** between message queues and databases.
* **Idempotency** strategies for "at-least-once" delivery systems.

---

## 📜 License

MIT
