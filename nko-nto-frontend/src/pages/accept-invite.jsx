import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Stack, TextField, Typography,
} from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import { previewInvitation } from '../utils/api';
import { useAuth } from '../contexts/use-auth';
import { authErrorMessage } from '../auth/errors';

export default function AcceptInvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signup, completeRegistration } = useAuth();

  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [previewLoading, setPreviewLoading] = useState(true);

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    previewInvitation(token)
      .then((r) => setPreview(r.data))
      .catch((err) => {
        if (err.response?.status === 410) {
          setPreviewError('This invitation link has already been used or has expired.');
        } else if (err.response?.status === 404) {
          setPreviewError('This invitation link is not valid.');
        } else {
          setPreviewError('Could not load invitation details. Please try again.');
        }
      })
      .finally(() => setPreviewLoading(false));
  }, [token]);

  const showLoading = previewLoading || authLoading;

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (user) {
        await completeRegistration({ name: form.name, inviteToken: token });
        navigate('/');
      } else {
        await signup({ ...form, inviteToken: token });
        navigate('/verify-email', { state: { email: form.email } });
      }
    } catch (err) {
      setError(authErrorMessage(err, 'Sign-up failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default' }}>
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
            <Box component="img" src="/nko-nto-logo.png" alt="nko-nto" sx={{ height: 120 }} />
          </Box>

          {showLoading && (
            <Stack alignItems="center" py={2}>
              <CircularProgress size={32} />
            </Stack>
          )}

          {!showLoading && previewError && (
            <Alert severity="error">{previewError}</Alert>
          )}

          {!showLoading && preview && profile && (
            <Alert severity="info">You already belong to a company. Sign out to accept this invitation with another account.</Alert>
          )}

          {!showLoading && preview && !profile && (
            <>
              <Typography variant="h5" fontWeight={700} mb={1}>You've been invited</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                <BusinessIcon color="action" fontSize="small" />
                <Typography color="text.secondary">
                  Joining <strong>{preview.companyName}</strong>
                </Typography>
              </Box>

              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

              <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField label="Full name" value={form.name} onChange={set('name')} required autoFocus />
                {!user && (
                  <>
                    <TextField label="Email" type="email" value={form.email} onChange={set('email')} required />
                    <TextField
                      label="Password"
                      type="password"
                      value={form.password}
                      onChange={set('password')}
                      required
                      helperText="At least 8 characters"
                      inputProps={{ minLength: 8 }}
                    />
                  </>
                )}
                <Button type="submit" variant="contained" size="large" disabled={loading}>
                  {loading ? 'Creating account…' : `Join ${preview.companyName}`}
                </Button>
              </Box>
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
