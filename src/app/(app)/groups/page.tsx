"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { FolderKanban, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/shell";
import { useShell } from "@/components/app/shell-context";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Field, Input, Textarea } from "@/components/ui/input";
import { IconChip } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from "@/components/ui/menu";
import { useConfirm } from "@/components/ui/confirm";
import { ColorPicker, IconPicker } from "@/components/trackers/pickers";
import { FieldEditor } from "@/components/trackers/field-editor";
import { useDeleteGroup, useGroups, useSaveGroup, useTrackers } from "@/hooks/queries";
import type { FieldDef, GroupDTO } from "@/lib/types";

function GroupForm({ group, onDone }: { group: GroupDTO | null; onDone: () => void }) {
  const save = useSaveGroup();
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [icon, setIcon] = useState(group?.icon ?? "folder");
  const [color, setColor] = useState(group?.color ?? "#5b8cff");
  const [fields, setFields] = useState<FieldDef[]>(group?.fields ?? []);
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(
          { id: group?.id, data: { name, description, icon, color, fields } },
          {
            onSuccess: () => {
              toast.success(group ? "Group updated" : "Group created");
              onDone();
            },
          },
        );
      }}
    >
      <div className="flex items-center gap-3 rounded-2xl bg-input p-3">
        <IconChip icon={icon} color={color} size="lg" />
        <div className="min-w-0">
          <div className="truncate font-semibold">{name === "" ? "New group" : name}</div>
          <div className="text-xs text-fg-muted">{fields.length} shared propert{fields.length === 1 ? "y" : "ies"}</div>
        </div>
      </div>
      <div className="grid gap-3">
        <Field label="Name" htmlFor="g-name">
          <Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus maxLength={60} placeholder="Health, Finance, Car…" />
        </Field>
        <Field label="Description" htmlFor="g-desc">
          <Textarea id="g-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>
      <ColorPicker value={color} onChange={setColor} />
      <IconPicker value={icon} onChange={setIcon} color={color} />
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Shared properties</h3>
        <p className="text-xs text-fg-subtle">Every tracker in this group asks for these on each entry.</p>
        <FieldEditor value={fields} onChange={setFields} />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={save.isPending}>
          {group ? "Save group" : "Create group"}
        </Button>
      </div>
    </form>
  );
}

export default function GroupsPage() {
  const groups = useGroups();
  const trackers = useTrackers();
  const del = useDeleteGroup();
  const confirm = useConfirm();
  const { openTrackerForm } = useShell();
  const [editing, setEditing] = useState<GroupDTO | null>(null);
  const [open, setOpen] = useState(false);
  const edit = (g: GroupDTO | null) => {
    setEditing(g);
    setOpen(true);
  };
  return (
    <>
      <PageHeader
        title="Groups"
        description="Organise trackers and give each group its own custom properties."
        actions={
          <Button onClick={() => edit(null)}>
            <Plus /> New group
          </Button>
        }
      />
      {groups.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-3xl" />
          ))}
        </div>
      ) : (groups.data ?? []).length === 0 ? (
        <EmptyState icon={<FolderKanban />} title="No groups yet" description="Group related trackers — like Health, Finance or Car — and define properties they all share." action={<Button onClick={() => edit(null)}><Plus /> Create a group</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {(groups.data ?? []).map((g, i) => {
            const members = (trackers.data ?? []).filter((t) => t.groupId === g.id);
            return (
              <motion.div key={g.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="surface group relative overflow-hidden rounded-3xl p-5">
                <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full opacity-20 blur-3xl" style={{ background: g.color }} />
                <div className="flex items-start gap-3">
                  <IconChip icon={g.icon} color={g.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold tracking-tight">{g.name}</h3>
                    <p className="line-clamp-2 text-sm text-fg-muted">{g.description !== "" ? g.description : `${g.trackerCount ?? 0} trackers`}</p>
                  </div>
                  <MenuRoot>
                    <MenuTrigger className="rounded-lg p-2 text-fg-subtle transition hover:bg-input hover:text-fg" aria-label="Group actions">
                      <MoreHorizontal className="size-4" />
                    </MenuTrigger>
                    <MenuContent>
                      <MenuItem icon={<Pencil />} onSelect={() => edit(g)}>
                        Edit
                      </MenuItem>
                      <MenuItem icon={<Plus />} onSelect={() => openTrackerForm(undefined, g.id)}>
                        Add tracker
                      </MenuItem>
                      <MenuItem
                        danger
                        icon={<Trash2 />}
                        onSelect={async () => {
                          if (await confirm({ title: `Delete ${g.name}?`, description: "Trackers in this group are kept and become ungrouped.", confirmLabel: "Delete group", danger: true })) {
                            del.mutate({ id: g.id, withTrackers: false });
                          }
                        }}
                      >
                        Delete
                      </MenuItem>
                    </MenuContent>
                  </MenuRoot>
                </div>
                {g.fields.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {g.fields.map((f) => (
                      <span key={f.key} className="rounded-lg border border-line bg-input px-2 py-0.5 text-[11px] text-fg-muted">
                        {f.label}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <div className="flex -space-x-2">
                    {members.slice(0, 5).map((t) => (
                      <Link key={t.id} href={`/trackers/${t.id}`} title={t.name}>
                        <IconChip icon={t.icon} color={t.color} size="sm" className="ring-2 ring-bg-elevated" />
                      </Link>
                    ))}
                    {members.length === 0 ? <span className="text-xs text-fg-subtle">No trackers yet</span> : null}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => openTrackerForm(undefined, g.id)}>
                    <Plus /> Tracker
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
      <Modal open={open} onOpenChange={setOpen} title={editing ? "Edit group" : "New group"} size="lg">
        {open ? <GroupForm key={editing?.id ?? "new"} group={editing} onDone={() => setOpen(false)} /> : null}
      </Modal>
    </>
  );
}
