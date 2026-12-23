/** Stands for a part that has its contract and no code yet (docs/design/ui-parts.md). Gone when the last part is built. */
export const notBuilt = (part: string, props: object) => <div data-not-built={part} hidden={Object.keys(props).length === 0}/>;
