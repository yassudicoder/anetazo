// Vercel Routing Middleware: every request needs the preview username and password
// (set as BASIC_AUTH_USER / BASIC_AUTH_PASSWORD in the Vercel project's environment variables).
// If either variable is missing, nobody gets in.
export default function middleware(request) {
  const [scheme, encoded] = (request.headers.get('authorization') || '').split(' ');
  if (scheme === 'Basic' && encoded) {
    const [user, ...rest] = atob(encoded).split(':');
    if (user === process.env.BASIC_AUTH_USER && rest.join(':') === process.env.BASIC_AUTH_PASSWORD) {
      return; // let the request through to the page
    }
  }
  return new Response('Password required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Anetazo preview", charset="UTF-8"' },
  });
}
