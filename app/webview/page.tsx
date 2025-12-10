'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, LogOut, CheckCircle2, Circle, Clock, XCircle } from 'lucide-react'
import { TaskDialog } from '@/components/task-dialog'
import { formatDate } from '@/lib/utils'

interface Task {
  id: string
  title: string
  description: string | null
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED'
  priority: number
  dueDate: string | null
  createdAt: string
}

interface User {
  id: string
  email: string
  name: string | null
  role: string
}

export default function WebViewPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  useEffect(() => {
    checkAuth()
    loadTasks()
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
      } else {
        router.push('/login')
      }
    } catch (error) {
      router.push('/login')
    } finally {
      setLoading(false)
    }
  }

  const loadTasks = async () => {
    try {
      const res = await fetch('/api/tasks')
      if (res.ok) {
        const data = await res.json()
        setTasks(data.tasks)
      }
    } catch (error) {
      console.error('Ошибка при загрузке задач:', error)
    }
  }

  const handleLogout = async () => {
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    router.push('/login')
  }

  const handleTaskCreated = () => {
    setIsDialogOpen(false)
    loadTasks()
  }

  const handleTaskUpdated = () => {
    loadTasks()
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'DONE':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />
      case 'IN_PROGRESS':
        return <Clock className="h-5 w-5 text-blue-500" />
      case 'CANCELLED':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Circle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'TODO':
        return 'К выполнению'
      case 'IN_PROGRESS':
        return 'В работе'
      case 'DONE':
        return 'Выполнено'
      case 'CANCELLED':
        return 'Отменено'
      default:
        return status
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Загрузка...</div>
      </div>
    )
  }

  const todoTasks = tasks.filter(t => t.status === 'TODO')
  const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS')
  const doneTasks = tasks.filter(t => t.status === 'DONE')

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Мои задачи
            </h1>
            <p className="text-gray-600 mt-1">
              {user?.name || user?.email}
            </p>
          </div>
          <div className="flex gap-2">
            {user?.role === 'ADMIN' && (
              <Link href="/backoffice">
                <Button variant="outline">
                  Админ панель
                </Button>
              </Link>
            )}
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="h-4 w-4 mr-2" />
              Выйти
            </Button>
          </div>
        </div>

        <div className="mb-6">
          <Button onClick={() => setIsDialogOpen(true)} className="w-full md:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Создать задачу
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h2 className="text-xl font-semibold mb-4 text-gray-700">
              К выполнению ({todoTasks.length})
            </h2>
            <div className="space-y-4">
              {todoTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onUpdate={handleTaskUpdated}
                  getStatusIcon={getStatusIcon}
                  getStatusLabel={getStatusLabel}
                />
              ))}
              {todoTasks.length === 0 && (
                <Card>
                  <CardContent className="pt-6 text-center text-gray-500">
                    Нет задач
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4 text-gray-700">
              В работе ({inProgressTasks.length})
            </h2>
            <div className="space-y-4">
              {inProgressTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onUpdate={handleTaskUpdated}
                  getStatusIcon={getStatusIcon}
                  getStatusLabel={getStatusLabel}
                />
              ))}
              {inProgressTasks.length === 0 && (
                <Card>
                  <CardContent className="pt-6 text-center text-gray-500">
                    Нет задач
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4 text-gray-700">
              Выполнено ({doneTasks.length})
            </h2>
            <div className="space-y-4">
              {doneTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onUpdate={handleTaskUpdated}
                  getStatusIcon={getStatusIcon}
                  getStatusLabel={getStatusLabel}
                />
              ))}
              {doneTasks.length === 0 && (
                <Card>
                  <CardContent className="pt-6 text-center text-gray-500">
                    Нет задач
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>

      <TaskDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={handleTaskCreated}
      />
    </div>
  )
}

function TaskCard({
  task,
  onUpdate,
  getStatusIcon,
  getStatusLabel,
}: {
  task: Task
  onUpdate: () => void
  getStatusIcon: (status: string) => JSX.Element
  getStatusLabel: (status: string) => string
}) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleStatusChange = async (newStatus: string) => {
    try {
      await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      onUpdate()
    } catch (error) {
      console.error('Ошибка при обновлении статуса:', error)
    }
  }

  return (
    <>
      <Card
        className="cursor-pointer hover:shadow-lg transition-shadow"
        onClick={() => setIsDialogOpen(true)}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg">{task.title}</CardTitle>
            {getStatusIcon(task.status)}
          </div>
          {task.description && (
            <CardDescription className="line-clamp-2">
              {task.description}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {task.dueDate && (
              <div className="text-sm text-gray-500">
                Срок: {formatDate(task.dueDate)}
              </div>
            )}
            <div className="flex gap-2 flex-wrap">
              {task.status !== 'DONE' && task.status !== 'CANCELLED' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleStatusChange(
                      task.status === 'TODO' ? 'IN_PROGRESS' : 'DONE'
                    )
                  }}
                  className="text-xs"
                >
                  {task.status === 'TODO' ? 'Начать' : 'Завершить'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <TaskDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={() => {
          setIsDialogOpen(false)
          onUpdate()
        }}
        task={task}
      />
    </>
  )
}

