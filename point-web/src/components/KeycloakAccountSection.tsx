import React, { useState } from 'react';
import { useKeycloakAccount } from '@/hooks/useKeycloakAccount';

interface Props {
  t: (key: string) => string;
}

const inputCls = 'w-full text-sm border border-gray-200 rounded-md px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-400';
const btnPrimary = 'text-sm px-4 py-1.5 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors';
const btnGhost = 'text-sm px-3 py-1.5 text-gray-500 hover:text-gray-700 transition-colors';

export function KeycloakAccountSection({ t }: Props) {
  const { loading, saving, saveSuccess, isLocalUser, updatePassword } = useKeycloakAccount();

  const [open, setOpen] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword]         = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError]     = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  React.useEffect(() => {
    if (saveSuccess === 'password') {
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setPasswordSuccess(true);
      setOpen(false);
    }
  }, [saveSuccess]);

  // Live password-rule checks
  const passwordRules = [
    { key: 'passwordRuleLength',  ok: newPassword.length >= 10 },
    { key: 'passwordRuleUpper',   ok: /[A-Z]/.test(newPassword) },
    { key: 'passwordRuleLower',   ok: /[a-z]/.test(newPassword) },
    { key: 'passwordRuleSpecial', ok: /[^A-Za-z0-9]/.test(newPassword) },
  ] as const;
  const passwordValid = passwordRules.every(r => r.ok);

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!passwordValid) { setPasswordError(t('passwordRulesFailed')); return; }
    if (newPassword !== confirmPassword) { setPasswordError(t('passwordMismatch')); return; }
    try { await updatePassword(currentPassword, newPassword); }
    catch (err) {
      setPasswordError(err instanceof Error && err.message === 'wrongPassword'
        ? t('currentPasswordWrong')
        : t('errorSaving'));
    }
  };

  const toggle = () => {
    setPasswordSuccess(false);
    setOpen(prev => !prev);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 mb-6">
      <div className="px-5 py-3 border-b border-gray-100">
        <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">{t('securityInfo')}</h2>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue" />
        </div>
      ) : (
        <div className="px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-gray-700 uppercase tracking-wider">{t('changePassword')}</p>
            {isLocalUser && (
              <button onClick={toggle} className="text-xs text-primary-600 hover:underline font-medium">
                {open ? t('cancel') : t('edit')}
              </button>
            )}
          </div>

          {!isLocalUser && (
            <p className="mt-1.5 text-xs text-gray-400">{t('federatedPasswordNote')}</p>
          )}

          {isLocalUser && passwordSuccess && !open && (
            <p className="mt-2 text-xs text-green-700 font-medium">{t('passwordUpdated')}</p>
          )}

          {isLocalUser && open && (
            <form onSubmit={handlePasswordSave} className="mt-4 space-y-3">
              {[
                { key: 'currentPassword', value: currentPassword, setter: setCurrentPassword, label: t('currentPassword') },
                { key: 'newPassword',     value: newPassword,     setter: setNewPassword,     label: t('newPassword') },
                { key: 'confirmPassword', value: confirmPassword, setter: setConfirmPassword, label: t('confirmPassword') },
              ].map(({ key, value, setter, label }) => (
                <div key={key}>
                  <label className="text-xs text-gray-400 block mb-1">{label}</label>
                  <input type="password" value={value} onChange={e => setter(e.target.value)} className={inputCls} />
                </div>
              ))}
              <div className="rounded-md bg-gray-50 border border-gray-100 px-3 py-2 space-y-0.5">
                <p className="text-xs font-medium text-gray-700 mb-1">{t('passwordRulesTitle')}</p>
                {passwordRules.map(({ key, ok }) => (
                  <p key={key} className={`text-xs flex items-center gap-1.5 transition-colors ${ok ? 'text-green-700' : 'text-gray-400'}`}>
                    {ok ? <span className="font-bold leading-none">✓</span> : <span className="text-gray-300 leading-none">·</span>}
                    {t(key)}
                  </p>
                ))}
              </div>
              {passwordError && <p className="text-xs text-red-500">{passwordError}</p>}
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={saving || !passwordValid} className={btnPrimary}>
                  {saving ? t('saving') : t('changePassword')}
                </button>
                <button type="button" onClick={() => setOpen(false)} className={btnGhost}>{t('cancel')}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
