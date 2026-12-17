import { createFileRoute } from "@tanstack/react-router";
import { App } from "~/components/App";

// The reader runs in the browser and keeps notes on the device.
export const Route = createFileRoute("/")({
  ssr: false,
  component: App,
});
