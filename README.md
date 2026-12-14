# Momento Familiar (Vercel)

Prototipo del proyecto familiar. La página es estática (`index.html`) y el asistente de IA corre en una función serverless (`api/asistente.js`) que llama a la API de Anthropic. La clave nunca va en el navegador.

## Subir a Vercel
1. Sube esta carpeta a un repositorio de GitHub (o usa `vercel` desde la carpeta).
2. En vercel.com: Add New > Project > importa el repositorio. No hace falta configurar nada más (Framework: Other).
3. En Settings > Environment Variables agrega:
   - `ANTHROPIC_API_KEY` = tu clave de console.anthropic.com (obligatoria)
   - `ACCESS_CODE` = un código para que solo tu familia use la función (opcional)
   - `ANTHROPIC_MODEL` = otro modelo si quieres (por defecto `claude-haiku-5-5`)
4. Deploy. Si cambias variables, vuelve a desplegar.

## Qué recibe el modelo
Solo los horarios libres (día y hora), el número de semana y cuántas sugerencias aceptó la familia. Ningún nombre, mensaje ni dato de menores. Si la IA falla, la app usa preguntas predefinidas.

## Importante
Las respuestas del cuestionario se guardan en el navegador de cada celular. Para el estudio, llénenlo en un solo dispositivo y exporten el CSV desde Resultados.
