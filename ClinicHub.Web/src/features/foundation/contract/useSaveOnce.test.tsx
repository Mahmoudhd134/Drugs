import type {ReactNode} from "react";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {act, renderHook} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {describe, expect, test, vi} from "vitest";
import {api as client} from "../../../api/client.ts";
import {api, networkError, problem, server} from "../../../test";
import {type Attempt, useSaveOnce} from "./useSaveOnce.ts";

// "Save" that may get no answer, for every page that has one: docs/features/foundation/tech.md. What a person sees of it:
// profile/ClinicProfilePage.saving.test.tsx.

type Changes = { price: number };
const ROUTE = "/examples/price";

/** A page whose save the server answers with `answer`; `saved`: what it says to "was it saved?". */
const open = ({answer, saved = () => HttpResponse.json({saved: true}), keep = vi.fn()}: {
    answer: () => Response; saved?: () => Response; keep?: (price: number) => void;
}) => {
    const asked: string[] = [];
    server.use(
        http.put(api(ROUTE), answer),
        http.get(api("/saved-changes/:operation"), ({params}) => {
            asked.push(String(params.operation));
            return saved();
        }),
    );
    const wrapper = ({children}: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
    const {result} = renderHook(() => useSaveOnce<Changes, number>({
        send: async (attempt: Attempt<Changes>) => (await client.put<number>(ROUTE, attempt)).data,
        keep,
        read: async () => 300,
    }), {wrapper});
    const save = (attempt = result.current.attemptOf({price: 300})) => act(() => result.current.save(attempt));
    return {result, save, asked, keep};
};

describe("a save that may get no answer @area:access", () => {
    test.each([
        ["its errors, each with its field", () => problem(400, "priceTooLow", {errors: [{code: "priceTooLow", field: "price"}]}), [{code: "priceTooLow", field: "price"}]],
        ["a code alone", () => problem(409, "changedByOther", {errors: []}), [{code: "changedByOther"}]],
        ["no word of the server's", () => new HttpResponse("<html>", {status: 500}), []],
    ] as const)("refused with %s: that is the answer, and nothing is left to find out @CLIN-022", async (_what, answer, errors) => {
        const {result, save, asked, keep} = open({answer});
        expect(await save()).toEqual({errors: errors.map(error => expect.objectContaining(error))});
        expect(result.current.isUnanswered).toBe(false);
        expect(await act(() => result.current.findOut())).toBeNull();
        expect(asked).toEqual([]);
        expect(keep).not.toHaveBeenCalled();
    });

    test.each([
        ["the connection broke", networkError],
        ["something on the way gave up waiting (502)", () => new HttpResponse(null, {status: 502})],
        ["something on the way gave up waiting (504)", () => new HttpResponse(null, {status: 504})],
    ])("%s: nobody knows; it was saved, so what is read now is kept and the next save has another id @CLIN-022 @CLIN-044", async (_what, answer) => {
        const {result, save, asked, keep} = open({answer});
        const attempt = result.current.attemptOf({price: 300});
        expect(await save(attempt)).toBe("unknown");
        expect(result.current.isUnanswered).toBe(true);
        expect(result.current.attemptOf({price: 300}), "the same values").toEqual(attempt);
        expect(result.current.attemptOf({price: 350}).operation, "other values").not.toBe(attempt.operation);

        expect(await act(() => result.current.findOut())).toEqual({answer: "saved", changes: {price: 300}});
        expect(asked).toEqual([attempt.operation]);
        expect(keep).toHaveBeenCalledExactlyOnceWith(300);
        expect(result.current.isUnanswered).toBe(false);
        expect(result.current.attemptOf({price: 300}).operation).not.toBe(attempt.operation);
    });

    test("a fault of the page itself is no answer of the server: it goes on, and isn't called unknown or refused @CLIN-022", async () => {
        const broken = () => {
            throw new TypeError("a fault of ours");
        };
        const saving = open({answer: () => HttpResponse.json(300), keep: broken});
        await expect(saving.save()).rejects.toThrow("a fault of ours");

        const finding = open({answer: networkError, keep: broken});
        expect(await finding.save()).toBe("unknown");
        await expect(act(() => finding.result.current.findOut())).rejects.toThrow("a fault of ours");
    });
});
