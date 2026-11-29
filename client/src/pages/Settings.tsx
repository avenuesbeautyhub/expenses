import React, { useState } from 'react';
import {
  KeyRound,
  Languages,
  LogOut,
  Monitor,
  Moon,
  Save,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { authAPI } from '../services/api';
import { CURRENCIES } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Field';
import { Alert } from '../components/ui/Alert';
import { SegmentedControl, type SegmentOption } from '../components/ui/SegmentedControl';
import type { Theme } from '../context/ThemeContext';
import { getErrorMessage, getInitials } from '../utils/format';
import { cn } from '../utils/cn';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'hi', label: 'Hindi' },
] as const;

const THEME_OPTIONS: SegmentOption<Theme>[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const SettingsSection: React.FC<{
  title: string;
  description?: string;
  icon: React.ElementType;
  children: React.ReactNode;
}> = ({ title, description, icon: Icon, children }) => (
  <section className="card p-5 sm:p-6">
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
    </div>
    <div className="mt-5">{children}</div>
  </section>
);

const Settings: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    currency: user?.currency || 'USD',
    language: user?.language || 'en',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const updateProfileField = (key: keyof typeof formData, value: string) => {
    setFormData((current) => ({ ...current, [key]: value }));
    if (profileError) setProfileError('');
  };

  const handleProfileUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileError('');

    if (!formData.name.trim()) {
      setProfileError('Enter your name.');
      return;
    }

    setProfileSaving(true);

    try {
      const response = await authAPI.updateProfile({
        name: formData.name.trim(),
        currency: formData.currency,
        language: formData.language,
      });
      updateUser(response.data);
      toast.success('Profile saved', 'Your preferences were updated.');
    } catch (error) {
      setProfileError(getErrorMessage(error, 'Unable to update your profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const updatePasswordField = (key: keyof typeof passwordData, value: string) => {
    setPasswordData((current) => ({ ...current, [key]: value }));
    if (passwordErrors[key]) {
      setPasswordErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
    if (passwordError) setPasswordError('');
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError('');

    const next: Record<string, string> = {};
    if (!passwordData.currentPassword) next.currentPassword = 'Enter your current password.';
    if (passwordData.newPassword.length < 6) {
      next.newPassword = 'Use at least 6 characters.';
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }

    setPasswordErrors(next);
    if (Object.keys(next).length > 0) return;

    setPasswordSaving(true);

    try {
      await authAPI.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      toast.success('Password changed', 'Your password was updated successfully.');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setPasswordError(getErrorMessage(error, 'Unable to change your password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, security and appearance preferences."
      />

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <SettingsSection
            title="Profile"
            description="Your name and regional preferences."
            icon={User}
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-base font-bold text-primary-strong">
                {getInitials(user?.name || user?.email || '?')}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {user?.name || 'Your account'}
                </p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
            </div>

            {profileError && (
              <Alert tone="error" className="mb-4">
                {profileError}
              </Alert>
            )}

            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <Input
                label="Name"
                value={formData.name}
                onChange={(event) => updateProfileField('name', event.target.value)}
                placeholder="Your name"
                required
                disabled={profileSaving}
                autoComplete="name"
              />

              <Input label="Email" value={user?.email || ''} disabled readOnly />
              <p className="-mt-2 text-xs text-muted">Email cannot be changed.</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Currency"
                  value={formData.currency}
                  onChange={(event) => updateProfileField('currency', event.target.value)}
                  disabled={profileSaving}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency.code} value={currency.code}>
                      {currency.symbol} {currency.name} ({currency.code})
                    </option>
                  ))}
                </Select>

                <Select
                  label="Language"
                  value={formData.language}
                  onChange={(event) => updateProfileField('language', event.target.value)}
                  disabled={profileSaving}
                >
                  {LANGUAGES.map((language) => (
                    <option key={language.value} value={language.value}>
                      {language.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" loading={profileSaving}>
                  <Save aria-hidden="true" className="h-4 w-4" />
                  Save changes
                </Button>
              </div>
            </form>
          </SettingsSection>

          <SettingsSection
            title="Password"
            description="Use at least 6 characters for your new password."
            icon={KeyRound}
          >
            {passwordError && (
              <Alert tone="error" className="mb-4">
                {passwordError}
              </Alert>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <Input
                label="Current password"
                type="password"
                value={passwordData.currentPassword}
                onChange={(event) => updatePasswordField('currentPassword', event.target.value)}
                error={passwordErrors.currentPassword}
                required
                disabled={passwordSaving}
                autoComplete="current-password"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="New password"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(event) => updatePasswordField('newPassword', event.target.value)}
                  error={passwordErrors.newPassword}
                  hint="Minimum 6 characters"
                  required
                  disabled={passwordSaving}
                  autoComplete="new-password"
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(event) => updatePasswordField('confirmPassword', event.target.value)}
                  error={passwordErrors.confirmPassword}
                  required
                  disabled={passwordSaving}
                  autoComplete="new-password"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" loading={passwordSaving}>
                  Change password
                </Button>
              </div>
            </form>
          </SettingsSection>
        </div>

        <div className="space-y-5">
          <SettingsSection
            title="Appearance"
            description="Choose how the app looks on this device."
            icon={Moon}
          >
            <SegmentedControl
              ariaLabel="Theme"
              options={THEME_OPTIONS}
              value={theme}
              onChange={setTheme}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {theme === 'system'
                ? 'Following your device’s light/dark preference.'
                : `Using the ${theme} theme.`}{' '}
              Your choice is saved on this device.
            </p>
          </SettingsSection>

          <SettingsSection
            title="Regional"
            description="Formats used for currency and language across the app."
            icon={Languages}
          >
            <dl className="divide-y divide-line">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-sm text-muted">Currency</dt>
                <dd className="text-sm font-semibold text-ink">
                  {CURRENCIES.find((c) => c.code === formData.currency)?.name ?? formData.currency}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-sm text-muted">Language</dt>
                <dd className="text-sm font-semibold text-ink">
                  {LANGUAGES.find((l) => l.value === formData.language)?.label ?? formData.language}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              These are saved with your profile — update them in the Profile section above.
            </p>
          </SettingsSection>

          <SettingsSection
            title="Session"
            description="Sign out of this device."
            icon={LogOut}
          >
            <Button
              variant="outline"
              onClick={logout}
              className={cn('text-danger hover:bg-danger-soft hover:text-danger')}
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Log out
            </Button>
          </SettingsSection>
        </div>
      </div>
    </div>
  );
};

export default Settings;
