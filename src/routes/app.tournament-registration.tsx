import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/app/tournament-registration")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/app/tournament-registration"!</div>;
}
