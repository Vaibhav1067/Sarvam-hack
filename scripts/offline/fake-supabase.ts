/**
 * A stand-in for a Supabase project: the parts of its REST and Storage APIs that Ghar FM
 * uses, running on an in-process Postgres with our real migrations. Used by the tests and
 * by "npm run dev:offline". Never used in production.
 */
import type { PGlite } from "@electric-sql/pglite";

type Row = Record<string, unknown>;
type StoredFile = { bytes: Uint8Array<ArrayBuffer>; contentType: string };

export type FakeSupabase = {
  handle: (request: Request) => Promise<Response>;
  files: Map<string, StoredFile>;
};

const ident = (name: string) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error(`Bad identifier: ${name}`);
  return `"${name}"`;
};
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status, headers: { "content-type": "application/json", ...headers },
  });

/** Sends a whole file, or the bytes that a media player asked for. */
function sendFile({ bytes, contentType }: StoredFile, range: string | null): Response {
  const headers = { "content-type": contentType, "accept-ranges": "bytes", "access-control-allow-origin": "*" };
  const match = range?.match(/^bytes=(\d+)-(\d*)$/);
  if (!match) return new Response(bytes, { headers });
  const start = Number(match[1]);
  const end = Math.min(match[2] ? Number(match[2]) : Infinity, bytes.length - 1);
  if (start > end) return new Response(null, { status: 416, headers: { ...headers, "content-range": `bytes */${bytes.length}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${bytes.length}` },
  });
}

const OPERATORS: Record<string, string> = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" };
const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

export function createFakeSupabase(db: PGlite): FakeSupabase {
  const files = new Map<string, StoredFile>();
  const columnTypes = new Map<string, Map<string, string>>();

  async function typesOf(table: string) {
    const known = columnTypes.get(table);
    if (known) return known;
    const { rows } = await db.query<{ column_name: string; data_type: string }>(
      "select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = $1",
      [table],
    );
    const types = new Map(rows.map((r) => [r.column_name, r.data_type]));
    columnTypes.set(table, types);
    return types;
  }

  function where(params: URLSearchParams, args: unknown[]): string {
    const parts: string[] = [];
    for (const [column, raw] of params) {
      if (RESERVED.has(column)) continue;
      const negate = raw.startsWith("not.");
      const [operator, ...rest] = (negate ? raw.slice(4) : raw).split(".");
      const value = rest.join(".");
      let sql: string;
      if (operator === "is") {
        sql = `${ident(column)} is ${value === "null" ? "null" : value === "true" ? "true" : "false"}`;
      } else if (operator === "in") {
        const items = value.slice(1, -1).split(",").filter(Boolean).map((v) => v.replace(/^"|"$/g, ""));
        args.push(items);
        sql = `${ident(column)}::text = any($${args.length}::text[])`;
      } else if (operator && OPERATORS[operator]) {
        args.push(value);
        sql = `${ident(column)} ${OPERATORS[operator]} $${args.length}`;
      } else {
        throw new Error(`The fake Supabase does not support the filter ${column}=${raw}`);
      }
      parts.push(negate ? `not (${sql})` : sql);
    }
    return parts.length ? ` where ${parts.join(" and ")}` : "";
  }

  const columnsOf = (params: URLSearchParams) => {
    const select = params.get("select");
    return !select || select === "*" ? "*" : select.split(",").map((c) => ident(c.trim())).join(", ");
  };

  async function encode(table: string, column: string, value: unknown) {
    const type = (await typesOf(table)).get(column);
    return type === "jsonb" && value !== null && value !== undefined ? JSON.stringify(value) : value;
  }

  function reply(request: Request, rows: Row[], status: number, headers: Record<string, string> = {}) {
    if (request.headers.get("accept")?.includes("vnd.pgrst.object")) {
      return rows.length === 1
        ? json(rows[0], status, headers)
        : json({ code: "PGRST116", message: "Not a single row", details: `${rows.length} rows`, hint: null }, 406);
    }
    return json(rows, status, headers);
  }

  async function table(request: Request, name: string, params: URLSearchParams): Promise<Response> {
    const args: unknown[] = [];
    const prefer = request.headers.get("prefer") ?? "";
    const wantsRows = prefer.includes("return=representation");

    if (request.method === "GET" || request.method === "HEAD") {
      const filter = where(params, args);
      const order = params.get("order")?.split(",").map((part) => {
        const [column, direction] = part.split(".");
        return `${ident(column!)} ${direction === "desc" ? "desc" : "asc"}`;
      });
      const limit = params.get("limit");
      const { rows } = await db.query<Row>(
        `select ${columnsOf(params)} from ${ident(name)}${filter}` +
          (order ? ` order by ${order.join(", ")}` : "") + (limit ? ` limit ${Number(limit)}` : ""),
        args,
      );
      if (request.method === "HEAD" || prefer.includes("count=exact")) {
        const countArgs: unknown[] = [];
        const count = await db.query<{ n: number }>(
          `select count(*)::int as n from ${ident(name)}${where(params, countArgs)}`, countArgs,
        );
        const range = { "content-range": `0-${Math.max(rows.length - 1, 0)}/${count.rows[0]!.n}` };
        return request.method === "HEAD" ? new Response(null, { headers: range }) : reply(request, rows, 200, range);
      }
      return reply(request, rows, 200);
    }

    if (request.method === "POST") {
      const body = (await request.json()) as Row | Row[];
      const items = Array.isArray(body) ? body : [body];
      const columns = [...new Set(items.flatMap((item) => Object.keys(item)))];
      const tuples: string[] = [];
      for (const item of items) {
        const slots: string[] = [];
        for (const column of columns) {
          if (item[column] === undefined) {
            slots.push("default");
          } else {
            args.push(await encode(name, column, item[column]));
            slots.push(`$${args.length}`);
          }
        }
        tuples.push(`(${slots.join(", ")})`);
      }
      const target = params.get("on_conflict");
      const conflict = prefer.includes("resolution=ignore-duplicates")
        ? ` on conflict ${target ? `(${target.split(",").map(ident).join(", ")})` : ""} do nothing`
        : prefer.includes("resolution=merge-duplicates")
          ? ` on conflict (${target!.split(",").map(ident).join(", ")}) do update set ` +
            columns.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")
          : "";
      const { rows } = await db.query<Row>(
        `insert into ${ident(name)} (${columns.map(ident).join(", ")}) values ${tuples.join(", ")}${conflict} returning ${columnsOf(params)}`,
        args,
      );
      return wantsRows ? reply(request, rows, 201) : new Response(null, { status: 201 });
    }

    if (request.method === "PATCH") {
      const body = (await request.json()) as Row;
      const sets: string[] = [];
      for (const [column, value] of Object.entries(body)) {
        args.push(await encode(name, column, value));
        sets.push(`${ident(column)} = $${args.length}`);
      }
      const { rows } = await db.query<Row>(
        `update ${ident(name)} set ${sets.join(", ")}${where(params, args)} returning ${columnsOf(params)}`, args,
      );
      return wantsRows ? reply(request, rows, 200) : new Response(null, { status: 204 });
    }

    if (request.method === "DELETE") {
      const { rows } = await db.query<Row>(
        `delete from ${ident(name)}${where(params, args)} returning ${columnsOf(params)}`, args,
      );
      return wantsRows ? reply(request, rows, 200) : new Response(null, { status: 204 });
    }
    return json({ message: "Method not allowed" }, 405);
  }

  async function rpc(request: Request, name: string): Promise<Response> {
    const body = (await request.json().catch(() => ({}))) as Row;
    const names = Object.keys(body);
    const { rows } = await db.query<Row>(
      `select * from ${ident(name)}(${names.map((n, i) => `${ident(n)} => $${i + 1}`).join(", ")})`,
      names.map((n) => body[n]),
    );
    // Like PostgREST, a function that returns one value answers with just that value.
    const isScalar = rows.length === 1 && Object.keys(rows[0]!).join() === name;
    if (!isScalar) return reply(request, rows, 200);
    const value = rows[0]![name];
    return json(typeof value === "string" && value !== "" && !Number.isNaN(Number(value)) ? Number(value) : value);
  }

  async function storage(request: Request, url: URL): Promise<Response> {
    const [, , , action, ...rest] = url.pathname.split("/"); // "", storage, v1, object, ...
    if (action !== "object") return json({ message: "Not found" }, 404);
    const [first, ...tail] = rest;

    if (first === "sign") {
      const [bucket, ...path] = tail;
      if (request.method === "POST") {
        const body = (await request.json()) as { paths?: string[]; expiresIn: number };
        const expires = Date.now() + body.expiresIn * 1000;
        const link = (p: string) => `/object/sign/${bucket}/${p}?token=${expires}`;
        if (body.paths) {
          return json(body.paths.map((p) =>
            files.has(`${bucket}/${p}`)
              ? { error: null, path: p, signedURL: link(p) }
              : { error: "Either the object does not exist or you do not have access to it", path: p, signedURL: null }));
        }
        return json({ signedURL: link(path.join("/")) });
      }
      const file = files.get(`${bucket}/${path.join("/")}`);
      if (!file || Number(url.searchParams.get("token")) < Date.now()) return json({ message: "Expired" }, 400);
      return sendFile(file, request.headers.get("range"));
    }

    const key = rest.map(decodeURIComponent).join("/");
    if (request.method === "POST" || request.method === "PUT") {
      const isUpsert = request.headers.get("x-upsert") === "true";
      if (files.has(key) && !isUpsert) return json({ statusCode: "409", error: "Duplicate", message: "The resource already exists" }, 400);
      let bytes: Uint8Array<ArrayBuffer>;
      let contentType = request.headers.get("content-type") ?? "application/octet-stream";
      if (contentType.startsWith("multipart/form-data")) {
        const blob = [...(await request.formData()).values()].find((v): v is File => typeof v !== "string")!;
        bytes = new Uint8Array(await blob.arrayBuffer());
        contentType = blob.type;
      } else {
        bytes = new Uint8Array(await request.arrayBuffer());
      }
      files.set(key, { bytes, contentType });
      return json({ Id: key, Key: key });
    }
    if (request.method === "GET") {
      const file = files.get(key);
      return file
        ? new Response(file.bytes, { headers: { "content-type": file.contentType } })
        : json({ statusCode: "404", error: "not_found", message: "Object not found" }, 400);
    }
    if (request.method === "DELETE") {
      const { prefixes } = (await request.json()) as { prefixes: string[] };
      for (const prefix of prefixes) files.delete(`${key}/${prefix}`);
      return json(prefixes.map((name) => ({ name })));
    }
    return json({ message: "Method not allowed" }, 405);
  }

  return {
    files,
    async handle(request) {
      const url = new URL(request.url);
      try {
        if (url.pathname.startsWith("/storage/v1/")) return await storage(request, url);
        const path = url.pathname.replace("/rest/v1/", "");
        if (path.startsWith("rpc/")) return await rpc(request, path.slice(4));
        return await table(request, path, url.searchParams);
      } catch (error) {
        const { code = "XX000", message, detail } = error as { code?: string; message: string; detail?: string };
        return json({ code, message, details: detail ?? null, hint: null }, code === "23505" ? 409 : 400);
      }
    },
  };
}
