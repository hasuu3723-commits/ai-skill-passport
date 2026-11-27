import React from 'react';
import { Bell, Check, Shield, Trash2 } from 'lucide-react';
import { markNotificationRead, removeDocument } from '../../lib/firestoreStore.ts';
import type {
  CandidateProfile,
  DashboardTab,
  NotificationItem,
  UserRole,
} from '../../types/passport.ts';

export const NotificationsPanel: React.FC<{
  notifications: NotificationItem[];
  onNavigate: (tab: DashboardTab) => void;
}> = ({ notifications, onNavigate }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Notifications</h1>
        <p className="text-sm text-slate-600 mt-1">
          Updates on qualification reviews, project verification decisions, AI reports, and
          application tracking.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        {notifications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <Bell className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            You have no notifications yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                    {!n.isRead && (
                      <span className="text-[11px] font-semibold text-blue-700">Unread</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.linkTab && (
                    <button
                      type="button"
                      onClick={() => onNavigate(n.linkTab as DashboardTab)}
                      className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                    >
                      Open
                    </button>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void removeDocument('notifications', n.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const SettingsPanel: React.FC<{
  email: string;
  uid: string;
  role: UserRole;
  profile: CandidateProfile | null;
  aiConfigured: boolean;
  onNavigate: (tab: DashboardTab) => void;
}> = ({ email, uid, role, profile, aiConfigured, onNavigate }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Settings &amp; Privacy</h1>
        <p className="text-sm text-slate-600 mt-1">
          Account role, data privacy governance, and integration readiness.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-sm">
          <div className="flex items-center gap-2 font-display font-bold text-slate-900">
            <Shield className="w-4 h-4 text-blue-700" />
            Account &amp; Access Control
          </div>
          <div className="text-xs text-slate-600 space-y-2 pt-2">
            <div>
              <span className="text-slate-500">Email:</span>{' '}
              <span className="font-medium text-slate-900">{email}</span>
            </div>
            <div>
              <span className="text-slate-500">User ID:</span>{' '}
              <span className="font-mono text-slate-800">{uid}</span>
            </div>
            <div>
              <span className="text-slate-500">Assigned Role:</span>{' '}
              <span className="font-semibold uppercase text-blue-700">{role}</span>
            </div>
            <div>
              <span className="text-slate-500">Public Sharing:</span>{' '}
              <span className="font-medium text-slate-900">
                {profile?.shareEnabled ? `Enabled (/passport/${profile.publicSlug})` : 'Private'}
              </span>
            </div>
          </div>
          <div className="pt-3">
            <button
              type="button"
              onClick={() => onNavigate('passport')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
            >
              Configure Public Passport Privacy
            </button>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-sm">
          <h2 className="font-display font-bold text-slate-900">
            AI &amp; External Integration Readiness
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Gemini AI requests and GitHub repository lookups execute strictly through authenticated
            server routes. API credentials remain in server environment variables.
          </p>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div>
              <strong>Gemini AI Service:</strong>{' '}
              {aiConfigured
                ? 'Configured via server GEMINI_API_KEY'
                : 'Not configured — add GEMINI_API_KEY in Settings > Secrets'}
            </div>
            <div>
              <strong>GitHub REST API:</strong> Active for public repositories (optional{' '}
              <span className="font-mono">GITHUB_TOKEN</span> increases rate limits).
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
