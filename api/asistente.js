// Función serverless de Vercel. La clave NO va en el navegador: se guarda en la variable de entorno ANTHROPIC_API_KEY.
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function limpiar(body) {
  const slots = Array.isArray(body && body.slots) ? body.slots.slice(0, 3) : [];
  const out = [];
  for (const s of slots) {
    if (!s || !DIAS.includes(s.dia) || !HORA.test(s.desde) || !HORA.test(s.hasta)) return null;
    out.push({ dia: s.dia, desde: s.desde, hasta: s.hasta });
  }
  const semana = Math.min(Math.max(parseInt(body && body.semana, 10) || 1, 1), 12);
  const aceptadas = Math.min(Math.max(parseInt(body && body.aceptadas, 10) || 0, 0), 99);
  return { slots: out, semana, aceptadas };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'Falta ANTHROPIC_API_KEY en Vercel' });
  if (process.env.ACCESS_CODE && req.headers['x-access-code'] !== process.env.ACCESS_CODE)
    return res.status(401).json({ error: 'Código de acceso incorrecto' });

  const d = limpiar(req.body || {});
  if (!d) return res.status(400).json({ error: 'Datos no válidos' });

  // Solo bloques horarios anónimos: ningún nombre, mensaje ni dato de menores llega al modelo.
  const prompt = `Eres el asistente de una app que ayuda a una familia de Ayacucho (Perú) a tener un rato semanal de conversación sin celulares. Es la semana ${d.semana} de 4 de uso. La familia aceptó ${d.aceptadas} sugerencias anteriores.
Horarios libres para todos (anónimos): ${d.slots.length ? d.slots.map(s => `${s.dia} ${s.desde}-${s.hasta}`).join('; ') : 'ninguno disponible'}.
Responde SOLO con JSON válido, sin texto extra, con esta forma:
{"mensaje":"una frase cálida y breve (máx. 25 palabras) que invite a la familia a elegir un horario y dejar los celulares","temas":["tema 1","tema 2","tema 3"]}
Los 3 temas son preguntas distintas, sencillas y respetuosas para conversar entre todas las edades, en español de Perú. No des consejos médicos ni psicológicos, no nombres personas y no menciones pantallas en los temas.`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) return res.status(502).json({ error: 'El modelo no respondió (' + r.status + ')' });
    const j = await r.json();
    const txt = ((j.content || []).find(c => c.type === 'text') || {}).text || '';
    const m = txt.match(/\{[\s\S]*\}/);
    const o = JSON.parse(m ? m[0] : txt);
    const temas = (Array.isArray(o.temas) ? o.temas : []).filter(t => typeof t === 'string').slice(0, 3).map(t => t.slice(0, 160));
    if (temas.length < 3 || typeof o.mensaje !== 'string') throw new Error('formato');
    return res.status(200).json({ mensaje: o.mensaje.slice(0, 220), temas, modelo: MODEL });
  } catch (e) {
    return res.status(502).json({ error: 'No se pudo generar la sugerencia' });
  }
};
