# Node.js Service Troubleshooting Runbook

## Memory Leak / OOM Kill

### Symptoms
- Pods restarting with OOMKilled reason
- Memory usage grows linearly over time (sawtooth pattern in metrics)
- Performance degrades before each restart

### Diagnosis Steps
1. Check Kubernetes pod restart reason: `kubectl describe pod <pod-name> | grep -A5 "Last State"`
2. Take heap snapshot using node --inspect or clinic.js
3. Check EventEmitter listener counts: process.listenerCount('data')
4. Look for patterns: growing arrays, cached objects, unclosed streams

### Common Causes
- EventEmitter listeners added but never removed
- Closures capturing large objects unintentionally
- Streams not properly destroyed after use
- Global caches with no eviction policy

### Resolution
1. Immediate: Increase memory limit as temporary mitigation
2. Identify leak using Chrome DevTools Memory tab or `node --inspect`
3. Fix: Ensure removeListener() calls, destroy() on streams, WeakMap for caches
4. Add memory monitoring: alert when heap > 70% of limit

---

## High CPU Usage

### Symptoms
- CPU consistently above 80%
- Event loop lag increasing (p99 latency spikes)
- Service becoming unresponsive

### Diagnosis
1. CPU profile using clinic.js flame: `clinic flame -- node app.js`
2. Check for blocking synchronous operations (fs.readFileSync, JSON.parse on large payloads)
3. Check for CPU-intensive regex operations

### Resolution
1. Move CPU-intensive work to worker threads
2. Replace sync operations with async alternatives
3. Implement request timeouts to prevent runaway requests

---

## Redis Cache Failures

### Symptoms
- Services reporting ECONNREFUSED to Redis
- Increased database load (cache stampede)
- Latency spike across all endpoints

### Diagnosis
1. Check Redis connectivity: `redis-cli -h <host> ping`
2. Check Redis memory: `redis-cli info memory | grep used_memory_human`
3. Check Redis logs for OOM errors

### Resolution
1. If Redis OOM: change maxmemory-policy to allkeys-lru, increase maxmemory
2. Implement circuit breaker: on Redis error, fallback to database
3. Add cache stampede protection: use locks or probabilistic early expiration
