import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {PressGuard} from "../button/PressGuard.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {DoctorCallProps} from "./types.ts";

/** Fills its place. It guards that place like a line of a list: the next call may take it with the same button there. */
export const DoctorCall = ({call, more = 0, act, onNoReply}: DoctorCallProps) => {
    const {t} = useTranslation();
    return (
        <PressGuard>
            <div
                data-line
                className={cx(call && "on-the-call relative flex min-h-full w-full flex-col justify-center gap-x-4 gap-y-1 px-3 py-1 text-on-call computer:flex-row computer:flex-wrap computer:items-center computer:justify-between")}
            >
                {call && (
                    // The bar's colour behind it: nothing of the page shows through while it breathes
                    <div key={call.id} aria-hidden className="absolute inset-0 arrive-fade bg-bar computer:rounded-control">
                        <div className="breathing outlined size-full border-call-edge bg-call computer:rounded-control"/>
                    </div>
                )}
                <div className={cx(call && "relative flex min-w-0 flex-wrap items-center gap-x-3")}>
                    {/* Here from the first load, empty: a call is read out when it comes into it */}
                    <div role="status" aria-live="polite" className="min-w-0">
                        {call && (
                            <p key={call.id} className="flex min-w-0 flex-wrap items-center gap-x-3">
                                <span className="font-label">{t("ui.calledNow")}</span>
                                <span className="tabular text-name leading-tight font-number">{call.number}</span>
                                <span className="min-w-0 text-strong font-strong wrap-break-word"><Words>{call.name}</Words></span>
                                <span className="min-w-0 text-support wrap-break-word"><Words>{call.doctor}</Words></span>
                            </p>
                        )}
                    </div>
                    {call && more > 0 && <bdi dir="ltr" className="font-number">{t("ui.moreCalls", {count: more})}</bdi>}
                </div>
                {call && (
                    <div key={`buttons ${call.id}`} className="relative grid shrink-0 grid-cols-2 items-center gap-2 computer:grid-cols-[auto_auto]">
                        <Button size="line" wide name={act.name} records={act.records} onPress={act.onPress}>{act.label}</Button>
                        <Button size="line" wide records onPress={onNoReply}>{t("ui.noReply")}</Button>
                    </div>
                )}
            </div>
        </PressGuard>
    );
};
