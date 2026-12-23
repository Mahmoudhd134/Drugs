import {LoaderCircle} from "lucide-react";
import {cx} from "../cx.ts";

export const WorkingMark = ({sizeClassName}: { sizeClassName: string }) =>
    <LoaderCircle className={cx("turning", sizeClassName)} aria-hidden/>;
