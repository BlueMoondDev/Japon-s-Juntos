-- Corrige el rol de la cuenta docente ya existente en Supabase.
-- Ejecutar una sola vez en Supabase > SQL Editor.
-- No modifica contraseñas, perfiles ni datos de palabras.

update public.profiles
set role = 'teacher', updated_at = now()
where username = 'arrow8b';

-- Comprobación: debe devolver arrow8b | teacher.
select username, role
from public.profiles
where username in ('arrow8b', 'iris_luna')
order by username;
