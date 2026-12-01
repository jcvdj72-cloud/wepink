## Reglas del Proyecto — WePink

## 1. Contexto, Idioma y Principio Rector
- Proyecto: Tienda digital pública, reservas/pagos por QR + comprobante, rifas con cartilla y generador de publicaciones, más el panel móvil ("Mi tienda") para **WePink** (vendedora independiente de cuidado capilar y belleza).
- Usuaria administradora: perfil no técnico, opera desde su celular, usa WhatsApp y toma capturas de pantalla para estados.
- Idioma y formato: toda la interfaz en español cotidiano (evitar términos como *dashboard*, *CRM* o *inventario*). Moneda en **Bs.** y zona horaria **`America/La_Paz`**.
- Regla de oro: si una tarea común supera **3 pasos**, revisa y simplifica el flujo. Diseño *mobile-first*, botones grandes, lenguaje claro y un objetivo claro por pantalla.
- Fuera de alcance en V1 / MVP: pasarela de pagos automática, automatización de WhatsApp, notificaciones push y visualización 3D.

## 2. Stack Tecnológico
- **Frontend:** Next.js (App Router) + **TypeScript estricto** + **Tailwind CSS** + `next-themes` + `lucide-react`.
- **Backend / Datos / Archivos:** **Supabase** (PostgreSQL + Auth + Storage).
- **Control de versiones y despliegue:** Git / GitHub y Vercel.

## 3. Diseño de Base de Datos y Lógica Transaccional
Respetar el esquema acordado (`store_settings`, `categories`, `products`, `raffles`, `raffle_numbers`, `reservations`, `reservation_items`, `payment_proofs`, `publication_posts`, `admin_users` y la vista `public_raffle_board`):
- **Sin triggers en BD:** la lógica de creación de números de rifa, reserva atómica de ítems (con bloqueo y sin doble reserva), cancelación (liberando números y stock, salvo `"Por encargo"`), confirmación de pago, marcado de entrega, expiración por `reservation_ttl_minutes` y actualización de `updated_at` debe implementarse mediante **funciones RPC transaccionales (`SECURITY DEFINER`)** o lógica de servidor controlada.
- **Precios y totales:** calcular siempre en servidor/RPC y congelar `unit_price` al momento de reservar.
- **Estados de reserva:** `new` → `pending_payment` → `proof_sent` → `confirmed` → `delivered`; `cancelled` permitido desde cualquier estado antes de `delivered`. `"Confirmar pago"` y `"Entregada"` son acciones separadas.
- **Privacidad y RLS:** las clientas no tienen cuenta. Toda escritura pública pasa por RPCs o rutas de servidor, nunca acceso directo inseguro a tablas sensibles. `reservations`, `reservation_items` y `payment_proofs` son privadas para `is_admin()`. La cartilla pública usa `public_raffle_board`.

## 4. Seguridad, Storage y Modo Captura
- Secretos solo en `.env.local`; la `service_role_key` se usa únicamente en servidor y nunca se expone al cliente.
- **Storage:** bucket público para fotos de productos, logo y QR; bucket privado para comprobantes de pago (acceso mediante URLs firmadas solo para la administradora).
- **Modo captura:** en vistas públicas de catálogo y rifas no deben mostrarse controles de administración. El control para mostrar nombres (`show_buyer_names`, por rifa) vive solo en el panel, de forma discreta, y nunca aparece en la vista pensada para captura.

## 5. Estética, Rendimiento y Forma de Trabajo
- Estética elegante y femenina configurable desde `theme_config` (`#FFF8FA`, `#D4AF37`, rosados, cremas), con efecto *liquid glass* moderado (con *fallback* sólido), animaciones suaves y breves, e imágenes optimizadas (`next/image`).
- **Trabajo por fases:** al terminar cada fase, detenerse y entregar un reporte breve y claro con: qué se hizo, cómo probarlo en el celular y qué queda pendiente, esperando confirmación antes de avanzar.
- **Calidad:** TypeScript estricto, componentes modulares, sin errores de *lint* ni de *build*.