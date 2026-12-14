import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { nextSequence } from './Counter.js';

// INTEGRATION NOTE: Module 1/2 may already own this collection. Point ORGANIZATIONS_COLLECTION at it
// and adapt the field names here if they differ. Only the fields below are read by Module 4.
// The user count is NOT stored: it is calculated from the users collection (single source of truth).
const organizationSchema = new mongoose.Schema(
  {
    orgCode: { type: String, unique: true, sparse: true }, // readable ID: ORG-1001 (unique already creates the index)
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    subdomain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/, 'Subdomain may contain only lowercase letters, numbers and hyphens.'],
    },
    status: { type: String, enum: ['active', 'suspended', 'pending'], default: 'pending', index: true },
    tenantDb: { type: String, trim: true }, // Module 2: name of this tenant's database, if isolated per tenant
    registeredAt: { type: Date, default: Date.now, index: true },
    statusChangedAt: Date,
    statusChangedBy: String,
  },
  { collection: config.collections.organizations },
);

organizationSchema.pre('validate', async function assignCode() {
  if (this.isNew && !this.orgCode) this.orgCode = `ORG-${await nextSequence('organization', 1000)}`;
});

export default mongoose.models.Organization || mongoose.model('Organization', organizationSchema);
