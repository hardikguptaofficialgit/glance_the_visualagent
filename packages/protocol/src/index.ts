export {
  PROTOCOL_VERSION,
  API_VERSION,
  PROTOCOL_VERSION_HEADER,
  IDEMPOTENCY_KEY_HEADER,
  REQUEST_TIMESTAMP_HEADER,
  REQUEST_SIGNATURE_HEADER,
  type ProtocolVersion,
} from './version.js';

export { ErrorCode, type ProtocolErrorBody } from './errors.js';

export {
  createEnvelope,
  type MessageEnvelope,
  type IngestAck,
} from './envelope.js';

export {
  WsChannel,
  WsServerEventType,
  type WsServerMessage,
} from './websocket.js';
