import {Loading} from "../../../../src/ui/placeholder/Loading.tsx";
import {Placeholder} from "../../../../src/ui/placeholder/Placeholder.tsx";
import type {Example} from "../Example.ts";

export const examples: Example[] = [
    {title: "Text", show: () => <Placeholder count={3}/>},
    {title: "Title", show: () => <Placeholder shape="title"/>},
    {title: "Field", show: () => <Placeholder shape="field" count={2}/>},
    {title: "Row", show: () => <Placeholder shape="row" count={4}/>},
    {title: "Block", show: () => <Placeholder shape="block"/>},
    {title: "Loading", show: ({log}) => <Loading onTooLong={() => log("too long")}><Placeholder shape="row" count={4}/></Loading>},
];
