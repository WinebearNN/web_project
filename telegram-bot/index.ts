import { Telegraf, Context } from 'telegraf'
import { PrismaClient } from '@prisma/client'
import dotenv from 'dotenv'

dotenv.config()

const prisma = new PrismaClient()
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN || '')

// Команда /start
bot.start(async (ctx: Context) => {
  const userId = ctx.from?.id.toString()
  
  if (!userId) {
    return ctx.reply('Ошибка: не удалось получить ID пользователя')
  }

  try {
    // Проверяем, есть ли пользователь с таким Telegram ID
    const user = await prisma.user.findUnique({
      where: { telegramId: userId },
    })

    if (user) {
      await ctx.reply(
        `Привет, ${user.name || user.email}! 👋\n\n` +
        `Вы уже зарегистрированы в системе.\n\n` +
        `Доступные команды:\n` +
        `/tasks - Показать мои задачи\n` +
        `/newtask - Создать новую задачу\n` +
        `/help - Показать справку`
      )
    } else {
      await ctx.reply(
        `Привет! 👋\n\n` +
        `Вы еще не зарегистрированы в системе.\n\n` +
        `Для регистрации используйте команду:\n` +
        `/register <email> <password>\n\n` +
        `Или зарегистрируйтесь через веб-интерфейс и затем привяжите аккаунт командой:\n` +
        `/link <email> <password>`
      )
    }
  } catch (error) {
    console.error('Ошибка при обработке /start:', error)
    await ctx.reply('Произошла ошибка. Попробуйте позже.')
  }
})

// Команда /register
bot.command('register', async (ctx: Context) => {
  const args = ctx.message && 'text' in ctx.message 
    ? ctx.message.text.split(' ').slice(1) 
    : []

  if (args.length < 2) {
    return ctx.reply(
      'Использование: /register <email> <password>\n\n' +
      'Пример: /register user@example.com mypassword123'
    )
  }

  const [email, password] = args
  const telegramId = ctx.from?.id.toString()

  if (!telegramId) {
    return ctx.reply('Ошибка: не удалось получить ID пользователя')
  }

  try {
    // Проверяем, существует ли пользователь
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return ctx.reply('Пользователь с таким email уже существует. Используйте /link для привязки аккаунта.')
    }

    // Создаем нового пользователя
    const bcrypt = require('bcryptjs')
    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        telegramId,
        name: ctx.from?.first_name || null,
      },
    })

    await ctx.reply(
      `✅ Регистрация успешна!\n\n` +
      `Email: ${user.email}\n` +
      `Имя: ${user.name || 'Не указано'}\n\n` +
      `Теперь вы можете использовать команды:\n` +
      `/tasks - Показать мои задачи\n` +
      `/newtask - Создать новую задачу`
    )
  } catch (error) {
    console.error('Ошибка при регистрации:', error)
    await ctx.reply('Произошла ошибка при регистрации. Попробуйте позже.')
  }
})

// Команда /link
bot.command('link', async (ctx: Context) => {
  const args = ctx.message && 'text' in ctx.message 
    ? ctx.message.text.split(' ').slice(1) 
    : []

  if (args.length < 2) {
    return ctx.reply(
      'Использование: /link <email> <password>\n\n' +
      'Пример: /link user@example.com mypassword123'
    )
  }

  const [email, password] = args
  const telegramId = ctx.from?.id.toString()

  if (!telegramId) {
    return ctx.reply('Ошибка: не удалось получить ID пользователя')
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      return ctx.reply('Пользователь с таким email не найден.')
    }

    // Проверяем пароль
    const bcrypt = require('bcryptjs')
    const isValidPassword = await bcrypt.compare(password, user.password)

    if (!isValidPassword) {
      return ctx.reply('Неверный пароль.')
    }

    // Проверяем, не привязан ли уже этот Telegram ID
    if (user.telegramId && user.telegramId !== telegramId) {
      return ctx.reply('Этот Telegram аккаунт уже привязан к другому пользователю.')
    }

    // Привязываем Telegram ID
    await prisma.user.update({
      where: { id: user.id },
      data: { telegramId },
    })

    await ctx.reply(
      `✅ Аккаунт успешно привязан!\n\n` +
      `Email: ${user.email}\n` +
      `Теперь вы можете использовать команды:\n` +
      `/tasks - Показать мои задачи\n` +
      `/newtask - Создать новую задачу`
    )
  } catch (error) {
    console.error('Ошибка при привязке аккаунта:', error)
    await ctx.reply('Произошла ошибка при привязке аккаунта. Попробуйте позже.')
  }
})

// Команда /tasks
bot.command('tasks', async (ctx: Context) => {
  const telegramId = ctx.from?.id.toString()

  if (!telegramId) {
    return ctx.reply('Ошибка: не удалось получить ID пользователя')
  }

  try {
    const user = await prisma.user.findUnique({
      where: { telegramId },
    })

    if (!user) {
      return ctx.reply(
        'Вы не зарегистрированы. Используйте /register или /link для регистрации или привязки аккаунта.'
      )
    }

    const tasks = await prisma.task.findMany({
      where: { userId: user.id },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' },
      ],
      take: 10,
    })

    if (tasks.length === 0) {
      return ctx.reply('У вас пока нет задач. Создайте новую задачу командой /newtask')
    }

    let message = '📋 Ваши задачи:\n\n'
    
    tasks.forEach((task, index) => {
      const statusEmoji = {
        TODO: '⏳',
        IN_PROGRESS: '🔄',
        DONE: '✅',
        CANCELLED: '❌',
      }[task.status] || '📌'

      const statusText = {
        TODO: 'К выполнению',
        IN_PROGRESS: 'В работе',
        DONE: 'Выполнено',
        CANCELLED: 'Отменено',
      }[task.status] || task.status

      message += `${index + 1}. ${statusEmoji} ${task.title}\n`
      message += `   Статус: ${statusText}\n`
      if (task.description) {
        message += `   Описание: ${task.description.substring(0, 50)}${task.description.length > 50 ? '...' : ''}\n`
      }
      if (task.dueDate) {
        const dueDate = new Date(task.dueDate)
        message += `   Срок: ${dueDate.toLocaleDateString('ru-RU')}\n`
      }
      message += '\n'
    })

    await ctx.reply(message)
  } catch (error) {
    console.error('Ошибка при получении задач:', error)
    await ctx.reply('Произошла ошибка при получении задач. Попробуйте позже.')
  }
})

// Хранилище ожидающих создания задач пользователей
const pendingTaskUsers = new Set<string>()

// Команда /newtask
bot.command('newtask', async (ctx: Context) => {
  const telegramId = ctx.from?.id.toString()

  if (!telegramId) {
    return ctx.reply('Ошибка: не удалось получить ID пользователя')
  }

  try {
    const user = await prisma.user.findUnique({
      where: { telegramId },
    })

    if (!user) {
      return ctx.reply(
        'Вы не зарегистрированы. Используйте /register или /link для регистрации или привязки аккаунта.'
      )
    }

    pendingTaskUsers.add(telegramId)

    await ctx.reply(
      'Создание новой задачи.\n\n' +
      'Отправьте сообщение в формате:\n' +
      'Название задачи | Описание (опционально) | Приоритет (0-2, опционально)\n\n' +
      'Пример:\n' +
      'Купить продукты | Молоко, хлеб, яйца | 1\n\n' +
      'Или просто отправьте название задачи.\n' +
      'Для отмены отправьте /cancel'
    )
  } catch (error) {
    console.error('Ошибка при создании задачи:', error)
    await ctx.reply('Произошла ошибка. Попробуйте позже.')
  }
})

// Команда /cancel
bot.command('cancel', async (ctx: Context) => {
  const telegramId = ctx.from?.id.toString()
  if (telegramId) {
    pendingTaskUsers.delete(telegramId)
    await ctx.reply('Создание задачи отменено.')
  }
})

// Обработка текстовых сообщений для создания задач
bot.on('text', async (ctx: Context) => {
  const telegramId = ctx.from?.id.toString()
  
  if (!telegramId || !pendingTaskUsers.has(telegramId)) {
    return
  }

  if (ctx.message && 'text' in ctx.message) {
    const text = ctx.message.text
    
    // Проверяем, что это не команда
    if (text.startsWith('/')) {
      return
    }

    try {
      const user = await prisma.user.findUnique({
        where: { telegramId },
      })

      if (!user) {
        pendingTaskUsers.delete(telegramId)
        return ctx.reply('Пользователь не найден.')
      }

      const parts = text.split('|').map(p => p.trim())
      const title = parts[0]
      const description = parts[1] || null
      const priority = parts[2] ? parseInt(parts[2]) : 0

      if (!title) {
        return ctx.reply('Название задачи обязательно!')
      }

      const task = await prisma.task.create({
        data: {
          title,
          description,
          priority: isNaN(priority) ? 0 : Math.max(0, Math.min(2, priority)),
          userId: user.id,
          status: 'TODO',
        },
      })

      pendingTaskUsers.delete(telegramId)

      await ctx.reply(
        `✅ Задача создана!\n\n` +
        `Название: ${task.title}\n` +
        `${task.description ? `Описание: ${task.description}\n` : ''}` +
        `Приоритет: ${task.priority}\n` +
        `Статус: К выполнению`
      )
    } catch (error) {
      console.error('Ошибка при создании задачи:', error)
      pendingTaskUsers.delete(telegramId)
      await ctx.reply('Произошла ошибка при создании задачи.')
    }
  }
})

// Команда /help
bot.command('help', async (ctx: Context) => {
  await ctx.reply(
    '📚 Справка по командам:\n\n' +
    '/start - Начать работу с ботом\n' +
    '/register <email> <password> - Зарегистрироваться\n' +
    '/link <email> <password> - Привязать существующий аккаунт\n' +
    '/tasks - Показать мои задачи\n' +
    '/newtask - Создать новую задачу\n' +
    '/cancel - Отменить создание задачи\n' +
    '/help - Показать эту справку\n\n' +
    'Для создания задачи после команды /newtask отправьте сообщение в формате:\n' +
    'Название | Описание | Приоритет (0-2)\n' +
    'Или просто название задачи.'
  )
})

// Обработка ошибок
bot.catch((err, ctx) => {
  console.error(`Ошибка для ${ctx.updateType}:`, err)
})

// Запуск бота
async function main() {
  try {
    console.log('Запуск Telegram бота...')
    await bot.launch()
    console.log('Telegram бот запущен успешно!')
    
    // Graceful stop
    process.once('SIGINT', () => bot.stop('SIGINT'))
    process.once('SIGTERM', () => bot.stop('SIGTERM'))
  } catch (error) {
    console.error('Ошибка при запуске бота:', error)
    process.exit(1)
  }
}

main()

