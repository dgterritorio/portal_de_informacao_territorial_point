import React, { useState, useEffect } from 'react';
import type { UserProfile } from '@/types/perfil';
import { useKeycloakAccount } from '@/hooks/useKeycloakAccount';
import { getRuntimeConfig } from '@/lib/runtimeConfig';

const PT_PHONE_RE = /^9\d{8}$/;
const EMAIL_RE    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inputCls    = 'w-full text-sm border border-gray-200 rounded-md px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-400';
const inputErrCls = 'w-full text-sm border border-red-400 rounded-md px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-300';

interface Props {
  user: { username: string; name?: string; email?: string };
  userProfile: UserProfile | null;
  loadingProfile: boolean;
  savingLanguage: boolean;
  onLanguageChange: (lang: string) => void;
  t: (key: string) => string;
}

export function UserInfoCard({ user, userProfile, loadingProfile, savingLanguage, onLanguageChange, t }: Props) {
  const { profile, devices, loading: loadingSession, isLocalUser, updatePhone, verifyPhoneOtp, removePhone, updateProfile, saving, saveSuccess, phoneNumber } = useKeycloakAccount();

  const runtimeConfig = getRuntimeConfig();
  const enablePhoneNumber = runtimeConfig.features.enablePhoneNumber;

  const currentPhone = phoneNumber;

  // Which inline form is open
  const [editing, setEditing] = useState<'name' | 'email' | 'phone' | 'phone-otp' | 'phone-remove' | null>(null);

  // Name form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName]   = useState('');
  const [nameError, setNameError] = useState('');

  // Email form
  const [emailInput, setEmailInput]   = useState('');
  const [emailError, setEmailError]   = useState('');

  // Shared profile-update success banner
  const [profileUpdated, setProfileUpdated] = useState(false);

  // Phone form
  const [phoneInput, setPhoneInput]     = useState('');
  const [phoneError, setPhoneError]     = useState('');
  const [phoneSuccess, setPhoneSuccess] = useState(false);
  const [phoneRemoved, setPhoneRemoved] = useState(false);

  // OTP form (shown after phone submission)
  const [pendingPhone, setPendingPhone]         = useState('');
  const [otpExpiryMinutes, setOtpExpiryMinutes] = useState(10);
  const [otpCode, setOtpCode]                   = useState('');
  const [otpError, setOtpError]                 = useState('');

  // Populate name/email from profile when it loads
  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName ?? '');
      setLastName(profile.lastName ?? '');
      setEmailInput(profile.email ?? '');
    }
  }, [profile]);

  // Close name/email forms on hook-level save success
  useEffect(() => {
    if (saveSuccess === 'profile') { setProfileUpdated(true); setEditing(null); }
  }, [saveSuccess]);

  const openEdit = (panel: typeof editing) => {
    setNameError(''); setEmailError(''); setPhoneError(''); setOtpError('');
    setProfileUpdated(false); setPhoneSuccess(false); setPhoneRemoved(false);
    if (panel === 'phone') setPhoneInput(currentPhone ?? '');
    setEditing(prev => prev === panel ? null : panel);
  };

  // Name save
  const saveName = async () => {
    if (!firstName.trim()) { setNameError(t('firstNameRequired')); return; }
    setNameError('');
    try { await updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), email: profile?.email ?? '' }); }
    catch { setNameError(t('errorSaving')); }
  };

  // Email save
  const saveEmail = async () => {
    if (!EMAIL_RE.test(emailInput)) { setEmailError(t('emailInvalid')); return; }
    setEmailError('');
    try { await updateProfile({ firstName: profile?.firstName ?? '', lastName: profile?.lastName ?? '', email: emailInput }); }
    catch { setEmailError(t('errorSaving')); }
  };

  // Phone save — initiates OTP; transitions to OTP form on success
  const savePhone = async () => {
    if (!PT_PHONE_RE.test(phoneInput)) { setPhoneError(t('phoneInvalid')); return; }
    setPhoneError('');
    try {
      const { expiresInMinutes } = await updatePhone(phoneInput);
      setPendingPhone(phoneInput);
      setOtpExpiryMinutes(expiresInMinutes);
      setOtpCode('');
      setOtpError('');
      setEditing('phone-otp');
    } catch { setPhoneError(t('phoneInvalid')); }
  };

  // OTP submit — verifies code and commits phone to Keycloak on success
  const submitOtp = async () => {
    if (otpCode.length !== 6) return;
    setOtpError('');
    try {
      await verifyPhoneOtp(pendingPhone, otpCode);
      setPhoneSuccess(true);
      setEditing(null);
    } catch (e: unknown) {
      const err = e as Error & { attemptsRemaining?: number };
      if (err.message === 'INVALID_CODE') {
        setOtpError(`${t('phoneOtpInvalid')} ${t('phoneOtpAttemptsLeft')} ${err.attemptsRemaining ?? ''}`);
      } else if (err.message === 'EXPIRED') {
        setOtpError(t('phoneOtpExpired'));
        setEditing('phone');
      } else if (err.message === 'MAX_ATTEMPTS') {
        setOtpError(t('phoneOtpMaxAttempts'));
      } else {
        setOtpError(t('errorSaving'));
      }
    }
  };

  // Phone remove (called after confirmation)
  const confirmRemovePhone = async () => {
    try { await removePhone(); setPhoneRemoved(true); setEditing(null); }
    catch { setPhoneError(t('errorSaving')); setEditing(null); }
  };

  const handlePhoneInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 9);
    setPhoneInput(digits);
    if (phoneError) setPhoneError('');
  };
  const mostRecentSession = devices[0];

  return (
    <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 h-full">
      <div className="px-5 py-3">
        <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">{t('accountDetails')}</h2>
      </div>

      {profileUpdated && (
        <div className="px-5 py-2 bg-green-50 border-b border-green-100">
          <p className="text-xs font-medium text-green-700">✓ {t('profileUpdated')}</p>
        </div>
      )}

      <div className="px-5 py-4 space-y-4">

        {/*/!* Username – always read-only *!/*/}
        {/*<div>*/}
        {/*  <p className="text-xs text-gray-600 mb-0.5">{t('username')}</p>*/}
        {/*  <p className="text-sm font-medium text-gray-900">{user.username}</p>*/}
        {/*</div>*/}

        {/* Name */}
        <div>
          <div className="flex items-center justify-between mb-0.5">
            <p className="text-xs text-gray-600">{t('name')}</p>
            {isLocalUser && editing !== 'name' && (
              <button onClick={() => openEdit('name')} className="p-1 text-gray-400 hover:text-accent-blue rounded transition-colors" aria-label="Editar nome" title="Editar nome"><svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            )}
          </div>
          {editing === 'name' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-gray-600 block mb-0.5">{t('firstName')}</label>
                  <input value={firstName} onChange={e => setFirstName(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs text-gray-600 block mb-0.5">{t('lastName')}</label>
                  <input value={lastName} onChange={e => setLastName(e.target.value)} className={inputCls} />
                </div>
              </div>
              {nameError && <p className="text-xs text-red-500">{nameError}</p>}
              <div className="flex gap-2">
                <button onClick={saveName} disabled={saving || !firstName.trim()}
                  className="px-3 py-1 bg-primary-600 text-white text-xs font-semibold rounded hover:bg-primary-700 disabled:opacity-50 transition-colors">
                  {saving ? t('saving') : t('saveChanges')}
                </button>
                <button onClick={() => setEditing(null)} className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded">{t('cancel')}</button>
              </div>
            </div>
          ) : (profile?.firstName || profile?.lastName) ? (
            <p className="text-sm font-medium text-gray-900">{[profile?.firstName, profile?.lastName].filter(Boolean).join(' ')}</p>
          ) : (
            <p className="text-sm text-gray-600 italic">—</p>
          )}
        </div>

        {/* Email */}
        <div>
          <div className="flex items-center justify-between mb-0.5">
            <p className="text-xs text-gray-600">{t('email')}</p>
            {isLocalUser && editing !== 'email' && (
              <button onClick={() => openEdit('email')} className="p-1 text-gray-400 hover:text-accent-blue rounded transition-colors" aria-label="Editar email" title="Editar email"><svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            )}
          </div>
          {editing === 'email' ? (
            <div className="space-y-1.5">
              <input type="email" value={emailInput}
                onChange={e => { setEmailInput(e.target.value); if (emailError) setEmailError(''); }}
                onKeyDown={e => { if (e.key === 'Escape') setEditing(null); }}
                className={emailError ? inputErrCls : inputCls} autoFocus />
              {emailError && <p className="text-xs text-red-500">{emailError}</p>}
              <div className="flex gap-2">
                <button onClick={saveEmail} disabled={saving}
                  className="px-3 py-1 bg-primary-600 text-white text-xs font-semibold rounded hover:bg-primary-700 disabled:opacity-50 transition-colors">
                  {saving ? t('saving') : t('saveChanges')}
                </button>
                <button onClick={() => setEditing(null)} className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded">{t('cancel')}</button>
              </div>
            </div>
          ) : profile?.email ? (
            <p className="text-sm font-medium text-gray-900 break-all">{profile.email}</p>
          ) : (
            <p className="text-sm text-gray-600 italic">—</p>
          )}
        </div>

        {/* Auth provider (federated only) */}
        {!isLocalUser && profile?.federatedIdentities?.[0] && (
          <div>
            <p className="text-xs text-gray-600 mb-0.5">{t('authProvider')}</p>
            <p className="text-sm font-medium text-gray-900 capitalize">{profile.federatedIdentities[0].identityProvider}</p>
          </div>
        )}

        {/* Member since */}
        {userProfile?.createdAt && (
          <div>
            <p className="text-xs text-gray-600 mb-0.5">{t('memberSince')}</p>
            <p className="text-sm font-medium text-gray-900">{new Date(userProfile.createdAt).toLocaleDateString()}</p>
          </div>
        )}

        {/* Phone number */}
        {enablePhoneNumber && (
        <div>
          <div className="flex items-center justify-between mb-0.5">
            <p className="text-xs text-gray-600">{t('phoneNumber')}</p>
            {editing !== 'phone' && editing !== 'phone-otp' && editing !== 'phone-remove' && (
              <div className="flex gap-2">
                <button onClick={() => openEdit('phone')} className="p-1 text-gray-400 hover:text-accent-blue rounded transition-colors" aria-label="Editar telefone" title="Editar telefone">
                  {currentPhone ? (<svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>) : (<svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>)}
                </button>
                {currentPhone && (
                  <button onClick={() => openEdit('phone-remove')} className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors" aria-label="Remover telefone" title="Remover telefone">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                  </button>
                )}
              </div>
            )}
          </div>

          {editing === 'phone' ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="flex items-center px-2.5 py-1.5 bg-gray-100 border border-gray-200 rounded-l-md text-sm text-gray-600 font-medium select-none whitespace-nowrap">+351</span>
                <input type="tel" inputMode="numeric" value={phoneInput}
                  onChange={e => handlePhoneInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') savePhone(); if (e.key === 'Escape') setEditing(null); }}
                  placeholder="9xxxxxxxx" maxLength={9} autoFocus
                  className={`flex-1 px-2.5 py-1.5 text-sm text-gray-800 border rounded-r-md focus:outline-none focus:ring-1 ${phoneError ? 'border-red-400 focus:ring-red-300' : 'border-gray-200 focus:ring-primary-400'}`} />
              </div>
              {phoneError && <p className="text-xs text-red-500">{phoneError}</p>}
              <div className="flex gap-2">
                <button onClick={savePhone} disabled={saving || phoneInput.length !== 9}
                  className="px-3 py-1 bg-primary-600 text-white text-xs font-semibold rounded hover:bg-primary-700 disabled:opacity-50 transition-colors">
                  {saving ? t('phoneSaving') : t('saveChanges')}
                </button>
                <button onClick={() => setEditing(null)} className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded">{t('cancel')}</button>
              </div>
            </div>
          ) : editing === 'phone-otp' ? (
            <div className="space-y-1.5">
              <p className="text-xs text-gray-500">
                {t('phoneOtpHint')} {otpExpiryMinutes} {t('phoneOtpMinutes')}.
              </p>
              <div>
                <label className="text-xs text-gray-600 block mb-0.5">{t('phoneOtpLabel')}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={e => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setOtpCode(digits);
                    if (otpError) setOtpError('');
                  }}
                  onKeyDown={e => { if (e.key === 'Enter') submitOtp(); if (e.key === 'Escape') setEditing('phone'); }}
                  placeholder={t('phoneOtpPlaceholder')}
                  maxLength={6}
                  autoFocus
                  className={`w-full px-2.5 py-1.5 text-sm text-gray-800 font-mono tracking-widest border rounded-md focus:outline-none focus:ring-1 ${otpError ? 'border-red-400 focus:ring-red-300' : 'border-gray-200 focus:ring-primary-400'}`}
                />
              </div>
              {otpError && <p className="text-xs text-red-500">{otpError}</p>}
              <div className="flex gap-2">
                <button onClick={submitOtp} disabled={saving || otpCode.length !== 6}
                  className="px-3 py-1 bg-primary-600 text-white text-xs font-semibold rounded hover:bg-primary-700 disabled:opacity-50 transition-colors">
                  {saving ? t('phoneOtpVerifying') : t('phoneOtpVerify')}
                </button>
                <button onClick={() => setEditing('phone')} className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded">{t('cancel')}</button>
              </div>
            </div>
          ) : editing === 'phone-remove' ? (
            <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2.5 space-y-2">
              <p className="text-xs text-red-700">{t('phoneRemoveConfirm')}</p>
              <div className="flex gap-2">
                <button onClick={confirmRemovePhone} disabled={saving}
                  className="px-3 py-1 bg-red-600 text-white text-xs font-semibold rounded hover:bg-red-700 disabled:opacity-50 transition-colors">
                  {saving ? t('saving') : t('phoneRemoveConfirmBtn')}
                </button>
                <button onClick={() => setEditing(null)} className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded">{t('cancel')}</button>
              </div>
            </div>
          ) : phoneSuccess ? (
            <p className="text-sm text-green-700 font-medium">✓ {t('phoneSaved')}</p>
          ) : phoneRemoved ? (
            <p className="text-sm text-gray-700 font-medium">✓ {t('phoneRemoved')}</p>
          ) : currentPhone ? (
            <p className="text-sm font-medium text-gray-900 font-mono">+351 {currentPhone}</p>
          ) : (
            <p className="text-sm text-gray-600 italic">{t('phoneNotSet')}</p>
          )}
        </div>
        )}
      </div>
      <div className="px-5 py-4">
        <p className="text-xs text-gray-600 mb-2">{t('preferredLanguage')}</p>
        {loadingProfile ? (
          <div className="animate-pulse bg-gray-100 h-9 rounded-md" />
        ) : (
          <div className="flex gap-2">
            {(['pt', 'en'] as const).map(lang => (
              <button
                key={lang}
                onClick={() => onLanguageChange(lang)}
                disabled={savingLanguage}
                className={`flex-1 py-1.5 rounded-md text-sm font-semibold border transition-all ${
                  userProfile?.preferredLanguage === lang
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
                } ${savingLanguage ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Last session */}
      <div className="px-5 py-4 space-y-3">
        <h3 className="font-sans text-xs text-gray-600 uppercase font-semibold tracking-wider">{t('lastSession')}</h3>
        {loadingSession ? (
          <div className="animate-pulse space-y-2">
            <div className="bg-gray-100 h-4 rounded w-3/4" />
            <div className="bg-gray-100 h-4 rounded w-1/2" />
          </div>
        ) : mostRecentSession ? (
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-600 mb-0.5">{t('lastAccessDate')}</p>
              <p className="text-sm font-medium text-gray-900">{new Date(mostRecentSession.lastAccess).toLocaleString()}</p>
            </div>
            {(mostRecentSession.os || mostRecentSession.browser) && (
              <div>
                <p className="text-xs text-gray-600 mb-0.5">{t('lastLoginDevice')}</p>
                <p className="text-sm font-medium text-gray-900">
                  {[mostRecentSession.browser, mostRecentSession.os].filter(Boolean).join(' · ')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-600">{t('noSessionData')}</p>
        )}
      </div>
    </div>
  );
}

