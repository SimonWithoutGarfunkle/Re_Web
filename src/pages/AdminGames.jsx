import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Container, Tab, Tabs, Typography } from '@mui/material';
import { getGameAdminAccess } from '../api/gameAdmin';
import GameCatalogEditor from '../components/admin/GameCatalogEditor';

export default function AdminGames() {
  const token = localStorage.getItem('token');
  const [access, setAccess] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [kind, setKind] = useState('poster');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    getGameAdminAccess().then(
      data => { if (active) { setAccess(data); setError(''); } },
      err => { if (active) setError(err.message); },
    );
    return () => { active = false; };
  }, [token, attempt]);

  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy]);

  if (!token) return <Navigate to="/login" replace />;
  const changeTab = (_event, value) => {
    if (busy || (dirty && !window.confirm('Abandonner les modifications non enregistrées ?'))) return;
    setDirty(false);
    setKind(value);
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
      <Typography variant="h4" component="h1" gutterBottom>Administration des jeux</Typography>
      <Button component={Link} to="/profile" disabled={busy}
        onClick={event => { if (dirty && !window.confirm('Abandonner les modifications non enregistrées ?')) event.preventDefault(); }}>
        Retour à mon compte
      </Button>
      {error ? (
        <Alert severity="error" sx={{ my: 3 }} action={<Button onClick={() => setAttempt(value => value + 1)}>Réessayer</Button>}>{error}</Alert>
      ) : !access ? (
        <CircularProgress aria-label="Vérification des droits" sx={{ display: 'block', my: 3 }} />
      ) : !access.canManageGames ? (
        <Alert severity="warning" sx={{ my: 3 }}>Cet espace est réservé aux emails autorisés et vérifiés.</Alert>
      ) : (
        <>
          <Typography color="text.secondary" sx={{ my: 2 }}>
            Les changements s’appliquent aux nouvelles parties. Les parties commencées conservent leurs questions et leurs images.
          </Typography>
          <Tabs value={kind} onChange={changeTab} aria-label="Jeu à administrer" sx={{ mb: 3 }}>
            <Tab id="tab-poster" aria-controls="panel-poster" value="poster" label="MoviePoster" disabled={busy} />
            <Tab id="tab-year" aria-controls="panel-year" value="year" label="MovieYear" disabled={busy} />
          </Tabs>
          <Box role="tabpanel" id={`panel-${kind}`} aria-labelledby={`tab-${kind}`}>
            <GameCatalogEditor key={kind} kind={kind} bounds={access} onDirty={setDirty} onBusy={setBusy} />
          </Box>
        </>
      )}
    </Container>
  );
}
