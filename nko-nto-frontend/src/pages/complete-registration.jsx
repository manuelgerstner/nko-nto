import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, TextField, Typography,
} from '@mui/material';
import { useAuth } from '../contexts/use-auth';

/** Shown to users who can sign in but do not belong to a company yet. */
export default function CompleteRegistrationPage() {
  const { user, profile, loading: authLoading, completeRegistration, logout } = useAuth();
  const [name, setName] = useState(null);
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (authLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (profile) return <Navigate to="/" replace />;

  const nameValue = name ?? user.displayName ?? '';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await completeRegistration({ name: nameValue, companyName });
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default' }}>
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" fontWeight={700} mb={2}>Set up your company</Typography>
          <Typography color="text.secondary" mb={3}>
            Your account does not belong to a company yet. If you were invited to one,
            open your invite link again instead.
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Full name" value={nameValue} onChange={(e) => setName(e.target.value)} required />
            <TextField label="Company name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required autoFocus />
            <Button type="submit" variant="contained" size="large" disabled={loading}>
              {loading ? 'Saving…' : 'Continue'}
            </Button>
            <Button variant="text" color="inherit" onClick={logout}>Sign out</Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
