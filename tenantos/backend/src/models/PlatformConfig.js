import mongoose from 'mongoose';

// One document holding basic platform configuration.
const platformConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    platformName: { type: String, default: 'TenantOS', maxlength: 80 },
    supportEmail: { type: String, default: 'support@tenantos.io' },
    defaultNewOrgStatus: { type: String, enum: ['pending', 'active'], default: 'pending' },
    maxUsersPerOrganization: { type: Number, default: 500, min: 1 },
    allowSelfRegistration: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
  },
  { collection: 'tenantos_platform_config' },
);

platformConfigSchema.statics.getConfig = async function getConfig() {
  return this.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { new: true, upsert: true });
};

export default mongoose.models.PlatformConfig || mongoose.model('PlatformConfig', platformConfigSchema);
