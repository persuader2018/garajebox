# GarajeBox

Aplicación web, PWA y Android (Capacitor) para gestionar de forma integral coches, motos y cualquier vehículo.

## Puesta en marcha en local

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Variables de entorno

Consulta `.env.example`. **Nunca** subas `.env.local` ni claves reales al repositorio.

- `GEMINI_API_KEY`: clave para los módulos IA PRO (Guía DIY, Pólizas, Diagnóstico de averías, Escáner de tickets, Pasaporte y Tasación).
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`: sincronización multi-dispositivo y pasaportes públicos (esquema en `supabase/schema.sql`).
- `STRIPE_SECRET_KEY`: clave de prueba (`sk_test_...`) para la suscripción PRO (3 meses gratis, luego 2,99 €/mes).
