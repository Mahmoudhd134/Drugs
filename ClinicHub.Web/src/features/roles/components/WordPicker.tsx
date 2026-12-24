import {useId, useMemo} from "react";
import {Box, Checkbox, FormControl, FormControlLabel, FormGroup, Stack, Typography} from "@mui/material";
import {useTranslation} from "react-i18next";
import {withRequirements} from "../permissionChoice.ts";
import {type ClinicWord, type Definition, groupWords, stateOfWord, toggleWord, wordNeededBy} from "../wordChoice.ts";
import {useWordLabels} from "../useWordLabels.ts";

type Props = {
    words: readonly ClinicWord[];
    definitions: readonly Definition[];
    /** The chosen keys, without those held only because these need them */
    value: ReadonlySet<string>;
    onChange: (keys: string[]) => void;
    disabled?: boolean;
};

/** The permissions of a trial clinic's role in the clinic's words, by group. A locked word is hinted as in `PermissionPicker`. */
export const WordPicker = ({words, definitions, value, onChange, disabled}: Props) => {
    const {t} = useTranslation();
    const labels = useWordLabels();
    const idPrefix = useId();
    const held = useMemo(() => new Set(withRequirements(definitions, value)), [definitions, value]);

    return (
        <Stack sx={{gap: 2.5}}>
            {groupWords(words).map(({group, words: own}) => (
                <Box key={group ?? "other"} component="section" aria-label={labels.group(group)}>
                    <Typography variant="subtitle2" component="h3" sx={{fontWeight: 700, mb: 1}}>{labels.group(group)}</Typography>
                    <FormControl
                        component="fieldset"
                        disabled={disabled}
                        aria-label={labels.group(group)}
                        sx={{display: "block", border: 1, borderColor: "divider", borderRadius: 1, px: 1.5, py: 0.5, m: 0, minWidth: 0}}
                    >
                        <FormGroup sx={{display: "grid", gridTemplateColumns: {xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))"}, columnGap: 2}}>
                            {own.map(word => {
                                const state = stateOfWord(definitions, held, word);
                                const neededBy = wordNeededBy(definitions, held, word, words);
                                const locked = state === "ticked" && neededBy.length > 0;
                                const names = neededBy.map(labels.word).join(t("common.listSeparator"));
                                const hint = locked ? t("roles.editor.requiredBy", {names})
                                    : state === "part" ? t("roles.editor.partOfIt")
                                        : neededBy.length > 0 ? t("roles.editor.partNeededBy", {names}) : null;
                                const hintId = `${idPrefix}-${word.name}`;
                                return (
                                    <FormControlLabel
                                        key={word.name}
                                        control={
                                            <Checkbox
                                                checked={state === "ticked"}
                                                indeterminate={state === "part"}
                                                onChange={() => {
                                                    if (!locked) onChange(toggleWord(definitions, value, word));
                                                }}
                                                disabled={disabled}
                                                slotProps={{
                                                    input: {
                                                        // MUI only says it (aria-checked): the box itself must be half ticked too
                                                        ref: (box: HTMLInputElement | null) => {
                                                            if (box) box.indeterminate = state === "part";
                                                        },
                                                        "aria-disabled": locked || undefined,
                                                        "aria-describedby": hint ? hintId : undefined,
                                                    },
                                                }}
                                                // Locked: ticked in grey (still 3:1), not the colour of a choice
                                                sx={locked ? {"&.Mui-checked": {color: "text.secondary"}} : undefined}
                                            />
                                        }
                                        label={
                                            <Box sx={{py: 0.75, overflowWrap: "anywhere"}}>
                                                <Typography variant="body2">{labels.word(word)}</Typography>
                                                {hint && (
                                                    <Typography id={hintId} aria-hidden variant="caption" color="text.secondary" sx={{display: "block"}}>{hint}</Typography>
                                                )}
                                            </Box>
                                        }
                                        sx={{alignItems: "flex-start", mr: 0, "& .MuiCheckbox-root": {pt: 0.5}}}
                                    />
                                );
                            })}
                        </FormGroup>
                    </FormControl>
                </Box>
            ))}
        </Stack>
    );
};
