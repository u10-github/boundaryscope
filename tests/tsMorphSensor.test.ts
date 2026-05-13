import { describe, expect, it } from "vitest";
import { inferTagsFromTsMorph } from "../packages/sensors/src/index.js";

describe("inferTagsFromTsMorph", () => {
  it("detects ui tag from tsx file with JSX", () => {
    const tags = inferTagsFromTsMorph(
      "Component.tsx",
      `export const Button = () => <button>Click</button>;`,
    );
    expect(tags).toContain("ui");
  });

  it("detects state tag from React hooks", () => {
    const tags = inferTagsFromTsMorph(
      "Component.tsx",
      `function App() { const [x, setX] = useState(0); useEffect(() => {}, []); return null; }`,
    );
    expect(tags).toContain("state");
    expect(tags).toContain("ui");
  });

  it("detects transport tag from fetch call", () => {
    const tags = inferTagsFromTsMorph(
      "api.ts",
      `export function getData() { return fetch("/api").then(r => r.json()); }`,
    );
    expect(tags).toContain("transport");
  });

  it("detects persistence tag from localStorage", () => {
    const tags = inferTagsFromTsMorph(
      "storage.ts",
      `export function save() { localStorage.setItem("key", "val"); }`,
    );
    expect(tags).toContain("persistence");
  });

  it("detects validation tag from zod schema", () => {
    const tags = inferTagsFromTsMorph(
      "schema.ts",
      `import { z } from "zod"; const schema = z.object({ name: z.string() });`,
    );
    expect(tags).toContain("validation");
  });

  it("detects routing tag from react-router hooks", () => {
    const tags = inferTagsFromTsMorph(
      "routes.tsx",
      `function Page() { const params = useParams(); const nav = useNavigate(); return <div />; }`,
    );
    expect(tags).toContain("routing");
    expect(tags).toContain("ui");
  });

  it("detects test tag from test file path", () => {
    const tags = inferTagsFromTsMorph("Component.test.ts", "const a = 1;");
    expect(tags).toContain("test");
  });

  it("returns empty for plain file", () => {
    const tags = inferTagsFromTsMorph("utils.ts", "export const x = 1;");
    expect(tags).toEqual([]);
  });

  it("parses .ts files without forcing TSX assumptions", () => {
    const tags = inferTagsFromTsMorph(
      "types.ts",
      "export function cast<T>(val: unknown): T { return val as T; }",
    );
    expect(tags).not.toContain("ui");
    // The function returns empty since there are no tag-signalling patterns
    expect(tags).toEqual([]);
  });

  it("respects file extension for temp source file", () => {
    // Uses .tsx extension — JSX should be detected
    const tags = inferTagsFromTsMorph("component.tsx", "export const B = () => <div>hi</div>;");
    expect(tags).toContain("ui");

    // Uses .ts extension — same JSX-like content but parsed as TS, not TSX
    const tagsTs = inferTagsFromTsMorph("component.ts", "export const B = () => <div>hi</div>;");
    // .ts files don't parse JSX syntax, so ui is NOT detected from JSX elements
    expect(tagsTs).not.toContain("ui");
  });

  it("detects notification tag from toast call", () => {
    const tags = inferTagsFromTsMorph("notify.ts", "toast('hello'); toast.error('fail');");
    expect(tags).toContain("notification");
  });

  it("detects notification tag from console.error", () => {
    const tags = inferTagsFromTsMorph(
      "logger.ts",
      "console.error('failed'); console.warn('slow');",
    );
    expect(tags).toContain("notification");
  });

  it("detects notification tag from notify call", () => {
    const tags = inferTagsFromTsMorph("alert.ts", "notify('update available');");
    expect(tags).toContain("notification");
  });
});
