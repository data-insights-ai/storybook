import type { FlowKind, FlowStep, FlowTrigger } from "./layout/steps";

export const sampleKinds: FlowKind[] = [
  { kind: "action", label: "Action" },
  { kind: "condition", label: "Condition" },
  { kind: "parallel", label: "Parallel" },
  { kind: "approval", label: "Approval" },
  { kind: "mail", label: "Send mail" },
];

export const sampleTrigger: FlowTrigger = { id: "trigger", kindLabel: "Trigger", title: "Invoice received" };

export const sampleSteps: FlowStep[] = [
  { id: "extract", kindLabel: "Action", title: "Read the invoice" },
  {
    id: "check",
    kindLabel: "Condition",
    title: "Amount over 5,000",
    branches: [
      { id: "check-yes", label: "Yes", steps: [{ id: "approve", kindLabel: "Approval", title: "Ask finance" }] },
      { id: "check-no", label: "No", steps: [{ id: "book", kindLabel: "Action", title: "Book the invoice" }] },
    ],
  },
  {
    id: "notify",
    kindLabel: "Parallel",
    title: "Tell both teams",
    branches: [
      {
        id: "notify-mail",
        label: "Mail",
        steps: [{ id: "mail", kindLabel: "Send mail", title: "Mail the requester" }],
      },
      { id: "notify-chat", label: "Chat", steps: [] },
    ],
  },
  { id: "archive", kindLabel: "Action", title: "Archive the PDF" },
];

/** The same flow in a run: done up to the mail, which failed, and the one branch not taken. */
export const runTrigger: FlowTrigger = { ...sampleTrigger, state: "done" };

export const runSteps: FlowStep[] = [
  { id: "extract", kindLabel: "Action", title: "Read the invoice", state: "done" },
  {
    id: "check",
    kindLabel: "Condition",
    title: "Amount over 5,000",
    state: "done",
    branches: [
      {
        id: "check-yes",
        label: "Yes",
        steps: [{ id: "approve", kindLabel: "Approval", title: "Ask finance", state: "skipped" }],
      },
      {
        id: "check-no",
        label: "No",
        steps: [{ id: "book", kindLabel: "Action", title: "Book the invoice", state: "done" }],
      },
    ],
  },
  {
    id: "notify",
    kindLabel: "Parallel",
    title: "Tell both teams",
    state: "running",
    branches: [
      {
        id: "notify-mail",
        label: "Mail",
        steps: [
          {
            id: "mail",
            kindLabel: "Send mail",
            title: "Mail the requester",
            state: "failed",
            problem: "The requester has no address",
          },
        ],
      },
      {
        id: "notify-chat",
        label: "Chat",
        steps: [{ id: "post", kindLabel: "Action", title: "Post in the channel", state: "running" }],
      },
    ],
  },
  { id: "archive", kindLabel: "Action", title: "Archive the PDF", state: "waiting" },
];

/** Branches four deep: each condition holds the next in its first branch. */
export const nestedSteps: FlowStep[] = [
  {
    id: "l1",
    kindLabel: "Condition",
    title: "Customer known",
    branches: [
      {
        id: "l1-yes",
        label: "Yes",
        steps: [
          {
            id: "l2",
            kindLabel: "Parallel",
            title: "Check both ledgers",
            branches: [
              {
                id: "l2-a",
                label: "Ledger A",
                steps: [
                  {
                    id: "l3",
                    kindLabel: "Condition",
                    title: "Open items",
                    branches: [
                      {
                        id: "l3-yes",
                        label: "Yes",
                        steps: [
                          {
                            id: "l4",
                            kindLabel: "Condition",
                            title: "Overdue",
                            branches: [
                              {
                                id: "l4-yes",
                                label: "Yes",
                                steps: [{ id: "remind", kindLabel: "Send mail", title: "Send a reminder" }],
                              },
                              { id: "l4-no", label: "No", steps: [] },
                            ],
                          },
                        ],
                      },
                      { id: "l3-no", label: "No", steps: [] },
                    ],
                  },
                ],
              },
              {
                id: "l2-b",
                label: "Ledger B",
                steps: [{ id: "match", kindLabel: "Action", title: "Match the payment" }],
              },
            ],
          },
        ],
      },
      { id: "l1-no", label: "No", steps: [{ id: "create", kindLabel: "Action", title: "Create the customer" }] },
    ],
  },
  { id: "done", kindLabel: "Action", title: "Close the case" },
];
