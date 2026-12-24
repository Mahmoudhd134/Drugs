import {Fragment} from "react";
import {Menu as Base} from "@base-ui/react/menu";
import {ActItem} from "./ActItem.tsx";
import type {Choose} from "./OpenMenu.tsx";
import type {MenuItem} from "./types.ts";

/** The items of a menu, for Menu and for the person's in the frame. The dangerous one is last, after a separator. */
export const MenuItems = ({items, choose, isRunning}: { items: readonly MenuItem[]; choose: Choose; isRunning: (id: string) => boolean }) =>
    [...items.filter(item => !item.danger), ...items.filter(item => item.danger)].map((item, index) => (
        <Fragment key={item.id}>
            {item.danger && index > 0 && <Base.Separator className="mx-3 my-1 h-edge-width bg-line"/>}
            <ActItem item={item} choose={choose} isRunning={isRunning(item.id)}/>
        </Fragment>
    ));
