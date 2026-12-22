import { useState } from "react";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  CopyValue,
  DangerAction,
  DetailSection,
  DetailSectionForm,
  Fact,
  FactList,
  Page,
  PageHeader,
  PageHeaderMeta,
  PageHeaderStatus,
  PageHeaderTitle,
  Panel,
  PanelLead,
  Stack,
  StatusPill,
  TextField,
  Toast,
  ToastRegion,
  Toolbar,
  ToolbarEnd,
  ToolbarStatus,
} from "../..";

/**
 * A record's detail page, here an organization's settings: the header
 * names the record and its state, each section reads until its Edit, a
 * changed rule offers Save at the foot of the window (a `Checkbox`, because
 * a `Switch` would act at once) and a receipt once kept, and the irreversible
 * actions come last, each with its consequence and, when blocked, the
 * reason beside it.
 */
export function DetailPageScreen({
  editing: startEditing = false,
  changed = false,
  confirming = false,
}: {
  editing?: boolean;
  changed?: boolean;
  confirming?: boolean;
}) {
  const [name, setName] = useState("Northwind Survey");
  const [draft, setDraft] = useState(name);
  const [editing, setEditing] = useState(startEditing);
  const [saved, setSaved] = useState({ mfa: true, sessions: false });
  const [mfa, setMfa] = useState(true);
  const [sessions, setSessions] = useState(changed);
  const [confirm, setConfirm] = useState(confirming);
  const [receipt, setReceipt] = useState(false);
  const unnamed = editing && draft.trim() === "";
  // The bar goes with its buttons: the focus returns to the rules it was about.
  const toRules = () => document.getElementById("screen-mfa")?.focus();
  const dirty = mfa !== saved.mfa || sessions !== saved.sessions;

  return (
    <>
      <Page width="detail">
        <PageHeader lede="Your organization, who belongs to it and the rules they sign in under.">
          <PageHeaderTitle>{name}</PageHeaderTitle>
          <PageHeaderStatus>
            <StatusPill tone="ok">Subscription active</StatusPill>
          </PageHeaderStatus>
          <PageHeaderMeta>You are the owner · 14 members · 12 of 25 seats used</PageHeaderMeta>
        </PageHeader>

        <DetailSection
          title="General"
          editLabel="Edit"
          editing={editing}
          onEdit={() => (setDraft(name), setEditing(true))}
        >
          <FactList layout="columns">
            <Fact label="Name">{name}</Fact>
            <Fact label="Created">3 Mar 2026</Fact>
            <Fact label="Organization ID">
              <CopyValue
                value="6f1c2a9e-4b7d-4e0a-9c55-2f3d8a71b0c4"
                copyLabel="Copy organization ID"
                copiedLabel="Copied"
              />
            </Fact>
          </FactList>
          <DetailSectionForm
            saveLabel="Save"
            cancelLabel="Cancel"
            onCancel={() => setEditing(false)}
            onSubmit={() => {
              if (unnamed) return;
              setName(draft.trim());
              setEditing(false);
            }}
          >
            <TextField
              id="screen-org-name"
              label="Name"
              hint={unnamed ? "Enter a name for the organization." : "Members see this name when they sign in."}
              hintTone={unnamed ? "error" : "neutral"}
              value={draft}
              maxLength={120}
              onChange={(e) => setDraft(e.target.value)}
            />
          </DetailSectionForm>
        </DetailSection>

        <DetailSection title="Security" lede="Rules for everyone who signs in to this organization.">
          <Stack variant="form">
            <Checkbox
              id="screen-mfa"
              label="Require multi-factor sign-in"
              checked={mfa}
              onChange={(e) => setMfa(e.target.checked)}
            />
            <Checkbox
              id="screen-sessions"
              label="End sessions after 12 hours"
              description="Members sign in again each working day."
              checked={sessions}
              onChange={(e) => setSessions(e.target.checked)}
            />
          </Stack>
        </DetailSection>

        <Panel tone="danger" heading={2} title="Danger zone">
          <PanelLead>These actions remove access and cannot be undone.</PanelLead>
          <DangerAction
            title="Leave organization"
            body="You lose access to this organization and its products at once."
            note="You are the only owner. Make another member an owner before you leave."
          >
            <Button variant="danger" disabled>
              Leave
            </Button>
          </DangerAction>
          <DangerAction
            title="Delete organization"
            body="Members, invitations, sign-in connections and seats are deleted for everyone."
          >
            <Button variant="danger" onClick={() => setConfirm(true)}>
              Delete organization
            </Button>
          </DangerAction>
        </Panel>

        {dirty ? (
          <Toolbar label="Unsaved changes" role="region" frame="bar" sticky="bottom">
            <ToolbarStatus>The security rules changed and are not saved yet.</ToolbarStatus>
            <ToolbarEnd>
              <Button variant="ghost" onClick={() => (setMfa(saved.mfa), setSessions(saved.sessions), toRules())}>
                Discard
              </Button>
              <Button onClick={() => (setSaved({ mfa, sessions }), setReceipt(true), toRules())}>Save changes</Button>
            </ToolbarEnd>
          </Toolbar>
        ) : null}
      </Page>
      <ToastRegion>
        {receipt ? (
          <Toast
            title="Security rules saved."
            body="They apply from each member's next sign-in."
            onDismiss={() => setReceipt(false)}
            dismissLabel="Dismiss this receipt"
          />
        ) : null}
      </ToastRegion>
      <ConfirmDialog
        open={confirm}
        tone="danger"
        eyebrow="Organization · cannot be undone"
        title={`Delete ${name}?`}
        body="The organization is deleted for everyone, at once."
        consequences={["14 members lose access", "Sign-in connections stop working", "The subscription ends today"]}
        confirmText={name}
        confirmTextLabel={`Type ${name} to confirm`}
        confirmLabel="Delete organization"
        cancelLabel="Cancel"
        onConfirm={() => setConfirm(false)}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}
