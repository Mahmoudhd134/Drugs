import {useTranslation} from "react-i18next";
import {groupTextKey, wordTextKey} from "../access/contract/permissionWords.ts";
import type {ClinicWord} from "./wordChoice.ts";
import {usePermissionLabels} from "./usePermissionLabels.ts";

/** The clinic's words and their groups in the UI language; a key without a word by its own label. */
export const useWordLabels = () => {
    const {t} = useTranslation();
    const labels = usePermissionLabels();
    return {
        word: (word: ClinicWord) => word.group === null ? labels.permission(word.name) : t(wordTextKey(word)),
        group: (group: ClinicWord["group"]) => group === null ? t("roles.editor.otherPermissions") : t(groupTextKey(group)),
    };
};
