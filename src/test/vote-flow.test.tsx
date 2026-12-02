import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POLLS, emptyCounts, votedKey } from "@/lib/poll";
import { VotePage } from "@/routes/vote";
import { VoteSlide } from "@/slides/vote";

const { castVote, fetchPollCounts } = vi.hoisted(() => ({
  castVote: vi.fn(),
  fetchPollCounts: vi.fn(),
}));

vi.mock("@/lib/poll", async (original) => ({
  ...(await original<typeof import("@/lib/poll")>()),
  castVote,
  fetchPollCounts,
}));

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
  castVote.mockResolvedValue("ok");
  fetchPollCounts.mockImplementation(async (poll) => emptyCounts(poll));
});
afterEach(cleanup);

describe("phone voting", () => {
  it("automatically submits and advances through all five questions without reading results", async () => {
    render(<VotePage />);
    for (const [index, poll] of POLLS.entries()) {
      const answer = poll.options[0];
      if (!answer) throw new Error("Question has no answers");
      await screen.findByRole("radiogroup", { name: poll.question });
      fireEvent.click(screen.getByRole("radio", { name: answer.label }));
      await waitFor(() => expect(castVote).toHaveBeenCalledTimes(index + 1));
      expect(castVote).toHaveBeenLastCalledWith(poll, answer.key);
    }
    await waitFor(() => expect(screen.queryAllByRole("radio")).toHaveLength(0));
    expect(castVote).toHaveBeenCalledTimes(5);
    expect(fetchPollCounts).not.toHaveBeenCalled();
  });

  it("does not advance after a failed save and retries the same question", async () => {
    const poll = POLLS[0];
    const answer = poll?.options[0];
    if (!poll || !answer) throw new Error("Missing first question");
    castVote.mockRejectedValueOnce(new Error("offline"));
    render(<VotePage />);
    fireEvent.click(await screen.findByRole("radio", { name: answer.label }));
    await screen.findByRole("alert");
    expect(screen.getByRole("radiogroup", { name: poll.question })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: answer.label }));
    await waitFor(() => expect(castVote).toHaveBeenCalledTimes(2));
    expect(castVote).toHaveBeenNthCalledWith(2, poll, answer.key);
  });

  it("blocks duplicate submissions while an answer is saving", async () => {
    let finish: ((value: string) => void) | undefined;
    castVote.mockImplementation(() => new Promise<string>((resolve) => { finish = resolve; }));
    render(<VotePage />);
    const radios = await screen.findAllByRole("radio");
    const first = radios[0];
    const second = radios[1];
    if (!first || !second) throw new Error("Missing answers");
    fireEvent.click(first);
    fireEvent.click(second);
    expect(castVote).toHaveBeenCalledTimes(1);
    await act(async () => finish?.("ok"));
  });

  it("resumes at the first unanswered question", async () => {
    const first = POLLS[0];
    const second = POLLS[1];
    if (!first || !second) throw new Error("Missing questions");
    window.localStorage.setItem(votedKey(first.id), "small_business");
    render(<VotePage />);
    await screen.findByRole("radiogroup", { name: second.question });
    expect(castVote).not.toHaveBeenCalled();
  });
});

describe("presenter results", () => {
  it("reads the selected question only when results are revealed, for all five questions", async () => {
    render(<VoteSlide />);
    expect(fetchPollCounts).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ցույց տալ արդյունքները" }));
    for (const [index, poll] of POLLS.entries()) {
      if (index > 0) fireEvent.click(screen.getByRole("button", { name: `Հարց ${index + 1}` }));
      await waitFor(() => expect(fetchPollCounts).toHaveBeenLastCalledWith(poll));
    }
    fireEvent.click(screen.getByRole("button", { name: "Թաքցնել" }));
    const before = fetchPollCounts.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Հարց 1" }));
    expect(fetchPollCounts).toHaveBeenCalledTimes(before);
  });
});