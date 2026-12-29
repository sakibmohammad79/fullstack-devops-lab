"use client";

import { useCallback, useEffect, useState } from "react";
import { Task, taskApi } from "./lib/api";

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async () => {
    try {
      setError("");
      const data = await taskApi.getAll();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) return;

    try {
      setSaving(true);
      setError("");

      await taskApi.create({
        title: title.trim(),
        description: description.trim() || undefined,
      });

      setTitle("");
      setDescription("");

      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (task: Task) => {
    try {
      setError("");

      const updated = await taskApi.update(task.id, {
        completed: !task.completed,
      });

      setTasks((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setError("");

      await taskApi.delete(id);

      setTasks((current) => current.filter((task) => task.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task");
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">Task Manager</h1>

        <p className="mb-8 text-slate-600">
          Manage your tasks with ease. Create, update, and delete tasks as
          needed.
        </p>

        <form
          onSubmit={handleCreate}
          className="mb-8 space-y-4 rounded-xl bg-white p-6 shadow-sm"
        >
          <input
            className="w-full rounded-lg border p-3 text-slate-900"
            placeholder="Task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <textarea
            className="w-full rounded-lg border p-3 text-slate-900"
            placeholder="Task description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <button
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Task"}
          </button>
        </form>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">{error}</p>
        )}

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-900">
            Your Tasks ({tasks.length})
          </h2>

          {loading ? (
            <p className="text-slate-600">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="rounded-lg bg-white p-5 text-slate-500">
              No tasks available. Create your first task!
            </p>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-4 rounded-xl bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <h3
                    className={`font-semibold ${
                      task.completed
                        ? "text-slate-400 line-through"
                        : "text-slate-900"
                    }`}
                  >
                    {task.title}
                  </h3>

                  {task.description && (
                    <p className="mt-1 text-sm text-slate-600">
                      {task.description}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => handleToggle(task)}
                    className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-700"
                  >
                    {task.completed ? "Undo" : "Complete"}
                  </button>

                  <button
                    onClick={() => handleDelete(task.id)}
                    className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
