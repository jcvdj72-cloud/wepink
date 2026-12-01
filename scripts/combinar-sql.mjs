// Une las migraciones en un solo archivo para pegar en el SQL Editor.
// Uso: npm run db:combinar
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const files = [
  "0001_esquema.sql",
  "0002_funciones.sql",
  "0003_storage.sql",
  "0004_seed.sql",
  "0005_ajustes_fase2.sql",
  "0006_grants_publicos.sql",
  "0007_grants_privados.sql",
  "0008_grants_escritura.sql",
  "0009_limpiar_productos.sql",
  "0010_catalogo_real.sql",
  "0011_reserva_rifas.sql",
  "0012_rifas_personalizacion.sql",
  "0013_expiracion_grant.sql",
  "0014_compras_gastos.sql",
  "0015_sorteo_rifas.sql",
  "0016_vista_rifas_fechas.sql",
];

const parts = files.map((file) => {
  const content = readFileSync(join(root, "supabase", "migrations", file), "utf8");
  return `-- ===== ${file} =====\n\n${content.trim()}\n`;
});

const header = `-- ============================================================
-- WePink — Fase 1 (archivo combinado)
-- Pega TODO este archivo en el SQL Editor de Supabase y ejecútalo.
-- Luego ejecuta supabase/crear_admin.sql y supabase/tests/pruebas_fase1.sql
-- ============================================================

`;

writeFileSync(join(root, "supabase", "aplicar_todo.sql"), header + parts.join("\n"), "utf8");
console.log("Listo: supabase/aplicar_todo.sql");
