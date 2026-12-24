import {afterEach, describe, expect, test, vi} from "vitest";
import {act, screen, waitFor} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import {aClinicContext, api, renderWithProviders, server} from "../../../test";
import {CAIRO_NIGHTS} from "../../../test/cairoNights.ts";
import {clinicDayHandler} from "../../../test/pages/clinicProfile.ts";
import {read} from "../../../test/pages/foundation.tsx";
import {stopClock} from "../../../test/testUi.tsx";
import {formatDay, formatMoment} from "./formatDay.ts";
import {useClinicDay} from "./useClinicDay.ts";

// The clinic's day on a screen, whatever the device's clock: docs/features/foundation/tech.md.

const Today = () => {
    const day = useClinicDay();
    return day ? <p data-testid="today">{`${formatDay(day.today, day.today)} | ${formatMoment(day.now, day.today)}`}</p> : null;
};

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
});

describe("the clinic's day on a screen @area:access", () => {
    test.each([
        ["a day behind", "Africa/Cairo", "2027-01-01T22:40:00Z"],
        ["a year ahead", "Africa/Cairo", "2028-01-02T22:40:00Z"],
        ["right, but west of Cairo", "America/Los_Angeles", CAIRO_NIGHTS.winter.twelveForty],
        ["right, but east of Cairo", "Pacific/Kiritimati", CAIRO_NIGHTS.winter.twelveForty],
    ])("a device whose clock is %s: the day and the time are the server's @DAY-012", async (_what, zone, now) => {
        vi.stubEnv("TZ", zone);
        vi.useFakeTimers({toFake: ["Date"], now: new Date(now)});
        // Saturday's session still runs at 12:40 AM
        server.use(clinicDayHandler({today: "2027-01-02", now: CAIRO_NIGHTS.winter.twelveForty}));
        await renderWithProviders(<Today/>, {lang: "ar", user: {context: aClinicContext({isTrial: true})}});
        expect(read((await screen.findByTestId("today")).textContent)).toBe("السبت 2 يناير | يوم السبت، 12:40 ص");
    });

    /** A screen opened on Saturday evening, on a stopped clock; the server says Sunday from its second answer on. */
    const openOnSaturday = async () => {
        const answers = [{today: "2027-01-02", now: CAIRO_NIGHTS.winter.sixPm}, {today: "2027-01-03", now: "2027-01-02T23:05:00Z"}];
        let asked = 0;
        server.use(http.get(api("/clinic-day"), () => HttpResponse.json(answers[Math.min(asked++, 1)])));
        const clock = stopClock();
        await renderWithProviders(<Today/>, {lang: "ar", user: {context: aClinicContext({isTrial: true})}});
        const says = (text: string) => waitFor(() => expect(read(screen.getByTestId("today").textContent)).toBe(text));
        await says("السبت 2 يناير | يوم السبت، 6:00 م");
        return {clock, says, asked: () => asked};
    };

    test("a screen left open asks again after 5 minutes, not before, and shows the new day @DAY-021", async () => {
        const {clock, says, asked} = await openOnSaturday();
        await clock.pass(4 * 60_000 + 50_000);
        expect(asked()).toBe(1);
        await clock.pass(15_000);
        expect(asked()).toBe(2);
        await says("الأحد 3 يناير | يوم الأحد، 1:05 ص");
        await clock.pass(5 * 60_000);
        expect(asked(), "and so on").toBe(3);
    });

    test("whoever comes back to the tab sees the day of now, without waiting for the 5 minutes @DAY-021", async () => {
        const {clock, says, asked} = await openOnSaturday();
        const isSeen = (state: DocumentVisibilityState) => act(async () => {
            vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
            document.dispatchEvent(new Event("visibilitychange", {bubbles: true}));
        });
        await isSeen("hidden");
        await clock.pass(60_000);
        expect(asked()).toBe(1);
        await isSeen("visible");
        await says("الأحد 3 يناير | يوم الأحد، 1:05 ص");
        expect(asked()).toBe(2);
    });
});
