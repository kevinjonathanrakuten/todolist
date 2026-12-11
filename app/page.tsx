"use client";

import { FormEvent, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";

type Todo = { id: string; text: string; completed: boolean };
type Filter = "all" | "active" | "completed";

const STORAGE_KEY = "daylist-todos";
const EMPTY_TODOS = "[]";
const CHANGE_EVENT = "daylist-change";
let memoryTodos = EMPTY_TODOS;
let storageAvailable = true;

function getSnapshot() {
  try {
    if (storageAvailable) return localStorage.getItem(STORAGE_KEY) ?? EMPTY_TODOS;
  } catch {
    storageAvailable = false;
  }
  return memoryTodos;
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function saveTodos(todos: Todo[]) {
  const value = JSON.stringify(todos);
  memoryTodos = value;
  try {
    if (storageAvailable) localStorage.setItem(STORAGE_KEY, value);
  } catch {
    storageAvailable = false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function parseTodos(value: string): Todo[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (todo): todo is Todo =>
        typeof todo === "object" && todo !== null &&
        typeof todo.id === "string" && typeof todo.text === "string" &&
        typeof todo.completed === "boolean",
    );
  } catch {
    return [];
  }
}

export default function Home() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_TODOS);
  const todos = useMemo(() => parseTodos(snapshot), [snapshot]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const completed = todos.filter((todo) => todo.completed).length;
  const remaining = todos.length - completed;
  const visibleTodos = todos.filter((todo) =>
    filter === "all" ? true : filter === "completed" ? todo.completed : !todo.completed,
  );

  function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    saveTodos([...todos, { id: crypto.randomUUID(), text: trimmed, completed: false }]);
    setText("");
    setFilter("all");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Daylist home">
          <span className="brand-icon" aria-hidden="true">✓</span>
          daylist<span className="brand-dot">.</span>
        </Link>
        <span className="topbar-note"><span /> A little progress every day</span>
      </header>

      <main className="main-content">
        <section className="intro" aria-labelledby="page-title">
          <div className="eyebrow"><span>✦</span> A LITTLE SPACE FOR YOUR PLANS</div>
          <h1 id="page-title">Make room for <em>what matters.</em></h1>
          <p>Clear your mind, make a list, and take it one thing at a time.</p>
        </section>

        <section className="todo-card" aria-labelledby="list-title">
          <div className="card-heading">
            <div>
              <div className="section-label">YOUR SPACE TO FOCUS</div>
              <h2 id="list-title">The list <span>✳</span></h2>
              <p>All the little things, in one place.</p>
            </div>
            <div className="progress-badge"><span>✦</span> {completed} of {todos.length} done</div>
          </div>

          <form className="add-form" onSubmit={addTodo}>
            <span className="input-plus" aria-hidden="true">+</span>
            <label htmlFor="new-todo" className="sr-only">Add a task</label>
            <input id="new-todo" value={text} onChange={(event) => setText(event.target.value)} placeholder="What would you like to get done?" maxLength={200} autoComplete="off" />
            <button type="submit">Add task <span aria-hidden="true">↗</span></button>
          </form>

          <div className="list-toolbar">
            <div className="filters" aria-label="Filter tasks">
              {(["all", "active", "completed"] as const).map((option) => (
                <button key={option} type="button" className={filter === option ? "selected" : ""} aria-pressed={filter === option} onClick={() => setFilter(option)}>
                  {option === "all" ? "All tasks" : option === "active" ? "To do" : "Done"}
                </button>
              ))}
            </div>
            <span className="remaining">{remaining} left to do</span>
          </div>

          {visibleTodos.length > 0 ? (
            <ul className="todo-list">
              {visibleTodos.map((todo) => (
                <li key={todo.id} className={todo.completed ? "todo completed" : "todo"}>
                  <label className="todo-label">
                    <input type="checkbox" checked={todo.completed} onChange={() => saveTodos(todos.map((item) => item.id === todo.id ? { ...item, completed: !item.completed } : item))} />
                    <span className="checkmark" aria-hidden="true">✓</span>
                    <span className="todo-text">{todo.text}</span>
                  </label>
                  <button className="delete-button" type="button" aria-label={`Delete ${todo.text}`} onClick={() => saveTodos(todos.filter((item) => item.id !== todo.id))}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5.5 7l1 12a2 2 0 0 0 2 1.8h7a2 2 0 0 0 2-1.8l1-12M9 7V4.8h6V7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true"><span>✓</span><i>✦</i></div>
              <h3>{filter === "completed" ? "No completed tasks yet" : filter === "active" ? "Nothing left to do" : "A fresh start feels good."}</h3>
              <p>{filter === "completed" ? "Your finished tasks will find a home here." : filter === "active" ? "You’re all caught up. Enjoy the breathing room." : "Your list is looking nice and clear. Add a task above to get started."}</p>
            </div>
          )}
          <div className="card-footer"><span>✳</span> Small steps add up to big things.</div>
        </section>
        <p className="bottom-note">MADE FOR THE EVERYDAY <span>✦</span> MADE FOR YOU</p>
      </main>
    </div>
  );
}
