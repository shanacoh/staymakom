// Programme de test fermé (01/12/2026) : il envoyait un email à n'importe quelle adresse, avec un lien libre.
Deno.serve(() => new Response('Gone', { status: 410 }));
