export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  });

export const html = (body, status = 200) =>
  new Response(body, {
    status,
    headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' }
  });

/** Reads a JSON body, or null when it is missing, malformed or too long. */
export async function readJson(req, maxLength) {
  const text = await req.text();
  if (text.length > maxLength) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const isDate = (value) => /^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(value);
