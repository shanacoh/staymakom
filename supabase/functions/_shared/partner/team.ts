// À qui écrire côté équipe STAYMAKOM.

// deno-lint-ignore no-explicit-any
type Client = any;

/** L'adresse de l'équipe : le réglage du serveur, sinon les comptes admin. */
export async function teamRecipients(supabase: Client): Promise<string[]> {
  const configured = Deno.env.get("PARTNER_TEAM_EMAIL");
  if (configured) return [configured];
  const { data: admins } = await supabase.from("user_roles").select("user_id").eq("role", "admin").limit(5);
  const emails: string[] = [];
  for (const row of admins ?? []) {
    const { data } = await supabase.auth.admin.getUserById(row.user_id);
    if (data?.user?.email) emails.push(data.user.email);
  }
  return emails;
}
