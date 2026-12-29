const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  // An error page is not JSON, so fall back to an empty object
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "API request failed");
  }

  return result;
}

export const taskApi = {
  getAll: async (): Promise<Task[]> => {
    const result = await request<ApiResponse<Task[]>>("/api/tasks");
    return result.data;
  },

  create: async (data: {
    title: string;
    description?: string;
  }): Promise<Task> => {
    const result = await request<ApiResponse<Task>>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    });

    return result.data;
  },

  update: async (
    id: number,
    data: Partial<Pick<Task, "title" | "description" | "completed">>,
  ): Promise<Task> => {
    const result = await request<ApiResponse<Task>>(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });

    return result.data;
  },

  delete: async (id: number): Promise<void> => {
    await request(`/api/tasks/${id}`, {
      method: "DELETE",
    });
  },
};
