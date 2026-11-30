import { AuditLog } from './auditLog.model.js';

export async function recordAudit({
  actorId = 'system',
  actorRole = 'system',
  action,
  entityType,
  entityId,
  applicationId,
  summary,
  metadata = {},
}) {
  return AuditLog.create({
    actorId: String(actorId),
    actorRole,
    action,
    entityType,
    entityId: String(entityId),
    applicationId,
    summary,
    metadata,
  });
}

