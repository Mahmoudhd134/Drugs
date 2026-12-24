import {useEffect, useState} from "react";
import {api} from "../../../api/client.ts";
import type {Logo} from "../../../ui/logo/types.ts";

/** The logo's file as an object URL: an `img` can't send the person's token. A new id reads again; leaving stops the read. */
export const useClinicLogo = (id: string | null): Logo | undefined => {
    const [read, setRead] = useState<{ id: string; url: string | null } | null>(null);
    useEffect(() => {
        if (id === null) return;
        const controller = new AbortController();
        let url: string | undefined;
        void (async () => {
            try {
                const {data} = await api.get<Blob>(`/clinic-look/logo/${id}`, {responseType: "blob", signal: controller.signal});
                if (controller.signal.aborted) return;
                url = URL.createObjectURL(data);
                setRead({id, url});
            } catch {
                if (!controller.signal.aborted) setRead({id, url: null});
            }
        })();
        return () => {
            controller.abort();
            if (url) URL.revokeObjectURL(url);
            setRead(null);
        };
    }, [id]);

    if (id === null) return undefined;
    return read?.id === id ? {url: read.url, failed: read.url === null} : {url: null};
};
