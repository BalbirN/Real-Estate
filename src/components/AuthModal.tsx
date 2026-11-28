import { KeyRound, LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (role: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  TEAM_LEAD: 'Team Lead',
  SALES_EXECUTIVE: 'Sales Executive',
  INVENTORY_OPS: 'Inventory Ops',
  CHANNEL_PARTNER: 'Channel Partner',
};

export function AuthModal({ open, onClose, onSignedIn }: AuthModalProps) {
  const {
    user,
    configured,
    envOverride,
    accounts,
    bootstrapPasscode,
    login,
    logout,
    supportImpersonate,
    exitImpersonation,
  } = useAuth();

  const [selectedEmail, setSelectedEmail] = useState('balbir@aarohestates.in');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setPasscode('');
      setConfirmPasscode('');
      if (accounts.length > 0 && !accounts.some((a) => a.email === selectedEmail)) {
        setSelectedEmail(accounts[0].email);
      }
    }
  }, [open, accounts, selectedEmail]);

  if (!open) return null;

  const isAdminSession =
    user &&
    (user.role === 'SUPER_ADMIN' ||
      user.role === 'ADMIN' ||
      user.impersonatedBy?.role === 'SUPER_ADMIN' ||
      user.impersonatedBy?.role === 'ADMIN');

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (passcode.trim().length < 6) {
      setError('Workspace passcode must be at least 6 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setError('Passcodes do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const signedInUser = await bootstrapPasscode(passcode.trim(), selectedEmail);
      onSignedIn(signedInUser.role);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not initialize workspace passcode.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!passcode.trim()) {
      setError('Enter the workspace passcode.');
      return;
    }
    setSubmitting(true);
    try {
      const signedInUser = await login(selectedEmail, passcode.trim());
      onSignedIn(signedInUser.role);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImpersonate = async (email: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const nextUser = await supportImpersonate(email);
      onSignedIn(nextUser.role);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to switch role view.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitImpersonation = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const restored = await exitImpersonation();
      onSignedIn(restored.role);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to exit support view.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E7E4DC] bg-[#FAF9F6]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/Aaranya_Realty_Mountain_Emblem_a5081884.png"
              alt="Aaranya Realty"
              className="h-10 w-auto object-contain mix-blend-multiply shrink-0"
            />
            <h2 id="auth-modal-title" className="font-display text-xl font-medium text-[#171916] truncate">
              {user
                ? 'Workspace Session & Role Access'
                : !configured
                  ? 'Initialize Workspace Access'
                  : 'Sign In to CRM or Partner Portal'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 inline-flex items-center justify-center rounded-sm text-[#64615A] hover:bg-[#F4F1EA] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          {user ? (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-sm font-semibold text-slate-900">{user.fullName}</div>
                <div className="text-xs text-slate-600">
                  {ROLE_LABELS[user.role] || user.role} · {user.email} · Territory: {user.territory}
                </div>
                {user.impersonatedBy && (
                  <div className="pt-2 text-xs text-amber-800 font-medium">
                    Audited Support View initiated by {user.impersonatedBy.fullName} ({ROLE_LABELS[user.impersonatedBy.role]}).
                  </div>
                )}
              </div>

              {user.impersonatedBy && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleExitImpersonation}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-sm font-medium hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  Exit Audited Support View &amp; Return to Admin
                </button>
              )}

              {isAdminSession && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <UserCheck className="w-4 h-4 text-[#0F4C3A]" />
                    <span>Audited Support Role View (Logged in Audit Trail)</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Inspect server-enforced RBAC scopes across CRM staff and isolated Channel Partners. Every switch is recorded in the immutable audit log.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {accounts.map((acc) => {
                      const active = acc.email === user.email;
                      return (
                        <button
                          key={acc.email}
                          type="button"
                          disabled={submitting || active}
                          onClick={() => handleImpersonate(acc.email)}
                          className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#0F4C3A] bg-[#0F4C3A]/5'
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">{acc.fullName}</div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {ROLE_LABELS[acc.role]} · {acc.partnerName || acc.territory}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSignedIn(user.role);
                    onClose();
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] cursor-pointer"
                >
                  Open {user.role === 'CHANNEL_PARTNER' ? 'Partner Portal' : 'CRM Workspace'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : !configured ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed flex gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <span>
                  First-run setup: create a workspace passcode (hashed server-side with scrypt) to unlock the internal CRM and Channel Partner Portal. You can also set <code className="font-mono text-slate-800">ADMIN_PASSCODE</code> in environment secrets.
                </span>
              </div>

              <div>
                <label htmlFor="bootstrap-account" className="block text-sm font-medium text-slate-700 mb-1">
                  Starting Role Account
                </label>
                <select
                  id="bootstrap-account"
                  value={selectedEmail}
                  onChange={(e) => setSelectedEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#0F4C3A]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.email} value={acc.email}>
                      {acc.fullName} — {ROLE_LABELS[acc.role]} ({acc.partnerName || acc.territory})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bootstrap-passcode" className="block text-sm font-medium text-slate-700 mb-1">
                  Choose Workspace Passcode (min. 6 characters)
                </label>
                <input
                  id="bootstrap-passcode"
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter a secure passcode"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <div>
                <label htmlFor="bootstrap-confirm" className="block text-sm font-medium text-slate-700 mb-1">
                  Confirm Passcode
                </label>
                <input
                  id="bootstrap-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Setting Up Workspace…' : 'Set Passcode & Enter Workspace'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-account" className="block text-sm font-medium text-slate-700 mb-1">
                  Account &amp; Role
                </label>
                <select
                  id="login-account"
                  value={selectedEmail}
                  onChange={(e) => setSelectedEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#0F4C3A]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.email} value={acc.email}>
                      {acc.fullName} — {ROLE_LABELS[acc.role]} ({acc.partnerName || acc.territory})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="login-passcode" className="block text-sm font-medium text-slate-700 mb-1">
                  Workspace Passcode
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-passcode"
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder={envOverride ? 'Enter configured ADMIN_PASSCODE' : 'Enter your workspace passcode'}
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Verifying…' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
