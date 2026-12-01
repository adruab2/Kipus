const PALABRAS_PROHIBIDAS = [
  'estafa',
  'fraude',
  'apuestas',
  'casino',
  'pornografia',
  'porno',
  'xxx',
  'drogas',
  'narcoticos',
  'armas',
  'explosivos',
  'sicariato',
  'extorsion',
  'lavado de dinero',
  'pirateria',
  'hackeo',
  'phishing',
  'odio',
  'racismo',
  'violencia',
  'maltrato',
  'insulto',
  'idiota',
  'imbecil',
  'mierda',
  'puta',
  'carajo',
  'spam',
];

const normalizarTexto = (texto = '') =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function validarContenidoTaller({
  titulo = '',
  categoria = '',
  ubicacionNombre = '',
  acercaDe = '',
  consejo = '',
}) {
  const textoCompleto = normalizarTexto(
    `${titulo} ${categoria} ${ubicacionNombre} ${acercaDe} ${consejo}`
  );

  for (const palabra of PALABRAS_PROHIBIDAS) {
    const regex = new RegExp(`\\b${normalizarTexto(palabra)}\\b`, 'i');
    if (regex.test(textoCompleto)) {
      return {
        valido: false,
        mensaje: `El anuncio contiene términos no permitidos por las normas de la comunidad ("${palabra}"). Por favor corrígelo antes de publicar.`,
      };
    }
  }

  return { valido: true };
}