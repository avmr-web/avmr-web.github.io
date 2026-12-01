# Planner 2027

Site do planner da Ana: https://avmr-web.github.io

- `index.html` é gerado a partir do artifact do Claude com `node tools/build.mjs <artifact.html> .` (copia o CSS e o app sem mudar nada, e não copia dados pessoais).
- `sync.js`: login (Supabase Auth, e-mail e senha) e salvamento do estado na tabela `public.planner` (uma linha por usuária, JSON em `data`, `version` para detectar conflito).
- `schema.sql`: tabela, RLS e a função `save_planner`.
- `config.js`: URL e chave publishable do Supabase (públicas por design).

## Adicionar coisas direto no banco (SQL editor do Supabase)
Mude `data` e some 1 em `version`, sem mexer em `data.updated` (assim o app mescla com mudanças locais). Exemplo, nova tarefa:

```sql
update public.planner
set data = jsonb_set(data, '{events}', coalesce(data->'events','[]') || jsonb_build_array(jsonb_build_object(
      'id', substr(md5(random()::text),1,7), 't','Prova de física', 'd','2027-03-15', 'h','08:00', 'c','prova', 'done',false, 'nota','')) ),
    version = version + 1, updated_at = now();
```
