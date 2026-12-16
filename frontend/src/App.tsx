// ============================================================
// frontend/src/App.tsx — Composant principal (shadcn/ui)
// ============================================================

import { useEffect, useState } from "react";
import type { Item } from "./types";
import { fetchItems, createItem, updateItem, deleteItem } from "./api";
import { MaquetteA, MaquetteB, MaquetteC } from "./Maquettes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Pencil, Trash2, Plus, Save, X } from "lucide-react";

type View = "app" | "maquette-a" | "maquette-b" | "maquette-c";

export default function App() {
  const [view, setView] = useState<View>("app");
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchItems().then(setItems).catch((e) => setError(e.message));
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setEditing(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editing) {
        const updated = await updateItem(editing.id, { name, description });
        setItems(items.map((it) => (it.id === updated.id ? updated : it)));
      } else {
        const created = await createItem({ name, description });
        setItems([created, ...items]);
      }
      resetForm();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function startEdit(item: Item) {
    setEditing(item);
    setName(item.name);
    setDescription(item.description ?? "");
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await deleteItem(id);
      setItems(items.filter((it) => it.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  let content: React.ReactNode;
  if (view === "maquette-a") content = <MaquetteA />;
  else if (view === "maquette-b") content = <MaquetteB />;
  else if (view === "maquette-c") content = <MaquetteC />;
  else content = (
    <AppContent
      items={items} error={error} name={name} description={description} editing={editing}
      setName={setName} setDescription={setDescription} handleSubmit={handleSubmit}
      resetForm={resetForm} startEdit={startEdit} handleDelete={handleDelete}
    />
  );

  return <Switcher view={view} setView={setView}>{content}</Switcher>;
}

// --- Barre flottante de navigation entre les vues ---
function Switcher({ view, setView, children }: { view: View; setView: (v: View) => void; children: React.ReactNode }) {
  const tabs: { id: View; label: string }[] = [
    { id: "app", label: "🛠️ App" },
    { id: "maquette-a", label: "A · Dashboard" },
    { id: "maquette-b", label: "B · Centré" },
    { id: "maquette-c", label: "C · Kanban" },
  ];
  return (
    <div className="relative">
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
        <div className="flex gap-1 rounded-full border bg-background p-1 shadow-lg">
          {tabs.map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={view === t.id ? "default" : "ghost"}
              className="rounded-full"
              onClick={() => setView(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}

// --- Vue fonctionnelle CRUD ---
function AppContent(props: {
  items: Item[]; error: string | null; name: string; description: string; editing: Item | null;
  setName: (v: string) => void; setDescription: (v: string) => void;
  handleSubmit: (e: React.FormEvent) => void; resetForm: () => void;
  startEdit: (item: Item) => void; handleDelete: (id: number) => void;
}) {
  const { items, error, name, description, editing, setName, setDescription, handleSubmit, resetForm, startEdit, handleDelete } = props;
  return (
    <div className="min-h-screen bg-muted/40">
      {/* Header */}
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-6">
          <span className="text-xl font-bold">🚀 myStack</span>
          <Badge variant="secondary">{items.length} item{items.length > 1 ? "s" : ""}</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 p-6">
        {error && <Alert variant="destructive"><span>Erreur : {error}</span></Alert>}

        {/* Formulaire */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{editing ? "Modifier l'item" : "Nouvel item"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" placeholder="Nom de l'item" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Description</Label>
                <Textarea id="desc" placeholder="Description (optionnel)" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2">
                {editing && <Button type="button" variant="ghost" onClick={resetForm}><X /> Annuler</Button>}
                <Button type="submit" variant={editing ? "secondary" : "default"}>
                  {editing ? <><Save /> Enregistrer</> : <><Plus /> Créer</>}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Liste */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Liste des items</CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <Alert><span>Aucun item pour le moment. Créez-en un ci-dessus !</span></Alert>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">{item.id}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-muted-foreground">{item.description ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => startEdit(item)}><Pencil /> Modifier</Button>
                          <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => handleDelete(item.id)}><Trash2 /> Supprimer</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
