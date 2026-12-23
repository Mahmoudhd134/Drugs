import {Bell as BellIcon} from "lucide-react";
import {useTranslation} from "react-i18next";
import {BarIconButton} from "./BarButton.tsx";
import type {BellProps} from "./types.ts";

const MOST = 99;

export const Bell = ({count, onPress}: BellProps) => {
    const {t} = useTranslation();
    return (
        <BarIconButton
            icon={BellIcon}
            name={t("ui.bellWaiting", {count})}
            onPress={onPress}
            badge={count > 0 && (
                // From the middle of the icon to its outer upper corner and beyond: a quarter of it is covered
                <span aria-hidden className="tabular absolute start-1/2 bottom-1/2 flex min-w-4 justify-center fully-round bg-bar-count px-1 text-small leading-tight font-number text-on-bar-count">
                    <bdi dir="ltr">{count > MOST ? `${MOST}+` : count}</bdi>
                </span>
            )}
        />
    );
};
