import {afterEach, describe, expect, test, vi} from "vitest";
import {screen} from "@testing-library/react";
import {aClinicContext, renderWithProviders, server} from "../../../test";
import {CAIRO_NIGHTS} from "../../../test/cairoNights.ts";
import {clinicDayHandler} from "../../../test/pages/clinicProfile.ts";
import {read} from "../../../test/pages/foundation.tsx";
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
});
