import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EngagementCard } from "@/components/engagement/EngagementCard";
import type { PublicEngagementCampaign } from "@/lib/engagement/types";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function campaign(overrides: Partial<PublicEngagementCampaign> = {}): PublicEngagementCampaign {
  return {
    id: "campaign-1",
    interactionType: "WELCOME",
    triggerType: "DELAY",
    headline: "Welcome to teChia",
    description: "What would you like to work on today?",
    ctaLabel: "Talk to the AI consultant",
    ctaAction: "OPEN_CHAT",
    ctaHref: null,
    chatMode: "WELCOME",
    questionFlow: null,
    delaySeconds: 5,
    scrollThreshold: 0,
    minPagesViewed: 0,
    timeOnPageSeconds: 0,
    frequencyDays: 7,
    priority: 50,
    maxPerSession: 1,
    ...overrides,
  };
}

describe("EngagementCard accessibility", () => {
  it("renders an accessible modal dialog with dismiss controls", () => {
    const onDismiss = vi.fn();
    render(
      <EngagementCard
        campaign={campaign()}
        locale="en"
        variant="modal"
        onDismiss={onDismiss}
        onCta={() => {}}
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-labelledby")).toBeTruthy();
    expect(screen.getByText("Welcome to teChia")).toBeTruthy();
    expect(screen.getByText(/No personal information/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it("renders a non-modal directive without a dialog role", () => {
    render(
      <EngagementCard
        campaign={campaign({ interactionType: "ACTIVE_DIRECTIVE" })}
        locale="fr"
        variant="directive"
        onDismiss={() => {}}
        onCta={() => {}}
      />,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("complementary")).toBeTruthy();
    expect(screen.getByText(/Aucune information personnelle/i)).toBeTruthy();
  });

  it("calls the CTA handler once", () => {
    const onCta = vi.fn();
    render(
      <EngagementCard
        campaign={campaign()}
        locale="en"
        onDismiss={() => {}}
        onCta={onCta}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Talk to the AI consultant/i }));
    expect(onCta).toHaveBeenCalledTimes(1);
  });

  it("completes a deterministic question flow without any AI call", () => {
    const onComplete = vi.fn();
    render(
      <EngagementCard
        campaign={campaign({
          ctaAction: "START_QUESTION_FLOW",
          ctaLabel: null,
          questionFlow: {
            version: 1,
            steps: [
              {
                id: "goal",
                question: { en: "What would help most?", fr: "Qu’est-ce qui aiderait le plus ?" },
                answerType: "SINGLE_CHOICE",
                options: [
                  { id: "customers", label: { en: "More customers", fr: "Plus de clients" } },
                  { id: "time", label: { en: "Save time", fr: "Gagner du temps" } },
                ],
                required: true,
                allowFreeText: false,
                nextStepId: null,
              },
            ],
          },
        })}
        locale="en"
        onDismiss={() => {}}
        onQuestionComplete={onComplete}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /More customers/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    const [answers] = onComplete.mock.calls[0];
    expect(answers[0].stepId).toBe("goal");
    expect(answers[0].answer).toBe("customers");
  });

  it("requires an answer for a required question", () => {
    const onComplete = vi.fn();
    render(
      <EngagementCard
        campaign={campaign({
          ctaAction: "START_QUESTION_FLOW",
          ctaLabel: null,
          questionFlow: {
            version: 1,
            steps: [
              {
                id: "goal",
                question: { en: "Pick one" },
                answerType: "SINGLE_CHOICE",
                options: [
                  { id: "a", label: { en: "A" } },
                  { id: "b", label: { en: "B" } },
                ],
                required: true,
                allowFreeText: false,
                nextStepId: null,
              },
            ],
          },
        })}
        locale="en"
        onDismiss={() => {}}
        onQuestionComplete={onComplete}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/Choose an answer/i);
  });
});
