-- Seguridad: activa RLS (Row Level Security) en las tablas del negocio.
-- Supabase expone las tablas del esquema public por su API publica. Sin RLS, quien tuviera la
-- clave publica (anon) podria leerlas. Con RLS activo y SIN politicas, esa API no ve nada.
-- El backend NO se afecta: se conecta con el rol postgres, que ignora RLS.
-- El bloque revisa que cada tabla exista (Hibernate las crea al arrancar) antes de tocarla.
DO $$
DECLARE
    t text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'farmer', 'trader', 'product_base', 'product_classification', 'lot',
        'entry_movement', 'entry_charge', 'exit_movement', 'exit_charge', 'expense'
    ]
    LOOP
        IF to_regclass('public.' || t) IS NOT NULL THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
        END IF;
    END LOOP;
END
$$;
