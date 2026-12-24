import {Fragment} from "react";
import {Menu as Base} from "@base-ui/react/menu";
import type {Press} from "../types.ts";
import {ActItem} from "./ActItem.tsx";
import type {MenuItem} from "./types.ts";

/** The items of a menu, for Menu and for the person's in the frame. The dangerous one is last, after a separator. */
export const MenuItems = ({items, choose}: { items: readonly MenuItem[]; choose: (act: Press) => void }) =>
    [...items.filter(item => !item.danger), ...items.filter(item => item.danger)].map((item, index) => (
        <Fragment key={item.id}>
            {item.danger && index > 0 && <Base.Separator className="mx-3 my-1 h-edge-width bg-line"/>}
            <ActItem item={item} choose={choose}/>
        </Fragment>
    ));
