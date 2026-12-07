import { createFileRoute } from "@tanstack/react-router";
import { App } from "~/components/App";

// Читалка работает только в браузере: заметки не проходят через сервер.
export const Route = createFileRoute("/")({
  ssr: false,
  component: App,
});
