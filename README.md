# WePink

Tienda digital con reservas, pagos por QR + comprobante, rifas con cartilla y
un panel móvil ("Mi tienda") para la vendedora.

- **Stack:** Next.js 16 (App Router), TypeScript estricto, Tailwind CSS,
  `next-themes`, `lucide-react` y Supabase.
- **Moneda:** Bs. · **Zona horaria:** `America/La_Paz`.
- **Reglas del proyecto:** ver [`AGENTS.md`](./AGENTS.md).

## 1. Variables de entorno

Copia `.env.example` a `.env.local` y completa:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

> La `service_role`/`sb_secret_` solo se usa en el servidor. Nunca debe llevar
> el prefijo `NEXT_PUBLIC_`.

## 2. Preparar Supabase (una sola vez)

1. Abre **Supabase → SQL Editor**.
2. Pega y ejecuta todo `supabase/aplicar_todo.sql`.
   (Si cambias las migraciones, regenera el archivo con `npm run db:combinar`.)
   > Si la base ya tenía tablas de una versión anterior (y están vacías),
   > ejecuta primero `supabase/0000_reparar_esquema.sql` y luego
   > `aplicar_todo.sql`.
3. En **Authentication → Users → Add user**, crea la cuenta de Cami (cami@gmail.com) con
   correo y clave (marca *Auto Confirm User*).
4. Edita el correo en `supabase/crear_admin.sql` y ejecútalo para darle acceso.
5. Si instalaste antes de la Fase 2, ejecuta `supabase/migrations/0005_ajustes_fase2.sql`
    para dejar el WhatsApp real (`59178284407`).
6. Opcional: ejecuta `supabase/tests/pruebas_fase1.sql` para comprobar stock,
   doble reserva, rifas, pagos, entrega y vencimiento. Termina en `ROLLBACK`,
   así que no deja datos.

Buckets creados automáticamente:

- `catalogo` (público): fotos de productos, logo y QR.
- `comprobantes` (privado): solo se leen con URL firmada desde el panel.

## 3. Correr en el celular

```bash
npm run dev -- --hostname 0.0.0.0
```

En el celular, conectado al mismo WiFi, abre `http://IP-DE-TU-PC:3000`.
La IP la ves con `ip addr` (Linux) o `ipconfig` (Windows).

- Tienda: `/`
- Catálogo: `/catalogo`
- Ficha de producto: `/catalogo/nombre-del-producto`
- Panel: `/mi-tienda` (redirige a `/mi-tienda/entrar`)

## 4. Comandos

```bash
npm run dev          # desarrollo
npm run build        # build de producción
npm run lint         # eslint
npm run typecheck    # TypeScript estricto
npm run db:combinar  # une las migraciones en supabase/aplicar_todo.sql
```

## Fases

1. **Base y BD** ✅ esquema, RPCs, Storage, seed, accesos y protección.
2. **Tienda pública** ✅ catálogo, búsqueda, categorías, "Por encargo", ficha
   con fotos ampliables, WhatsApp y tema desde `theme_config`.
3. Reservas y QR.
4. Panel "Mi tienda".
5. Rifas y cartilla.
6. Generador de publicaciones.
