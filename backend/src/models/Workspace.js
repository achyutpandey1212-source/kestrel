import mongoose from 'mongoose';

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'Default Workspace', trim: true },
    githubRepo: { type: String, default: '', trim: true },
    discordWebhookUrl: { type: String, default: '', trim: true },
    notificationEmail: { type: String, default: '', trim: true },
    n8nAlertWebhookUrl: { type: String, default: '', trim: true },
    n8nExecuteWebhookUrl: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export const Workspace = mongoose.model('Workspace', workspaceSchema);
