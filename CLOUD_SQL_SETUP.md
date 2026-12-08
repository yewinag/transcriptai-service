# Cloud SQL Database Setup (Staging and Production)

Sets up the MySQL 8 databases for TranscriptAI on Google Cloud, and how to connect, migrate, and manage them from a developer machine.

Local development uses the Docker container described in `../db/INSTALL.md`. This document covers the cloud databases only.

Never put passwords in this document, in chat, in Git, or in `.env` files that get committed. Store them in a password manager.

## 1. Environment overview

| Environment | Google Cloud project | Cloud SQL instance | Region | Proxy port |
|---|---|---|---|---|
| Staging | `transcriptai-stg` | `transcriptai-stg-mysql` | `asia-southeast1` | `9470` |
| Production | `transcriptai-prod` | `transcriptai-prod-mysql` | `asia-southeast1` | `9471` |

Both instances:
- MySQL 8.0, Enterprise edition, `db-f1-micro` (smallest tier)
- 10 GB HDD storage, automatic storage increase off
- Zonal availability (no high availability), to keep cost low
- Automatic daily backups
- Database `transcriptai`, charset `utf8mb4`, collation `utf8mb4_0900_bin`
- Production has deletion protection on. Staging does not.

Users per instance:
- `root`: administrator, used only for one-time setup
- `transcriptai_app`: used by the Node service and migrations. Has `ALL` privileges on `transcriptai.*` only.

Console:
- Staging: https://console.cloud.google.com/sql/instances?project=transcriptai-stg
- Production: https://console.cloud.google.com/sql/instances?project=transcriptai-prod

Cost: each instance costs roughly $12–17 a month. Check the pricing calculator for the current rate.

## 2. Prerequisites

Install these once on your Mac:

```bash
brew install --cask google-cloud-sdk   # or the gcloud CLI you already use
brew install cloud-sql-proxy mysql-client
echo 'export PATH="/opt/homebrew/opt/mysql-client/bin:$PATH"' >> ~/.zshrc
exec zsh
```

Log in:

```bash
gcloud auth login
gcloud auth application-default login   # needed by cloud-sql-proxy
```

Check the tools:

```bash
gcloud --version
cloud-sql-proxy --version
mysql --version
```

## 3. Create an instance (one-time, already done)

Staging example. Production uses the same flags with production names and `--deletion-protection`.

```bash
gcloud projects create transcriptai-stg --name="TranscriptAI Staging"
gcloud billing projects link transcriptai-stg --billing-account=<BILLING_ACCOUNT_ID>
gcloud services enable sqladmin.googleapis.com --project=transcriptai-stg
gcloud sql instances create transcriptai-stg-mysql \
  --project=transcriptai-stg \
  --database-version=MYSQL_8_0 \
  --edition=ENTERPRISE \
  --tier=db-f1-micro \
  --region=asia-southeast1 \
  --storage-type=HDD \
  --storage-size=10 \
  --no-storage-auto-increase \
  --availability-type=zonal
```

Check the instance is running:

```bash
gcloud sql instances describe transcriptai-stg-mysql \
  --project=transcriptai-stg --format="value(state)"
```

Expected: `RUNNABLE`.

## 4. Create the root password, app user, and database (one-time)

Set the root password (prompted, not typed on the command line):

```bash
gcloud sql users set-password root --host=% \
  --instance=transcriptai-stg-mysql --project=transcriptai-stg \
  --prompt-for-password
```

Create the app user with a silent prompt:

```bash
read -s "APP_PW?App password: "; echo
gcloud sql users create transcriptai_app --host=% \
  --instance=transcriptai-stg-mysql --project=transcriptai-stg \
  --password="$APP_PW"
unset APP_PW
```

If the user already exists, use `gcloud sql users set-password` with the same flags instead.

Create the database as root:

```bash
gcloud sql connect transcriptai-stg-mysql --user=root --project=transcriptai-stg
```

```sql
CREATE DATABASE transcriptai CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
GRANT ALL ON transcriptai.* TO 'transcriptai_app'@'%';
SHOW DATABASES;
EXIT;
```

Repeat the same steps for production, with new passwords.

## 5. Connect through the Cloud SQL Auth Proxy

Connections from your Mac always go through the proxy. Never add your IP to the instance's authorized networks, and don't connect to the public IP directly.

Start the proxy in its own terminal window and leave it running:

```bash
# Staging
cloud-sql-proxy transcriptai-stg:asia-southeast1:transcriptai-stg-mysql --port 9470

# Production
cloud-sql-proxy transcriptai-prod:asia-southeast1:transcriptai-prod-mysql --port 9471
```

Test the app user with the MySQL client (you'll be prompted for the password):

```bash
mysql -h 127.0.0.1 -P 9470 -u transcriptai_app -p -e "SELECT 1;" transcriptai
```

Use port `9471` for production. Expected output: a table containing `1`.

Check the character set:

```bash
mysql -h 127.0.0.1 -P 9470 -u transcriptai_app -p --default-character-set=utf8mb4 transcriptai \
  -e "SELECT @@character_set_database, @@collation_database;"
```

Expected: `utf8mb4` and `utf8mb4_0900_bin`.

## 6. Run migrations

Migrations are owned by TypeORM in `src/database/migrations/`. Run them explicitly. The app never migrates on startup.

Run from this folder (`nodejs-service/`) with the proxy open:

```bash
read -s "DBPW?App password: "; echo
export DB_HOST=127.0.0.1 DB_PORT=9470 DB_USER=transcriptai_app DB_NAME=transcriptai DB_PASSWORD="$DBPW"
npm run migration:status
npm run migration:run
npm run migration:status
unset DBPW DB_PASSWORD
```

Expected final line: `Schema is up to date.`

For production, change the port to `9471` and use the production app password.

To undo the most recent migration on staging only: `npm run migration:revert`. Don't do this in production without a backup.

## 7. Create the admin account

Run after migrations, with the same exported variables:

```bash
npm run admin:create
```

Enter the admin email and a password of at least 8 characters. Use different admin credentials for staging and production.

## 8. Mock data (local only)

Sample data is added by `src/database/seed/mock-data.ts`. The data is made up: emails use `example.com` and video IDs start with `mockvideo`. Running the seed twice is safe. If the mock data already exists, nothing changes.

There are two targets. Each one has its own guard.

**Local Docker database** (`npm run seed`). Start the local container from `../db/INSTALL.md`, then run the command with the default `.env` values. The guard in `src/database/seed/assert-local.ts` refuses any host that is not local, and refuses when `NODE_ENV` is `production`.

**Staging database** (`npm run seed:staging`). Requires the staging proxy on port `9470`, plus the staging variables exported in the same shell:

```bash
read -s "DBPW?App password: "; echo
export DB_HOST=127.0.0.1 DB_PORT=9470 DB_USER=transcriptai_app DB_NAME=transcriptai DB_PASSWORD="$DBPW"
npm run seed:staging
unset DBPW DB_PASSWORD
```

The guard in `src/database/seed/assert-staging.ts` refuses to run unless all of these hold: `SEED_TARGET=staging` (set by the npm script), `DB_HOST` is local, `DB_PORT` is `9470`, `DB_NAME` is `transcriptai`, and `NODE_ENV` is not `production`. Production uses port `9471`, so it is refused.

**Never seed production.** There is no production seed command, and the guards refuse production ports. Do not change the guards to allow production.

Limitation: the guards check connection settings, not the database itself. If someone points the staging port at the production proxy, the guard can't tell. Keep the two proxies on their documented ports.

## 9. Run the Node service against staging

With the staging proxy running, export the staging variables in the same shell, then start the service:

```bash
read -s "DBPW?App password: "; echo
export DB_HOST=127.0.0.1 DB_PORT=9470 DB_USER=transcriptai_app DB_NAME=transcriptai DB_PASSWORD="$DBPW"
npm run start:dev
```

Exported variables take priority over `.env`, so local development is unchanged in other shells. Expected log: no `ECONNREFUSED` or `Access denied` errors.

## 10. Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:9470` (or 9471) | Proxy isn't running | Start the proxy in its own window |
| `Access denied for user 'transcriptai_app'` | Wrong password for that environment | Reset with `gcloud sql users set-password transcriptai_app ... --password=...` and use the same password everywhere |
| `could not find default credentials` | Application Default Credentials missing | `gcloud auth application-default login` |
| `Pending migrations exist` | Migrations not run yet | Run `npm run migration:run` |
| `Refusing to seed` | Seed guard working as intended | Don't bypass it for cloud databases |

## 11. Stopping and starting staging (save cost)

To stop the staging instance when you're not testing:

```bash
gcloud sql instances patch transcriptai-stg-mysql \
  --project=transcriptai-stg --activation-policy=NEVER
```

To start it again:

```bash
gcloud sql instances patch transcriptai-stg-mysql \
  --project=transcriptai-stg --activation-policy=ALWAYS
```

Stopped instances still incur a small storage charge. Check the instance state from time to time, since stopped instances can start on their own.

## 12. Passwords and secrets

- Keep the root and app passwords for each environment in your password manager, labeled by instance name.
- Use different passwords for staging and production.
- Never paste passwords into chat, Git, or documents.
- Don't commit `.env` files. The `.env` file in this folder is for local development only.
