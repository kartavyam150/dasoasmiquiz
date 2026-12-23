import { useEffect, useState } from 'react';
import { ExternalLink, Loader2, MessageCircle, RotateCcw, Save } from 'lucide-react';
import { StatusBanner } from '../StatusBanner';
import { ToggleSwitch } from '../ToggleSwitch';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import { saveWhatsappConfig } from '../../services/adminService';
import { DEFAULT_WHATSAPP_GROUP_URL, type WhatsappConfig } from '../../types/quiz';

interface WhatsAppTabProps {
  config: WhatsappConfig;
  onConfigSaved: (next: WhatsappConfig) => void;
}

export function WhatsAppTab({ config, onConfigSaved }: WhatsAppTabProps) {
  const [groupUrl, setGroupUrl] = useState(config.groupUrl);
  const [enabled, setEnabled] = useState(config.enabled);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setGroupUrl(config.groupUrl);
    setEnabled(config.enabled);
  }, [config.groupUrl, config.enabled]);

  const trimmedUrl = groupUrl.trim();
  const isValidUrl =
    trimmedUrl === '' || /^https:\/\/.+/i.test(trimmedUrl);
  const isWhatsAppUrl =
    /^https:\/\/(chat\.whatsapp\.com|whatsapp\.com|wa\.me)\//i.test(trimmedUrl);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (enabled && !trimmedUrl) {
      setFeedback({
        tone: 'error',
        message: 'Please enter a valid WhatsApp group invite link, or turn the button off.',
      });
      return;
    }
    if (!isValidUrl) {
      setFeedback({
        tone: 'error',
        message: 'Invite link must start with https:// (e.g., https://chat.whatsapp.com/...).',
      });
      return;
    }

    setSaving(true);
    try {
      await saveWhatsappConfig({ groupUrl: trimmedUrl, enabled });
      onConfigSaved({ groupUrl: trimmedUrl, enabled });
      setFeedback({
        tone: 'success',
        message:
          'WhatsApp settings saved. Both the quiz completion screen and About page now use this link.',
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getFriendlyFirebaseError(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-[#E4E7EC] bg-white p-6 space-y-6"
      >
        <div className="border-b border-[#E4E7EC] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#166534]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                WhatsApp Group Settings
              </h2>
              <p className="text-xs text-[#6B7280]">
                Update the invite link shown on the quiz completion screen and About page anytime.
              </p>
            </div>
          </div>
        </div>

        <ToggleSwitch
          id="whatsapp-enabled-toggle"
          label="Show Join WhatsApp Group button"
          description="When enabled, participants see a highlighted button after completing the quiz and on the About page."
          checked={enabled}
          onChange={setEnabled}
        />

        <div>
          <label
            htmlFor="whatsapp-group-url"
            className="block text-sm font-medium text-[#111827]"
          >
            WhatsApp group or channel invite link
          </label>
          <input
            id="whatsapp-group-url"
            type="url"
            value={groupUrl}
            onChange={(e) => {
              setGroupUrl(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="https://chat.whatsapp.com/..."
            className="mt-1.5 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3.5 py-2.5 font-mono text-sm text-[#111827] placeholder:font-sans placeholder:text-[#9CA3AF]"
          />
          {trimmedUrl && !isValidUrl ? (
            <p className="mt-1.5 text-xs text-[#991B1B]">
              Link must start with https://
            </p>
          ) : trimmedUrl && !isWhatsAppUrl ? (
            <p className="mt-1.5 text-xs text-[#92400E]">
              Heads up: this does not look like a standard WhatsApp invite URL (`chat.whatsapp.com` or `whatsapp.com/channel`).
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-[#6B7280]">
              Supports WhatsApp group invites (`https://chat.whatsapp.com/...`) and WhatsApp Channels (`https://whatsapp.com/channel/...`).
            </p>
          )}
        </div>

        {trimmedUrl && isValidUrl && (
          <div className="rounded-lg border border-[#E4E7EC] bg-[#F6F7F9] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#111827]">Live preview link</p>
              <p className="mt-0.5 truncate font-mono text-xs text-[#4B5563]">
                {trimmedUrl}
              </p>
            </div>
            <a
              href={trimmedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#166534] hover:bg-[#DCFCE7] whitespace-nowrap"
            >
              Test Link
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E7EC] pt-4">
          <button
            type="button"
            onClick={() => {
              setGroupUrl(DEFAULT_WHATSAPP_GROUP_URL);
              setEnabled(true);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F0F2F5]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Default
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#162C47] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Save WhatsApp Settings
          </button>
        </div>
      </form>
    </div>
  );
}
