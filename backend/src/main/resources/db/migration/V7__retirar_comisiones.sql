-- El ingreso de la bodega es lo que se cobra en cada entrada y salida (precio por bulto x bultos).
-- Ya no existen comisiones porcentuales: se retiran sus parametros y las tablas que las guardaban.
DELETE FROM app_parameter WHERE param_key IN ('ENTRY_COMMISSION_RATE', 'EXIT_COMMISSION_RATE');
DROP TABLE IF EXISTS exit_charge;
DROP TABLE IF EXISTS entry_charge;
