/**
 * Remembers the permanent messages the bot has posted (e.g. the rules), so
 * it can edit them instead of posting again after every restart.
 */
import { model, Schema } from 'mongoose';

export interface PanelMessageDoc {
  key: string;
  channelId: string;
  messageId: string;
  /** Fingerprint of the content, to know when an edit is needed. */
  contentHash: string;
}

const schema = new Schema<PanelMessageDoc>(
  {
    key: { type: String, required: true, unique: true },
    channelId: { type: String, required: true, match: /^\d{17,20}$/ },
    messageId: { type: String, required: true, match: /^\d{17,20}$/ },
    contentHash: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

export const PanelMessage = model<PanelMessageDoc>('PanelMessage', schema);
