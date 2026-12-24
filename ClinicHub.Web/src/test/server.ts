import {http, HttpResponse} from "msw";
import {setupServer} from "msw/node";

/**
 * The one MSW server of the test run (started in setup.ts). A test adds its handlers with
 * `server.use(...handlers)`; they are reset after each test. A request no handler answers is a network error for the app
 * and fails the test (setup.ts). One stands for every test: the app asks once at its start whether it is a trial copy, and
 * here it isn't, unless a test says so.
 */
export const server = setupServer(http.get("*/api/v1/deployment", () => HttpResponse.json({isTrialCopy: false})));
