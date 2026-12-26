import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, TextField, Typography,
} from '@mui/material';
import { useAuth } from '../contexts/use-auth';
import { authErrorMessage } from '../auth/errors';

export default function VerifyEmailPage() {
  const { confirmSignup, resendCode } = useAuth();
  const navigate = useNavigate();
  const email = useLocation().state?.email;
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Signing in again leads back here with the email if it is still unconfirmed
  if (!email) return <Navigate to="/login" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const signedIn = await confirmSignup(email, code.trim());
      navigate(signedIn ? '/' : '/login', { replace: true });
    } catch (err) {
      setError(authErrorMessage(err, 'Verification failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    try {
      await resendCode(email);
      setInfo('We sent you a new code.');
    } catch (err) {
      setError(authErrorMessage(err, 'Could not send a new code. Please try again.'));
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default' }}>
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h5" fontWeight={700} mb={2}>Verify your email</Typography>
          <Typography color="text.secondary" mb={3}>
            Enter the verification code we sent to <strong>{email}</strong>.
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {info && <Alert severity="success" sx={{ mb: 2 }}>{info}</Alert>}
          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <TextField
              label="Verification code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              autoFocus
              slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'one-time-code' } }}
            />
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Verifying…' : 'Verify'}
            </Button>
            <Button variant="text" onClick={handleResend}>Resend code</Button>
            <Button variant="text" color="inherit" onClick={() => navigate('/login')}>Back to sign in</Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
