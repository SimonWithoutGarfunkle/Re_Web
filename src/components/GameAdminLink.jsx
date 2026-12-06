import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import { getGameAdminAccess } from '../api/gameAdmin';

export default function GameAdminLink() {
  const [access, setAccess] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getGameAdminAccess().then(
      data => { if (active) { setAccess(data.canManageGames); setError(''); } },
      err => { if (active) setError(err.message); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (error) {
    return (
      <Alert severity="warning" sx={{ mb: 3 }} action={<Button onClick={() => setAttempt(value => value + 1)}>Réessayer</Button>}>
        Vérification de l’accès administrateur impossible : {error}
      </Alert>
    );
  }
  if (!access) return null;
  return (
    <Box sx={{ textAlign: 'center', mb: 3 }}>
      <Button component={Link} to="/admin/games" variant="outlined" color="secondary">
        Administrer les jeux
      </Button>
    </Box>
  );
}
