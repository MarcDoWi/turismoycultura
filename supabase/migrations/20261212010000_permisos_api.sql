-- =============================================================================
-- TurismoYCultura · permisos de la API para las tablas nuevas
--
-- Este proyecto de Supabase no da permisos automáticos a las tablas nuevas,
-- así que sin esto la web no puede leer leyendas ni fiestas, ni enviar
-- mensajes o suscripciones. Lo que cada uno puede hacer lo siguen limitando
-- las políticas RLS de 20261212000000_esquema_completo.sql.
--
-- Se puede ejecutar varias veces.
-- =============================================================================

-- La web lee leyendas y fiestas, y envía mensajes y suscripciones.
grant select on public.leyendas, public.fiestas to anon, authenticated;
grant insert on public.mensajes, public.suscripciones to anon, authenticated;

-- Las funciones de los triggers no deben poder llamarse desde la API.
revoke execute on function public.crear_perfil() from public, anon, authenticated;
revoke execute on function public.sincronizar_email_perfil() from public, anon, authenticated;
