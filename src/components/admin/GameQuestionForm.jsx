import { useState } from 'react';
import {
  Alert, Box, Button, Checkbox, FormControlLabel, FormLabel, Radio, RadioGroup,
  Stack, TextField, Typography,
} from '@mui/material';
import { gamePosterUrl, uploadGameImage } from '../../api/gameAdmin';

function PosterPreview({ path, index }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Alert severity="warning">Affiche {index + 1} inaccessible.</Alert>;
  return <Box component="img" src={gamePosterUrl(path)} alt={`Affiche ${index + 1}`}
    onError={() => setFailed(true)} sx={{ width: 120, height: 170, objectFit: 'contain', borderRadius: 1 }} />;
}

export default function GameQuestionForm({ kind, question, bounds, busy, onSave, onDirty, onBusy }) {
  const isYear = kind === 'year';
  const [code, setCode] = useState(() => question?.code || `q-${crypto.randomUUID().slice(0, 12)}`);
  const [posters, setPosters] = useState(() => isYear ? question?.posterUrls || ['', '', ''] : [question?.posterUrl || '']);
  const [year, setYear] = useState(question?.releaseYear ?? '');
  const [choices, setChoices] = useState(() => question?.choices
    ? [...question.choices].sort((a, b) => a.position - b.position).map(({ code, label, isCorrect }) => ({ code, label, isCorrect }))
    : Array.from({ length: 4 }, (_, index) => ({ code: `choice-${index + 1}`, label: '', isCorrect: index === 0 })));
  const [isActive, setIsActive] = useState(question?.isActive ?? true);
  const [uploading, setUploading] = useState(null);
  const [error, setError] = useState('');
  const disabled = busy || uploading !== null;

  const change = setter => event => { setter(event.target.value); onDirty(true); };
  const upload = async (index, file) => {
    if (!file) return;
    setUploading(index);
    onBusy(true);
    setError('');
    try {
      const path = await uploadGameImage(file);
      setPosters(current => current.map((value, i) => i === index ? path : value));
      onDirty(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(null);
      onBusy(false);
    }
  };

  const submit = async event => {
    event.preventDefault();
    setError('');
    if (posters.some(path => !path)) {
      setError(isYear ? 'Ajoute les trois affiches avant d’enregistrer.' : 'Ajoute une affiche avant d’enregistrer.');
      return;
    }
    const payload = isYear
      ? { releaseYear: Number(year), posterUrls: posters }
      : { posterUrl: posters[0], choices };
    await onSave({ ...payload, ...(question ? { isActive } : { code }) });
  };

  return (
    <Box component="form" onSubmit={submit}>
      <Stack spacing={2.5}>
        <Typography variant="h6" component="h2">{question ? `Modifier ${question.code}` : 'Nouvelle question'}</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Code de la question" value={code} onChange={change(setCode)} disabled={disabled || !!question}
          required fullWidth helperText="Identifiant unique et stable, généré automatiquement."
          slotProps={{ htmlInput: { maxLength: 50, pattern: '[a-z0-9_-]+' } }} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {posters.map((path, index) => (
            <Stack key={index} spacing={1} alignItems="flex-start">
              <Typography>Affiche {index + 1}</Typography>
              {path ? <PosterPreview key={path} path={path} index={index} /> : <Typography color="text.secondary">Aucune image</Typography>}
              <Button component="label" variant="outlined" disabled={disabled}>
                {uploading === index ? 'Envoi en cours…' : path ? 'Remplacer l’image' : 'Ajouter une image'}
                <input type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={disabled}
                  aria-label={`Choisir l’affiche ${index + 1}`}
                  onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void upload(index, file); }} />
              </Button>
            </Stack>
          ))}
        </Box>
        <Typography variant="body2" color="text.secondary">JPEG, PNG ou WebP · 5 Mo maximum · 4096 × 4096 pixels maximum. Enregistre ensuite la question pour lier les images.</Typography>
        {isYear ? (
          <TextField label="Année commune aux trois films" type="number" value={year} onChange={change(setYear)}
            required disabled={disabled} slotProps={{ htmlInput: { min: bounds.minYear, max: bounds.maxYear, step: 1 } }}
            helperText={`De ${bounds.minYear} à ${bounds.maxYear}. Le joueur choisit une année, pas une réponse de QCM.`} />
        ) : (
          <Box>
            <FormLabel id="correct-choice-label">Quatre réponses possibles — coche la bonne réponse</FormLabel>
            <RadioGroup aria-labelledby="correct-choice-label" value={choices.find(choice => choice.isCorrect)?.code ?? ''}
              onChange={event => { setChoices(current => current.map(choice => ({ ...choice, isCorrect: choice.code === event.target.value }))); onDirty(true); }}>
              {choices.map((choice, index) => (
                <Stack key={choice.code} direction="row" alignItems="center" sx={{ mt: 1.5 }}>
                  <FormControlLabel value={choice.code} control={<Radio disabled={disabled} />} label=""
                    aria-label={`Réponse ${index + 1} correcte`} />
                  <TextField label={`Réponse ${index + 1}`} required fullWidth value={choice.label} disabled={disabled}
                    slotProps={{ htmlInput: { maxLength: 150 } }}
                    onChange={event => {
                      setChoices(current => current.map((value, i) => i === index ? { ...value, label: event.target.value } : value));
                      onDirty(true);
                    }} />
                </Stack>
              ))}
            </RadioGroup>
          </Box>
        )}
        {question && <FormControlLabel label="Question active" control={<Checkbox checked={isActive} disabled={disabled}
          onChange={event => { setIsActive(event.target.checked); onDirty(true); }} />} />}
        <Button type="submit" variant="contained" disabled={disabled}>{busy ? 'Enregistrement…' : 'Enregistrer la question'}</Button>
      </Stack>
    </Box>
  );
}
