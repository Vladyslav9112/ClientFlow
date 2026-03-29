# NexMart Platform

Сучасна CRM-система для управління клієнтами, завданнями, фінансами та записами.

## Особливості

- 📊 **Dashboard** - Загальна статистика та аналітика
- 👥 **Клієнти** - Управління базою клієнтів
- 📅 **Записи** - Календар та управління зустрічами
- ✅ **Завдання** - Kanban-дошка з drag & drop
- 💰 **Фінанси** - Облік транзакцій та доходів
- ⚙️ **Налаштування** - Профіль та workspace

## Технології

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS, Framer Motion
- **UI Components**: Radix UI
- **State**: Zustand
- **Forms**: React Hook Form + Zod
- **Database**: PostgreSQL + Prisma
- **Auth**: JWT
- **Charts**: Recharts
- **Drag & Drop**: @dnd-kit

## Локальний запуск

1. Клонуйте репозиторій:

```bash
git clone <url>
cd nexmart-platform
```

2. Встановіть залежності:

```bash
npm install
```

3. Налаштуйте змінні середовища:

```bash
cp .env.example .env
```

Відредагуйте `.env` файл з вашими даними:

- `DATABASE_URL` - підключення до PostgreSQL
- `JWT_SECRET` - секретний ключ для JWT (мінімум 32 символи)
- `NEXT_PUBLIC_APP_URL` - URL вашого додатку

4. Налаштуйте базу даних:

```bash
npm run db:push
npm run db:seed
```

5. Запустіть сервер розробки:

```bash
npm run dev
```

Відкрийте [http://localhost:3000](http://localhost:3000)

## Деплой на Vercel

### 1. Підготовка бази даних

Створіть PostgreSQL базу даних (рекомендовано [Neon](https://neon.tech) або [Supabase](https://supabase.com)):

```bash
# Безкоштовний PostgreSQL на Neon
https://neon.tech
```

**Опціональні (для PayPal):**

```
NEXT_PUBLIC_PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret
PAYPAL_BASE_URL=https://api-m.paypal.com
```

### 3. Build Command

Vercel автоматично використає:

```bash
npm run build
```

Завдяки `postinstall` скрипту, Prisma автоматично згенерує клієнт при білді.

Виконайте міграції бази даних:

```bash
# Локально з production DATABASE_URL
npx prisma db push

# Або використовуйте Vercel CLI
vercel env pull
npx prisma db push
```

## Тестовий акаунт

Після виконання `npm run db:seed`:

- Email: `demo@clientflow.app`
- Password: `Demo1234!`

## Корисні команди

```bash
npm run dev          # Запустити dev сервер
npm run build        # Зібрати production білд
npm run start        # Запустити production сервер
npm run lint         # Перевірити код
npm run db:generate  # Згенерувати Prisma Client
npm run db:push      # Синхронізувати схему з БД
npm run db:migrate   # Створити міграцію
npm run db:studio    # Відкрити Prisma Studio
npm run db:seed      # Заповнити БД тестовими даними
```

## Структура проекту

```
nexmart-platform/
├── prisma/           # База даних та схема
├── src/
│   ├── app/          # Next.js App Router
│   │   ├── (auth)/   # Сторінки аутентифікації
│   │   ├── (dashboard)/ # Головні сторінки
│   │   └── api/      # API endpoints
│   ├── components/   # React компоненти
│   ├── hooks/        # Custom hooks
│   ├── lib/          # Утиліти та конфігурація
│   ├── store/        # State management (Zustand)
│   └── types/        # TypeScript типи
└── public/           # Статичні файли
```

## Ліцензія

MIT
