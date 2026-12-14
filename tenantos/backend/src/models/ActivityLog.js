import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { nextSequence } from './Counter.js';

export const ACTIONS = ['organization_created', 'organization_activated', 'organization_suspended', 'user_registered', 'admin_action', 'login'];

// Audit trail. Names are copied into the log ("snapshot") so the record still reads correctly
// even if an organization or user is later renamed or deleted.
const activityLogSchema = new mongoose.Schema(
  {
    logCode: { type: String, unique: true, sparse: true }, // LOG-5001
    action: { type: String, enum: ACTIONS, required: true, index: true },
    description: { type: String, required: true, maxlength: 500 },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', default: null, index: true },
    organizationCode: String,
    organizationName: String,
    actorId: String, // platform admin or tenant user id
    actorName: String,
    actorType: { type: String, enum: ['platform_admin', 'tenant_user', 'system'], default: 'system' },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { collection: config.collections.activityLogs },
);

// ActivityLog.record({ action, description, organization: <Organization doc>, actor: { id, name, type } })
activityLogSchema.statics.record = async function record({ action, description, organization = null, actor = null }) {
  return this.create({
    logCode: `LOG-${await nextSequence('activityLog', 5000)}`,
    action,
    description,
    organization: organization?._id ?? null,
    organizationCode: organization?.orgCode ?? null,
    organizationName: organization?.name ?? null,
    actorId: actor?.id ? String(actor.id) : null,
    actorName: actor?.name ?? null,
    actorType: actor?.type ?? 'system',
  });
};

export default mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
