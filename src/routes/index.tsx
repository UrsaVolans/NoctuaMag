import { createFileRoute } from "@tanstack/react-router";

// Заглушка: проверяем, что деплой работает. Газета появится здесь.
export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <main className="paper">
      <div className="owl" aria-hidden="true">
        🦉
      </div>
      <h1>Noctua</h1>
      <p>Скоро здесь заметки станут газетой.</p>
    </main>
  );
}
