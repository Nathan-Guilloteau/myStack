// ============================================================
// frontend/src/Maquettes.tsx — 3 propositions (shadcn/ui)
// ============================================================

import type { Item } from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Plus, LayoutDashboard, Users, Settings, ListTodo, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

const demoItems: Item[] = [
  { id: 1, name: "Configurer CI/CD", description: "GitHub Actions pour build + deploy auto", createdAt: "", updatedAt: "" },
  { id: 2, name: "Page d'atterrissage", description: "Landing page moderne", createdAt: "", updatedAt: "" },
  { id: 3, name: "Authentification", description: "Login / register avec JWT", createdAt: "", updatedAt: "" },
  { id: 4, name: "Dashboard analytics", description: "Graphiques avec Recharts", createdAt: "", updatedAt: "" },
  { id: 5, name: "API rate limiting", description: "Limiter à 100 req/min par IP", createdAt: "", updatedAt: "" },
  { id: 6, name: "Dark mode", description: "Toggle thème clair/sombre", createdAt: "", updatedAt: "" },
];

// ============================================================
// A — Dashboard avec sidebar
// ============================================================
export function MaquetteA() {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r bg-background">
        <div className="border-b p-4">
          <span className="text-xl font-bold">🚀 myStack</span>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {[
            { icon: ListTodo, label: "Items", active: true },
            { icon: BarChart3, label: "Dashboard" },
            { icon: Users, label: "Équipe" },
            { icon: Settings, label: "Paramètres" },
          ].map((item) => (
            <Button key={item.label} variant={item.active ? "secondary" : "ghost"} className="w-full justify-start">
              <item.icon /> {item.label}
            </Button>
          ))}
        </nav>
        <div className="border-t p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium">NG</div>
            <span className="text-sm">Nathan</span>
          </div>
        </div>
      </aside>

      {/* Contenu */}
      <main className="flex-1 space-y-6 bg-muted/40 p-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total items", value: demoItems.length, cls: "text-foreground" },
            { label: "En cours", value: 3, cls: "text-amber-600" },
            { label: "Terminés", value: 12, cls: "text-green-600" },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className={cn("text-2xl font-bold", s.cls)}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Formulaire rapide */}
        <Card>
          <CardContent className="flex gap-2 p-4">
            <Input placeholder="Nouvel item..." className="flex-1" />
            <Button size="sm"><Plus /> Ajouter</Button>
          </CardContent>
        </Card>

        {/* Liste */}
        <div className="space-y-2">
          {demoItems.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost"><Pencil /></Button>
                  <Button size="icon" variant="ghost" className="text-destructive"><Trash2 /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}

// ============================================================
// B — Vue centrée épurée
// ============================================================
export function MaquetteB() {
  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <span className="text-xl font-bold">myStack</span>
          <Button size="sm" variant="ghost">Connexion</Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center p-6">
        {/* Hero */}
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold tracking-tight">Gérez vos items simplement</h1>
          <p className="text-lg text-muted-foreground">Un CRUD rapide, propre et efficace.</p>
        </div>

        {/* Formulaire central */}
        <Card className="w-full max-w-lg shadow-lg">
          <CardHeader>
            <CardTitle>Nouvel item</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Nom" />
            <Textarea placeholder="Description" />
            <Button className="w-full"><Plus /> Créer l'item</Button>
          </CardContent>
        </Card>

        {/* Grille de cards */}
        <div className="mt-8 grid w-full max-w-5xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {demoItems.map((item) => (
            <Card key={item.id} className="transition-shadow hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base">{item.name}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <p className="text-sm text-muted-foreground">{item.description}</p>
                <div className="mt-3 flex justify-end gap-2">
                  <Button size="sm" variant="outline">Modifier</Button>
                  <Button size="sm" variant="outline" className="text-destructive">Suppr.</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}

// ============================================================
// C — Kanban
// ============================================================
const columns = [
  { id: "todo", title: "À faire", badgeVariant: "secondary" as const, items: demoItems.slice(0, 2) },
  { id: "doing", title: "En cours", badgeVariant: "default" as const, items: demoItems.slice(2, 4) },
  { id: "done", title: "Terminé", badgeVariant: "outline" as const, items: demoItems.slice(4, 6) },
];

export function MaquetteC() {
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <span className="text-xl font-bold">🚀 myStack — Board</span>
          <Button size="sm"><Plus /> Nouvelle tâche</Button>
        </div>
      </header>
      <main className="overflow-x-auto p-6">
        <div className="flex min-w-max gap-4">
          {columns.map((col) => (
            <div key={col.id} className="flex w-80 flex-col rounded-xl border bg-background p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <h3 className="font-bold">{col.title}</h3>
                <Badge variant={col.badgeVariant}>{col.items.length}</Badge>
              </div>
              <div className="space-y-2">
                {col.items.map((item) => (
                  <Card key={item.id} className="bg-muted/50">
                    <CardContent className="p-3">
                      <h4 className="text-sm font-medium">{item.name}</h4>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                      <div className="mt-2 flex justify-end gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7"><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <div className="rounded-lg border-2 border-dashed p-3 text-center text-sm text-muted-foreground">
                  + Ajouter ici
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
