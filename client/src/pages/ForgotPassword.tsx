import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { authAPI } from '../services/api';
import { AuthShell } from '../components/auth/AuthShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { getApiErrorMessage } from '../utils/errors';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [resetToken, setResetToken] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.forgotPassword({ email: email.trim() });
      setResetToken(response.data.resetToken || '');
      setSuccess(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to request a reset link. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const startOver = () => {
    setSuccess(false);
    setResetToken('');
    setEmail('');
    setError('');
  };

  return (
    <AuthShell
      eyebrow="Password help"
      title="Reset your password"
      description="Enter the email address on your account and we will prepare the next step."
      footer={
        <p>
          Remembered it?{' '}
          <Link to="/login" className="link">
            Back to sign in
          </Link>
        </p>
      }
    >
      {success ? (
        <div>
          <div className="text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success-soft text-success">
              <CheckCircle2 aria-hidden="true" className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-xl font-semibold text-ink">Request received</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              We processed the reset request for{' '}
              <span className="font-semibold text-ink">{email}</span>.
            </p>
          </div>

          {resetToken ? (
            <div className="mt-5 space-y-3">
              <Alert tone="info" title="Email delivery is not configured in this build">
                The reset token is returned directly so you can still complete the flow.
              </Alert>
              <Link
                to={`/reset-password?token=${encodeURIComponent(resetToken)}`}
                className="btn btn-primary w-full"
              >
                Continue to reset password
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <Alert tone="info" className="mt-5">
              If an account exists for this address, a reset link will be sent when email delivery
              is configured.
            </Alert>
          )}

          <Button type="button" variant="ghost" className="mt-3 w-full" onClick={startOver}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            autoFocus
            required
            disabled={loading}
          />

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Continue
          </Button>
        </form>
      )}

      <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted">
        <Mail aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
        Keep the reset link private — anyone with it can choose a new password.
      </p>
    </AuthShell>
  );
};

export default ForgotPassword;
