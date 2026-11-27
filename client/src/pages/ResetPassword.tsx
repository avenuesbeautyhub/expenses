import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { authAPI } from '../services/api';
import { AuthShell } from '../components/auth/AuthShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { getApiErrorMessage } from '../utils/errors';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => navigate('/login', { replace: true }), 3000);
    return () => window.clearTimeout(timer);
  }, [success, navigate]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    setConfirmError('');

    if (!token) {
      setFormError('This reset link is missing its token. Request a new link to continue.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setConfirmError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await authAPI.resetPassword({ token, newPassword });
      setSuccess(true);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Unable to reset your password. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((current) => !current)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      aria-pressed={showPassword}
      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
    >
      {showPassword ? (
        <EyeOff aria-hidden="true" className="h-4 w-4" />
      ) : (
        <Eye aria-hidden="true" className="h-4 w-4" />
      )}
    </button>
  );

  if (success) {
    return (
      <AuthShell
        eyebrow="All set"
        title="Password updated"
        description="Your new password is ready. You can sign in with it now."
      >
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success-soft text-success">
            <CheckCircle2 aria-hidden="true" className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-xl font-semibold text-ink">You are good to go</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Redirecting you to the sign-in page…
          </p>
          <Button className="mt-5 w-full" size="lg" onClick={() => navigate('/login', { replace: true })}>
            Go to sign in
          </Button>
        </div>
      </AuthShell>
    );
  }

  if (!token) {
    return (
      <AuthShell
        eyebrow="Password help"
        title="This reset link is incomplete"
        description="The link is missing its reset token, so there is nothing to verify."
        footer={
          <p>
            <Link to="/login" className="link">
              Back to sign in
            </Link>
          </p>
        }
      >
        <Alert tone="error" title="Request a new link">
          Reset links include a token that may have been removed when the address was copied.
        </Alert>
        <Link to="/forgot-password" className="btn btn-primary mt-4 w-full">
          <KeyRound aria-hidden="true" className="h-4 w-4" />
          Request a new reset link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Password help"
      title="Choose a new password"
      description="Use at least 6 characters. You will sign in with the new password from now on."
      footer={
        <p>
          <Link to="/login" className="link">
            Back to sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}

        <Input
          label="New password"
          type={showPassword ? 'text' : 'password'}
          value={newPassword}
          onChange={(event) => {
            setNewPassword(event.target.value);
            if (confirmError) setConfirmError('');
          }}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          autoFocus
          required
          minLength={6}
          disabled={loading}
          trailing={passwordToggle}
        />

        <Input
          label="Confirm new password"
          type={showPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            if (confirmError) setConfirmError('');
          }}
          placeholder="Repeat your new password"
          autoComplete="new-password"
          required
          minLength={6}
          error={confirmError}
          disabled={loading}
          trailing={passwordToggle}
        />

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Reset password
        </Button>
      </form>
    </AuthShell>
  );
};

export default ResetPassword;
