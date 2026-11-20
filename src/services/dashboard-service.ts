import prisma                from '../lib/prisma'
import { AuthenticatedUser } from '../types/authenticated-user'

export const createDashboardService = ({
database = prisma
}        = {}) => {
  const getAssignedTasks = async (currentUser: AuthenticatedUser) => {
    const tasks = await database.task.findMany({
      where: {
        assignees: {
          some: {
            userId: currentUser.id,
          },
        },
      },
      include: {
        project: {
          select: {
            id         : true,
            name       : true,
            description: true,
          },
        },
        assignees: {
          include: {
            user: {
              select: {
                id   : true,
                name : true,
                email: true,
              },
            },
          },
        },
        comments: {
          include: {
            author: {
              select: {
                id   : true,
                name : true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: [
        {
          priority: 'asc',
        },
        {
          dueDate: 'asc',
        },
      ],
    })
    return { tasks }
  }

  const getProjectsWithTasks = async (currentUser: AuthenticatedUser) => {
    const projects = await database.project.findMany({
      where: {
        tasks: {
          some: {
            assignees: {
              some: {
                userId: currentUser.id,
              },
            },
          },
        },
      },
      include: {
        owner: {
          select: {
            id   : true,
            name : true,
            email: true,
          },
        },
        tasks: {
          where: {
            assignees: {
              some: {
                userId: currentUser.id,
              },
            },
          },
          include: {
            assignees: {
              include: {
                user: {
                  select: {
                    id   : true,
                    name : true,
                    email: true,
                  },
                },
              },
            },
            comments: {
              include: {
                author: {
                  select: {
                    id   : true,
                    name : true,
                    email: true,
                  },
                },
              },
              orderBy: {
                createdAt: 'desc',
              },
            },
          },
          orderBy: [
            {
              priority: 'asc',
            },
            {
              dueDate: 'asc',
            },
          ],
        },
      },
      orderBy: {
        name: 'asc',
      },
    })
    return { projects }
  }

  const getDashboardStats = async (currentUser: AuthenticatedUser) => {
    const assignedTasksCount = await database.task.count({
      where: {
        assignees: {
          some: {
            userId: currentUser.id,
          },
        },
      },
    })
    const urgentTasksCount = await database.task.count({
      where: {
        assignees: {
          some: {
            userId: currentUser.id,
          },
        },
        priority: {
          in: ['URGENT', 'HIGH'],
        },
      },
    })
    const overdueTasksCount = await database.task.count({
      where: {
        assignees: {
          some: {
            userId: currentUser.id,
          },
        },
        dueDate: {
          lt: new Date(),
        },
        status: {
          not: 'DONE',
        },
      },
    })
    const tasksByStatus = await database.task.groupBy({
      by   : ['status'],
      where: {
        assignees: {
          some: {
            userId: currentUser.id,
          },
        },
      },
      _count: {
        status: true,
      },
    })
    const projectsCount = await database.project.count({
      where: {
        tasks: {
          some: {
            assignees: {
              some: {
                userId: currentUser.id,
              },
            },
          },
        },
      },
    })
    const stats = {
      tasks: {
        total   : assignedTasksCount,
        urgent  : urgentTasksCount,
        overdue : overdueTasksCount,
        byStatus: tasksByStatus.reduce((acc, item) => {
          acc[item.status] = item._count.status
          return acc
        }, {} as Record<string, number>),
      },
      projects: {
        total: projectsCount,
      },
    }
    return { stats }
  }

  return { getAssignedTasks, getProjectsWithTasks, getDashboardStats }
}

export const dashboardService = createDashboardService()
