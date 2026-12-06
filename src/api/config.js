export const API_ORIGIN = (import.meta.env?.VITE_API_ORIGIN || 'https://re.simonwithoutgarfunkle.fr').replace(/\/+$/, '');

export const API_BASE_URL = import.meta.env?.DEV ? '' : API_ORIGIN;
