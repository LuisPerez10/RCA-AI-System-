# Database Troubleshooting Runbook

## Connection Pool Exhaustion

### Symptoms
- Services returning 503 or timeout errors
- Log: "Cannot acquire connection" or "ResourceRequest timed out"
- DB connection count at or near pool maximum

### Diagnosis Steps
1. Check current connection count: `SELECT count(*) FROM pg_stat_activity;`
2. Check for idle connections: `SELECT state, count(*) FROM pg_stat_activity GROUP BY state;`
3. Look for long-running queries: `SELECT pid, duration, query FROM pg_stat_activity WHERE state = 'active' ORDER BY duration DESC;`
4. Check application logs for connection leak patterns (missing finally blocks, unclosed connections)

### Resolution
1. Immediate: Restart affected service pods to release zombie connections
2. Kill long-running queries if blocking: `SELECT pg_terminate_backend(pid) WHERE duration > interval '5 minutes';`
3. Short-term: Increase pool size temporarily
4. Root cause: Find and fix the connection leak in application code

### Prevention
- Always release connections in finally blocks
- Set connection timeout: pool.idleTimeoutMillis = 30000
- Set pool monitoring alert at 80% capacity
- Use connection leak detection: pool.log = true in development

---

## High CPU / Slow Queries

### Symptoms
- Database CPU above 80%
- Query response times exceeding 1 second
- Application timeouts

### Diagnosis Steps
1. Identify top queries by CPU: `SELECT query, total_time, calls FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;`
2. Check for missing indexes: `SELECT * FROM pg_stat_user_tables WHERE seq_scan > idx_scan;`
3. Check for lock contention: `SELECT * FROM pg_locks WHERE NOT granted;`

### Resolution
1. Kill blocking queries
2. Add missing indexes
3. Optimize slow queries with EXPLAIN ANALYZE

---

## Replication Lag

### Symptoms
- Reads from replica returning stale data
- Replica lag metric above 30 seconds

### Diagnosis
1. Check lag: `SELECT now() - pg_last_xact_replay_timestamp() AS replication_delay;`
2. Check replica status: `SELECT * FROM pg_stat_replication;`

### Resolution
1. Identify and reduce write load on primary
2. Check network between primary and replica
3. If lag > 5 minutes, consider routing reads to primary temporarily
