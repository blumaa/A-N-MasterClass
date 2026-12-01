"use client";
// Studio > Team list. Client: DataTable takes cell functions. Owner and own row are read-only.
import { ActionForm } from "@/components/ActionForm/ActionForm";
import { Badge, DataTable, Inline, Select } from "@/components/ui/mds";
import { STAFF_ROLES } from "@/lib/auth/capabilities";
import { teamAction } from "../actions";
import type { TeamRow } from "../api/team";
import { ROLE_LABELS } from "../roleLabels";
import styles from "./Team.module.css";

function RoleCell({ row }: { row: TeamRow }) {
  if (!row.editable) return <Badge>{ROLE_LABELS[row.role]}</Badge>;
  return (
    <div className={styles.role}>
      <ActionForm
        action={teamAction}
        fields={{ op: "setRole", profileId: row.profileId }}
        submit="Save"
        variant="secondary"
        inline
        done="Role saved"
      >
        <Select
          name="role"
          defaultValue={row.role}
          aria-label={`Role for ${row.displayName}`}
        >
          {STAFF_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </Select>
      </ActionForm>
    </div>
  );
}

export function TeamTable({ rows }: { rows: TeamRow[] }) {
  return (
    <DataTable<TeamRow>
      label="Team"
      rows={rows}
      rowKey={(r) => r.profileId}
      empty="No team members yet."
      columns={[
        {
          key: "name",
          header: "Name",
          cell: (r) => r.displayName,
          sortValue: (r) => r.displayName,
        },
        {
          key: "email",
          header: "Email",
          cell: (r) => r.email,
          sortValue: (r) => r.email,
        },
        { key: "role", header: "Role", cell: (r) => <RoleCell row={r} /> },
        {
          key: "actions",
          header: "",
          cell: (r) =>
            r.editable ? (
              <Inline gap="tight">
                <ActionForm
                  action={teamAction}
                  fields={{ op: "remove", profileId: r.profileId }}
                  submit="Remove"
                  variant="ghost"
                  confirm={{
                    title: `Remove ${r.displayName} from the team?`,
                    description: "They keep their account and any purchases.",
                  }}
                  done="Removed"
                />
              </Inline>
            ) : null,
        },
      ]}
    />
  );
}
