import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ rows: new Map<string, any>(), fail: false, writes: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({
  select: () => ({ eq: (_: string, uid: string) => ({ maybeSingle: async () => ({ data: mock.rows.get(uid) ?? null, error: null }) }) }),
  upsert: async (row: any) => {
    mock.writes(row);
    if (mock.fail) return { error: new Error("offline") };
    mock.rows.set(row.user_id, row); return { error: null };
  },
  delete: () => ({ eq: async (_: string, uid: string) => { mock.rows.delete(uid); return { error: null }; } }),
}) } }));
import { clearTestProgress, flushTestProgress, useTestProgress } from "./use-test-progress";

afterEach(() => { cleanup(); mock.rows.clear(); mock.fail = false; mock.writes.mockClear(); sessionStorage.clear(); });

describe("account test drafts", () => {
  it("saves answers, last question and page and resumes after returning", async () => {
    const first = renderHook(() => useTestProgress("a", true, 6));
    await waitFor(() => expect(first.result.current.loaded).toBe(true));
    act(() => { first.result.current.setStage("test"); first.result.current.setAnswers({ "19": "acuerdo" }); first.result.current.setLastQuestion(19); first.result.current.setPage(1); });
    await waitFor(() => expect(first.result.current.status).toBe("Progreso guardado en tu cuenta."));
    first.unmount();
    const next = renderHook(() => useTestProgress("a", true, 6));
    await waitFor(() => expect(next.result.current.loaded).toBe(true));
    expect(next.result.current.stage).toBe("test");
    expect(next.result.current.answers).toEqual({ "19": "acuerdo" });
    expect(next.result.current.page).toBe(1);
    expect(mock.rows.get("a").last_question).toBe(19);
  });
  it("keeps progress across sign-out and never copies it to another account", async () => {
    mock.rows.set("a", { answers: { "1": "acuerdo" }, current_page: 1, last_question: 1 });
    const hook = renderHook(({ uid }: { uid: string | undefined }) => useTestProgress(uid, true, 6), { initialProps: { uid: "a" as string | undefined } });
    await waitFor(() => expect(hook.result.current.loaded).toBe(true));
    await act(async () => { await flushTestProgress(); });
    hook.rerender({ uid: undefined });
    await waitFor(() => expect(hook.result.current.answers).toEqual({}));
    expect(mock.rows.has("a")).toBe(true);
    hook.rerender({ uid: "b" });
    await waitFor(() => expect(hook.result.current.loaded).toBe(true));
    expect(hook.result.current.answers).toEqual({});
    hook.rerender({ uid: "a" });
    await waitFor(() => expect(hook.result.current.answers).toEqual({ "1": "acuerdo" }));
  });
  it("does not store unfinished guest answers and deletes a finished account draft", async () => {
    const hook = renderHook(() => useTestProgress(undefined, true, 6));
    await waitFor(() => expect(hook.result.current.loaded).toBe(true));
    act(() => { hook.result.current.setStage("test"); hook.result.current.setAnswers({ "1": "acuerdo" }); });
    expect(sessionStorage.getItem("whatido_progress_v1")).toBeNull();
    expect(mock.writes).not.toHaveBeenCalled();
    mock.rows.set("a", { answers: {} });
    await clearTestProgress("a");
    expect(mock.rows.has("a")).toBe(false);
  });
  it("retries unsaved answers without replacing them with an older draft", async () => {
    const hook = renderHook(() => useTestProgress("a", true, 6));
    await waitFor(() => expect(hook.result.current.loaded).toBe(true));
    mock.fail = true;
    act(() => { hook.result.current.setStage("test"); hook.result.current.setAnswers({ "1": "acuerdo" }); });
    await waitFor(() => expect(hook.result.current.status).toContain("No pudimos"));
    mock.fail = false;
    act(() => hook.result.current.retry());
    await waitFor(() => expect(hook.result.current.status).toBe("Progreso guardado en tu cuenta."));
    expect(mock.rows.get("a").answers).toEqual({ "1": "acuerdo" });
  });
});
