import type {Example} from "../Example.ts";
import {choiceExamples} from "./field/fieldChoice.tsx";
import {dateExamples} from "./field/fieldDate.tsx";
import {numberExamples} from "./field/fieldNumber.tsx";
import {searchExamples} from "./field/fieldSearch.tsx";
import {textExamples} from "./field/fieldText.tsx";

export const examples: Example[] = [...textExamples, ...numberExamples, ...choiceExamples, ...searchExamples, ...dateExamples];
