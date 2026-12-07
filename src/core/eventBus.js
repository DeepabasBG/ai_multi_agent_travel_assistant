import { EventEmitter } from "node:events";

export function createTraceEmitter() {
  const emitter = new EventEmitter();

  const emitTrace = (agentId, status, message, meta = {}) => {
    emitter.emit("trace", {
      timestamp: new Date().toISOString(),
      agentId,
      status,
      message,
      meta,
    });
  };

  return { emitter, emitTrace };
}
