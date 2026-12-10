# MySQL 8 database host for TranscriptAI, deployed on Fly.io.
# Passwords and database name are supplied as Fly secrets at deploy time, never stored here.
FROM mysql:8.0

# Match the session settings in nodejs-service/src/database/database.config.ts:
# utf8mb4 with utf8mb4_0900_bin collation, and UTC time zone.
CMD ["--character-set-server=utf8mb4", "--collation-server=utf8mb4_0900_bin", "--default-time-zone=+00:00"]
