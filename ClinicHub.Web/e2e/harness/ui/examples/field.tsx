import type {Example} from "../Example.ts";
import {choiceExamples} from "./fieldChoice.tsx";
import {dateExamples} from "./fieldDate.tsx";
import {numberExamples} from "./fieldNumber.tsx";
import {searchExamples} from "./fieldSearch.tsx";
import {textExamples} from "./fieldText.tsx";

export const examples: Example[] = [...textExamples, ...numberExamples, ...choiceExamples, ...searchExamples, ...dateExamples];
