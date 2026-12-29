import prisma from "../lib/prisma.js";

interface CreateTaskDTO {
  title: string;
  description?: string;
}

interface UpdateTaskDTO {
  title?: string;
  description?: string;
  completed?: boolean;
}

// Create Task
export const createTask = async (data: CreateTaskDTO) => {
  return prisma.task.create({
    data,
  });
};

// Get All Tasks
export const getAllTasks = async () => {
  return prisma.task.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Get Single Task
export const getTaskById = async (id: number) => {
  return prisma.task.findUnique({
    where: { id },
  });
};

// Update Task
export const updateTask = async (id: number, data: UpdateTaskDTO) => {
  return prisma.task.update({
    where: { id },
    data,
  });
};

// Delete Task
export const deleteTask = async (id: number) => {
  return prisma.task.delete({
    where: { id },
  });
};
