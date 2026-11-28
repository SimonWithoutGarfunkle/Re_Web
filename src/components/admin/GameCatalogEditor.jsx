import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, MenuItem,
  Paper, Stack, TextField, Typography,
} from '@mui/material';
import {
  createGameCatalog, deactivateGameQuestion, listGameCatalogs, reorderGameQuestions,
  saveGameQuestion, updateGameCatalog,
} from '../../api/gameAdmin';
import GameQuestionForm from './GameQuestionForm';

function CatalogForm({ catalog, kind, busy, onDirty, onSave }) {
  const [code, setCode] = useState(catalog?.code || '');
  const [name, setName] = useState(catalog?.name || '');
  const [description, setDescription] = useState(catalog?.description || '');
  const [isActive, setIsActive] = useState(catalog?.isActive ?? true);
  const change = setter => event => { setter(event.target.value); onDirty(true); };
  return (
    <Box component="form" onSubmit={event => { event.preventDefault(); void onSave({ ...(catalog ? { isActive } : { code }), name, description }); }}>
      <Stack spacing={2}>
        <Typography variant="h6">{catalog ? 'Paramètres du catalogue' : 'Nouveau catalogue MovieYear'}</Typography>
        {!catalog && <TextField label="Code" required value={code} onChange={change(setCode)} disabled={busy}
          slotProps={{ htmlInput: { maxLength: 16, pattern: '[a-z0-9-]+' } }} />}
        <TextField label="Nom" required value={name} onChange={change(setName)} disabled={busy}
          slotProps={{ htmlInput: { maxLength: kind === 'year' ? 70 : 100 } }} />
        <TextField label="Description" required multiline minRows={2} value={description} onChange={change(setDescription)} disabled={busy} />
        {catalog && <FormControlLabel label="Catalogue actif" control={<Checkbox checked={isActive} disabled={busy}
          onChange={event => { setIsActive(event.target.checked); onDirty(true); }} />} />}
        <Button type="submit" variant="contained" disabled={busy}>Enregistrer le catalogue</Button>
      </Stack>
    </Box>
  );
}

export default function GameCatalogEditor({ kind, bounds, onDirty, onBusy }) {
  const [catalogs, setCatalogs] = useState([]);
  const [catalogCode, setCatalogCode] = useState('');
  const [questionCode, setQuestionCode] = useState(null);
  const [mode, setMode] = useState('question');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [needsReload, setNeedsReload] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const catalog = catalogs.find(value => value.code === catalogCode);
  const question = catalog?.questions.find(value => value.code === questionCode) || null;

  useEffect(() => {
    let active = true;
    listGameCatalogs(kind).then(
      data => {
        if (active) {
          setCatalogs(data);
          setCatalogCode(current => data.some(value => value.code === current) ? current : data[0]?.code || '');
          setError('');
          setNeedsReload(false);
          setRevision(value => value + 1);
          setLoading(false);
        }
      },
      err => { if (active) { setError(err.message); setLoading(false); } },
    );
    return () => { active = false; };
  }, [kind, attempt]);

  const markDirty = value => { setDirty(value); onDirty(value); };
  const markBusy = value => { setBusy(value); onBusy(value); };
  const select = callback => {
    if (busy || (dirty && !window.confirm('Abandonner les modifications non enregistrées ?'))) return;
    markDirty(false);
    setSuccess('');
    setRevision(value => value + 1);
    callback();
  };

  const mutate = async (operation, message, nextSelection) => {
    markBusy(true);
    setError('');
    setSuccess('');
    let saved = false;
    try {
      const result = await operation();
      saved = true;
      markDirty(false);
      if (nextSelection) nextSelection(result);
      const data = await listGameCatalogs(kind);
      setCatalogs(data);
      setRevision(value => value + 1);
      setSuccess(message);
    } catch (err) {
      setNeedsReload(saved);
      setError(saved ? `Modification enregistrée, mais la liste n’a pas pu être rechargée : ${err.message}` : err.message);
    } finally {
      markBusy(false);
    }
  };

  const move = (index, delta) => {
    const codes = catalog.questions.map(value => value.code);
    [codes[index], codes[index + delta]] = [codes[index + delta], codes[index]];
    void mutate(() => reorderGameQuestions(kind, catalog.code, codes), 'Ordre des questions enregistré.');
  };

  if (loading) return <CircularProgress aria-label="Chargement des catalogues" />;
  if (needsReload) return <Alert severity="error"
    action={<Button onClick={() => setAttempt(value => value + 1)}>Recharger</Button>}>{error}</Alert>;
  return (
    <Stack spacing={3}>
      {error && <Alert severity="error" action={<Button disabled={busy} onClick={() => setAttempt(value => value + 1)}>Recharger</Button>}>{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        {catalogs.length > 0 && <TextField select label="Catalogue" value={catalogCode} disabled={busy} sx={{ minWidth: 240 }}
          onChange={event => select(() => { setCatalogCode(event.target.value); setQuestionCode(null); setMode('question'); })}>
          {catalogs.map(value => <MenuItem key={value.code} value={value.code}>{value.name}{!value.isActive && ' (inactif)'}</MenuItem>)}
        </TextField>}
        {catalog && <Button disabled={busy} onClick={() => select(() => setMode('catalog'))}>Paramètres du catalogue</Button>}
        {kind === 'year' && <Button disabled={busy} onClick={() => select(() => setMode('newCatalog'))}>Nouveau catalogue</Button>}
      </Stack>
      {!catalogs.length && <Alert severity="info">
        Aucun catalogue. {kind === 'poster' ? 'Importe les catalogues initiaux France et International côté backend.' : 'Crée un catalogue pour ajouter des questions.'}
      </Alert>}
      {mode !== 'question' ? (
        <Paper sx={{ p: { xs: 2, md: 3 } }}>
          <CatalogForm key={`${mode}-${catalogCode}-${revision}`} catalog={mode === 'catalog' ? catalog : null}
            kind={kind} busy={busy} onDirty={markDirty}
            onSave={payload => mutate(
              () => mode === 'catalog' ? updateGameCatalog(kind, catalogCode, payload) : createGameCatalog(kind, payload),
              'Catalogue enregistré.',
              result => { setCatalogCode(result.code); setQuestionCode(null); setMode('question'); },
            )} />
          <Button sx={{ mt: 2 }} disabled={busy} onClick={() => select(() => setMode('question'))}>Retour aux questions</Button>
        </Paper>
      ) : catalog && (
        <>
          {!catalog.isActive && <Alert severity="warning">Ce catalogue est désactivé : aucune nouvelle partie ne peut y commencer.</Alert>}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(240px, 1fr) minmax(0, 2fr)' }, gap: 3 }}>
            <Paper sx={{ p: 2, alignSelf: 'start' }}>
              <Typography variant="h6" component="h2" gutterBottom>Questions ({catalog.questions.length})</Typography>
              <Button fullWidth variant="outlined" disabled={busy} sx={{ mb: 2 }}
                onClick={() => select(() => setQuestionCode(null))}>Ajouter une question</Button>
              <Stack spacing={2}>
                {catalog.questions.map((value, index) => (
                  <Box key={value.code} sx={{ p: 1.5, border: '1px solid', borderColor: value.code === questionCode ? 'secondary.main' : 'divider', borderRadius: 1 }}>
                    <Typography sx={{ overflowWrap: 'anywhere' }}>{index + 1}. {value.code}</Typography>
                    <Typography variant="body2" color="text.secondary">{value.isActive ? 'Active' : 'Désactivée'}{kind === 'year' ? ` · ${value.releaseYear}` : ''}</Typography>
                    <Stack direction="row" flexWrap="wrap">
                      <Button size="small" disabled={busy} onClick={() => select(() => setQuestionCode(value.code))}>Modifier</Button>
                      <Button size="small" aria-label={`Monter ${value.code}`} disabled={busy || dirty || index === 0} onClick={() => move(index, -1)}>↑</Button>
                      <Button size="small" aria-label={`Descendre ${value.code}`} disabled={busy || dirty || index === catalog.questions.length - 1} onClick={() => move(index, 1)}>↓</Button>
                      {value.isActive && <Button size="small" color="warning" disabled={busy || dirty}
                        onClick={() => {
                          if (window.confirm(`Désactiver la question ${value.code} pour les nouvelles parties ?`)) {
                            void mutate(() => deactivateGameQuestion(kind, catalogCode, value.code), 'Question désactivée.');
                          }
                        }}>Désactiver</Button>}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Paper>
            <Paper sx={{ p: { xs: 2, md: 3 } }}>
              <GameQuestionForm key={`${catalogCode}-${questionCode}-${revision}`} kind={kind} question={question}
                bounds={bounds} busy={busy} onDirty={markDirty} onBusy={markBusy}
                onSave={payload => mutate(
                  () => saveGameQuestion(kind, catalogCode, question?.code, payload),
                  'Question enregistrée.',
                  result => setQuestionCode(result.code),
                )} />
            </Paper>
          </Box>
        </>
      )}
    </Stack>
  );
}
