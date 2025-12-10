# Инструкция по установке и запуску

## Шаг 1: Установка зависимостей

```bash
npm install
```

## Шаг 2: Настройка базы данных

1. Создайте базу данных PostgreSQL:
```sql
CREATE DATABASE task_management;
```

2. Создайте файл `.env` в корне проекта:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/task_management?schema=public"
JWT_SECRET="your-secret-key-change-in-production-min-32-chars"
TELEGRAM_BOT_TOKEN="your-telegram-bot-token-from-botfather"
```

3. Примените схему базы данных:
```bash
npm run db:generate
npm run db:push
```

## Шаг 3: Создание Telegram бота

1. Откройте Telegram и найдите [@BotFather](https://t.me/botfather)
2. Отправьте команду `/newbot`
3. Следуйте инструкциям для создания бота
4. Скопируйте полученный токен в файл `.env` как `TELEGRAM_BOT_TOKEN`

## Шаг 4: Запуск приложения

### Запуск веб-приложения

В первом терминале:
```bash
npm run dev
```

Веб-приложение будет доступно по адресу: http://localhost:3000

### Запуск Telegram-бота

Во втором терминале:
```bash
npm run telegram:dev
```

## Шаг 5: Первый вход

1. Откройте http://localhost:3000
2. Зарегистрируйтесь, создав новый аккаунт
3. После регистрации вы автоматически войдете в систему

## Создание администратора

Для создания пользователя с правами администратора выполните в базе данных:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```

Или используйте Prisma Studio:
```bash
npm run db:studio
```

## Структура маршрутов

- `/` - редирект на `/webview`
- `/login` - страница входа/регистрации
- `/webview` - пользовательский интерфейс (веб-вью)
- `/backoffice` - административная панель (только для админов)

## Использование Telegram-бота

1. Найдите вашего бота в Telegram
2. Отправьте `/start`
3. Зарегистрируйтесь командой `/register email@example.com password123`
4. Или привяжите существующий аккаунт: `/link email@example.com password123`
5. Просматривайте задачи: `/tasks`
6. Создавайте задачи: `/newtask` (затем отправьте текст задачи)

