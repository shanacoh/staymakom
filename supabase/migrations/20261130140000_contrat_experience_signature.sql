-- Contrat expérience, version 2 : le dernier paragraphe décrit la signature réelle (au doigt + code reçu
-- par email) au lieu de la case « J'accepte ». Phrase validée par l'avocat de Shana (30/11/2026). Rien d'autre
-- ne change, à part la ligne « Version ». Nouvelle version : l'ancienne reste telle qu'elle a été signée.
do $$
declare
  t public.partner_terms_versions;
  fr text; en text; he text;
begin
  lock table public.partner_terms_versions in share row exclusive mode;
  select * into t from public.partner_terms_versions where kind = 'experience_terms' and published_at is not null order by version desc limit 1;

  fr := replace(t.text_fr, 'En cochant « J''accepte » et en saisissant son nom, le Partenaire confirme avoir lu et accepté les présentes au nom de son entreprise. La date, l''heure et la version acceptée sont enregistrées.',
    'En signant électroniquement et en validant avec le code reçu par email, le Partenaire confirme avoir lu et accepté les présentes au nom de son entreprise. La date, l''heure, la version, l''adresse IP et la signature sont enregistrées.');
  en := replace(t.text_en, 'By ticking "I accept" and entering its name, the Partner confirms that it has read and accepted these terms on behalf of its business. The date, time and accepted version are recorded.',
    'By signing electronically and confirming with the code received by email, the Partner confirms that it has read and accepted these terms on behalf of its business. The date, time, version, IP address and signature are recorded.');
  he := replace(t.text_he, 'בסימון "אני מאשר/ת" והקלדת שמו, השותף מאשר שקרא את התנאים והסכים להם בשם העסק שלו. התאריך, השעה והגרסה המאושרת נשמרים.',
    'בחתימה אלקטרונית ובאישור באמצעות הקוד שהתקבל במייל, השותף מאשר שקרא את התנאים והסכים להם בשם העסק שלו. התאריך, השעה, הגרסה, כתובת ה-IP והחתימה נשמרים.');
  if fr = t.text_fr or en = t.text_en or he = t.text_he then
    raise exception 'phrase introuvable';
  end if;

  fr := replace(fr, 'Version 1, en vigueur le 7 mai 2026.', 'Version 2, en vigueur le 30 novembre 2026.');
  en := replace(en, 'Version 1, effective 7 May 2026.', 'Version 2, effective 30 November 2026.');
  he := replace(he, 'גרסה 1, בתוקף מיום 7 במאי 2026.', 'גרסה 2, בתוקף מיום 30 בנובמבר 2026.');
  if fr !~ 'Version 2' or en !~ 'Version 2' or he !~ 'גרסה 2' then
    raise exception 'ligne de version introuvable';
  end if;

  insert into public.partner_terms_versions (version, kind, text_he, text_en, text_fr, published_at)
  select max(version) + 1, 'experience_terms', he, en, fr, now() from public.partner_terms_versions;
end $$;
